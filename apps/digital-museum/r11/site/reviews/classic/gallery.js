'use strict';

// The reference camera is calibrated to the signed R06 front elevation.
// Dimensions below are scene units selected for the visual comparison.
const canvas = document.querySelector('#view');
const approval = document.querySelector('#approved');
const notice = document.querySelector('#notice');
const W = 1672, H = 941, aspect = W/H, eyeHeight=1.62, k=1.76;
const checkpoints = {
 match:{x:0,z:0,yaw:0,pitch:0},
 entry:{x:.03,z:2.90,yaw:-.14,pitch:-.17},
 side:{x:1.15,z:1.72,yaw:-1.03,pitch:-.265},
 back:{x:-.10,z:-1.94,yaw:-2.77,pitch:-.235}
};
const screen = {x:-1.0,z:.47,w:1.48,h:1.48*367/646,base:.68};
const camera={...checkpoints.entry};
const held=new Set();
let ready=false, selected='entry', animation=null;

const rearStatus=document.querySelector('#rear-status');
const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});
if(!gl){
 notice.textContent='此瀏覽器無法開啟 WebGL。可切換到簽收原圖。';
}
const vertex=`
 attribute vec3 aPos;
 attribute vec2 aUv;
 attribute vec3 aNormal;
 uniform vec3 eye, right, up, forward;
 uniform vec2 unit;
 varying vec3 point, normal;
 varying vec2 artUv;
 void main(){
  point=aPos;artUv=aUv;normal=aNormal;
  vec3 d=aPos-eye;
  float z=dot(d,forward);
  gl_Position=vec4(dot(d,right)*unit.x,dot(d,up)*unit.y,z*1.001-.052,z);
 }
`;
const fragment=`
 #extension GL_OES_standard_derivatives : enable
 precision highp float;
 varying vec3 point, normal;
 varying vec2 artUv;
 uniform sampler2D plates, original, stitchMask, gardenShade;
 uniform vec3 fallback, eye;
 uniform float kind;
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float bell(float x){return exp(-x*x);}
 float grain(vec2 p){
  float detail=noise(p);
  return mix(detail,.5,smoothstep(.23,1.05,length(fwidth(p))));
 }
 float pattern(vec2 p,float f){
  float amplitude=1.-smoothstep(.19,.81,length(fwidth(p*f)));
  return .5+.25*(sin(p.x*f)+sin(p.y*f))*amplitude;
 }
 float sunRays(vec3 p){
  float dx=p.x+3.72;
  float z=p.z-.37*dx;
  float stripes=abs(fract((z+.125)*.806)-.5);
  float trans=.32+.68*smoothstep(.020,.09,stripes);
  float sill=smoothstep(.0,.14,p.y+.54*dx)*(1.-smoothstep(3.05,3.37,p.y+.54*dx));
  float foliage=noise(vec2(z*3.3,p.y*.6+dx*.79))*.59+noise(vec2(z*11.1,p.y+dx))* .41;
  return trans*sill*(.31+.69*smoothstep(.18,.77,foliage));
 }
 float boxShadow(vec2 p,vec2 bounds, float spread){
  return exp(-dot(max(abs(p)-bounds,0.)/spread,max(abs(p)-bounds,0.)/spread));
 }
 vec3 wallTop(vec3 rgb){
  return max(vec3(0),rgb);
 }
 void main(){
  vec3 N=normalize(normal),V=normalize(eye-point),L=normalize(vec3(-1.,.73,.42));
  if(dot(N,V)<0.)N=-N;
  vec3 H=normalize(V+L);
  float daylight=sunRays(point);
  float lambert=.71+.32*max(0.,dot(N,L))+.12*max(0.,N.y);
  vec3 rgb=fallback;
  float opacity=1.;
  if(kind==1.){
    // Exact planar UVs for the existing signed main wall. The room does not use this plate.
    gl_FragColor=vec4(texture2D(plates,artUv).rgb,1.);return;
  }
  if(kind==3.){
   // Match the crop window of the archived front photograph. Finite-difference normals
   // respond to existing stitch edges, so the weave never introduces new scales.
   vec2 px=vec2(1./1280.,1./960.);
   vec2 source=vec2(299./1280.,1.-525./960.)+artUv*vec2(646./1280.,367./960.);
   vec3 img=texture2D(original,source).rgb;
   vec2 cover=vec2(23./684.,1.-382./400.)+artUv*vec2(646./684.,367./400.);
   float embroidery=smoothstep(.08,.9,texture2D(stitchMask,cover).r);
   vec2 uvPx=vec2(cover.x*684.,(1.-cover.y)*400.);
   float plant=step(158.,uvPx.x)*step(uvPx.x,608.)*step(226.,uvPx.y)*step(uvPx.y,382.);
   float yellowGreen=smoothstep(.069,.110,img.g-img.b)*smoothstep(.25,.39,img.g)*(1.-smoothstep(.058,.106,img.r-img.g));
   embroidery=max(embroidery,plant*yellowGreen);
   vec3 luma=vec3(.299,.587,.114);
   float gx=dot(texture2D(original,source+vec2(px.x,0.)).rgb-texture2D(original,source-vec2(px.x,0.)).rgb,luma);
   float gy=dot(texture2D(original,source+vec2(0.,px.y)).rgb-texture2D(original,source-vec2(0.,px.y)).rgb,luma);
   vec3 stitchNormal=normalize(N-vec3(gx*1.42,gy*1.37,0.));
   float stitchLight=dot(stitchNormal,L)-dot(N,L);
   float gold=smoothstep(.085,.32,img.g-img.b)*smoothstep(.40,.76,img.r);
   float shine=pow(max(0.,dot(stitchNormal,H)),11.)*.105*gold;
   vec3 thread=img*(1.+(.22+.14*gold)*stitchLight)+shine*vec3(1.,.83,.55);
   float woven=pattern(point.xy,1150.);
   float irregular=grain(point.xy*vec2(142.,88.));
   float rim=pow(1.-abs(dot(V,N)),3.);
   vec3 silk=vec3(.814,.816,.725)*(.93+.055*woven+.045*irregular)+vec3(.096,.083,.051)*daylight;
   rgb=mix(silk,thread,embroidery);
   opacity=mix(.185+.055*woven+.06*rim,.995,embroidery);
  }else if(kind==4.){
   vec2 p=point.xz;
   vec2 shadowUv=(p-vec2(-3.76,-7.8))/vec2(7.52,12.8);
   float bamboo=texture2D(gardenShade,shadowUv).r;
   float window=abs(fract((p.y-.37*(p.x+3.72)+.125)*.806)-.5);
   float mottling=.59+.41*noise(p*1.15);
   float sun=daylight*(1.-.84*bamboo)*(.42+.58*smoothstep(.035,.15,window));
   vec2 tile=vec2(p.x/1.21,p.y/1.38);
   vec2 joints=abs(fract(tile+.5)-.5);
   float seams=1.-smoothstep(.0007,.0028+.52*length(fwidth(tile)),min(joints.x,joints.y));
   float stones=noise(floor(tile))*.059+noise(p*1.83)*.063+grain(p*21.)*.047+grain(p*190.)*.019;
   rgb*=.898+stones-.056*seams;
   rgb*=vec3(.681,.655,.609)+vec3(.46,.401,.300)*sun+.11*mottling+.09*pow(1.-max(0.,V.y),3.);
   float spread=.19*boxShadow(p-vec2(-.78,.413),vec2(.54,.055),.18);
   for(int ix=0;ix<2;ix++){
    float x=ix==0? -1.795:-.205;
    vec2 foot=p-vec2(x,.47);
    rgb*=1.-.26*boxShadow(foot,vec2(.059,.280),.033)
           -.16*boxShadow(foot-vec2(.102,-.041),vec2(.056,.27),.115);
   }
   rgb*=1.-spread-.17*boxShadow(p-vec2(0.,-4.31),vec2(2.09,.03),.10)
       -.12*boxShadow(p-vec2(1.31,-2.62),vec2(1.05,.15),.20);
   rgb*=1.-.116*bell((abs(p.x)-3.72)*8.5);
  }else if(kind==5. || kind==8. || kind==12. || kind==13.){
   vec2 wood=kind==12.?vec2(point.x+point.z,point.y):vec2(point.z+point.y,point.x);
   if(kind==5.)wood=vec2(point.z,point.x);
   float pore=grain(wood*vec2(205.,10.3));
   float ring=sin(wood.x*94.+noise(wood*vec2(10.,1.3))*4.2);
   ring*=1.-smoothstep(.15,.95,length(fwidth(wood*93.)));
   float slow=noise(wood*vec2(23.,1.1));
   rgb*=lambert*(.902+.116*slow+.066*pore+.026*ring);
   rgb+=vec3(.14,.10,.061)*pow(max(0.,dot(N,H)),12.);
   rgb*=1.-.10*bell(point.y*8.5);
  }else if(kind==9.){
   vec3 R=reflect(-V,N);
   float reflection=.68+.30*abs(R.y)+.14*max(0.,-R.x);
   float brush=grain(vec2((point.x+point.y)*531.,point.z*13.));
   float sheen=pow(max(0.,dot(N,H)),28.);
   rgb=fallback*(reflection+.12*daylight)*(.968+.064*brush)+vec3(.46,.342,.178)*sheen;
  }else if(kind==11.){
   float vein=noise(point.xz*vec2(20.,27.))*.075;
   float mineral=grain(vec2(point.x+point.z,point.y+point.z)*260.);
   rgb*=lambert*(.90+vein+mineral*.115)*(1.-.22*bell(point.y*56.));
   rgb+=.11*pow(max(0.,dot(N,H)),19.);
  }else if(kind==10.){
   vec2 p=vec2(abs(N.x)>.7?point.z:point.x,point.y);
   float folds=.5+.5*sin(p.x*28.7+.38*sin(p.x*5.+p.y*.37));
   float warp=grain(vec2(p.x*152.,p.y*4.2));
   float weft=pattern(p,768.);
   float rib=pow(folds,6.);
   float lit=.92+.085*daylight+.105*folds;
   rgb*=lit*(.87+.10*warp+.06*weft-.09*rib);
   rgb+=daylight*vec3(.151,.12,.078);
   rgb*=1.-.14*bell(point.y*7.8)-.09*bell((point.y-3.28)*8.);
   float outer=step(.7,abs(N.x));
   float bay=noise(vec2(floor((point.z+7.8)/1.24),8.));
   float stroke=bell((point.y+.49*(point.z+2.1)-2.2)*4.4)+.81*bell((point.y+.47*(point.z+2.1)-1.8)*5.8);
   float refraction=clamp(.41*daylight+.20*stroke,0.,.56);
   rgb*=1.-outer*(.17+.19*bay);
   rgb+=vec3(.28,.234,.184)*refraction*outer;
   opacity=clamp(.34+.28*rib+.12*warp+.10*pow(1.-abs(dot(V,N)),2.)-.113*daylight+outer*(.044+.22*bay),.24,.86);
  }else if(kind==6.){
   rgb*=.88+.12*lambert+.18*grain(point.zy*10.);
   rgb=mix(rgb,vec3(.80,.817,.65),.14*daylight);
  }else if(kind==7.){
   float haze=noise(point.zy*.75)+.38*noise(point.zy*2.97)+.14*noise(point.zy*9.);
   rgb=mix(vec3(.75,.77,.60),vec3(.992,.972,.864),smoothstep(.04,1.04,haze+.22*point.y));
  }else if(kind==14.){
   rgb*=.89+.08*noise(point.xz*2.2)+.05*pattern(point.xz,177.);
  }else if(kind==15.){
   rgb*=.94+.059*grain(point.xy*7.);
   rgb+=.095*daylight;
  }else{
   rgb*=.88+.16*daylight+.055*grain(point.xy*56.);
  }
  float distanceFog=min(.095,.006*length(eye-point));
  rgb=mix(rgb,vec3(.805,.826,.744),distanceFog);
  gl_FragColor=vec4(wallTop(rgb),opacity);
 }
`;

