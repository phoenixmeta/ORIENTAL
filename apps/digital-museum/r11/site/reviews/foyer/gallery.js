'use strict';

// The reference camera is calibrated to the signed R06 front elevation.
// Dimensions below are scene units selected for the visual comparison.
const canvas = document.querySelector('#view');
const approval = document.querySelector('#approved');
const notice = document.querySelector('#notice');
const W = 1672, H = 941, aspect = W/H, eyeHeight=1.62, k=1.76;
const checkpoints = {
 match:{x:0,z:0,yaw:0,pitch:0},
 foyer:{x:0,z:10,yaw:0,pitch:0},
 craft:{x:0,z:5.05,yaw:0,pitch:-.04},
 passage:{x:1.7,z:3.00,yaw:-.45,pitch:-.10},
 entry:{x:.03,z:2.90,yaw:-.14,pitch:-.17},
 side:{x:.57,z:1.27,yaw:-.97,pitch:-.22},
 back:{x:-.10,z:-1.94,yaw:-2.77,pitch:-.235}
};
const screen = {x:-1.0,z:.47,w:1.48,h:1.48*367/646,base:.68};
const camera={...checkpoints.foyer};
const held=new Set();
let ready=false, selected='entry', animation=null;

const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
if(!gl){
 notice.textContent='此瀏覽器無法開啟 WebGL。可切換到簽收原圖。';
}
const vertex=`
 attribute vec3 aPos;
 attribute vec2 aUv;
 uniform vec3 eye, right, up, forward;
 uniform vec2 unit;
 varying vec3 point;
 varying vec2 artUv;
 void main(){
  point=aPos;artUv=aUv;
  vec3 d=aPos-eye;
  float z=dot(d,forward);
  gl_Position=vec4(dot(d,right)*unit.x,dot(d,up)*unit.y,z*1.001-.052,z);
 }
`;
const fragment=`
 precision highp float;
 varying vec3 point;
 varying vec2 artUv;
 uniform sampler2D plates, silhouette, original, stitchMask, foyerPlate;
 uniform vec3 fallback, eye;
 uniform float kind;
 uniform vec2 unit;
 float inRect(vec2 p,vec2 a,vec2 b){return step(a.x,p.x)*step(a.y,p.y)*step(p.x,b.x)*step(p.y,b.y);}
 float weave(vec2 p){
  return .92+.035*sin(p.x*191.)+.024*sin(p.y*200.)+.012*sin(p.x*707.+p.y*11.);
 }
 void shadeScene(){
  if(kind==11.){
   float depth=10.-point.z;
   vec2 p=.5+.5*vec2(point.x*unit.x,(point.y-1.62)*unit.y)/max(depth,.02);
   vec3 neutral=vec3(.75,.73,.65)*(.96+.025*sin(point.x*4.+point.z*2.));
   float valid=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.)*step(.1,depth);
   gl_FragColor=vec4(mix(neutral,texture2D(foyerPlate,clamp(p,0.,1.)).rgb,valid),1.);
   return;
  }
  if(kind==3.){
   // One textile is visible through both sides of the same continuous mesh.
   // This UV window maps the original full photograph without altering its pixels.
   vec2 source=vec2((299.+646.*artUv.x)/1280., 1.-(525.-367.*artUv.y)/960.);
   vec4 originalPixel=texture2D(original,source);
   vec2 coverage=vec2((299.+646.*artUv.x-276.)/684., 1.-(525.-367.*artUv.y-143.)/400.);
   float embroidery=smoothstep(.08,.9, texture2D(stitchMask,coverage).r);
   // Backlighting reveals the pale green source stitches while leaving glass reflections out.
   vec2 uvPx=vec2(coverage.x*684.,(1.-coverage.y)*400.);
   float plantArea=inRect(uvPx,vec2(158.,226.),vec2(608.,382.));
   vec3 rgb=originalPixel.rgb;
   float yellowGreen=smoothstep(.069,.110,rgb.g-rgb.b) *
     smoothstep(.25,.39,rgb.g) * (1.-smoothstep(.058,.106,rgb.r-rgb.g));
   embroidery=max(embroidery,plantArea*yellowGreen);
   vec3 silk=vec3(.79,.79,.67)*weave(artUv);
   gl_FragColor=vec4(mix(silk,originalPixel.rgb,embroidery),mix(.28,.998,embroidery));
   return;
  }
  if(kind>=8.){
   float grain=.968+.022*sin(point.x*286.+point.z*19.)+.010*sin(point.x*72.+point.y*8.+sin(point.z*12.));
   float warm=.93+.07*cos(point.y*2.+point.z*.7);
   vec3 pigment=fallback*grain*warm;
   if(kind==9.) pigment=mix(fallback*.89,fallback*1.14,.5+.5*sin(point.y*53.+point.x*27.));
   if(kind==10.){
    float silk=.94+.06*sin(artUv.x*520.);
    gl_FragColor=vec4(fallback*silk,.52);return;
   }
   gl_FragColor=vec4(pigment,1.);return;
  }
  float z=-point.z;
  vec2 p=.5+(.5*vec2(point.x*unit.x,(point.y-1.62)*unit.y))/max(z,.02);
  bool bounds=z>.02&&all(greaterThanEqual(p,vec2(0.)))&&all(lessThanEqual(p,vec2(1.)));
  vec3 photo=texture2D(plates,p).rgb;
  float backWall=inRect(p,vec2(439./1672.,1.-783./941.),vec2(1232./1672.,1.-188./941.));
  float bench=texture2D(silhouette,p).r;
  float extraBench=bench;
  if(abs(eye.x)+abs(eye.z)>.08){
   for(int j=-2;j<=2;j++){
    for(int i=-2;i<=2;i++){
     extraBench=max(extraBench,texture2D(silhouette,p+vec2(float(i)/670.,float(j)/470.)).r);
    }
   }
  }
  if(kind==2.){
   if(!bounds||bench<.5)discard;
   gl_FragColor=vec4(photo,1.);return;
  }
  bool shell=(kind==0.||kind>3.5);
  float shadow=smoothstep(.20,.80,.5+.5*cos(point.x*5.4+point.z*2.1));
  vec3 color=fallback*weave(vec2(point.x+point.z,point.y+point.z))*(.91+.09*shadow);
  if(bounds && (kind==1. || (shell&&backWall<.5&&extraBench<.5))){
   color=photo;
  } else if(kind>3.5){
   // Continue the visible material at the edges of the reviewed camera cone.
   vec2 m=clamp(p,vec2(.002),vec2(.998));
   if(kind==4.){
    m=vec2(clamp(.48+.50*(point.x/(2.65+abs(point.x))),.12,.87),
           .020+.018*(.5+.5*sin(point.z*1.1+point.x*.39)));
   }else if(kind==5.){
    m=vec2(clamp(.50+point.x*.123,.10,.90),.965+.026*sin(point.z*.85));
   }else{
    float margin=.02+.040*(.5+.5*sin(point.z*2.4));
    m=vec2(kind==6.?margin:1.-margin,clamp(.35+point.y*.15,.32,.84));
   }
   vec3 continuation=texture2D(plates,m).rgb;
   float soft=.76;
   if(kind==4. && bounds && extraBench>.5){
    continuation=texture2D(plates,vec2(m.x,.120)).rgb;
    soft=.83;
   }
   color=mix(color,continuation,soft);
  }
  if(kind==4.){
   vec2 offset=vec2((point.x+1.0)/.89,(point.z-.47)/.19);
   vec2 leftFoot=vec2((point.x+1.80)/.13,(point.z-.47)/.29);
   vec2 rightFoot=vec2((point.x+.20)/.13,(point.z-.47)/.29);
   float feet=exp(-dot(leftFoot,leftFoot))+exp(-dot(rightFoot,rightFoot));
   color*=1.-.20*exp(-dot(offset,offset))-.19*feet;
  }
  gl_FragColor=vec4(color,1.);

 }
 void main(){
  shadeScene();
  float weight=smoothstep(3.4,8.2,eye.z);
  if(weight>0. && kind!=11. && point.z<5.85){
   vec2 p=.5+.5*vec2(point.x*unit.x,(point.y-1.62)*unit.y)/max(10.-point.z,.02);
   float inImage=step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,texture2D(foyerPlate,clamp(p,0.,1.)).rgb,weight*inImage);
  }
 }

`;

