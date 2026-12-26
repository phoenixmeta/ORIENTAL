'use strict';
// R07 uses the existing review coordinates, camera basis and controls. GLB 2.0 subset for this package.
const $=s=>document.querySelector(s),canvas=$('#view'),gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true,preserveDrawingBuffer:true});
const checkpoints={entry:[0,4.18,0,0],cocoon:[-.49,2.46,-.78,-.10],cloud:[-1.17,2.83,.53,.53],bloom:[1.06,1.55,.72,-.12],gate:[-1.18,1.91,.57,.01],reverse:[1.12,-1.74,2.68,-.05]};
const eyeHeight=1.62,camera={},held=new Set(),batches=[];
let ready=false,shader,shadow,depthMap,sz,active='entry',last=0;
const vs=`#version 300 es
in vec3 position,normal;
uniform vec3 eye,forward,right,up;
uniform vec2 unit;
out vec3 p,n;
void main(){
 p=position;n=normal;vec3 v=p-eye;float z=dot(v,forward);
 gl_Position=vec4(dot(v,right)*unit.x,dot(v,up)*unit.y,z*1.002-.048,z);
}`;
const shadowVS=`#version 300 es
in vec3 position;
void main(){vec3 a=position;gl_Position=vec4((a.z-a.x*.48+1.8)/10.5,(a.y+a.x*.59-1.6)/4.5,a.x/8.,1.);}`;
const shadowFS=`#version 300 es
precision highp float;
out vec4 color;void main(){color=vec4(1.);}`;
const fs=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 p,n;
uniform sampler2DShadow shade;
uniform vec3 eye,base;
uniform bool flower;
uniform float opacity,metal,rough,texel;
uniform int mode;
out vec4 color;
float hash(vec2 v){vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 v){vec2 i=floor(v),t=fract(v);t=t*t*(3.-2.*t);return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}
float sunlight(){
 vec2 uv=vec2((p.z-p.x*.48+1.8)/21.,(p.y+p.x*.59-1.6)/9.)+.5;
 float strength=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
 strength+=texture(shade,vec3(uv+vec2(i,j)*texel*3.8,.5+p.x/16.-.0018));
 return strength/9.;
}
float line(float x){return 1.-smoothstep(.0,.003+fwidth(x),abs(fract(x+.5)-.5));}
uniform sampler2D lightAtlas;
uniform float fiber;
float bell(float v){return exp(-v*v);}
float stripes(float u){
 float wav=.032*noise(vec2(u*4.,2.));
 float v=fract(u*.75+wav);
 return .17+.83*smoothstep(.045,.115,abs(v-.5))*(.39+.61*smoothstep(.11,.27,v));
}
vec3 stone(vec3 view){
 vec2 U=p.xz/vec2(9.,18.)+.5;
 float lod=log2(float(textureSize(lightAtlas,0).x)/1536.);
 vec3 fine=textureLod(lightAtlas,U,lod+1.48).rgb;
 vec3 mid=textureLod(lightAtlas,U,lod+2.89).rgb;
 vec3 wide=textureLod(lightAtlas,U,lod+4.16).rgb;
 vec3 far=textureLod(lightAtlas,U,lod+5.7).rgb;
 float bx=abs(p.x);
 float patina=noise(p.xz*1.35)+.4*noise(p.xz*8.)+.21*noise(p.xz*45.)+.18*noise(p.xz*230.);
 float grout=max(line(p.x*.73),line((p.z+.96)*.73));
 vec3 albedo=vec3(.518,.473,.406)*(.87+.157*patina-.098*grout);
 float dx=p.x+4.3;
 float w=p.z-.39*dx;
 float cut=noise(vec2(dx*.65,w*5.))*.39+noise(vec2(dx*1.13,w*9.))*.35+.26*noise(vec2(dx*1.87,w*20.1));
 float shaft=(.28+.72*stripes(w))*(.08+.92*smoothstep(.29,.65,cut));
 float s=.21*fine.r+.46*mid.r+.28*wide.r+.05*far.r;
 float direct=(1.-s)*(.08+.92*shaft)*(1.-smoothstep(5.64,6.8,dx));
 float ambient=.45+.085*cos(p.z*2.32)+.08*noise(p.xz*.94)+.085*bell((p.x+3.8)*.95);
 float contact=(1.-.40*fine.b-.29*wide.b-.31*far.b);
 contact*=1.-.37*exp(-abs(bx-.963)*9.-abs(p.z)*16.);
 contact*=1.-.42*exp(-abs(p.z)*7.2)*smoothstep(1.,1.62,bx);
 contact*=1.-.30*exp(-abs(bx-4.22)*7.)-.19*exp(-abs(p.z-5.3)*6.);
 contact*=1.-.37*exp(-abs(p.z+2.08)*8.)*smoothstep(1.33,1.75,bx)*smoothstep(-3.68,-3.,-bx);
 contact*=1.-.27*exp(-distance(vec2(bx,abs(p.z+3.12)),vec2(1.02,.39))*8.);
 float cocoon=clamp(.57*fine.g+.24*mid.g+.13*wide.g+.11*far.g,0.,1.);
 float under=bell((p.x+1.65)*1.2)*bell((p.z-.868)*2.1);
 float sun=direct*1.21+.05*shaft+.74*under;
 vec3 light=vec3(1.,1.,1.02)*ambient*(1.-.13*cocoon-.05*under)+vec3(1.145,1.022,.884)*sun*(1.-.69*cocoon);
 // Diffuse reflections at glancing angles, aligned to side windows.
 float cosV=max(view.y,.015);
 vec2 ref=p.xz-view.xz*(1.1/cosV);
 float glancing=pow(1.-cosV,3.);
 float edge=smoothstep(2.95,4.75,abs(ref.x));
 light+=.14*edge*(.32+.68*stripes(ref.y*.9))+.17*glancing;
 light*=mix(vec3(1.),vec3(.76,.89,.82),.86*bell((ref.x-2.55)*.95)*bell(ref.y*.98));
 return albedo*light*contact;
}
vec4 finishPixel(vec3 rgb,float alpha){
 rgb+=.012*(hash(gl_FragCoord.xy)-.5);
 rgb=mix(rgb,vec3(.86,.89,.77),min(.28,.005*length(eye-p)));
 rgb=rgb*(1.+.085*rgb)/(.92+.41*rgb);
 rgb*=vec3(1.02,1.,.984);rgb=rgb*1.10-.024;
 return vec4(pow(max(rgb,vec3(0)),vec3(1./2.2)),alpha);
}
void main(){
 if(flower&&((eye.z>-.03&&p.z<-.029)||(eye.z<-.03&&p.z>-.029)))discard;
 vec3 N=normalize(n),V=normalize(eye-p),L=normalize(vec3(-1,.59,-.48));if(dot(N,V)<0.)N=-N;
 vec3 H=normalize(V+L);
 if(mode==4&&fiber>.1){
   vec3 rgb;

   float back=pow(1.-abs(dot(N,V)),2.);
   float gleam=.5+.5*cos(p.x*2.65+p.y*3.+p.z*4.9+.45*V.x);
   float ribbon=.5+.5*sin(p.x*4.2+p.y*3.55+p.z*1.5);
   float nearKnot=exp(-distance(p,vec3(-2.06,2.34,.87))*4.);
   float sheen=.12+.39*gleam+.19*back+.32*max(0.,dot(N,L))+.82*pow(max(0.,dot(N,H)),6.);
   float key=fiber>1.5?.57+.32*ribbon+.74*bell((p.x-.52)*1.67)+.33*nearKnot:.60+.39*ribbon+.71*bell((p.x+2.27)*4.3)+.25*nearKnot;
   rgb=(.52+sheen)*key*mix(base,vec3(1.,.833,.63),.36)+vec3(1.,.865,.71)*(.12+.12*nearKnot);
   rgb+=vec3(.82,.66,.44)*pow(gleam,5.)*.31;
   rgb=rgb*(fiber>1.5?.688:.674)/(1.+.12*rgb);
   rgb+=vec3(1.,.77,.49)*.18*pow(max(0.,dot(N,H)),8.);
   float shift=bell((p.x+1.24)*2.15)*bell((p.y-2.59)*8.)+.4*bell((p.x-.56)*2.6);
   float winding=bell((p.y+.26-.88*(p.x+2.)-1.17)*8.)*smoothstep(.81,1.25,p.z);
   float bounce=fiber>1.5? .29*shift+.085 : .45*winding+.12*bell((p.y-.7)*4.)+.021;
   rgb+=vec3(1.,.797,.55)*bounce;
   color=finishPixel(rgb,1.);return;
 }

 if(mode==1){color=finishPixel(stone(V),1.);return;}
 vec2 uv=abs(N.y)>.75?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);
 float s=(mode==3||mode==2||mode==5||mode<0||metal>.5)?sunlight():1.;float alpha=opacity;
 float height=p.y+.59*(p.x+4.29), windowZ=p.z-.48*(p.x+4.29);
 vec2 q=vec2(windowZ,height);
 float leaves=noise(q*1.37)*.51+.33*noise(q*5.)+.16*noise(q*13.);
 float ray=(s*.85+.15)*stripes(windowZ)*(1.-smoothstep(3.21,3.76,height))*(.08+.92*smoothstep(.31,.69,leaves));
 float lit=max(0.,dot(N,L));
 float wall=min(1.,abs(abs(p.x)-4.28));
 float ao=1.-.26*exp(-max(0.,p.y)*5.)*(1.-abs(N.y))-.18*exp(-wall*3.)-.17*exp(-abs(3.56-p.y)*4.);
 float sky=.525+.17*N.y+.14*max(0.,-N.x)+.22*exp(-wall*1.5);
 vec3 a=base;float spec=pow(max(dot(H,N),0.),mix(140.,8.,rough));
 float silk=0.;
 if(mode==2){a*=.90+.13*noise(uv*vec2(2.,55.))+.033*sin(uv.y*235.+3.*noise(uv*4.));sky+=.13+.16*bell((p.z-1.5)*2.);}
 if(mode==5){a*=.90+.11*noise(uv*32.)+.07*noise(uv*210.);sky+=.19+.35*dot(N,normalize(vec3(-1.,.82,.36)));lit=.18+.82*lit;
  a*=.95+.055*sin(uv.x*510.+uv.y*46.+3.*noise(uv*41.));}
 if(mode==7){sky+=.52;lit=.07+abs(dot(N,L))*.27;sky+=.3*sin(p.y*3.+p.z*.7);}
 if(mode<0){a*=.84+.18*noise(uv*vec2(8.,.8))+.08*noise(uv*vec2(122.,2.));}
 sky+=.053*cos(p.z*2.+.46*p.x);
 vec3 rgb=a*(sky*ao+vec3(1.16,.98,.80)*lit*ray*1.81);
 rgb+=vec3(1.,.88,.65)*(spec*(.11+metal*.55)*(.32+ray));
 if(metal>.5){vec3 refl=reflect(-V,N);rgb=a*(.22+.75*abs(refl.y)+1.82*pow(max(0.,-refl.x),6.)+.40*ray)+vec3(1.,.85,.54)*spec*.89;}

 if(mode==8)rgb=vec3(1.22,1.13,1.02);
 if(mode==6){
  float vista=noise(p.zy*1.6)+.23*noise(p.zy*6.);
  rgb=mix(vec3(.94,1.,.63),vec3(2.38,2.27,2.14),smoothstep(-.18,1.42,vista+.24*p.y));
  if(abs(p.z)>8.65)rgb=vec3(.57,.53,.44)*(.47+.46*noise(p.xy*vec2(1.6,.4)));
 }
 if(mode==3){
   float u=uv.x+.007*sin(p.y*1.68+uv.x*2.5);
   float wav=.42*sin(u*18.+1.3*noise(uv*2.3))+.58*sin(u*7.25+.36*sin(p.y*1.6));
   float threads=noise(vec2(u*103.,uv.y*.76))+.67*noise(vec2(uv.x*412.,uv.y*2.));
   float edge=pow(1.-abs(dot(N,V)),2.3);
   float panel=step(.59,opacity);
   float pleat=sin(u*31.+.8*sin(u*12.+p.y*.24)+noise(vec2(u*6.,p.y*.25))*2.);
   float edgeFold=pow(.5+.5*pleat,4.);
   float band=.70+.23*wav+.17*threads+.15*noise(vec2(u*35.,.22*uv.y))+.14*pleat;
   float cloud=smoothstep(.33,.69,leaves);
   float streaks=bell((p.y+.58*p.x-.80)*4.)+.96*bell((p.y+.58*p.x-1.16)*7.);
   float window=abs(N.x);
   float wash=(.14+.86*cloud)*(.12+.88*stripes(windowZ))*(.41+.59*s);
   float glimmer=(.044+.14*streaks+.142*wash)*(.51+.49*max(0.,wav));
   vec3 dye=mix(base,vec3(.204,.26,.192),.16);
   float edgeAO=1.-.28*exp(-p.y*4.)-.19*exp(-max(0.,3.58-p.y)*4.);
   rgb=dye*band*(.77+.39*window+.10*wav+.33*wash)*edgeAO;
   rgb+=vec3(1.,.96,.8)*(glimmer+.15*ray+.045*streaks)*edgeAO;
   rgb+=vec3(1.,.92,.76)*(.06*bell((u+.74)*3.)+.043*pow(max(0.,dot(N,H)),3.));
   float atHem=exp(-p.y*36.);
   float selvedge=pow(.5+.5*sin(uv.x*22.3+.21*sin(p.y*2.4)),11.);
   float corrugation=(1.-.65*panel);
   rgb*=1.-.22*atHem-.26*edgeFold*corrugation-.10*selvedge;
   float dazzle=bell((p.y+.73*p.x-3.42)*6.7)+.48*bell((p.y+.73*p.x-3.17)*12.);
   float radiance=bell((p.x-1.79)*2.38)*(.80+.2*sin(p.x*31.));
   rgb+=vec3(.47,.424,.34)*radiance*(dazzle+.077)*panel;
   rgb*=1.-.11*panel-.065*window;
   alpha=clamp(opacity+.107*wav+.106*(threads-.8)+.18*edge-.11*wash+.060*panel+.12*atHem+corrugation*(.21*edgeFold-.143*pleat+.22*selvedge),.095,.85);
 }
 if(mode<0&&base.r>.59){
  float beam=bell((p.y+.62*p.x-.09)*5.)+.71*bell((p.y+.62*p.x-.46)*9.);
  rgb*=.80+.036*noise(p.xy*vec2(38.,.5));
  rgb+=vec3(1.,.87,.68)*(.37*beam*(.28+.76*leaves)+.02);
 }
 color=finishPixel(rgb,alpha);
}
`;
// Fixed in world space. R is the light through the garden, G is the
// secondary skylight blocked by the cocoon. B contains nearby contacts.
const floorVS=`#version 300 es
in vec3 position;
uniform vec2 slope;
out float h;
void main(){
 h=position.y;
 gl_Position=vec4((position.xz+slope*h)/vec2(4.5,9.),0.,1.);
}`;
const floorFS=`#version 300 es
precision highp float;
in float h;