function multiply(a,k){return a.map(x=>x*k)}
function projected(x,y,depth){
 return [(2*x/W-1)*depth*aspect/k, eyeHeight+(1-2*y/H)*depth/k, -depth];
}

function surfaces(){
 const collection=[];
 const leafCasters=[];
 function face(kind,fallback,points,uvs=[[0,1],[1,1],[1,0],[0,0]],batch=null){
  const [a,b,c]=points;
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const magnitude=Math.hypot(...cross);
  if(magnitude<1e-9)return;
  const n=cross.map(x=>x/magnitude);
  const vertices=[0,1,2,0,2,3].flatMap(i=>[...points[i],...uvs[i],...n]);
  if(batch){batch.vertices.push(...vertices);return;}
  collection.push({kind,fallback,vertices});
 }
 // Rounded edges remain inside the previous frame envelope.
 function block(kind,color,x,y,z,w,h,d,bevel=0){
  const batch={kind,fallback:color,vertices:[]};
  collection.push(batch);
  const center=[x,y,z],half=[w,h,d].map(v=>v/2);
  const r=Math.min(bevel,...half)*.99;
  const point=(axis,sign,j,k,a,b)=>center.map((v,i)=>v+(i===axis?sign*half[i]:i===j?a:b));
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const j=(axis+1)%3,k=(axis+2)%3;
    const u=half[j]-r,v=half[k]-r;
    face(kind,color,[[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>point(axis,sign,j,k,a,b)),undefined,batch);
  }
  if(!r)return;
  for(let axis=0;axis<3;axis++)for(const su of [-1,1])for(const sv of [-1,1]){
   const j=(axis+1)%3,k=(axis+2)%3;
   const edge=(t,q)=>{
    const p=center.slice();p[axis]+=t*(half[axis]-r);
    p[j]+=su*(half[j]-r+Math.cos(q)*r);p[k]+=sv*(half[k]-r+Math.sin(q)*r);
    return p;
   };
   for(let i=0;i<3;i++){
    const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    face(kind,color,[edge(-1,a),edge(1,a),edge(1,b),edge(-1,b)],undefined,batch);
   }
  }
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
   const corners=[[1,0,0],[0,1,0],[0,0,1],[1,0,0]].map(v=>center.map((p,i)=>p+[sx,sy,sz][i]*(half[i]-r+v[i]*r)));
   face(kind,color,corners,undefined,batch);
  }
 }
 const roomX=3.72, ceiling=3.28;
 const stone=[.790,.748,.668], timber=[.65,.548,.416], oak=[.771,.675,.513];
 const curtain=[.62,.687,.592], mint=[.59,.675,.574], lime=[.813,.797,.707];
 const brass=[.699,.552,.331], paleStone=[.806,.786,.722];
 face(4,stone,[[-roomX,0,-7.8],[roomX,0,-7.8],[roomX,0,4.94],[-roomX,0,4.94]]);
 face(15,[.724,.764,.665],[[-roomX,ceiling,-7.8],[roomX,ceiling,-7.8],[roomX,0,-7.8],[-roomX,0,-7.8]]);
 face(14,[.947,.924,.859],[[-roomX,ceiling,4],[roomX,ceiling,4],[roomX,ceiling,-7.8],[-roomX,ceiling,-7.8]]);
 for(let z=-7.75;z<4.;z+=.145){
  if([-6.27,-3.22,.52,3.08].some(center=>Math.abs(center-z)<.37))continue;
  block(5,timber,0,3.226,z,7.44,.107,.074);
 }
 for(const x of [-.98,0,.98]){
  block(9,[.437,.361,.264],x,3.168,-3.66,.067,.025,.047,.005);
  block(14,[1.,.923,.752],x,3.153,-3.66,.04,.005,.023,.002);
 }
 for(const x of [-roomX,roomX]){
  const side=Math.sign(x);
  const backdrop=side*5.98;
  face(7,[1,1,1],[[backdrop,5.1,6.7],[backdrop,5.1,-10],[backdrop,-.12,-10],[backdrop,-.12,6.7]]);
  block(15,[.649,.69,.556],side*4.93,-.104,-2.,2.44,.2,15.7);
  block(8,oak,x,3.233,-1.9,.096,.09,11.80);
  block(9,brass,side*3.701,.015,-1.9,.02,.028,11.80);
  for(let z=-7.8;z<4.;z+=1.24){
   const end=Math.min(4,z+1.24);
   block(8,z>2.9?lime:[.702,.650,.547],side*3.728,1.61,z,.085,3.23,z>2.9?.151:.055);
   for(let i=0;i<8;i++){
    const a=z+.032+i*(end-z-.064)/8,b=z+.032+(i+1)*(end-z-.064)/8;
    const xx=t=>side*(3.683+.027*Math.cos((t-z)*Math.PI*5.1));
    face(10,Math.round((z+7.8)/1.24)%3===1?mint:curtain,[[xx(a),3.21,a],[xx(b),3.21,b],[xx(b),.027,b],[xx(a),.027,a]]);
   }
  }
 }
 let seed=249546;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
 const range=(a,b)=>a+(b-a)*rand();
 const leafColors=[[.43,.51,.300],[.55,.61,.342],[.67,.70,.443],[.52,.581,.356],[.697,.704,.455]];
 const leaves=leafColors.map(fallback=>({kind:6,fallback,vertices:[]}));
 collection.push(...leaves);
 for(const side of [-1,1])for(let i=0;i<40;i++){
  const x=side*range(3.83,5.73),z=range(-9.6,5.5),h=range(2.35,4.93);
  const tiltZ=range(-.74,.74),tiltX=range(-.32,.36);
  const stem=t=>[x+tiltX*t,h*t,z+tiltZ*t];
  function segment(a,b,r,batch){
   const p=[a,b,[b[0],b[1],b[2]+r],[a[0],a[1],a[2]+r]];
   face(6,batch.fallback,p,undefined,batch);
   if(side<0)leafCasters.push(p);
  }
  const stemBatch=leaves[i%3];
  segment(stem(0),stem(1),range(.020,.052),stemBatch);
  for(let j=0;j<7;j++){
   const a=stem(range(.11,.94)),sideZ=rand()<.5?-1:1;
   const b=[a[0]+range(-.17,.28),a[1]+range(.11,.51),a[2]+sideZ*range(.25,.86)];
   segment(a,b,.0055,stemBatch);
   for(let m=0;m<6;m++){
    const t=range(.24,1.18);
    const a1=a.map((v,i)=>v+(b[i]-v)*t);
    const v=[range(-.11,.13),range(-.24,.20),sideZ*range(.052,.264)];
    const l=range(.015,.036), off=range(-.025,.029);
    const b1=a1.map((p,i)=>p+v[i]*.41+[off,l,0][i]);
    const c1=a1.map((p,i)=>p+v[i]);
    const d1=a1.map((p,i)=>p+v[i]*.47+[-off,-l,0][i]);
    const batch=leaves[Math.floor(rand()*leaves.length)];
    const middle=a1.map((p,i)=>(b1[i]+d1[i])*.5+[.014,.006,0][i]);
    const heel=a1.map((p,i)=>(p+b1[i])*.5);
    const polygon=[a1,b1,c1,d1];
    face(6,batch.fallback,[a1,heel,b1,middle],undefined,batch);
    face(6,batch.fallback,[a1,middle,d1,a1],undefined,batch);
    face(6,batch.fallback,[middle,b1,c1,d1],undefined,batch);
    if(side<0)leafCasters.push(polygon);
   }
  }
 }
 const wallDepth=eyeHeight*k/(2*783/H-1);
 const mainCorners=[[439,188],[1232,188],[1232,783],[439,783]];
 const [a,b,c,d]=mainCorners.map(([x,y])=>projected(x,y,wallDepth));
 block(15,[.269,.334,.253],0,(a[1]+d[1])/2,-wallDepth-.053,b[0]-a[0],a[1]-d[1],.101);
 face(1,[.15,.23,.17],[a,b,c,d],mainCorners.map(([x,y])=>[x/W,1-y/H]));
 block(9,brass,0,.008,-wallDepth+.009,b[0]-a[0],.013,.021);
 // The original R06 bench in front of the main wall, with true sides and legs.
 block(13,[.598,.417,.267],1.456,.316,-2.74,1.93,.035,.317,.011);
 block(13,[.456,.325,.238],1.457,.277,-2.74,1.64,.047,.228,.005);
 for(const x of [.69,2.21])for(const z of [-2.848,-2.632])
  block(13,[.499,.346,.215],x,.143,z,.047,.285,.043,.003);

 const {x,z,w,h,base}=screen,top=base+h,postTop=top+.082;
 for(const side of [-1,1]){
  const support=x+side*(w/2+.055);
  block(11,paleStone,support,.039,z,.138,.066,.62,.009);
  block(11,multiply(paleStone,.80),support,.009,z,.115,.018,.573,.003);
  block(12,oak,support,(postTop+.07)/2,z,.064,postTop-.07,.075,.0043);
  block(9,brass,x+side*(w/2+.006),(base+top)/2,z,.028,h+.05,.050,.0021);
  block(8,[.842,.778,.655],x+side*(w/2-.010),(base+top)/2,z,.016,h-.025,.029,.0014);
 }
 for(const y of [base,top]){
  block(9,brass,x,y,z,w+.045,.031,.05,.0023);
  block(8,[.842,.778,.655],x,y+(y===base?.016:-.016),z,w-.006,.011,.032,.0011);
 }
 face(3,[0,0,0],[[x-w/2,top,z],[x+w/2,top,z],[x+w/2,base,z],[x-w/2,base,z]]);

 block(15,lime,-2.37,1.65,4,2.7,3.30,.14);
 block(15,lime,2.37,1.65,4,2.7,3.30,.14);
 block(15,lime,0,2.91,4,2.15,.78,.16);
 block(15,[.735,.783,.691],0,1.65,4.83,7.4,3.32,.12);
 for(const side of [-1,1]){
  block(8,oak,side*1.075,1.35,3.87,.071,2.70,.13);
  for(let i=0;i<5;i++){
   const q=side*(1.34+i*.43),t=3.82-i*.14;
   face(10,curtain,[[q-.16,3.12,t],[q+.32,3.12,t],[q+.32,.06,t],[q-.16,.06,t]]);
  }
 }
 return {collection:collection.filter(b=>b.vertices.length),leafCasters};
}