function multiply(a,k){return a.map(x=>x*k)}
function projected(x,y,depth){
 return [(2*x/W-1)*depth*aspect/k, eyeHeight+(1-2*y/H)*depth/k, -depth];
}

function surfaces(){
 const collection=[];
 function quad(kind,fallback,points){
  const uvs=[[0,1],[1,1],[1,0],[0,0]];
  const vertices=[0,1,2,0,2,3].flatMap(i=>[...points[i],...uvs[i]]);
  collection.push({kind, fallback, vertices});
 }
 const stone=[.72,.66,.55], voile=[.62,.68,.57], ash=[.55,.46,.34];
 quad(4,stone,[[-3.72,0,-7.8],[3.72,0,-7.8],[3.72,0,4],[-3.72,0,4]]);
 quad(5,ash,[[-3.72,3.28,4],[3.72,3.28,4],[3.72,3.28,-7.8],[-3.72,3.28,-7.8]]);
 for(const x of [-3.72,3.72])
  quad(x<0?6:7,voile,[[x,3.28,4],[x,3.28,-7.8],[x,0,-7.8],[x,0,4]]);
 quad(0,voile,[[-3.72,3.28,-7.8],[3.72,3.28,-7.8],[3.72,0,-7.8],[-3.72,0,-7.8]]);
 const wallDepth = eyeHeight*k/(2*783/H-1);
 const [a,b,c,d]=[[439,188],[1232,188],[1232,783],[439,783]].map(([x,y])=>projected(x,y,wallDepth));
 quad(1,[.15,.23,.17],[a,b,c,d]);
 // The bench silhouette is independently projected on a foreground surface.
 const bn = 2.72;
 quad(2,ash,[[1049,786],[1566,786],[1566,889],[1049,889]].map(([x,y])=>projected(x,y,bn)));
 const paleWood=[.71,.594,.438], bronze=[.62,.491,.321], runner=[.77,.731,.631], liner=[.80,.756,.645];
 function block(kind,color,x,y,z,w,h,d){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
  quad(kind,color,[[l,t,f],[r,t,f],[r,b,f],[l,b,f]]);
  quad(kind,multiply(color,.90),[[l,t,k],[r,t,k],[r,b,k],[l,b,k]]);
  quad(kind,multiply(color,.76),[[l,t,k],[l,t,f],[l,b,f],[l,b,k]]);
  quad(kind,multiply(color,.89),[[r,t,k],[r,t,f],[r,b,f],[r,b,k]]);
  quad(kind,multiply(color,1.12),[[l,t,k],[r,t,k],[r,t,f],[l,t,f]]);
  quad(kind,multiply(color,.69),[[l,b,k],[r,b,k],[r,b,f],[l,b,f]]);
 }
 const {x,z,w,h,base}=screen, top=base+h, postTop=top+.082;
 for(const side of [-1,1]){
  const support=x+side*(w/2+.055);
  block(8,runner,support,.039,z,.138,.066,.62);
  block(8,multiply(runner,.78),support,.009,z,.115,.018,.573);
  block(8,paleWood,support,(postTop+.07)/2,z,.064,postTop-.07,.075);
  block(9,bronze,x+side*(w/2+.006),(base+top)/2,z,.028,h+.05,.050);
  block(8,liner,x+side*(w/2-.010),(base+top)/2,z,.016,h-.025,.029);
 }
 for(const y of [base,top]){
  block(9,bronze,x,y,z,w+.045,.031,.05);
  block(8,liner,x,y+(y===base?.016:-.016),z,w-.006,.011,.032);
 }
 quad(3,[0,0,0],[[x-w/2,top,z],[x+w/2,top,z],[x+w/2,base,z],[x-w/2,base,z]]);
 for(let i=0;i<24;i++){
  const tz=.44+i*.155;
  block(8,[.64,.557,.417],0,3.245,tz,7.39,.049,.038);
 }
 // Foyer shell. The approved concept image is projected onto the shell surfaces.
 // The central opening connects to the existing gallery entrance.
 quad(11,stone,[[-5.5,0,4.05],[5.5,0,4.05],[5.5,0,14],[-5.5,0,14]]);
 quad(11,ash,[[-5.5,4.4,14],[5.5,4.4,14],[5.5,4.4,4.05],[-5.5,4.4,4.05]]);
 for(const x of [-5.5,5.5])
  quad(11,voile,[[x,4.4,14],[x,4.4,4.05],[x,0,4.05],[x,0,14]]);
 // A continuous passage opens through the moon gate into the craft hall.
 // Its rear partition leaves the right-hand route into the classic gallery clear.
 const fz=5.85, opening=1.45, lintel=2.52;
 quad(11,voile,[[-5.5,4.4,fz],[-opening,4.4,fz],[-opening,0,fz],[-5.5,0,fz]]);
 quad(11,voile,[[opening,4.4,fz],[5.5,4.4,fz],[5.5,0,fz],[opening,0,fz]]);
 quad(11,voile,[[-opening,4.4,fz],[opening,4.4,fz],[opening,lintel,fz],[-opening,lintel,fz]]);
 quad(11,stone,[[-5.5,0,3.35],[5.5,0,3.35],[5.5,0,4.05],[-5.5,0,4.05]]);
 quad(11,ash,[[-5.5,4.4,5.85],[5.5,4.4,5.85],[5.5,4.4,3.35],[-5.5,4.4,3.35]]);
 quad(11,voile,[[-5.5,4.4,3.35],[.95,4.4,3.35],[.95,0,3.35],[-5.5,0,3.35]]);
 quad(11,voile,[[2.5,4.4,3.35],[5.5,4.4,3.35],[5.5,0,3.35],[2.5,0,3.35]]);
 quad(11,voile,[[.95,4.4,3.35],[2.5,4.4,3.35],[2.5,2.65,3.35],[.95,2.65,3.35]]);
 // Foyer entry wall behind the initial viewpoint.
 quad(11,voile,[[-5.5,4.4,14],[5.5,4.4,14],[5.5,0,14],[-5.5,0,14]]);
 return collection;
}

