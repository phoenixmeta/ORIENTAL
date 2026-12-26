'use strict';

// Formal R02 GLBs share the museum's camera, depth buffer and metre scale.
const timeForest = (() => {
 const gateZ=39.54, floorOffset=2.68273, startZ=gateZ+6.51, entranceZ=6.48;
 const courtZ=12.55, forestEnd=gateZ-21.76, triggerZ=gateZ+4.5;
 const approachSeconds=1.45, duration=7.2, arrival=15.4;
 const teaStop=[-.9,15.35];
 function slidingProgress(t){return smooth((t-3.7)/1.6)}
 const sources=['TimeGate.glb','TimeForest.glb','phoenix.glb','track.json'];
 let sourceRequest;
 function preload(){
  if(!sourceRequest)sourceRequest=Promise.all(sources.map(async name=>{
   const response=await fetch('gate/astra/'+name);
   if(!response.ok)throw new Error(name+' '+response.status);
   return name.endsWith('.json')?response.json():response.arrayBuffer();
  })).catch(error=>{sourceRequest=null;throw error});
  return sourceRequest;
 }
 const clamp=u=>Math.min(1,Math.max(0,u));
 const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
 const mix=(a,b,u)=>a+(b-a)*u;

 function multiply(out,o,a,i,b,j){
  for(let c=0;c<4;c++){
   for(let r=0;r<4;r++){
    out[o+c*4+r]=a[i+r]*b[j+c*4]+a[i+r+4]*b[j+c*4+1]+
       a[i+r+8]*b[j+c*4+2]+a[i+r+12]*b[j+c*4+3];
   }
  }
 }
 function transform(out,i,p,q,s){
  const [x,y,z,w]=q, xx=2*x*x, yy=2*y*y, zz=2*z*z;
  out[i]=(1-yy-zz)*s[0];out[i+1]=(2*x*y+2*z*w)*s[0];out[i+2]=(2*x*z-2*y*w)*s[0];out[i+3]=0;
  out[i+4]=(2*x*y-2*z*w)*s[1];out[i+5]=(1-xx-zz)*s[1];out[i+6]=(2*y*z+2*x*w)*s[1];out[i+7]=0;
  out[i+8]=(2*x*z+2*y*w)*s[2];out[i+9]=(2*y*z-2*x*w)*s[2];out[i+10]=(1-xx-yy)*s[2];out[i+11]=0;
  out[i+12]=p[0];out[i+13]=p[1];out[i+14]=p[2];out[i+15]=1;
 }
 function glb(bytes){
  const view=new DataView(bytes),length=view.getUint32(12,true);
  if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==bytes.byteLength)
   throw new Error('Invalid GLB header');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const views=new Map();
  const data=i=>{
   if(views.has(i))return views.get(i);
   const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];
   const ctor={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType];
   const cols={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
   if(!ctor||!cols||v.byteStride||a.sparse)throw new Error('Unsupported R02 accessor');
   const array=new ctor(bytes,28+length+(v.byteOffset||0)+(a.byteOffset||0),a.count*cols);
   views.set(i,array);return array;
  };
  return {doc,data};
 }
 function rig({doc,data},name){
  const nodes=doc.nodes.map(n=>({translation:n.translation?.slice()||[0,0,0],
    rotation:n.rotation?.slice()||[0,0,0,1],scale:n.scale?.slice()||[1,1,1]}));
  const parent=new Int32Array(nodes.length).fill(-1),order=[];
  const visit=i=>{order.push(i);for(const j of doc.nodes[i].children||[]){parent[j]=i;visit(j)}};
  doc.scenes[doc.scene||0].nodes.forEach(visit);
  const local=new Float32Array(nodes.length*16),world=new Float32Array(local.length);
  const skin=doc.skins?.[0];
  const inverse=skin&&data(skin.inverseBindMatrices);
  const palette=skin&&new Float32Array(skin.joints.length*16);
  const animation=name?doc.animations.find(a=>a.name===name):null;
  if(name&&!animation)throw new Error('Required animation missing: '+name);
  const channels=(animation?.channels||[]).map(c=>{
   const sampler=animation.samplers[c.sampler];
   return {keys:data(sampler.input),values:data(sampler.output),node:nodes[c.target.node][c.target.path],
      rotation:c.target.path==='rotation'};
  });
  const intervals=new Map();
  let last=-1;
  function sample(t){
   if(t===last)return false;
   last=t;intervals.clear();
   for(const {keys,values,node,rotation} of channels){
    let interval=intervals.get(keys);
    // Accessors from the same buffer may be distinct views; use shared time inputs.
    if(!interval){
     let a=0,b=keys.length-1;
     while(b-a>1){const m=(a+b)>>1;if(keys[m]<=t)a=m;else b=m}
     interval=[a,b,clamp((t-keys[a])/(keys[b]-keys[a]))];intervals.set(keys,interval);
    }
    const [a,b,u]=interval,n=node.length,lo=a*n,hi=b*n;
    let va=1-u,vb=u;
    if(rotation){
     let cosine=0;
     for(let k=0;k<4;k++)cosine+=values[lo+k]*values[hi+k];
     const sign=cosine<0?-1:1;cosine=Math.abs(cosine);
     if(cosine<.9995){
      const angle=Math.acos(cosine),den=Math.sin(angle);
      va=Math.sin((1-u)*angle)/den;vb=Math.sin(u*angle)/den;
     }
     vb*=sign;
    }
    for(let k=0;k<n;k++)node[k]=values[lo+k]*va+values[hi+k]*vb;
    if(rotation){
     const len=Math.hypot(...node);
     for(let k=0;k<4;k++)node[k]/=len;
    }
   }
   for(const i of order){
    const n=nodes[i],base=i*16;
    transform(local,base,n.translation,n.rotation,n.scale);
    if(parent[i]===-1)world.set(local.subarray(base,base+16),base);
    else multiply(world,base,world,parent[i]*16,local,base);
   }
   if(skin)skin.joints.forEach((i,j)=>multiply(palette,j*16,world,i*16,inverse,j*16));
   return true;
  }
  return {world,sample,palette,joints:skin?.joints.length||0};
 }
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 color;
 layout(location=3) in uvec4 joints;
 layout(location=4) in vec4 weights;
 uniform mat4 model;
 uniform vec3 eye,right,up,forward,offset;
 uniform vec2 scale;
 uniform bool skinned;
 uniform float birdDepth;
 out float panelX;
 uniform highp sampler2D matrices;
 out vec3 p,n,rgb;
 mat4 joint(uint i){
   int j=int(i);
   return mat4(texelFetch(matrices,ivec2(0,j),0),texelFetch(matrices,ivec2(1,j),0),
     texelFetch(matrices,ivec2(2,j),0),texelFetch(matrices,ivec2(3,j),0));
 }
 void main(){
  vec4 v=vec4(position,1.);
  if(skinned){
   vec4 posed=joint(joints.x)*v*weights.x;
   if(weights.y>0.)posed+=joint(joints.y)*v*weights.y;
   if(weights.z>0.)posed+=joint(joints.z)*v*weights.z;
   if(weights.w>0.)posed+=joint(joints.w)*v*weights.w;
   v=vec4(posed.xy,posed.z*birdDepth,1.);
  }
  panelX=position.x;
  p=(model*v).xyz+offset;
  n=normalize(mat3(model)*normal);rgb=color;
  vec3 d=p-eye;float z=dot(d,forward);
  gl_Position=vec4(dot(d,right)*scale.x,dot(d,up)*scale.y,1.0008*z-.121,z);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec3 p,n,rgb;
 uniform vec3 eye;
 uniform vec4 material;
 uniform float roughness,metal,kind;
 uniform bool skinned;
 in float panelX;
 uniform vec2 panelClip;
 out vec4 pixel;
 void main(){
  if(panelX<panelClip.x||panelX>panelClip.y)discard;
  if(skinned){pixel=vec4(pow(max(rgb,0.),vec3(1./2.2)),material.a);return;}
  vec3 litNormal=normalize(n),view=normalize(eye-p),sun=normalize(vec3(-.59,1.,.66));
  float facing=abs(dot(view,litNormal));
  if(dot(view,litNormal)<0.)litNormal*=-1.;
  float sunlit=.36+.64*max(0.,dot(litNormal,sun));
  float glint=pow(max(0.,dot(normalize(view+sun),litNormal)),mix(36.,5.,roughness));
  float threads=.90+.1*sin(p.y*125.+p.x*51.);
  float canopy=sin((p.x*.9+p.z*.6)*2.1)*sin((p.x-p.z)*3.1);
  float diffuse=.75+sunlit*.34;
  if(kind==2.)diffuse*=.93+.08*canopy;
  vec3 shade=pow(max(material.rgb*diffuse,0.),vec3(1./2.2));
  shade=mix(shade,shade*.70+vec3(.31,.224,.109)*glint,metal*.58);
  shade+=vec3(.10,.085,.051)*glint*(.13+metal);
  float opacity=material.a;
  if(opacity<.999){opacity*=.71+.29*pow(1.-facing,1.9);shade*=mix(1.,threads,float(kind==1.));}
  float haze=smoothstep(7.,45.,length(p-eye))*.30;
  pixel=vec4(mix(shade,vec3(.84,.89,.81),haze),opacity);
 }`;
 function program(gl){
  const p=gl.createProgram();
  for(const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind);gl.shaderSource(shader,code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  return p;
 }
 function mesh(gl,{doc,data}){
  return doc.nodes.flatMap((node,i)=>node.mesh===undefined?[]:doc.meshes[node.mesh].primitives.map(primitive=>{
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const {attributes}=primitive;
   for(const [name,location,width] of [['POSITION',0,3],['NORMAL',1,3],['COLOR_0',2,3],
         ['JOINTS_0',3,4],['WEIGHTS_0',4,4]]){
    if(attributes[name]===undefined)continue;
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data(attributes[name]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    if(location===3)gl.vertexAttribIPointer(location,width,gl.UNSIGNED_SHORT,0,0);
    else gl.vertexAttribPointer(location,width,gl.FLOAT,false,0,0);
   }
   const indices=data(primitive.indices);
   const material=doc.materials[primitive.material],pbr=material.pbrMetallicRoughness;
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
   const pos=doc.accessors[attributes.POSITION];
   const middle=pos.min.map((v,k)=>(v+pos.max[k])*.5);
   return {vao,i,middle,count:indices.length,type:indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,
     color:pbr.baseColorFactor,metal:pbr.metallicFactor,rough:pbr.roughnessFactor,
     transparent:material.alphaMode==='BLEND',
     kind:/silk|gauze/i.test(material.name)?1:/stone|porcelain/i.test(material.name)?2:0};
  }));
 }
 // R02 path centre and end are deliberately used for both camera guidance and collision.
 function pathX(depth){
  const q=clamp((depth-.06)/22);
  return 1.27*Math.sin(2*Math.PI*q-.42)*Math.sin(Math.PI*q);
 }
 function stand(x,z,t){
  const depth=gateZ-z;
  if(z>gateZ+9.06)return false;
  if(z<forestEnd){
   if(z<8.8)return Math.abs(x)<1.23;
   const paved=Math.hypot(x,(z-courtZ))<5.15;
   const furniture=x>-4.25&&x<-.92&&z>10.6&&z<14.69;
   return (paved||Math.abs(x)<1.16)&&!furniture;
  }
  if(depth<-.41)return Math.abs(x)<3.9;
  if(depth<1.9)return depth<-.24 ? Math.abs(x)<1.34 : slidingProgress(t)>.95&&Math.abs(x)<1.12;
  return Math.abs(x-pathX(depth))<1.14;
 }
 function cameraTrack(t){
  if(t<0)return {x:0,z:mix(startZ,triggerZ,smooth(1+t/approachSeconds)),yaw:0,pitch:.16};
  const advance=smooth((t-4.68)/2.52);
  const acrossForest=clamp((t-duration)/(arrival-duration));
  const forestDepth=mix(6.19,21.76,acrossForest);
  const intoCourt=smooth((acrossForest-.78)/.22);
  const z=t<=duration?mix(triggerZ,gateZ-6.19,advance):mix(gateZ-forestDepth,teaStop[1],intoCourt);
  const x=pathX(gateZ-z);
  const look=pathX(gateZ-z+2.2);
  const turn=smooth((t-arrival+.9)/.9);
  return {x:mix(x,teaStop[0],intoCourt),z,yaw:mix(Math.atan2(look-x,3.3)*advance,-.68,turn),pitch:mix(.16,-.08,advance)};
 }
 async function create(gl){
  const [doorBytes,forestBytes,birdBytes,track]=await preload();
  if(gl.isContextLost())return null;
  const gate=glb(doorBytes),forest=glb(forestBytes),bird=glb(birdBytes);
  const gateRig=rig(gate,'R02_Open_Inward_7s2'),birdRig=rig(bird,'Phoenix_Flight_7s2'),forestRig=rig(forest);
  forestRig.sample(0);gateRig.sample(0);
  if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<birdRig.joints||gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)<1)
   throw new Error('This WebGL2 device cannot sample the skin palette');
  const gates=mesh(gl,gate).map(p=>({...p,rig:gateRig}));
  const restingGate=gateRig.world.slice();
  const leaves=gates.filter(p=>gate.doc.nodes[p.i].name.startsWith('G04_Hinge'));
  const environment=[...mesh(gl,forest).filter(p=>p.i!==10).map(p=>({...p,rig:forestRig})),
   ...gates.filter(p=>!leaves.includes(p))];
  const opaque=environment.filter(p=>!p.transparent),transparent=environment.filter(p=>p.transparent);
  const phoenix=mesh(gl,bird);
  const p=program(gl);
  const u=Object.fromEntries('model eye right up forward offset scale skinned birdDepth matrices material roughness metal kind panelClip'.split(' ').map(name=>[name,gl.getUniformLocation(p,name)]));
  const texture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,4,birdRig.joints);
  const identity=Float32Array.from([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const trailVao=gl.createVertexArray(),trailBuffer=gl.createBuffer();
  gl.bindVertexArray(trailVao);gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  // Forecourt paving and ground beyond the stream are architectural connectors.
  const groundVao=gl.createVertexArray();gl.bindVertexArray(groundVao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  const ground=new Float32Array([-13,0,10,13,0,10,-13,0,0,13,0,0,
    -13,-.31,0,13,-.31,0,-13,-.31,-24,13,-.31,-24,
    -1.5,0,-21.66,1.5,0,-21.66,-1.5,0,-22.2,1.5,0,-22.2]);
  for(let i=1;i<ground.length;i+=3)ground[i]-=floorOffset;
  gl.bufferData(gl.ARRAY_BUFFER,ground,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
  const queryAPI=gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending=[];
  const stats={renderer:gl.getParameter(gl.RENDERER),gpuTimer:!!queryAPI,
   joints:birdRig.joints,paletteBytes:birdRig.palette.byteLength,vertices:29335,triangles:50916,
   birdGpuMs:[],frameMs:[],uploadCpuMs:[],samples:0};
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  if(debug)stats.renderer=gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
  function camera(state){
   const {worldEye,worldRight,worldUp,worldForward}=state.axes;
   gl.useProgram(p);
   for(const [key,value] of [['eye',worldEye],['right',worldRight],['up',worldUp],['forward',worldForward]])gl.uniform3fv(u[key],value);
   gl.uniform2fv(u.scale,state.scale);gl.uniform1i(u.matrices,3);
   gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texture);gl.activeTexture(gl.TEXTURE0);
   gl.vertexAttribI4ui(3,0,0,0,0);gl.uniform2f(u.panelClip,-1000,1000);
  }
  function part(b,matrix){
   gl.uniformMatrix4fv(u.model,false,matrix);
   gl.uniform4fv(u.material,b.color);gl.uniform1f(u.metal,b.metal);
   gl.uniform1f(u.roughness,b.rough);gl.uniform1f(u.kind,b.kind);
   gl.bindVertexArray(b.vao);gl.drawElements(gl.TRIANGLES,b.count,b.type,0);
  }
  function surface(state,pass,t){
   gateRig.sample(Math.max(0,t));camera(state);
   gl.uniform1i(u.skinned,0);gl.uniform3f(u.offset,0,floorOffset,gateZ);
   if(!pass){
    gl.bindVertexArray(groundVao);gl.vertexAttrib3f(1,0,1,0);
    gl.uniformMatrix4fv(u.model,false,identity);gl.uniform1f(u.kind,2);
    gl.uniform1f(u.metal,0);gl.uniform1f(u.roughness,.7);gl.uniform4f(u.material,.57,.56,.48,1);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.uniform4f(u.material,.18,.27,.18,1);gl.drawArrays(gl.TRIANGLE_STRIP,4,4);
    gl.uniform4f(u.material,.62,.59,.48,1);gl.drawArrays(gl.TRIANGLE_STRIP,8,4);
   }
   const eyeZ=state.axes.worldEye[2]-gateZ;
   const parts=pass?transparent.slice().sort((a,b)=>{
    const depth=q=>Math.abs(q.rig.world[q.i*16+14]+q.middle[2]-eyeZ);
    return depth(b)-depth(a);
   }):opaque;
   for(const b of parts)part(b,b.rig.world.subarray(b.i*16,b.i*16+16));
   const open=slidingProgress(t);
   for(const leaf of leaves){
    if(leaf.transparent!==pass)continue;
    const left=gate.doc.nodes[leaf.i].name.endsWith('_L');
    const direction=left?-1:1;
    const origin=restingGate.slice(leaf.i*16,leaf.i*16+16);
    const half=Math.abs(origin[12])*.5;
    for(const inner of [false,true]){
     const edge=left?half:-half;
     const clipLow=left===inner?edge:-1000;
     const clipHigh=left===inner?1000:edge;
     const matrix=origin.slice();
     matrix[12]+=direction*open*(inner?2*half+.16:half+.16);
     matrix[14]+=inner?-.08:0;
     gl.uniform2f(u.panelClip,clipLow,clipHigh);
     part(leaf,matrix);
    }
   }
   gl.uniform2f(u.panelClip,-1000,1000);
   gl.bindVertexArray(null);
  }
  function birdOffset(t){
   const inward=smooth((t-4.8)/2.4);
   const guide=clamp((t-duration)/(arrival-duration));
   const z=mix(gateZ+.62-inward*9.7,10.95,guide);
   const settle=smooth((guide-.69)/.31);
   return [mix(pathX(gateZ-z)*smooth(guide*9),-2.75,settle),mix(floorOffset+.03,1.49,settle),z];
  }
  function thread(state,t,low){
   if(t<1.78||t>7.05)return;
   const n=low?30:52,first=Math.max(1.45,t-(low?.8:1.22)),vertices=new Float32Array(n*3);
   camera(state);gl.uniformMatrix4fv(u.model,false,identity);
   gl.uniform3f(u.offset,0,0,0);gl.uniform1i(u.skinned,0);
   gl.uniform1f(u.roughness,.53);gl.uniform1f(u.metal,.35);gl.uniform1f(u.kind,0);
   gl.bindVertexArray(trailVao);gl.bindBuffer(gl.ARRAY_BUFFER,trailBuffer);
   for(let strand=0;strand<(low?3:7);strand++){
    const delay=(strand-3)*.017;
    for(let j=0;j<n;j++){
     const s=Math.max(0,mix(first,t-.058,j/(n-1))+delay);
     const f=Math.min(track.length-1,s*24),i=Math.floor(f),a=track[i],b=track[Math.min(i+1,track.length-1)];
     const base=birdOffset(s);
     vertices.set([(mix(a[0],b[0],f-i)-640)/100,
      (360-mix(a[1],b[1],f-i))/100+base[1]+(strand-3)*.024,
      mix(a[2],b[2],f-i)*.0019+base[2]-.04],j*3);
    }
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STREAM_DRAW);
    gl.uniform4f(u.material,.93,.59,.23,.58*(1-smooth((t-6.35)/.7)));
    gl.drawArrays(gl.LINE_STRIP,0,n);
   }
   gl.bindVertexArray(null);
  }
  function drawBird(state,t,low){
   if(t>=arrival&&state.axes.worldEye[2]<5.0)return;
   camera(state);gl.uniform3fv(u.offset,birdOffset(t));gl.uniform1f(u.birdDepth,.19);
   if(t>=arrival){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
   gl.uniform1i(u.skinned,1);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,texture);
   const began=performance.now();
   const after=Math.max(0,t-duration);
   const pose=t<=duration?Math.max(0,t):mix(duration,0,smooth((after-.8)/(arrival-duration-.8)));
   const time=low?Math.floor(pose*24)/24:pose;
   if(birdRig.sample(time)){
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,4,birdRig.joints,gl.RGBA,gl.FLOAT,birdRig.palette);
    if(stats.uploadCpuMs.length<1200)stats.uploadCpuMs.push(performance.now()-began);
   }
   if(queryAPI){
    while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
     const q=pending.shift();
     if(!gl.getParameter(queryAPI.GPU_DISJOINT_EXT)&&stats.birdGpuMs.length<600)
      stats.birdGpuMs.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
     gl.deleteQuery(q);
    }
   }
   const query=queryAPI&&pending.length<4&&stats.samples%4===0?gl.createQuery():null;
   if(query)gl.beginQuery(queryAPI.TIME_ELAPSED_EXT,query);
   for(const b of phoenix)part({...b,color:[1,1,1,t>=arrival?.72:1]},identity);
   if(t>=arrival)gl.disable(gl.BLEND);
   if(query){gl.endQuery(queryAPI.TIME_ELAPSED_EXT);pending.push(query)}
   stats.samples++;
   gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
  }
  return {surface,drawBird,thread,stats};
 }
 return {preload,create,startZ,gateZ,entranceZ,duration,arrival,approachSeconds,triggerZ,courtZ,forestEnd,teaStop,stand,pathX,cameraTrack};
})();