function projectedGarden(casters){
 const plane=document.createElement('canvas');plane.width=512;plane.height=896;
 const ctx=plane.getContext('2d');
 ctx.fillStyle='black';ctx.fillRect(0,0,plane.width,plane.height);
 const shadows=new Path2D();
 function project([x,y,z]){
   return [(x+y/.54+3.76)*plane.width/7.52,(1-(z+y*.37/.54+7.8)/12.8)*plane.height];
 }
 for(const polygon of casters){
  if(polygon[0][1]>.08&&polygon[0][1]<4.3){
   polygon.map(project).forEach(([x,y],i)=>i===0?shadows.moveTo(x,y):shadows.lineTo(x,y));
   shadows.closePath();
  }
 }
 ctx.fillStyle='white';ctx.filter='blur(3.3px)';ctx.fill(shadows,'evenodd');
 ctx.filter='blur(1.45px)';ctx.fillStyle='rgba(255,255,255,.26)';ctx.fill(shadows);
 return plane;
}

function canStand(x,z){
 if(x<-2.8||x>2.67||z<-2.85||z>3.20)return false;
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
 let img=url;
 if(typeof url==='string'){
  img=new Image();img.src=url;await img.decode();
 }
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
 const derivatives=gl.getExtension('OES_standard_derivatives');
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,derivatives?source:source.replace('#extension GL_OES_standard_derivatives : enable','').replaceAll('length(fwidth(p))','.5').replaceAll('length(fwidth(tile))','.003').replaceAll('length(fwidth(p*f))','.5').replaceAll('length(fwidth(wood*93.))','.5'));gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 attributes=Object.fromEntries(['aPos','aUv','aNormal'].map(n=>[n,gl.getAttribLocation(program,n)]));
 uniforms=Object.fromEntries(['eye','right','up','forward','unit','plates','original','stitchMask','gardenShade','kind','fallback'].map(n=>[n,gl.getUniformLocation(program,n)]));
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 await upload('../../assets/r06-approved.jpg',0,'plates');
 await upload('../../assets/haoyunlai-front.jpg',2,'original');
 await upload('../../assets/stitch-mask.png',3,'stitchMask');
 const {collection,leafCasters}=surfaces();
 await upload(projectedGarden(leafCasters),1,'gardenShade');
 batches=collection.map(({kind,fallback,vertices})=>{
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  return {kind,fallback,buffer,count:vertices.length/8,center:vertices.filter((_,i)=>i%8<3).reduce((a,v,i)=>(a[i%3]+=v*8/vertices.length,a),[0,0,0])};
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
 const axes=basis(),{forward}=axes;
 for(const [name,value] of Object.entries(axes))gl.uniform3fv(uniforms[name],value);
 for(const pass of [false,true]){
  gl.depthMask(!pass);
  if(pass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
  const depth=({center:[x,y,z]})=>forward[0]*(x-camera.x)+forward[1]*(y-eyeHeight)+forward[2]*(z-camera.z);
  const list=pass?batches.filter(b=>b.kind===3||b.kind===10).sort((a,b)=>depth(b)-depth(a)):batches;
  for(const batch of list){
   if(!pass&&(batch.kind===3||batch.kind===10))continue;
  gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffer);
  gl.enableVertexAttribArray(attributes.aPos);gl.vertexAttribPointer(attributes.aPos,3,gl.FLOAT,false,32,0);
  gl.enableVertexAttribArray(attributes.aUv);gl.vertexAttribPointer(attributes.aUv,2,gl.FLOAT,false,32,12);
  gl.enableVertexAttribArray(attributes.aNormal);gl.vertexAttribPointer(attributes.aNormal,3,gl.FLOAT,false,32,20);
  gl.uniform1f(uniforms.kind,batch.kind);
  gl.uniform3fv(uniforms.fallback,batch.fallback);
  gl.drawArrays(gl.TRIANGLES,0,batch.count);
  }
 }
 gl.disable(gl.BLEND);
 gl.depthMask(true);
 rearStatus.hidden=camera.z>=screen.z || !screenVisible();
}
function screenVisible(){
 const {forward}=basis();
 return forward[0]*(screen.x-camera.x)+forward[2]*(screen.z-camera.z)>.28;
}

function select(key){
 if(animation)cancelAnimationFrame(animation);
 animation=null;
 held.clear();
 selected=key;canvas.hidden=key==='approved';approval.hidden=key!=='approved';
 document.querySelectorAll('[data-view]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===key)));
 if(checkpoints[key])Object.assign(camera,checkpoints[key]);
 if(key==='approved')rearStatus.hidden=true;else render();
}
document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>select(el.dataset.view));

const dialog=document.querySelector('#art');
const imageGroups={
 good:{title:'好運來',html:'<img src="../../assets/haoyunlai-front.jpg" alt="好運來全件原照"><details><summary>查看斜側局部原照</summary><img loading="lazy" src="../../assets/haoyunlai-detail.webp" alt="好運來斜側細節"></details><p>背面完整原照待核。漫遊所見背面為正面原照的模擬透視。</p>'},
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
select('entry');
start().then(tick).catch(err=>{console.error(err);notice.textContent='三維畫面載入失敗。可切換到簽收原圖。'});