function canStand(x,z){
 if(z>3.20){
  if(z>13.2 || Math.abs(x)>3.4)return false;
  if(Math.abs(z-5.85)<.30 && Math.abs(x)>1.30)return false;
  if(Math.abs(z-3.35)<.20 && (x<1.10 || x>2.35))return false;
  return true;
 }
 if(x<-2.8||x>2.67||z<-2.85)return false;
 const screenHalf=screen.w/2+.10;
 if(Math.abs(z-screen.z)<.44 && Math.abs(x-screen.x)<screenHalf+.15)return false;
 if(x>.54&&x<2.58&&z>-3.10&&z< -2.38)return false;
 return true;
}

function basis(){
 const {yaw,pitch}=camera, cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
 return { forward:[sy*cp,sp,-cy*cp],right:[cy,0,sy],up:[-sy*sp,cp,cy*sp] };
}
function move(){
 let sx=+held.has('d')-+held.has('a'), sz=+held.has('w')-+held.has('s');
 if(!sx&&!sz)return;
 const {forward,right}=basis();
 const speed=.035/Math.hypot(sx,sz);
 const nx=camera.x+(sx*right[0]+sz*forward[0])*speed;
 const nz=camera.z+(sx*right[2]+sz*forward[2])*speed;
 if(canStand(nx,camera.z))camera.x=nx;
 if(canStand(camera.x,nz))camera.z=nz;
}