out vec4 col;
void main(){
 if(h<.001||h>3.53)discard;
 col=vec4(1.,1.,1.-smoothstep(.0,.55,h),1.);
}`;
let floorMap,finish,litFrame,lastW=0,lastH=0;
function surfaceTex(w,h){
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 for(const c of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,c,gl.CLAMP_TO_EDGE);
 return t;
}
function windowLight(){
 const pr=makeProgram(floorVS,floorFS);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 const w=Math.min(sz/2,1536);gl.activeTexture(gl.TEXTURE1);
 floorMap=surfaceTex(w,2*w);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,floorMap,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('floor light');
 gl.viewport(0,0,w,2*w);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.useProgram(pr);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);
 for(let c=0;c<3;c++){
   gl.colorMask(c===0,c===1,c===2,false);
   gl.uniform2fv(gl.getUniformLocation(pr,'slope'),[[1.86,.72],[.302,.024],[.095,.038]][c]);
   for(const b of batches){
    if(c===1&&!b.group.startsWith('02'))continue;
    if(c!==1&&(b.alpha<1||b.mode===6||b.mode===8||b.mode===1||b.group.startsWith('03')))continue;
    if(c===2&&b.mode===7)continue;
    gl.bindVertexArray(b.vao);gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_INT,0);
   }
 }
 gl.colorMask(true,true,true,true);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteProgram(pr);
 gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);
 finish=makeProgram(finalVS,finalFS);
}
const finalVS=`#version 300 es
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const finalFS=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D scene;
out vec4 col;
vec3 luminous(vec3 x){return max(x-vec3(.72,.71,.68),vec3(0));}
void main(){
 vec2 px=1./vec2(textureSize(scene,0));
 float level=max(.0,log2(1./(px.x*800.)));
 vec3 src=textureLod(scene,uv,0.).rgb;
 vec3 local=textureLod(scene,uv,1.2).rgb;
 vec3 haze=vec3(0.);
 for(int i=0;i<4;i++){
  vec2 a=vec2(i%2==0?-.42:.42,i<2?-.42:.42);
  haze+=luminous(textureLod(scene,uv+a*px*exp2(level+2.35),2.35+level).rgb)*.205;
  haze+=luminous(textureLod(scene,uv+a*px*exp2(level+4.),4.+level).rgb)*.17;
 }
 float high=smoothstep(.46,.84,dot(local,vec3(.27,.58,.15)));
 vec3 rgb=mix(src,local,.055+.145*high);
 rgb+=haze*vec3(.52,.474,.39)*(1.-rgb*.65);
 rgb=mix(rgb,local,.05);
 rgb=mix(vec3(.46,.425,.38),rgb,1.045);
 rgb*=1.-.127*dot(uv-.5,uv-.5);
 col=vec4(rgb,1.);
}`;
function softLens(w,h){
 gl.activeTexture(gl.TEXTURE2);
 if(w!==lastW||h!==lastH){
   if(litFrame)gl.deleteTexture(litFrame);
   litFrame=surfaceTex(w,h);lastW=w;lastH=h;
 }
 gl.bindTexture(gl.TEXTURE_2D,litFrame);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.disable(gl.DEPTH_TEST);gl.useProgram(finish);gl.uniform1i(gl.getUniformLocation(finish,'scene'),2);
 gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.activeTexture(gl.TEXTURE0);gl.enable(gl.DEPTH_TEST);
}
function makeProgram(v,f){
 const pr=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
  let sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(pr,sh);
 }
 gl.bindAttribLocation(pr,0,'position');gl.bindAttribLocation(pr,1,'normal');gl.linkProgram(pr);
 if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));return pr;
}
function load(bytes){
 const len=new DataView(bytes).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)));
 function buffer(i,slot){
  let a=doc.accessors[i],b=doc.bufferViews[a.bufferView],key=slot<0?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
  gl.bindBuffer(key,gl.createBuffer());gl.bufferData(key,new Uint8Array(bytes,len+28+b.byteOffset,b.byteLength),gl.STATIC_DRAW);
  if(slot>=0){gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,3,gl.FLOAT,false,0,0);}
  return a;
 }
 for(const mesh of doc.meshes)for(const item of mesh.primitives){
  const m=doc.materials[item.material],v=m.pbrMetallicRoughness;
  let vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const a=buffer(item.attributes.POSITION,0);buffer(item.attributes.NORMAL,1);
  const count=buffer(item.indices,-1).count;
  let mode=['','lime','ash elm walnut bark','screen mist veil gauze','flax pearl silk lustre','ivory moon cream sage leaf','backdrop','bamboo grove reed glint','sky'].findIndex(x=>x.split(' ').includes(m.name));
  batches.push({vao,count,v,mode,name:m.name,group:mesh.name,alpha:v.baseColorFactor[3]});
 }
 gl.bindVertexArray(null);
}
function shadows(){
 sz=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),matchMedia("(pointer:coarse)").matches?2048:4096);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 depthMap=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depthMap);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,sz,sz,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depthMap,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('shadow map');
 gl.useProgram(shadow);gl.viewport(0,0,sz,sz);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 for(const b of batches)if(b.alpha===1&&b.mode!==6&&b.mode!==8){gl.bindVertexArray(b.vao);gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_INT,0);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function render(){
 if(!ready||canvas.hidden)return;
 const width=Math.min(2048,Math.round(canvas.clientWidth*Math.max(1.12,Math.min(2,devicePixelRatio))));
 const height=Math.round(width*9/16);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 gl.viewport(0,0,width,height);gl.useProgram(shader);gl.clearColor(.93,.93,.86,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const u=name=>gl.getUniformLocation(shader,name);
 gl.uniform2f(u('unit'),1.76*9/16,1.76);gl.uniform1f(u('texel'),1/sz);gl.uniform1i(u('shade'),0);gl.uniform1i(u('lightAtlas'),1);
 gl.uniform3fv(u('eye'),[camera.x,eyeHeight,camera.z]);
 for(const [name,value] of Object.entries(basis()))gl.uniform3fv(u(name),value);
 // Embroidered gauze drawn after the distant translucent curtains, opaque geometry kept in the depth buffer.
 const draws=batches.slice().sort((a,b)=>{
  if(a.alpha===1||b.alpha===1)return b.alpha-a.alpha;
  return Number(a.name==='screen')-Number(b.name==='screen');
 });
 for(let pass of [0,1]){
  if(pass){gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
  for(const b of draws){
   if((b.alpha<1)!==!!pass)continue;
   gl.bindVertexArray(b.vao);gl.uniform3fv(u('base'),b.v.baseColorFactor.slice(0,3));gl.uniform1f(u('opacity'),b.alpha);
   gl.uniform1f(u('metal'),b.v.metallicFactor);gl.uniform1f(u('rough'),b.v.roughnessFactor);gl.uniform1i(u('mode'),b.mode);gl.uniform1i(u('flower'),b.group.startsWith('04')&&b.mode!==3&&b.name!=='bronze'?1:0);gl.uniform1f(u('fiber'),b.group.startsWith('02')?1:b.group.startsWith('03')?2:0);
   gl.drawElements(gl.TRIANGLES,b.count,gl.UNSIGNED_INT,0);
  }
 }
 gl.depthMask(true);gl.disable(gl.BLEND);softLens(width,height);
}
function basis(){
 const {yaw,pitch}=camera, cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
 return { forward:[sy*cp,sp,-cy*cp],right:[cy,0,sy],up:[-sy*sp,cp,cy*sp] };
}
function canStand(x,z){
 if(Math.abs(x)>3.50||z>4.65||z< -2.28)return false;
 if(Math.abs(z)<.32&&Math.abs(x)>.80)return false;
 if(Math.hypot(x+2,z-.82)<.84)return false;
 if(x>1.24&&Math.abs(z)<.48)return false;
 if(z< -2.18&&z> -4.03&&x> -1.51&&x<2.27)return false;
 if(Math.abs(z+2.08)<.24&&Math.abs(x)> .92&&Math.abs(x)<3.22)return false;

 return true;
}
const split=$('#split'), compare=$('#compare');
function setCut(cut){
 cut=Math.round(Math.max(0,Math.min(100,cut)));
 split.style.setProperty('--cut',cut+'%');split.setAttribute('aria-valuenow',cut);
}
function showBefore(on){
 split.hidden=!on;
 compare.textContent=on?'返回漫遊':'同機位對比';
 compare.setAttribute('aria-pressed',String(on));
 $('#pad').style.visibility=(on||canvas.hidden)?'hidden':'';
}
function slide(e){
 const r=split.getBoundingClientRect();
 setCut((e.clientX-r.left)/r.width*100);
}
split.onpointerdown=e=>{split.setPointerCapture(e.pointerId);slide(e)};
split.onpointermove=e=>{if(split.hasPointerCapture(e.pointerId))slide(e)};
split.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
  e.stopPropagation();e.preventDefault();
  setCut(e.key==='Home'?0:e.key==='End'?100:Number(split.getAttribute('aria-valuenow'))+(e.key==='ArrowRight'?4:-4));
 }else if(e.key==='Escape'){showBefore(false);canvas.focus()}
};
compare.onclick=()=>{
 if(!split.hidden){showBefore(false);canvas.focus();return;}
 setCut(50);showBefore(true);select(checkpoints[active]?active:'entry');split.focus({preventScroll:true});
};
function select(key){
 if(!ready&&key!=='ref')return;
 if(key==='ref')showBefore(false);
 active=key;held.clear();canvas.hidden=key==='ref';$('#photo').hidden=!canvas.hidden;$('#pad').style.visibility=canvas.hidden?'hidden':'';
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view||'ref')===key)));
 if(checkpoints[key])[camera.x,camera.z,camera.yaw,camera.pitch]=checkpoints[key];
 if(!split.hidden){
   $('#before').src=window.beforeImages?.[key]||'before/'+key+'.jpg';
   $('#pad').style.visibility='hidden';
 }
 render();
}
const keys={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 if(/^[1-6]$/.test(e.key))return select(Object.keys(checkpoints)[+e.key-1]);
 let key=keys[e.key]||e.key.toLowerCase();
 if(['w','a','s','d'].includes(key)&&!canvas.hidden&&split.hidden){held.add(key);e.preventDefault();}
});
addEventListener('keyup',e=>held.delete(keys[e.key]||e.key.toLowerCase()));addEventListener('blur',()=>held.clear());
for(let button of document.querySelectorAll('[data-key]')){
 button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);held.add(button.dataset.key)};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>held.delete(button.dataset.key));
}
let pointer;
canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.focus()};
canvas.onpointermove=e=>{
 if(!pointer)return;
 camera.yaw-=(e.clientX-pointer[0])*3/canvas.clientWidth;
 camera.pitch=Math.max(-1.2,Math.min(1.22,camera.pitch+(e.clientY-pointer[1])*2/canvas.clientWidth));
 pointer=[e.clientX,e.clientY];render();
};
canvas.onpointercancel=canvas.onpointerup=()=>pointer=null;
function step(dt){
 let sx=+held.has('d')-+held.has('a'),sz=+held.has('w')-+held.has('s');
 if(!sx&&!sz)return;
 let r=camera.yaw,speed=1.28*Math.min(.08,dt)/Math.hypot(sx,sz);
 let x=camera.x+speed*(sx*Math.cos(r)+sz*Math.sin(r)),z=camera.z+speed*(sx*Math.sin(r)-sz*Math.cos(r));
 if(canStand(x,camera.z))camera.x=x;if(canStand(camera.x,z))camera.z=z;
}
function tick(t){if(held.size){step((t-last)/1000);render()}last=t;requestAnimationFrame(tick)}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>select(b.dataset.view||'ref');
const figure=$('figure');
$('#full').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen();
 if(figure.requestFullscreen){try{await figure.requestFullscreen();return;}catch{}}
 figure.classList.add('wide');
};
$('#exit').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();figure.classList.remove('wide')};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;compare.disabled=true;select('ref');$('#status').textContent='圖形記憶體不足，請重新載入。'});
new ResizeObserver(render).observe(canvas.parentNode);
async function init(){
 if(!gl)throw Error('WebGL2');
 let bytes;
 if(window.inlineGLB){
  const raw=atob(window.inlineGLB),data=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
  bytes=data.buffer;delete window.inlineGLB;
 }else bytes=await (await fetch('R07A.glb')).arrayBuffer();
 shader=makeProgram(vs,fs);shadow=makeProgram(shadowVS,shadowFS);load(bytes);shadows();windowLight();ready=true;compare.disabled=false;
 select('entry');$('#status').textContent='';canvas.dataset.ready='1';requestAnimationFrame(tick);
}
init().catch(e=>{console.error(e);$('#status').textContent='無法載入三維模型，請使用支援 WebGL 2 的瀏覽器。';select('ref')});
