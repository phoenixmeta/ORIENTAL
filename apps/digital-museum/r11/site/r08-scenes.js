'use strict';

const r08Rooms = (() => {
 const foyerZ=-4, foyerDepth=1.782, foyerWidth=1.365, foyerHeight=1.045;
 const classicZ=-20.95, classicZPivot=.47, classicDepthFront=1.14, classicDepthBack=1.60;
 const classicWidth=5.9/3.72;

 function program(gl, vertex, fragment){
  const p=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);
   gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);
   gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  return p;
 }

 const cameraUniforms=`
 uniform vec3 worldEye,worldRight,worldUp,worldForward;
 uniform vec2 worldScale;
 out vec3 worldPosition;
 vec4 projectWorld(vec3 world){
  worldPosition=world;vec3 d=world-worldEye;float z=dot(d,worldForward);
  return vec4(dot(d,worldRight)*worldScale.x,dot(d,worldUp)*worldScale.y,1.002*z-.121,z);
 }`;

 const foyerVertex=`#version 300 es
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 ${cameraUniforms}
 out vec3 p,n;
 void main(){
  p=position;n=normal;
  gl_Position=projectWorld(vec3(p.x*${foyerWidth},p.y*${foyerHeight},p.z*${foyerDepth}+${foyerZ.toFixed(1)}));
 }`;

 const foyerFragment=r08Materials.foyer.replace('in vec3 p,n;',`in vec3 p,n,worldPosition;uniform vec3 worldEye;`).replace(
  'void main(){',`uniform bool exteriorOpening;
  void main(){
   if(worldPosition.z < -4.018 || worldPosition.z > 6.48)discard;
   if(exteriorOpening && worldPosition.z>5.95 && abs(worldPosition.x)<1.48 && worldPosition.y>.055 && worldPosition.y<3.22 && abs(n.z)>.48)discard;
   if(worldEye.x < -5.95 && worldPosition.x < -5.94)discard;
   if(worldPosition.x < -4.68 && abs(worldPosition.z-3.0)<1.35 && p.y>.018 && p.y<3.01)discard;`);

 const classicVertex=`#version 300 es
 layout(location=0) in vec3 aPos;
 layout(location=1) in vec2 aUv;
 layout(location=2) in vec3 aNormal;
 uniform float furniture;
 ${cameraUniforms}
 out vec3 point, normal;
 out vec2 artUv;
 void main(){
  point=aPos;normal=aNormal;artUv=aUv;
  float localZ=point.z-${classicZPivot};
  float worldZ=${classicZ}+localZ*(localZ>=0.?${classicDepthFront}:${classicDepthBack});
  float worldX=furniture>1.5 ? point.x*1.045 : mix(point.x*${classicWidth},-1.62+(point.x+1.)*1.25,furniture);
  gl_Position=projectWorld(vec3(worldX,point.y*mix(1.045,1.25,float(furniture==1.)),worldZ));
 }`;

 const classicFragment='#version 300 es\n'+r08Materials.classic
  .replace('#extension GL_OES_standard_derivatives : enable','')
  .replaceAll('varying ','in ').replaceAll('texture2D(','texture(')
  .replace('uniform float kind;',`uniform float kind;
   in vec3 worldPosition;
   out vec4 outColor;`)
  .replace('void main(){',`void main(){
   if(worldPosition.z>-15.988 || worldPosition.z < -30.13)discard;
   if(point.z>3.79 && kind==15.)discard;`)
  .replaceAll('gl_FragColor','outColor')
  .replace('ix==0? -1.795:-.205','ix==0? -1.648:-.394');

 function uniforms(gl,p,names){
  return Object.fromEntries(names.split(' ').map(name=>[name,gl.getUniformLocation(p,name)]));
 }
 function camera(gl,u,state){
  for(const [key,value] of Object.entries(state.axes))gl.uniform3fv(u[key],value);
  gl.uniform2fv(u.worldScale,state.scale);
 }
 const cameraNames='worldEye worldRight worldUp worldForward worldScale';

 function texture2D(gl,image,unit){
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return texture;
 }
 function image(url){
  const img=new Image();
  img.src=url;
  return img.decode().then(()=>img);
 }
 async function classicScene(gl){
  const pictures=await Promise.all([
   'assets/r06-approved.jpg','assets/haoyunlai-front.jpg','assets/stitch-mask.png'
  ].map(image));
  if(gl.isContextLost())return null;
  const p=program(gl,classicVertex,classicFragment);
  const u=uniforms(gl,p,cameraNames+' eye fallback kind furniture plates original stitchMask gardenShade');
  const {collection,projectedGarden}=classicFinalGeometry();
  const maps=[...pictures,projectedGarden].map((img,index)=>texture2D(gl,img,index));
  gl.useProgram(p);
  ['plates','original','stitchMask','gardenShade'].forEach((name,index)=>gl.uniform1i(u[name],index));
  const objects=collection.map(({kind,fallback,vertices})=>{
   const vao=gl.createVertexArray(),buffer=gl.createBuffer();
   gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
   for(const [location,width,offset] of [[0,3,0],[1,2,12],[2,3,20]]){
    gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,width,gl.FLOAT,false,32,offset);
   }
   const center=[0,0,0];
   for(let i=0;i<vertices.length;i+=8)for(let axis=0;axis<3;axis++)center[axis]+=vertices[i+axis]*8/vertices.length;
   const wall=kind===1||(kind===15&&center[2]<-4&&center[2]>-6&&Math.abs(center[0])<.1);
   const furniture=wall?2:center[2]>.12&&center[2]<.82&&[3,8,9,11,12].includes(kind)?1:0;
   return {vao,count:vertices.length/8,kind,fallback,furniture,center};
  });
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
  return {
   draw(state,transparent){
    gl.useProgram(p);camera(gl,u,state);
    const [x,y,z]=state.axes.worldEye;
    gl.uniform3f(u.eye,x/classicWidth,y/1.045,classicZPivot+(z-classicZ)/(z>=classicZ?classicDepthFront:classicDepthBack));
    maps.forEach((texture,index)=>{gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,texture)});
    const objectsInPass=objects.filter(b=>(b.kind===3||b.kind===10)===transparent);
    if(transparent)objectsInPass.sort((a,b)=>
     Math.hypot(b.center[0]-x/classicWidth,b.center[2]-(z-classicZ)/1.4)-Math.hypot(a.center[0]-x/classicWidth,a.center[2]-(z-classicZ)/1.4));
    for(const b of objectsInPass){
     gl.bindVertexArray(b.vao);
     gl.uniform1f(u.kind,b.kind);gl.uniform1f(u.furniture,b.furniture);
     gl.uniform3fv(u.fallback,b.fallback);
     gl.drawArrays(gl.TRIANGLES,0,b.count);
    }
    gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
   }
  };
 }

 function foyerMeshes(gl,bytes){
  const len=new DataView(bytes).getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
  const mats=['','lime','ash elm walnut bark','screen mist veil gauze','flax pearl silk lustre','ivory moon cream sage leaf','backdrop','bamboo grove reed glint','sky'];
  function buffer(i,slot){
   const a=doc.accessors[i],b=doc.bufferViews[a.bufferView],key=slot<0?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
   gl.bindBuffer(key,gl.createBuffer());
   gl.bufferData(key,new Uint8Array(bytes,len+28+b.byteOffset,b.byteLength),gl.STATIC_DRAW);
   if(slot>=0){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,0,0);}
   return a.count;
  }
  return doc.meshes.filter(m=>!m.name.startsWith('06')).flatMap(mesh=>mesh.primitives.map(primitive=>{
   const va=gl.createVertexArray();gl.bindVertexArray(va);
   buffer(primitive.attributes.POSITION,0);buffer(primitive.attributes.NORMAL,1);
   const count=buffer(primitive.indices,-1);
   const mat=doc.materials[primitive.material],v=mat.pbrMetallicRoughness;
   return {va,count,name:mat.name,group:mesh.name,kind:mats.findIndex(m=>m.split(' ').includes(mat.name)),v,alpha:v.baseColorFactor[3]};
  }));
 }

 function foyerLighting(gl,parts){
  const size=matchMedia('(pointer:coarse)').matches?1024:2048;
  const depth=gl.createTexture(),light=gl.createTexture(),fb=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  for(const [param,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]){
   gl.texParameteri(gl.TEXTURE_2D,param,value);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Foyer depth buffer');
  const shadow=program(gl,r08Materials.shadowVS.replace('in vec3 position;','layout(location=0) in vec3 position;'),r08Materials.shadowFS);
  gl.useProgram(shadow);gl.viewport(0,0,size,size);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  const draw=({va,count})=>{gl.bindVertexArray(va);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)};
  for(const b of parts)if(b.alpha===1&&b.kind!==6&&b.kind!==8)draw(b);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,null,0);
  const w=size/2;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,light);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,w*2,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const [param,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]){
   gl.texParameteri(gl.TEXTURE_2D,param,value);
  }
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,light,0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.readBuffer(gl.COLOR_ATTACHMENT0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Foyer light buffer');
  const floor=program(gl,r08Materials.floorVS.replace('in vec3 position;','layout(location=0) in vec3 position;'),r08Materials.floorFS);
  gl.viewport(0,0,w,w*2);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(floor);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
  const slope=gl.getUniformLocation(floor,'slope');
  for(const [c,angle] of [[0,[1.86,.72]],[1,[.302,.024]],[2,[.095,.038]]]){
   gl.colorMask(c===0,c===1,c===2,false);
   gl.uniform2fv(slope,angle);
   for(const b of parts){
    if(c===1&&!b.group.startsWith('02'))continue;
    if(c!==1&&(b.alpha<1||[1,6,8].includes(b.kind)||b.group.startsWith('03')))continue;
    if(c===2&&b.kind===7)continue;
    draw(b);
   }
  }
  gl.colorMask(true,true,true,true);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteProgram(floor);gl.deleteProgram(shadow);
  gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.83,.85,.77,1);gl.bindVertexArray(null);
  return {size,depth,light};
 }

 async function foyerScene(gl){
  const response=await fetch('reviews/foyer-r07a/R07A.glb');
  if(!response.ok)throw new Error('R07A foyer asset unavailable');
  const bytes=await response.arrayBuffer();
  if(gl.isContextLost())return null;
  const p=program(gl,foyerVertex,foyerFragment);
  const parts=foyerMeshes(gl,bytes);
  const sorted=parts.slice().sort((a,b)=>Number(a.name==='screen')-Number(b.name==='screen'));
  const {size,depth,light}=foyerLighting(gl,parts);
  const u=uniforms(gl,p,cameraNames+' eye shade lightAtlas texel base opacity metal rough mode flower fiber exteriorOpening');
  gl.useProgram(p);gl.uniform1i(u.shade,0);gl.uniform1i(u.lightAtlas,1);gl.uniform1f(u.texel,1/size);
  return {
   draw(state,transparent,exteriorOpening){
    gl.useProgram(p);camera(gl,u,state);
    gl.uniform1i(u.exteriorOpening,exteriorOpening?1:0);
    const [x,y,z]=state.axes.worldEye;
    gl.uniform3f(u.eye,x/foyerWidth,y/foyerHeight,(z-foyerZ)/foyerDepth);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,depth);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,light);
    for(const b of sorted){
     if((b.alpha<1)!==transparent)continue;
     gl.bindVertexArray(b.va);
     gl.uniform3fv(u.base,b.v.baseColorFactor.slice(0,3));gl.uniform1f(u.opacity,b.alpha);
     gl.uniform1f(u.metal,b.v.metallicFactor);gl.uniform1f(u.rough,b.v.roughnessFactor);
     gl.uniform1i(u.mode,b.kind);
     gl.uniform1i(u.flower,b.group.startsWith('04')&&b.kind!==3&&b.name!=='bronze'?1:0);
     gl.uniform1f(u.fiber,b.group.startsWith('02')?1:b.group.startsWith('03')?2:0);
     gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_INT,0);
    }
    gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
   }
  };
 }
 return {foyerScene,classicScene};
})();