let program, attributes, uniforms, batches;
async function upload(url,index,name){
 const img=new Image();img.src=url;await img.decode();
 const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(uniforms[name],index);
}
async function start(){
 if(!gl)return;
 program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 attributes=Object.fromEntries(['aPos','aUv'].map(n=>[n,gl.getAttribLocation(program,n)]));
 uniforms=Object.fromEntries(['eye','right','up','forward','unit','plates','silhouette','original','stitchMask','kind','fallback','foyerPlate'].map(n=>[n,gl.getUniformLocation(program,n)]));
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 await upload('../../assets/r06-approved.jpg',0,'plates');
 await upload('../../assets/bench-mask.png',1,'silhouette');
 await upload('../../assets/haoyunlai-front.jpg',2,'original');
 await upload('../../assets/stitch-mask.png',3,'stitchMask');
 await upload('../../assets/foyer-approved.png',4,'foyerPlate');
 batches=surfaces().map(({kind,fallback,vertices})=>{
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  return {kind,fallback,buffer,count:vertices.length/5,depth:vertices[2]};
 });
 gl.enable(gl.DEPTH_TEST);
 gl.clearColor(.88,.87,.82,1);
 gl.uniform2f(uniforms.unit,k/aspect,k);
 ready=true;
 canvas.dataset.ready='true';
 render();
}
function render(){
 if(!ready||canvas.hidden)return;
 const width=Math.min(1672,Math.round(canvas.clientWidth*Math.min(1.5,devicePixelRatio)));
 const height=Math.round(width/aspect);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
 gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3fv(uniforms.eye,[camera.x,eyeHeight,camera.z]);
 for(const [name,value] of Object.entries(basis()))gl.uniform3fv(uniforms[name],value);
 for(const pass of [false,true]){
  gl.depthMask(!pass);
  if(pass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
  const list=pass?batches.filter(b=>b.kind===3||b.kind===10).sort((a,b)=>Math.abs(camera.z-b.depth)-Math.abs(camera.z-a.depth)):batches;
  for(const batch of list){
   if(!pass&&(batch.kind===3||batch.kind===10))continue;
  gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);
  gl.enableVertexAttribArray(attributes.aPos);gl.vertexAttribPointer(attributes.aPos,3,gl.FLOAT,false,20,0);
  gl.enableVertexAttribArray(attributes.aUv);gl.vertexAttribPointer(attributes.aUv,2,gl.FLOAT,false,20,12);
  gl.uniform1f(uniforms.kind,batch.kind);
  gl.uniform3fv(uniforms.fallback,batch.fallback);
  gl.drawArrays(gl.TRIANGLES,0,batch.count);
  }
 }
 gl.disable(gl.BLEND);
 gl.depthMask(true);
}

function select(key){
 if(animation)cancelAnimationFrame(animation);
 animation=null;
 held.clear();
 selected=key;canvas.hidden=key==='approved';approval.hidden=key!=='approved';
 document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===key)));
 if(checkpoints[key])Object.assign(camera,checkpoints[key]);
 if(key!=='approved')render();
}
document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>select(el.dataset.view));

const dialog=document.querySelector('#art');
const imageGroups={
 good:{title:'好運來',html:'<img src="../../assets/haoyunlai-front.jpg" alt="好運來全件原照"><details><summary>查看側面原照</summary><img loading="lazy" src="../../assets/haoyunlai-detail.webp" alt="好運來斜側細節"></details>'},
 qilin:{title:'麟吐玉書',html:'<img src="../../assets/lin-front.jpg" alt="麟吐玉書全幅原照">'}
};
document.querySelectorAll('[data-art]').forEach(el=>el.onclick=()=>{
 held.clear();
 const data=imageGroups[el.dataset.art];
 dialog.querySelector('h2').textContent='《'+data.title+'》';
 dialog.querySelector('.images').innerHTML=data.html;
 dialog.showModal();
});
const keys={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
window.addEventListener('keydown',e=>{
 if(dialog.open||selected==='approved'||e.ctrlKey||e.altKey||e.metaKey)return;
 const key=keys[e.key]||e.key.toLowerCase();
 if(['w','a','s','d'].includes(key)){
  held.add(key);e.preventDefault();
 }
});
window.addEventListener('keyup',e=>held.delete(keys[e.key]||e.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-key]').forEach(button=>{
 button.onpointerdown=e=>{if(canvas.hidden)return;button.setPointerCapture(e.pointerId);held.add(button.dataset.key)};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>held.delete(button.dataset.key));
});
let pointer;
canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.focus()};
canvas.onpointermove=e=>{
 if(!pointer)return;
 camera.yaw-= (e.clientX-pointer[0])*.0035;
 camera.pitch=Math.max(-.28,Math.min(.25,camera.pitch+(e.clientY-pointer[1])*.003));
 pointer=[e.clientX,e.clientY];render();
};
canvas.onpointercancel=canvas.onpointerup=()=>pointer=null;
new ResizeObserver(render).observe(canvas.parentNode);
function tick(){if(held.size){move();render();}requestAnimationFrame(tick)}
select('foyer');
start().then(tick).catch(err=>{console.error(err);notice.textContent='三維畫面載入失敗。可切換到簽收原圖。'});

