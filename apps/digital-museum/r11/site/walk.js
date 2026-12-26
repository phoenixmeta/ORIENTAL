'use strict';

const museumWalk = (() => {
 const layer = $('#walk');
 const roomStarts = [{x:0,z:4,yaw:0},{x:0,z:-8,yaw:0},{x:0,z:-17.55,yaw:-.27}, ...wings.map(wing=>wing.start)];
 const doors = [-4, -16];
 const wingAt=(x,z)=>wings.find(wing=>wing.side*x>6.00 && z>=wing.min && z<=wing.max);
 const roomAt=(x,z)=>wingAt(x,z)?.id ?? (z > doors[0] ? 0 : z > doors[1] ? 1 : 2);
 const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
 // The original photo's outer bounds are 1034 × 923 pixels.
 // Height is a preview scene unit. The width must always follow the photo ratio.
 const screen = {x:-1.62, z:-20.95, h:1.48*367/646*1.25, base:.85, aspect:646/367, buffer:.27};
 const screenWidth = screen.h * screen.aspect;
 const point = {
  logo: [-5.63, 2, .36], gold: [-5.74, 2.18, -10],
  colour: [5.74, 2.18, -10], relief: [5.74, 2.18, -13.6],
  screen: [screen.x, screen.base+screen.h*.53, screen.z], art: [0, 1.69, -28.58]
 };
 const materials = {
  wall:[exhibitionColor.celadon,1], dark:[exhibitionColor.plaster,1], floor:[exhibitionColor.limestone,2],
  wood:[exhibitionColor.ash,3], walnut:[[.49,.37,.24],3], brass:[exhibitionColor.gilt,4],
  trim:[[.76,.66,.49],3], stone:[[.83,.78,.68],2], ceiling:[exhibitionColor.plaster,1],
  mat:[[.51,.32,.19],1], light:[[1,.94,.78],5], silk:[[.91,.79,.53],6],
  sheer:[exhibitionColor.silk,9], emerald:[exhibitionColor.emerald,1],
  mountainNear:[[.50,.62,.57],10], mountainMid:[[.59,.70,.68],10], mountainFar:[[.71,.79,.79],10],
  skyDay:[[.88,.925,.91],10], leafDay:[[.43,.53,.31],10], bambooDay:[[.52,.57,.40],10],
  celadonSheer:[[.50,.65,.57],9], ivorySheer:[[.866,.881,.795],9], glass:[[.69,.83,.76],11], warmFloor:[[.83,.74,.61],2],
  logo:[[1,1,1],7], screen:[[1,1,1],8], art:[[1,1,1],7]
 };

 const vertex = `#version 300 es

  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  in vec3 aPos;
  in vec3 aNormal;
  in vec2 aUV;
  uniform vec3 uEye;
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uForward;
  uniform vec2 uScale;
  out vec3 vPos;
  out vec3 vNormal;
  out vec2 vUV;
  void main() {
   vec3 delta = aPos-uEye;
   float depth = dot(delta,uForward);
   vPos=aPos; vNormal=aNormal; vUV=aUV;
   gl_Position=vec4(dot(delta,uRight)*uScale.x,dot(delta,uUp)*uScale.y,1.002*depth-.121,depth);
  }
 `;
 const fragment = `#version 300 es

  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  in vec3 vPos;
  in vec3 vNormal;
  in vec2 vUV;
  uniform sampler2D uImage;
  uniform vec3 uTint;
  uniform vec3 uEye;
  uniform float uKind;
  uniform float uTime;
  out vec4 walkColor;
  float hash(vec2 p) {return fract(sin(dot(mod(p,64.),vec2(127.1,311.7)))*43758.5);}
  float noise(vec2 p) {
   vec2 f=fract(p); vec2 i=floor(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float lamp(vec3 pos, vec3 n) {
   vec3 ray=pos-vPos;
   return max(0., dot(normalize(ray),n)) / (1.+.39*dot(ray,ray));
  }
  float ellipse(vec2 coord, vec2 widths) {
   vec2 v=coord/widths; return exp(-dot(v,v)*2.2);
  }
  void main() {
   vec3 n=normalize(vNormal);
   vec3 p=vPos;
   vec3 fog=vec3(.83,.85,.77);
   float depth=distance(uEye,p);
   float falloff=1.-exp(-depth*.031);
   if(uKind==11.){walkColor=vec4(uTint,.095+.10*pow(1.-abs(dot(n,normalize(uEye-p))),3.));return;}
   if(uKind==10.){
    float d=max(0.,abs(p.x)-15.55);
    float haze=min(.38,d*.025);
    float variation=.96+.07*noise(p.zy*1.2)+.04*noise(p.zy*5.1);
    walkColor=vec4(mix(uTint*variation,vec3(.91,.94,.88),haze),1.);return;
   }
   if(uKind==9.){
    vec2 uv=vec2(p.x+p.z,p.y);
    float wind=sin(uv.x*21.3+.21*sin(uv.y*2.));
    float warp=noise(uv*vec2(123.,1.4));
    float woven=.89+.10*warp+.044*wind+.034*noise(uv*87.);
    float gleam=.092+.11*smoothstep(.3,.78,noise(vec2((p.z+p.x*.46)*2.86,p.y*2.85)));
    walkColor=vec4(uTint*woven+vec3(.94,.88,.74)*gleam,.43+.12*wind+.08*warp);return;
   }
   if(uKind>7.5){
    // View the original face from the entrance, with no invented reverse.
    // The same source plane is visible from the reverse; full reverse photography is pending.
    vec4 photo=texture(uImage,vUV);
    if(photo.a<.5)discard;
    walkColor=vec4(photo.rgb,1.);
    return;
   }
   if(uKind>6.5){
    vec3 rgb=texture(uImage,vUV).rgb;
    walkColor=vec4(mix(rgb,fog,falloff*.50),1.);return;
   }
   vec2 axis=vec2(abs(n.z)>.5?p.x:p.z,p.y);
   float grain=noise(axis*12.);
   float base=.96+grain*.071+noise(axis*.9)*.09;
   float lit=.40+.12*n.y;
   lit+=lamp(vec3(-1.,3.9,1.),n)*1.7;
   lit+=lamp(vec3(2.,4.,-9.6),n)*1.4;
   lit+=lamp(vec3(-2.,4.,-12.),n)*1.57;
   lit+=lamp(vec3(0.,4.25,-24.),n)*2.1;
   lit+=lamp(vec3(0.,4.3,-27.),n)*1.9;
   if(abs(p.z+28.97)<.50 && n.z>.5){
    float spotlight=ellipse(vec2(p.x,p.y-2.52),vec2(2.88,3.96));
    lit+=spotlight*.45;
    lit+=ellipse(vec2(p.x,p.y-3.36),vec2(1.52,2.9))*.26;
   }
   if(abs(p.x)>5.7 && abs(n.x)>.5)lit+=ellipse(vec2(mod(p.z+16.,4.)-2.,p.y-3.2),vec2(2.45,2.9))*.41;
   vec3 rgb=uTint*base*lit;
   if(uKind>1.5 && uKind<2.5){
    vec2 v=p.xz;
    float m=noise(v*1.7)*2.+noise(v*8.)*.40;
    float vein=pow(max(0.,1.-abs(sin(v.x*3.+v.y*2.+m*3.))),14.);
    vec2 tiles=abs(fract((v+vec2(mod(floor(v.y/1.45),2.)*.72,0.))/1.45)-.5);
    float grout=smoothstep(.49,.499,max(tiles.x,tiles.y));
    rgb=rgb*(.93+.34*noise(v*.78)) + vec3(.095,.113,.085)*vein*.43;
    if(n.y>.2){
     rgb*=1.-grout*.48;
     float reflected=pow(max(0.,1.-abs(sin((abs(p.x)-5.66)*1.4))),7.);
     rgb+=vec3(.18,.122,.055)*reflected*ellipse(vec2(0.,p.z+10.),vec2(1.,12.))*.44;
     rgb+=vec3(.21,.151,.08)*ellipse(vec2(p.x,p.z+25.2),vec2(1.65,4.))*.50;
     rgb+=vec3(.27,.18,.07)*ellipse(vec2(abs(p.x)-4.31,p.z+27.4),vec2(.18,3.4))*.28;
     rgb+=vec3(.19,.15,.08)*ellipse(vec2(p.x-2.3,p.z+1.75),vec2(1.4,2.75))*.26;
    }
   }
   if(uKind>2.5 && uKind<3.5){
    float grainLine=sin(axis.x*81.+sin(axis.y*3.)+noise(axis*2.)*7.);
    rgb*=.86+.067*grainLine+.18*noise(axis*vec2(20.,1.6));
   }
   if(uKind>3.5 && uKind<4.5){
    vec3 eye=normalize(uEye-p);
    float rim=pow(1.-abs(dot(eye,n)),2.);
    rgb=uTint*(.42+lit*.36+rim*.30+abs(dot(n,vec3(.68,.54,.48)))*.22);
    rgb+=vec3(.23,.18,.10)*noise(axis*95.)*.17;
   }
   if(uKind>4.5 && uKind<5.5)rgb=uTint*.92;
   if(uKind>5.5){
    float filament=.64+.36*cos(vUV.y*151.+vUV.x*1.8);
    rgb=uTint*filament*(.74+.30*sin(vUV.x*11.+vUV.y*5.+uTime*.28));
   }
   // Warm window light on stone and fluted timber, anchored to the same world coordinates as the halls.
   float isWing=step(5.89,abs(p.x));
   vec2 lightUv=vec2(p.z-abs(p.x)*.46,p.y+abs(p.x)*.61);
   float shaft=.32+.68*smoothstep(.072,.196,abs(fract(lightUv.x*.61)-.5));
   float leaves=noise(lightUv*2.1)*.58+noise(lightUv*6.7)*.28+noise(lightUv*19.3)*.14;
   float sun=shaft*smoothstep(.21,.71,leaves);
   float ambient=uKind<1.5&&n.y<-.5?.92:.77;
   rgb=mix(rgb,uTint*ambient,.76);
   rgb+=vec3(.27,.221,.151)*sun*mix(.77,1.15,isWing);
   if(n.y>.45&&uKind==2.)rgb*=1.-.13*exp(-abs(abs(p.x)-15.25)*2.5);
   if(n.y<-.55&&uKind==3.)rgb*=.95+.054*noise(p.xz*9.1);
   if(uKind>1.5 && uKind<2.5 && n.y>.2){
    float contact=ellipse(vec2(p.x-(${screen.x}),p.z-(${screen.z})),vec2(${screenWidth.toFixed(3)},.43));
    rgb*=1.-contact*${localMedia ? '.25' : '.00'};
   }
   walkColor=vec4(mix(rgb,fog,falloff*.18),1.);
  }
 `;

 function model() {
  const batches = {};
  function quad(mat, corners, normal, uv = [[0,0],[1,0],[1,1],[0,1]]) {
   const batch = batches[mat] ||= [];
   for (const i of [0,1,2,0,2,3]) batch.push(...corners[i],...normal,...uv[i]);
  }
  function box(mat,x,y,z,w,h,d) {
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2;
   quad(mat,[[l,b,f],[r,b,f],[r,t,f],[l,t,f]],[0,0,1]);
   quad(mat,[[r,b,k],[l,b,k],[l,t,k],[r,t,k]],[0,0,-1]);
   quad(mat,[[l,b,k],[l,b,f],[l,t,f],[l,t,k]],[-1,0,0]);
   quad(mat,[[r,b,f],[r,b,k],[r,t,k],[r,t,f]],[1,0,0]);
   quad(mat,[[l,t,f],[r,t,f],[r,t,k],[l,t,k]],[0,1,0]);
   quad(mat,[[l,b,k],[r,b,k],[r,b,f],[l,b,f]],[0,-1,0]);
  }
  function cyl(mat,x,y,z,radius,height,steps=32) {
   const bottom=y-height/2, top=y+height/2;
   for(let i=0;i<steps;i++){
    const a=i/steps*Math.PI*2,b=(i+1)/steps*Math.PI*2;
    const u=[Math.cos(a),Math.sin(a)],v=[Math.cos(b),Math.sin(b)];
    const p=(vec,yy)=>[x+vec[0]*radius,yy,z+vec[1]*radius];
    quad(mat,[p(u,bottom),p(v,bottom),p(v,top),p(u,top)],[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);
    quad(mat,[p(u,top),p(v,top),[x,top,z],[x,top,z]],[0,1,0]);
   }
  }
  // Local panel coordinates point right when viewed from the room.
  function panel(mat,x,y,z,w,h,side=0,crop=[0,0,1,1]){
   const xy=(u,v)=>side===0?[x+u,y+v,z]:[x,y+v,z+side*u];
   const [l,b,r,t]=crop;
   quad(mat,[xy(-w/2,-h/2),xy(w/2,-h/2),xy(w/2,h/2),xy(-w/2,h/2)],
    side===0?[0,0,1]:[-side,0,0],[[l,b],[r,b],[r,t],[l,t]]);
  }
  function frame(mat,x,y,z,w,h,side=0,crop){
   function block(material,xx,yy,depth,width,height,thickness) {
    if(!side)box(material,x+xx,y+yy,z+depth,width,height,thickness);
    else box(material,x-side*depth,y+yy,z+side*xx,thickness,height,width);
   }
   block('wood',0,0,0,w+.51,h+.51,.25);
   block('walnut',0,0,.117,w+.41,h+.41,.06);
   block('brass',0,0,.159,w+.33,h+.33,.04);
   block('wood',0,0,.183,w+.282,h+.282,.02);
   block('trim',0,0,.188,w+.112,h+.112,.026);
   block('mat',0,0,.213,w+.076,h+.076,.013);
   panel(mat,x-side*.225,y,z+(side?0:.225),w,h,side,crop);
  }

  box('floor',0,-.09,-10,12,.18,12);
  box('ceiling',0,4.68,-10,12,.22,12);
  for(const side of [-1,1]){
   const wing=wings.find(w=>w.side===side&&w.id!==5);
   const start=wing.gate-1.35,end=wing.gate+1.35;
   box('wall',side*6.05,2.3,(start-16)/2,.30,4.6,start+16);
   box('wall',side*6.05,2.3,(end-4)/2,.30,4.6,-4-end);
   box('wall',side*6.05,3.93,wing.gate,.30,1.34,2.72);
  }
  for(const wing of wings){
   const span=wing.max-wing.min, mid=(wing.min+wing.max)/2, xc=wing.side*10.75;
   box(wing.id===5?'warmFloor':'floor',xc,-.09,mid,9.5,.18,span);
   box('ceiling',xc,4.68,mid,9.5,.22,span);
   // Open long-window bays occupy the same outer wall line as the original side rooms.
   box('dark',wing.side*15.55,.14,mid,.20,.28,span);
   box('ceiling',wing.side*15.55,4.23,mid,.20,.74,span);
   box('brass',wing.side*15.45,.31,mid,.052,.056,span);
   box('wood',wing.side*15.43,3.88,mid,.061,.070,span);
   box('skyDay',wing.side*(wing.id===3?24:18.3),2.81,mid,.09,8.2,span+4.8);
   box('stone',wing.side*16.5,-.047,mid,2.7,.082,span+1.8);
   for(let z=wing.min+.73,i=0;z<wing.max-.37;z+=1.55,i++){
    box('wood',wing.side*15.45,2.06,z,.075,3.63,.077);
    const tint=i%3===0?'ivorySheer':'celadonSheer',height=i%3===0?2.26:3.69;
    const xx=wing.side*(15.23-.19*(i%2));
    const center=3.89-height/2;
    box('brass',xx,3.89,z,.028,.026,1.25);
    panel(tint,xx,center,z,1.23,height,wing.side);
   }
   box('dark',xc,2.3,wing.min,9.5,4.6,.20);
   box('dark',xc,2.3,wing.max,9.5,4.6,.20);
   for(let z=wing.min+.15;z<wing.max;z+=.215){
    if(Math.abs(z-(wing.gate-.9))<.46||Math.abs(z-(wing.gate-5.1))<.46)continue;
    box('wood',xc,4.54,z,9.4,.11,.048);
   }
   const portal=wing.side*5.96,beam=wing.id===5?3.12:3.27;
   box('trim',portal,beam+.09,wing.gate,.38,.19,2.76);
   for(const sign of [-1,1])box('wood',portal,beam/2,wing.gate+sign*1.36,.36,beam,.095);
   box('stone',portal,.007,wing.gate,.34,.014,2.66);
   box('ceiling',portal,beam+.26,wing.gate,.65,.33,2.74);
   for(const sign of [-1,1])panel('portal'+wing.id+'Label',wing.side*5.72,2.08,wing.gate+sign*1.94,.90,.50,wing.side);
   panel('return'+wing.id+'Label',wing.side*6.33,2.03,wing.gate-1.56,.96,.52,-wing.side);
   for(const z of [wing.min+2.0,wing.min+4.05,wing.min+6.1]){
    box('wood',wing.side*14.05,4.23,z,2.26,.05,.065);
    panel('sheer',wing.side*14.05,2.45,z,2.18,3.52);
   }
  }
  for(let z=-15.8;z<-4;z+=.215){
   if(Math.abs(z+6.7)<.53||Math.abs(z+11.8)<.54)continue;
   box('wood',0,4.53,z,11.85,.12,.053);
  }
  for(const x of [-5.72,5.72])for(const z of [-14.55,-12.1,-9.7,-4.66])
   panel('sheer',x,2.32,z,1.43,3.92,x<0?-1:1);
  // Distant ridges, beyond the gallery's long window, retain the R06 mountain composition.
  for(let layer=0;layer<3;layer++){
   const x=-17.1-layer*2.7,tones=['mountainNear','mountainMid','mountainFar'];
   function ridge(z){return 1.09+layer*.83+.34*Math.sin(z*.79+layer*2.3)+.38*Math.sin(z*.28+layer*.8)+.058*Math.sin(z*7.2)+.037*Math.sin(z*13.8);}
   for(let z=-19;z<-1;z+=.13)quad(tones[layer],[[x,-.07,z],[x,-.07,z+.13],[x,ridge(z+.13),z+.13],[x,ridge(z),z]],[1,0,0]);
  }
  box('wall',-19.85,2.82,-3.84,8.60,5.64,.11);
  for(const w of wings){
   let seed=w.id*1279;
   function sample(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
   for(let i=0;i<(w.id===3?9:27);i++){
    const x=w.side*(15.6+sample()*2.12),z=w.min+.18+(w.max-w.min)*sample();
    const h=1.68+sample()*3.17, tilt=(sample()-.5)*.98, width=.027+.017*sample();
    quad('bambooDay',[[x,0,z],[x,0,z+width],[x,h,z+tilt+width*.51],[x,h,z+tilt]],[w.side,0,0]);
    for(let j=0;j<7;j++){
     const t=.20+sample()*.8,y=h*t,base=z+tilt*t;
     const side=sample()<.5?1:-1,len=.24+sample()*.57;
     quad('bambooDay',[[x,y,base],[x,y+.015,base],[x+.048,y+.19,base+side*len],[x+.048,y+.18,base+side*len]],[w.side,0,0]);
     for(let k=0;k<7;k++){
      const roll=.33+sample()*.77,lift=(sample()-.5)*.27;
      const zz=base+side*len*roll,yy=y+.18*roll,r=.10+sample()*.16;
      quad('leafDay',[[x,yy,zz],[x+.031,yy+lift*.44+.024,zz+side*r*.42],[x+.061,yy+lift,zz+side*r],[x+.025,yy+lift*.54-.022,zz+side*r*.40]],[w.side,0,0]);
     }
    }
   }
  }
  // The collection cases hold empty display surfaces at the signed locations.
  function casework(x,z,w,d){
   box('wood',x,.74,z,w,.11,d);
   box('stone',x,.805,z,w-.07,.021,d-.07);
   for(const u of [-w/2+.12,w/2-.12])for(const v of [-d/2+.085,d/2-.085])
    box('wood',x+u,.34,z+v,.092,.68,.082);
   const top=1.132,bottom=.802,half=w*.5,edge=d*.5;
   for(const sign of [-1,1]){
    box('brass',x,top,z+sign*edge,w,.012,.012);
    box('brass',x+sign*half,top,z,.012,.012,d);
    quad('glass',[[x-half,bottom,z+sign*edge],[x+half,bottom,z+sign*edge],[x+half,top,z+sign*edge],[x-half,top,z+sign*edge]],[0,0,sign]);
    quad('glass',[[x+sign*half,bottom,z-edge],[x+sign*half,bottom,z+edge],[x+sign*half,top,z+edge],[x+sign*half,top,z-edge]],[sign,0,0]);
   }
  }
  casework(-11.95,-14.7,5.7,.75);
  box('wood',-11,.82,-1.45,4.2,.12,1.13);
  for(const x of [-12.73,-9.27])for(const z of [-1.87,-1.03])box('wood',x,.41,z,.19,.82,.15);
  for(const x of [-13.8,-11.9,-10.0]){
   box('wood',x,.457,-.26,.55,.08,.44);
   for(const dx of [-.22,.22])for(const dz of [-.17,.17])box('wood',x+dx,.21,-.26+dz,.065,.42,.06);
  }
  casework(-12.6,-3.05,4.16,.47);
  // Original design boards are displayed as archive images, with clean plinths below.
  for(const e of wingExhibits.filter(item=>['motif','silk','ring'].includes(item.id))){
   const side=e.face||1;
   box('stone',e.x,.46,e.z+.68*side,1.25,.92,.80);
   if(side>0)frame(e.id+'Label',e.x,2.12,e.z-.06,1.55,.75);
   else{
    box('trim',e.x,2.12,e.z-.025,1.61,.80,.055);
    panel(e.id+'Label',e.x,2.12,e.z-.064,1.55,.75,0,[1,0,0,1]);
   }
  }
  frame('journalLabel',15.40,2.05,-8.3,1.13,.58,1);
  panel('phoenixLabel',15.42,2.04,-11.05,1.24,.55,1);
  for(const [i,x] of [12.6,13.68,14.60].entries()){
   const z=-6.55-i*.37,y=3.25+i*.14;
   panel('ivorySheer',x,y,z,.78,.72,1);
   box('brass',x,y+.36,z,.016,.021,.8);
  }
  for(const [i,z] of [-14.05,-12.68,-11.02,-9.62].entries()){
   const h=i%2===0?3.48:2.7,x=-13.45+i*.16;
   panel(i%2===0?'celadonSheer':'ivorySheer',x,4.14-h*.5,z,1.21,h,1);
   box('brass',x,4.14,z,.026,.034,1.25);
  }
  panel('mountainLabel',-11.5,1.65,-15.84,2.1,.7);
  // Plain flag-shaped samples indicate future exhibits, with no invented product designs.
  for(const [i,x] of [-14,-12.3,-10.6].entries()){
   const z=-.90-i*.51, top=3.85, bottom=1.75+i*.17, w=.74;
   box('wood',x,top,z,.86,.037,.036);
   const color=i===1?'celadonSheer':'ivorySheer';
   quad(color,[[x-w/2,bottom+.20,z],[x+w/2,bottom+.20,z],[x+w/2,top,z],[x-w/2,top,z]],[0,0,1]);
   quad(color,[[x-w/2,bottom,z],[x,bottom+.40,z],[x,bottom+.20,z],[x-w/2,bottom+.20,z]],[0,0,1]);
   quad(color,[[x,bottom+.40,z],[x+w/2,bottom,z],[x+w/2,bottom+.20,z],[x,bottom+.20,z]],[0,0,1]);
  }
  panel('giftsLabel',-12.6,1.7,-3.55,2.1,.7);

  if(entrance){
   const z=timeForest.courtZ;
   box('mountainMid',0,-.38,12.15,23,.12,12.3);
   cyl('stone',0,-.09,z,5.35,.18,96);
   // Side planting reuses the museum's outdoor materials and leaves the route clear.
   for(const side of [-1,1]){
    for(let i=0;i<23;i++){
     const x=side*(5.5+(i%5)*.58+Math.sin(i*2.29)*.35);
     const zz=7.65+i*.53,h=2.6+(i%7)*.53;
     const r=.036+(i%3)*.013;
     cyl('bambooDay',x,h/2,zz,r,h,9);
     for(let j=1;j<5;j++){
      const crown=j*h/5,span=.64+(i+j)%5*.14;
      cyl('leafDay',x,crown,zz,r*1.16,.028,9);
      for(const direction of [-1,1]){
       const tip=x+direction*span;
       quad('leafDay',[[x,crown,zz],[tip,crown+.30,zz+.28],
        [tip-direction*.29,crown+.33,zz+.19],[x,crown+.025,zz]],[0,1,0]);
      }
     }
     cyl('mountainNear',x,.11,zz,.37+(i%4)*.09,.22,10);
    }
   }
   for(let i=0;i<96;i++){
    const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
    const p=(r,t)=>[r*Math.cos(t),.003,z+r*Math.sin(t)];
    quad('brass',[p(4.93,a),p(4.96,a),p(4.96,b),p(4.93,b)],[0,1,0]);
   }
   box('stone',0,-.08,7.76,2.58,.16,2.66);
   function table(x,zz,w,d,h){
    box('walnut',x,h-.02,zz,w,.04,d);
    for(const side of [-1,1])for(const end of [-1,1])
     box('walnut',x+side*(w/2-.07),(h-.04)/2,zz+end*(d/2-.07),.055,h-.04,.055);
   }
   table(-2.58,13.08,1.58,.72,.77);
   table(-3.74,13.06,.62,.53,.71);
   table(-1.48,13.06,.54,.50,.67);
   for(const [x,zz,side] of [[-2.98,14.02,1],[-2.19,14.02,1],[-2.58,12.14,-1]]){
    table(x,zz,.47,.44,.45);
    for(const post of [-1,1])box('walnut',x+post*.20,.68,zz+side*.2,.034,.44,.05);
    box('walnut',x,.89,zz+side*.2,.47,.06,.053);
   }
   cyl('stone',-2.58,.78,13.14,.119,.016);
   for(const [x,zz] of [[-2.58,13.11],[-2.63,13.18],[-2.53,13.18]])cyl('light',x,.797,zz,.024,.022,16);
   cyl('mat',-2.58,.811,12.91,.063,.079,24);
   cyl('mat',-3.74,.828,13.06,.083,.236,24);
   cyl('stone',-3.74,.987,13.06,.067,.082,24);
   box('mat',-3.68,.99,13.06,.124,.022,.032);
   cyl('floor',-1.48,.688,13.06,.103,.037,24);
   for(const side of [-1,1])box('dark',side*3.75,2.3,6.48,4.5,4.6,.24);
   box('dark',0,3.93,6.48,3,1.34,.24);
  }else box('dark',0,2.3,6.48,12,4.6,.24);
  box('wall',0,2.0,-29.22,12,4.0,.14);
  for(const side of [-1,1]){
   box('wall',side*5.995,2.38,-4.0,.21,4.77,.38);
   box('ceiling',side*3.56,4.06,-4.08,4.92,1.02,.24);
  }
  box('ceiling',0,4.49,-4.08,12,.30,.32);
  for(const x of [-5.84,5.84]){
   const side=x<0?-1:1;
   for(const z of [-5.01,-8.50,-12,-14.55]){
    box('wood',x,2.3,z,.23,4.6,.39);
    box('trim',x-side*.132,2.31,z,.034,4.5,.022);
   }
  }
  // Segment the circular doorway by height, leaving an actual opening in the wall.
  for(const z of detailedScene?doors.slice(1):doors){
   const radius=2.10, center=1.68, depth=.53;
   const bottom=Math.asin(-center/radius);
   const rimAt=(angle,extra=0)=>[(radius+extra)*Math.cos(angle),Math.max(0,center+(radius+extra)*Math.sin(angle))];
   for(let i=0;i<64;i++){
    const a=bottom+(Math.PI/2-bottom)*i/64,b=bottom+(Math.PI/2-bottom)*(i+1)/64;
    for(const sign of [-1,1]){
     const [ax,ay]=rimAt(a),[bx,by]=rimAt(b);
     for(const face of [-1,1]){
      const zz=z+face*depth/2;
      quad('dark',[[sign*ax,ay,zz],[sign*5.92,ay,zz],[sign*5.92,by,zz],[sign*bx,by,zz]],[0,0,face]);
      for(const [thick,mat] of [[.33,'wood'],[.16,'trim'],[.065,'brass']]){
       const [cx,cy]=rimAt(a,thick),[dx,dy]=rimAt(b,thick);
       quad(mat,[[sign*ax,ay,zz+face*.012/(thick+.06)],[sign*cx,cy,zz+face*.012/(thick+.06)],[sign*dx,dy,zz+face*.012/(thick+.06)],[sign*bx,by,zz+face*.012/(thick+.06)]],[0,0,face]);
      }
     }
     quad('walnut',[[sign*ax,ay,z-depth/2],[sign*ax,ay,z+depth/2],[sign*bx,by,z+depth/2],[sign*bx,by,z-depth/2]],[-sign*Math.cos(a),-Math.sin(a),0]);
    }
   }
   box('dark',0,4.20,z,12,.84,depth);
   for(const x of [-5.14,-4.78,-4.42,4.42,4.78,5.14]){
    box('wood',x,2.19,z,.14,4.38,.74);
    box('trim',x,2.19,z,.018,4.38,.762);
   }
   box('stone',0,.013,z,2.52,.026,.94);
   box('trim',0,.028,z,2.52,.015,.037);
  }

  panel('exitLabel',0,3.65,6.346,1.34,.36,0,[1,0,0,1]);
  frame('logo',...point.logo,1.73,1.30,-1);
  panel('directoryLabel',5.63,1.92,.30,1.17,.51,1);
  // Craft interpretation. The insets below are UV crops of the same documentary original.
  frame('art',...point.gold,2.12,1.78,-1,[.34,.30,.69,.55]);
  frame('art',...point.colour,2.06,1.78,1,[.12,.49,.47,.75]);
  frame('art',...point.relief,1.64,1.50,1,[.13,.44,.45,.67]);
  panel('goldLabel',-5.72,.75,-10,1.54,.52,-1);
  panel('colourLabel',5.72,.75,-10,1.54,.52,1);
  panel('reliefLabel',5.72,1.03,-13.6,1.52,.52,1);
  if(!localMedia){
  box('wood',-3.8,.35,-11.45,1.56,.70,2.05);
  box('stone',-3.8,.091,-11.45,1.60,.085,2.09);
  for(let i=0;i<18;i++)box('walnut',-3.002,.39,-12.38+i*.11,.025,.56,.023);
  box('stone',-3.8,.733,-11.45,1.65,.075,2.12);
  box('trim',-3.8,.77,-11.45,1.66,.020,2.13);
  cyl('wood',-3.78,.98,-11.4,.23,.35);
  for(let row=0;row<21;row++)cyl('brass',-3.78,.855+row*.012,-11.4,.192,.007,24);
  cyl('walnut',-3.78,.80,-11.4,.27,.055);
  cyl('walnut',-3.78,1.156,-11.4,.245,.062);
  cyl('wood',-3.42,.841,-11.93,.168,.10);
  cyl('silk',-3.42,.902,-11.93,.144,.105);
  cyl('walnut',-3.42,.970,-11.93,.165,.040);
  }

  if(!detailedScene){
   box('floor',0,-.09,1.2,12,.18,10.4);
   box('floor',0,-.09,-22.6,12,.18,13.2);
   box('ceiling',0,3.97,-22.6,12,.24,13.2);
   box('ceiling',0,3.97,1.2,12,.24,10.4);
   for(const side of [-1,1]){
    box('wall',side*6.05,2,-22.6,.30,4,13.2);
    if(side===1)box('wall',6.05,2,1.2,.30,4,10.4);
   }
   box('wall',-6.05,2,-1.15,.30,4,5.70);
   box('wall',-6.05,2,5.43,.30,4,2.13);
   box('emerald',0,2.05,-28.65,7.94,4.10,.13);
   frame('art',...point.art,1.45,1.94);
   panel('screenLabel',screen.x,screen.base+screen.h*.52,screen.z,1.35,.52);
  }
  return batches;
 }

 let canvas, gl, mesh, program, locations, camera, display, drawing, lastTime, map, route=[];
 let detailedScene=false, foyer=null, classic=null, sceneRevision=0, lastRender='';
 let homeFocus, layerOpen=false, pathTarget=null, area=-1;
 let renderScale=1, slowFrames=0, flightPaused=null;
 let outside=null, entrance=false, flightStart=null, flightTime=7.2, flightArmed=false, headingIntoForest=false;
 let quality=matchMedia('(pointer: coarse)').matches?'low':'full';
 const held=new Set();
 const movement=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','forward','backward','strafe-left','strafe-right']);
 const forward = () => [Math.sin(camera.yaw)*Math.cos(camera.pitch),Math.sin(camera.pitch),-Math.cos(camera.yaw)*Math.cos(camera.pitch)];
 const right = () => [Math.cos(camera.yaw),0,Math.sin(camera.yaw)];
 const up = () => [-Math.sin(camera.yaw)*Math.sin(camera.pitch),Math.cos(camera.pitch),Math.cos(camera.yaw)*Math.sin(camera.pitch)];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const projection=()=>{const height=canvas.clientWidth/canvas.clientHeight<1?1.40:1.79;return [height*canvas.clientHeight/canvas.clientWidth,height]};
 const position=()=>[camera.x,1.69,camera.z];
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const immersiveLabel=()=>T('实时 3D 展馆','即時 3D 展館','Real-time 3D museum');
 const label=(mat)=>{
  const c=document.createElement('canvas');
  c.width=512;c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#102d25';ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#a69065';ctx.lineWidth=2;ctx.strokeRect(5,5,502,246);
  const text={
   exitLabel:[T('入口','入口','Entrance'),'PHOENIX ORIENTAL'],
   directoryLabel:[T('系列导览','系列導覽','Collections'),'PHOENIX ORIENTAL'],
   ...Object.fromEntries(wings.flatMap(w=>[
    ['portal'+w.id+'Label',[T(...w.label),'→']],
    ['return'+w.id+'Label',[T('返回中轴','返回中軸','Main axis'), '←']]
   ])),
   screenLabel:['好運來','HAO YUN LAI'],
   ...Object.fromEntries(wingExhibits.map(e=>[e.id+'Label',[T(...e.label),'PHOENIX ORIENTAL']])),
   brandLabel:['鳳啟東方','PHOENIX ORIENTAL'],
   goldLabel:[topics()[0][1],'GOLD COUCHING'],
   colourLabel:[topics()[1][1],'SILK & COLOUR'],
   reliefLabel:[topics()[2][1],'RAISED RELIEF'],
   artLabel:[lang===2?'QILIN & SCROLL':title(),'PO-001']
  }[mat];
  ctx.textAlign='center';ctx.fillStyle='#fff2d7';ctx.font='43px Orient, serif';
  ctx.fillText(text[0],256,115,456);
  ctx.fillStyle='#dcc18f';ctx.font='22px Georgia, serif';
  ctx.fillText(text[1],256,184,452);
  return c;
 };

 function setup() {
  gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'default',preserveDrawingBuffer:true});
  if(!gl)throw new Error('WebGL unavailable');
  const compile=(type,source)=>{
   const shader=gl.createShader(type);
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
   return shader;
  };
  program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
   gl.attachShader(program,compile(type,source));
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  locations=Object.fromEntries(['uEye','uRight','uUp','uForward','uScale','uTint','uKind','uTime','uImage'].map(n=>[n,uniform(n)]));
  for(const a of ['aPos','aNormal','aUV'])locations[a]=gl.getAttribLocation(program,a);

  const imageTexture=(image)=>{
   const texture=gl.createTexture(gl.TEXTURE_2D);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
   if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([28,48,40,255]));
   return texture;
  };
  const blank=imageTexture();
  detailedScene=localMedia;foyer=null;classic=null;
  mesh=Object.entries(model()).map(([mat,vertices])=>{
   const [tint,kind]=materials[mat]||[[1,1,1],7];
   const buffer=gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
   const texture=mat.endsWith('Label')?imageTexture(label(mat)):kind===8?imageTexture(new ImageData(1,1)):kind===7?imageTexture():blank;
   if(mat.endsWith('Label')){
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   }
   const exhibit=wingExhibits.find(e=>e.id===mat&&e.photo);
   if(mat==='art'||mat==='logo'||mat==='screen'||exhibit){
    const img=new Image(), renderer=gl;
    img.onload=()=>{
     if(gl!==renderer || gl.isContextLost())return;
     // Build a power-of-two GPU copy for minification. The viewer uses the original bytes.
     const surface=document.createElement('canvas');
     surface.width=mat==='logo'||mat==='screen'?1024:2048;
     surface.height=mat==='logo'||mat==='screen'?1024:2048;
     const context=surface.getContext('2d');
     context.imageSmoothingQuality='high';
     if(mat==='screen')context.drawImage(img,299,158,646,367,0,0,surface.width,surface.height);
     else context.drawImage(img,0,0,surface.width,surface.height);
     gl.bindTexture(gl.TEXTURE_2D,texture);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
     gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     sceneRevision++;
    };
    img.onerror=()=>report(T('原图读取失败，请返回网页模式查看。','原圖讀取失敗，請返回網頁模式查看。','Image unavailable. You can return to web browsing.'));
    img.src=exhibit?asset('assets/'+exhibit.photo):mat==='logo'?logo:mat==='screen'?asset('assets/haoyunlai-front.jpg'):asset(original.file);
   }
   return {buffer,tint,kind,texture,count:vertices.length/8};
  });
  if(localMedia){
   const renderer=gl;
   const activeMesh=mesh;
   const loadAsset=async (path,read)=>{
    const response=await fetch(asset(path));
    if(!response.ok)throw new Error('R06 installation asset unavailable');
    return response[read]();
   };
   Promise.all([loadAsset('assets/r06-installations.bin','arrayBuffer'),
    loadAsset('assets/r06-installations.json','json')]).then(([bytes,groups])=>{
    if(gl!==renderer||mesh!==activeMesh||gl.isContextLost())return;
    for(const group of groups){
     const existing=new Float32Array(bytes,group.offset,group.count*8);
     const filtered=new Float32Array(existing.length);
     let size=0;
     for(let i=0;i<existing.length;i+=24){
      const z=(existing[i+2]+existing[i+10]+existing[i+18])/3;
      if(z>=-4||z<=-16)continue;
      filtered.set(existing.subarray(i,i+24),size);size+=24;
     }
     if(!size)continue;
     const data=filtered.subarray(0,size);
     const buffer=gl.createBuffer();
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     mesh.push({buffer,tint:group.tint,kind:3,texture:blank,count:data.length/8});
     sceneRevision++;
    }
   }).catch(()=>{if(gl===renderer)report(T('环境装置文件未载入。','環境裝置檔案未載入。','Environmental installation assets are unavailable.'));});
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.83,.85,.77,1);
  gl.uniform1i(locations.uImage,0);
  if(detailedScene){
   const activeGl=gl;
   report(T('正在载入展馆…','正在載入展館…','Loading the galleries…'));
   Promise.all([r08Rooms.foyerScene(gl),r08Rooms.classicScene(gl)]).then(([first,last])=>{
    if(gl!==activeGl||activeGl.isContextLost())return;
    foyer=first;classic=last;sceneRevision++;canvas.dataset.sceneReady='true';report('');
   }).catch(error=>{
    if(gl!==activeGl)return;
    canvas.dataset.sceneFailed='assets';
    console.error(error);
    report(T('展厅素材载入失败，请返回网页后重试。','展廳素材載入失敗，請返回網頁後重試。','Gallery assets did not load. Return to the web gallery to retry.'));
   });
  }else canvas.dataset.sceneReady='true';
 }

 function report(message){
  const notice=$('#walk-status');
  if(notice)notice.textContent=message;
 }

 function moveTo(index) {
  if(!layerOpen)return;
  if(!Number.isInteger(index)||index<0||index>=roomStarts.length)return;
  finishFlight();
  camera={...roomStarts[index],pitch:index===2?-.10:0};
  pathTarget=null;route=[];
  updateArea();
 }

 function updateArea() {
  const current=camera.z>timeForest.forestEnd?-1:camera.z>6.48?-3:roomAt(camera.x,camera.z);
  if(current===area)return;
  area=current;
  $('#walk-current').textContent=area===-3?T('凤前一盏','鳳前一盞','Tea Courtyard'):area<0?T('时光森林','時光森林','Time Forest'):hallLabel(area);
  $('#walk-tea-art').hidden=area!==-3||flightArmed;
  $('#walk-axis').hidden=area<3;
  $('#walk-follow-forest').hidden=area>=0||flightArmed||flightTime<timeForest.arrival||!entrance;
  for(const b of layer.querySelectorAll('[data-room]')){
   const on=Number(b.dataset.room)===area;
   b.setAttribute('aria-pressed',String(on));
  }
  const options=[
   [[T('品牌故事','品牌故事','Brand story'),'walk-story']],
   [...topics().map((topic,i)=>[topic[1],'walk-tech-'+i])],
   [[T('好運来 · 屏风','好運來 · 屏風','Good Fortune screen'),'walk-screen'],[T('高清原图','高清原圖','Full image'),'walk-original'],[T('鳞片针脚','鱗片針腳','Scale stitches'),'walk-focus'],[T('作品档案','作品檔案','Object record'),'walk-archive']]
  ];
  $('#walk-exhibits').innerHTML=(options[area] || wingExhibits.filter(e=>e.room===area).map(e=>[T(...e.label),'exhibit-'+e.id])).map(([name,action])=>btn(action,name)).join('');
 }

 const boxContains=(x,z,l,r,b,t)=>x>l&&x<r&&z>b&&z<t;
 function canStand(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  if(z>5.96){
   if(!outside||!entrance)return false;
   if(z<=6.60)return Math.abs(x)<1.14;
   return timeForest.stand(x,z,flightTime);
  }
  if(Math.abs(x)>5.55){
   const wing=wings.find(w=>w.side*x>0&&z>w.min+.32&&z<w.max-.32);
   if(!wing||Math.abs(x)>15.18)return false;
   if(Math.abs(x)<6.46&&Math.abs(z-wing.gate)>.99)return false;
   if(wing.id===3&&boxContains(x,z,-15.15,-8.82,-15.33,-14.05))return false;
   if(wing.id===4&&wingExhibits.some(e=>['motif','ring','silk'].includes(e.id)&&boxContains(x,z,e.x-.89,e.x+.89,e.z+(e.face||1)*.68-.65,e.z+(e.face||1)*.68+.65)))return false;
   if(wing.id===5&&(boxContains(x,z,-15.0,-10.26,-3.56,-2.56)||boxContains(x,z,-13.44,-8.56,-2.36,-.54)||
     [-13.8,-11.9,-10.0].some(cx=>Math.hypot(x-cx,z+.26)<.52)))return false;
   return true;
  }
  if(z< -28.16)return false;
  if(doors.some(door=>Math.abs(z-door)<.55&&Math.abs(x)>1.16))return false;
  if(detailedScene&&z>-4){
   if(boxContains(x,z,-5.32,-1.44,-4,-3.43)||boxContains(x,z,1.64,5.25,-4,-3.43))return false;
   if(Math.hypot(x+2.68,(z+2.50)*.78)<1.03)return false;
   if(boxContains(x,z,3.63,5.25,4.52,5.96)||boxContains(x,z,-5.25,-3.62,4.52,5.96))return false;
  }
  if(boxContains(x,z,-4.98,-2.64,-12.77,-10.09))return false;
  if(detailedScene&&boxContains(x,z,2.4,4.8,-15.85,-14.36))return false;
  if(detailedScene&&boxContains(x,z,-2.88,-.36,-21.61,-20.32))return false;
  if(detailedScene&&boxContains(x,z,.50,3.40,-26.56,-25.64))return false;
  return true;
 }

 function drift(x,z) {
  if(canStand(camera.x+x,camera.z))camera.x+=x;
  if(canStand(camera.x,camera.z+z))camera.z+=z;
 }

 function step(dt) {
  const pressing=(...keys)=>keys.some(key=>held.has(key));
  const advance=+pressing('w','arrowup','forward')-+pressing('s','arrowdown','backward');
  const side=+pressing('d','strafe-right')-+pressing('a','strafe-left');
  const turn=+pressing('arrowright')-+pressing('arrowleft');
  camera.yaw+=turn*1.9*dt;
  const speed=2.90*dt/Math.max(1,Math.hypot(advance,side));
   if(advance||side||turn){pathTarget=null;route=[];}
  if(advance||side)drift(speed*(Math.sin(camera.yaw)*advance+Math.cos(camera.yaw)*side),
    speed*(-Math.cos(camera.yaw)*advance+Math.sin(camera.yaw)*side));
  if(route.length){
   const [x,z]=route[0];
   const dx=x-camera.x,dz=z-camera.z,dist=Math.hypot(dx,dz);
   if(dist<.075){route.shift();return;}
   const desired=Math.atan2(dx,-dz),yawDelta=Math.atan2(Math.sin(desired-camera.yaw),Math.cos(desired-camera.yaw));
   camera.yaw+=yawDelta*Math.min(1,dt*7);
   camera.pitch*=1-Math.min(1,dt*4);
   const distance=Math.min(dist,dt*3.15);
   drift(dx/dist*distance,dz/dist*distance);
   return;
  }
  if(pathTarget){
   const {x,z}=pathTarget;
   const waypoint=z < -21.6 && camera.z > -21.6 && camera.x < 1.5;
   const dx=(waypoint?1.7:x)-camera.x,dz=(waypoint?camera.z:z)-camera.z, dist=Math.hypot(dx,dz);
   if(dist<.12)pathTarget=null;
   else drift(dx/dist*speed,dz/dist*speed);
  }
 }

 const interactables=[
  ...wingExhibits.filter(e=>e.id!=='phoenix').map(e=>({location:[e.x,1.62,e.z],room:e.room,id:'exhibit-'+e.id,label:()=>T(...e.label),r:1.0})),
  {location:point.logo,room:0,id:'walk-story',label:()=>T('品牌故事','品牌故事','Brand story'),r:1.38},
  ...['gold','colour','relief'].map((key,i)=>({location:point[key],room:1,id:'walk-tech-'+i,label:()=>topics()[i][1],r:1.12})),
  {location:point.screen,room:2,id:'walk-screen',label:()=>T('好運来 · 屏风','好運來 · 屏風','Good Fortune · Screen'),r:1.7},
  {location:point.art,room:2,id:'walk-original',label:()=>T('看原图','看原圖','Inspect artwork'),r:1.35}
 ];
 function inView(obj, eye, f, r, u, sx,sy){
  if(obj.room!==area || (obj.id==='walk-screen' && eye[2]<=screen.z))return;
  const target=obj.location.map((v,i)=>v-eye[i]);
  const depth=dot(target,f);
  if(depth<.52||depth>10)return;
  const nx=dot(target,r)*sx/depth,ny=dot(target,u)*sy/depth;
  if(Math.abs(nx)>.91||Math.abs(ny)>.87)return;
  return {nx,ny,depth};
 }
 let currentObject=null;
 function placeHotspot(eye,f,r,u,sx,sy){
  const button=$('#walk-label');
  const candidates=interactables.map(obj=>({obj,p:inView(obj,eye,f,r,u,sx,sy)})).filter(x=>x.p);
  candidates.sort((a,b)=>Math.hypot(a.p.nx,a.p.ny)-Math.hypot(b.p.nx,b.p.ny));
  const found=candidates[0];
  button.hidden=!found;
  currentObject=found?.obj||null;
  if(!found)return;
  const {obj,p}=found;
  const close=p.depth<4.6;
  const text=close?obj.label():T('靠近展品','靠近展品','Approach exhibit');
  button.style.left=clamp(50+p.nx*50+(obj.id==='walk-screen'?16:0),12,88)+'%';
  button.style.top=clamp(50-p.ny*50+Math.min(36,117/p.depth),18,68)+'%';
  if(button.textContent!==text)button.textContent=text;
  button.dataset.close=String(close);
 }

 function approach(){
  if(!currentObject)return;
  const obj=currentObject;
  if(obj.id.startsWith('exhibit-')||$('#walk-label').dataset.close==='true'){act(obj.id);return}
  const [x,,z]=obj.location;
  const target={x:x*.58,z:obj.room===2?-25.6:z+.23};
  // Gallery and side displays use open floor space. The craft table remains solid.
  if(obj.id==='walk-tech-0')target.z=-9.42;
  if(obj.id==='walk-screen'){target.x=screen.x;target.z=screen.z+1.78;}
  if(reduced()&&canStand(target.x,target.z)){
   camera.x=target.x;camera.z=target.z;
   camera.yaw=Math.atan2(x-camera.x,camera.z-z);
   camera.pitch=0;
  }else {
   pathTarget=target;
   camera.yaw=Math.atan2(x-camera.x,camera.z-z);
   camera.pitch=0;
  }
 }

 function frame(time) {
  if(!layerOpen)return;
  drawing=requestAnimationFrame(frame);
  const elapsed=lastTime?(time-lastTime)/1000:0;lastTime=time;
  const dt=Math.min(.105,elapsed);
  if(sheet.open||$('#tea-preview')?.open||document.hidden)return;
  if(layer.inert&&detailedScene&&(!foyer||!classic))return;
  if(flightArmed&&outside&&foyer&&classic){
   if(flightStart===null)flightStart=time;
   flightTime=Math.min(timeForest.arrival,(time-flightStart)/1000-timeForest.approachSeconds);
   camera=timeForest.cameraTrack(flightTime);
   if(flightTime===timeForest.arrival)finishFlight();
  }else if(!layer.inert&&(!detailedScene||foyer&&classic))step(dt);
  updateArea();
  const low=quality==='low';
  const ratio=Math.min(low?.63:1.4,devicePixelRatio||1,
    (low?680:1500)/canvas.clientWidth,(low?550:1050)/canvas.clientHeight);
  const width=Math.max(1,Math.floor(canvas.clientWidth*ratio)),height=Math.max(1,Math.floor(canvas.clientHeight*ratio));
  const stamp=[camera.x,camera.z,camera.yaw,camera.pitch,width,height,sceneRevision,flightTime].join('|');
  // A slow renderer may lag behind the camera by several seconds. Keep
  // simulating input, then submit the newest view when the GPU is ready.
  if(stamp===lastRender||(lastRender&&canvas.dataset.sync))return;
  lastRender=stamp;
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  gl.viewport(0,0,width,height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const eye=position(),r=right(),u=up(),f=forward(),[sx,sy]=projection();
  const state={axes:{worldEye:eye,worldRight:r,worldUp:u,worldForward:f},scale:[sx,sy]};
  const drawFoyer=foyer&&camera.z>-21&&camera.z<24;
  const drawClassic=classic&&camera.z<.9;
  const drawOutside=entrance&&outside&&camera.z>-.9;
  if(outside&&flightArmed&&outside.stats.frameMs.length<1200){
   const previous=outside.stats.lastFrame;
   if(previous!==undefined)outside.stats.frameMs.push(time-previous);
   outside.stats.lastFrame=time;
  }
  gl.useProgram(program);
  gl.uniform3fv(locations.uEye,eye);
  gl.uniform3fv(locations.uRight,r);
  gl.uniform3fv(locations.uUp,u);
  gl.uniform3fv(locations.uForward,f);
  gl.uniform2f(locations.uScale,sx,sy);
  gl.uniform1f(locations.uTime,reduced()?0:(time/1000)%100);
  for(const pass of [false,true]){
   gl.depthMask(!pass);
   if(pass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
   if(drawFoyer)foyer.draw(state,pass,entrance);
   if(drawClassic)classic.draw(state,pass);
   gl.useProgram(program);
   for(const {buffer,tint,kind,texture,count} of (camera.z<25?mesh:[])){
   if((kind===9||kind===11)!==pass)continue;
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bindTexture(gl.TEXTURE_2D,texture);
   for(const [name,size,offset] of [['aPos',3,0],['aNormal',3,12],['aUV',2,24]]){
    gl.enableVertexAttribArray(locations[name]);
    gl.vertexAttribPointer(locations[name],size,gl.FLOAT,false,32,offset);
   }
   gl.uniform1f(locations.uKind,kind);
   gl.uniform3fv(locations.uTint,tint);
   gl.drawArrays(gl.TRIANGLES,0,count);
  }
   if(drawOutside)outside.surface(state,pass,flightTime);
   if(pass&&drawOutside&&flightTime<7.2)outside.thread(state,flightTime,low);
  }
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  if(drawOutside)outside.drawBird(state,flightTime,low);
  canvas.dataset.x=camera.x.toFixed(3);canvas.dataset.z=camera.z.toFixed(3);
  canvas.dataset.animationTime=flightTime.toFixed(3);
  canvas.dataset.quality=quality;
  if(outside&&outside.stats.glError===undefined)outside.stats.glError=gl.getError();
  placeHotspot(eye,f,r,u,sx,sy);
  const toScreen=point.screen.map((p,i)=>p-eye[i]);
  $('#walk-back-view').hidden=!(area===2&&camera.z<screen.z&&dot(toScreen,f)>.2&&Math.hypot(...toScreen)<9);
  if(map&&!map.hidden)drawPlan();
  if(canvas.dataset.sceneReady==='true'&&(!entrance||outside)&&(!canvas.dataset.painted||canvas.dataset.paced)&&!canvas.dataset.sync){
   const view=canvas,renderer=gl,sent=performance.now();
   const fence=renderer.fenceSync(renderer.SYNC_GPU_COMMANDS_COMPLETE,0);
   renderer.flush();view.dataset.sync='pending';
   const check=()=>{
    if(renderer!==gl||renderer.isContextLost()||view!==canvas)return;
    if(fence&&renderer.clientWaitSync(fence,0,0)===renderer.TIMEOUT_EXPIRED){requestAnimationFrame(check);return}
    if(fence)renderer.deleteSync(fence);
    if(performance.now()-sent>150)view.dataset.paced='true';
    view.dataset.painted='true';delete view.dataset.sync;
   };
   requestAnimationFrame(check);
  }
 }

 function bindInput(){
  let pointer=null;
  canvas.onpointerdown=e=>{
   if(e.button!==0)return;
   pointer={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
   canvas.setPointerCapture(e.pointerId);
   canvas.focus({preventScroll:true});
  };
  canvas.onpointermove=e=>{
   if(pointer?.id!==e.pointerId)return;
   const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
   pointer.distance+=Math.abs(dx)+Math.abs(dy);
   pointer.x=e.clientX;pointer.y=e.clientY;
   camera.yaw-=dx*.0044;
   camera.pitch=clamp(camera.pitch+dy*.0052,-1.05,1.05);
   pathTarget=null;route=[];
  };
  canvas.onpointerup=e=>{
   if(pointer?.id!==e.pointerId)return;
   if(pointer.distance<5 && currentObject){
    const p=inView(currentObject,position(),forward(),right(),up(),...projection());
    const x=e.clientX/canvas.clientWidth*2-1,y=1-e.clientY/canvas.clientHeight*2;
    if(p&& Math.hypot((x-p.nx)*canvas.clientWidth/canvas.clientHeight,y-p.ny)<currentObject.r*1.65/p.depth)approach();
   }
   pointer=null;
  };
  canvas.onpointercancel=()=>{pointer=null};
  $('#walk-label').onclick=approach;
  for(const b of layer.querySelectorAll('[data-move]')){
   b.onpointerdown=e=>{
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    held.add(b.dataset.move);
    if(!flightArmed)step(.075);
   };
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>held.delete(b.dataset.move);
   b.onclick=e=>{if(e.detail===0&&!flightArmed){held.add(b.dataset.move);step(.09);held.delete(b.dataset.move)}};
  }
 }

 function followReturn(toEntrance){
  const wing=Math.abs(camera.x)>5.55?wings.find(w=>w.side*camera.x>0&&camera.z>w.min&&camera.z<w.max):null;
  const goals=[];
  if(wing){goals.push([wing.side*6.82,wing.gate],[0,wing.gate]);}
  if(camera.z>6.48){
   for(let z=camera.z-.6;z>timeForest.forestEnd;z-=.6)goals.push([timeForest.pathX(timeForest.gateZ-z),z]);
   if(camera.z>8.6)goals.push([0,8.65]);
  }
  if(toEntrance)goals.push([0,4.58]);
  if(!goals.length)return;
  held.clear();pathTarget=null;
  route=r08Path([camera.x,camera.z],goals,canStand);
  if(!route.length)report(T('请沿门口返回中轴。','請沿門口返回中軸。','Use the doorway to return to the main axis.'));
  else report('');
 }
 function drawPlan(){
  const node=$('#walk-map'),ctx=node.getContext('2d'),mid=255,y0=30,scale=entrance?6.10:11.85;
  const px=x=>mid+x*scale,py=z=>y0+(z+29.2)*scale;
  ctx.clearRect(0,0,node.width,node.height);
  function rectangle(l,r,b,t,id){
   ctx.fillStyle=area===id?'#284d40':'#e0eae1';ctx.strokeStyle='#829d8b';ctx.lineWidth=1.5;
   ctx.fillRect(px(l),py(b),(r-l)*scale,(t-b)*scale);
   ctx.strokeRect(px(l),py(b),(r-l)*scale,(t-b)*scale);
   ctx.fillStyle=area===id?'#fff6e5':'#254c40';ctx.textAlign='center';ctx.font=lang===2?'16px Georgia':'21px serif';
   ctx.fillText(id===-3?T('茶庭','茶庭','Tea Courtyard'):id===-1?T('时光森林','時光森林','Time Forest'):hallLabel(id),px((l+r)/2),py((b+t)/2)+6,(r-l)*scale-8);
  }
  rectangle(-6,6,-29.2,-16,2);
  rectangle(-6,6,-16,-4,1);
  rectangle(-6,6,-4,6.48,0);
  if(entrance){
   rectangle(-5.25,5.25,6.48,timeForest.forestEnd,-3);
   rectangle(-2.15,2.15,timeForest.forestEnd,timeForest.gateZ,-1);
   line(-1.6,timeForest.gateZ,1.6,timeForest.gateZ);
  }
  for(const w of wings)rectangle(Math.min(w.side*6,w.side*15.5),Math.max(w.side*6,w.side*15.5),w.min,w.max,w.id);
  ctx.strokeStyle='#bc8b47';ctx.lineWidth=4;
  function line(x,z,xx,zz){ctx.beginPath();ctx.moveTo(px(x),py(z));ctx.lineTo(px(xx),py(zz));ctx.stroke();}
  for(const z of doors)line(-1.23,z,1.23,z);
  for(const w of wings){
   line(w.side*6,w.gate-1.35,w.side*6,w.gate+1.35);
   ctx.fillStyle='#9c733e';ctx.beginPath();ctx.arc(px(w.side*4.6),py(w.gate),3,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#315749';ctx.font='17px serif';ctx.textAlign='center';
  ctx.fillText(T('入口','入口','Entrance'),px(0),py(6.48)+30);
  if(route.length){
   ctx.strokeStyle='#be9658';ctx.lineWidth=2;ctx.setLineDash([4,5]);
   ctx.beginPath();ctx.moveTo(px(camera.x),py(camera.z));for(const [x,z] of route)ctx.lineTo(px(x),py(z));ctx.stroke();
   ctx.setLineDash([]);
  }
  ctx.strokeStyle='#ac7636';ctx.fillStyle='#e8b565';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(px(camera.x),py(camera.z),6,0,Math.PI*2);ctx.fill();
  line(camera.x,camera.z,camera.x+Math.sin(camera.yaw)*1.30,camera.z-Math.cos(camera.yaw)*1.30);
 }

 function finishFlight(){
  flightArmed=false;flightTime=timeForest.arrival;flightStart=null;
  const skip=$('#walk-skip-flight');
  if(skip)skip.hidden=true;
  const follow=$("#walk-follow-forest");if(follow)follow.hidden=area>=0||!entrance;
  const tea=$("#walk-tea-art");if(tea)tea.hidden=area!==-3;
 }
 function beginFlight(){
  if(!outside||!headingIntoForest)return;
  flightArmed=true;
  $('#walk-skip-flight').hidden=false;
 }
 function open(start=0){
  if(layerOpen)return;
  headingIntoForest=start===-1;
  entrance=headingIntoForest;
  outside=null;flightStart=null;flightArmed=false;flightTime=entrance?-timeForest.approachSeconds:timeForest.arrival;
  const qualityLabel=()=>quality==='low'?T('低负载','低負載','Low load'):T('完整画质','完整畫質','Full quality');
  homeFocus=document.activeElement;
  layer.hidden=false;
  layer.innerHTML=`<canvas id="walk-canvas" tabindex="0" aria-label="${immersiveLabel()}"></canvas>
   <header class="walk-head"><div class="walk-identity"><img src="${logo}" alt="鳳啟東方 · PHOENIX ORIENTAL"><div><span>鳳啟東方</span><small id="walk-current"></small></div></div>
   <nav class="walk-rooms" aria-label="${T('选择展厅','選擇展廳','Choose room')}">
   ${roomStarts.map((_,i)=>'<button data-a="walk-room-'+i+'" data-room="'+i+'">'+hallLabel(i)+'</button>').join('')}
   </nav>
   <div class="walk-header-actions"><button id="walk-quality" aria-label="${T('切换画质','切換畫質','Switch quality')}">${qualityLabel()}</button><button id="walk-map-toggle" aria-expanded="false">${T('地图','地圖','Map')}</button>
   ${btn('return-web',T('返回网页','返回網頁','Back to web'),'walk-exit')}</div></header>
   <aside id="walk-plan" hidden aria-label="${T('展馆平面图','展館平面圖','Museum floor plan')}">
   <h2>${T('展馆平面图','展館平面圖','Museum floor plan')}</h2>
   <canvas id="walk-map" width="510" height="520" aria-hidden="true"></canvas>
   <div class="walk-plan-actions"><button id="walk-axis" hidden>${T('循路返回中轴','循路返回中軸','Follow route to main axis')}</button>
   <button id="walk-home">${T('循路返回入口','循路返回入口','Follow route to entrance')}</button></div>
   <p>${T('金点标示当前位置与朝向。手动行走可取消引导。','金點標示目前位置與朝向。手動行走可取消引導。','The gold dot shows your position and heading. Move to cancel guidance.')}</p></aside>
   <p id="walk-back-view" hidden>${T('《好運來》背面 · 模拟透视','《好運來》背面 · 模擬透視','Good Fortune reverse · simulated view')}</p>
   <button id="walk-label" type="button" hidden></button>
   <div class="walk-bottom"><div class="walk-info"><button id="walk-skip-flight" hidden>${T('略过开场','略過開場','Skip opening')}</button><button id="walk-follow-forest" hidden>${T('沿路前往序厅','沿路前往序廳','Follow the path to the foyer')}</button><button id="walk-tea-art" hidden>${T('查看奉茶近景','查看奉茶近景','View tea scene')}</button><div id="walk-exhibits"></div><p class="desktop-instructions">${T('W A S D 行走 · 拖动转向 · E 查看 · Esc 返回','W A S D 行走 · 拖動轉向 · E 查看 · Esc 返回','W A S D to walk · Drag to look · E to inspect · Esc to return')}</p><p class="touch-instructions">${T('按住方向键行走 · 拖动转向','按住方向鍵行走 · 拖動轉向','Hold arrows to walk · Drag to look')}</p><p id="walk-status" role="status"></p></div>
   <div class="walk-pad" aria-label="${T('行走控制','行走控制','Movement controls')}">
   <button data-move="forward" aria-label="${T('前进','前進','Forward')}">↑</button><button data-move="strafe-left" aria-label="${T('左移','左移','Move left')}">←</button><button data-move="backward" aria-label="${T('后退','後退','Back')}">↓</button><button data-move="strafe-right" aria-label="${T('右移','右移','Move right')}">→</button></div></div>`;
  canvas=$('#walk-canvas');display=$('#scroller');map=$('#walk-plan');
  $('#walk-quality').onclick=e=>{
   quality=quality==='low'?'full':'low';renderScale=1;slowFrames=0;
   e.currentTarget.textContent=qualityLabel();sceneRevision++;
  };
  $('#walk-skip-flight').onclick=()=>moveTo(0);
  $('#walk-follow-forest').onclick=()=>{followReturn(true);canvas.focus()};
  $('#walk-tea-art').onclick=()=>{
   const template=document.createElement('div');
   const image=document.createElement('img');
   image.src='assets/tea-courtyard-concept.webp';
   image.alt=T('鹤潼在丝凤前斟茶','鶴潼在絲鳳前斟茶','Hetong serving tea before the silk phoenix');
   image.style.cssText='display:block;max-width:100%;height:auto';
   template.append(image);
   const preview=$('#tea-preview');
   preview.querySelector('figure').replaceChildren(template);
   preview.showModal();
  };
  function toggleMap(open){
   map.hidden=!open;
   $('#walk-map-toggle').setAttribute('aria-expanded',String(open));
   if(open)drawPlan();
  }
  $('#walk-map-toggle').onclick=()=>toggleMap(map.hidden);
  $('#walk-axis').onclick=()=>{followReturn(false);toggleMap(false);canvas.focus()};
  $('#walk-home').onclick=()=>{followReturn(true);toggleMap(false);canvas.focus()};
  layerOpen=true;display.inert=true;topbar.inert=true;
  canvas.addEventListener('webglcontextlost',event=>{
   if(!layerOpen||event.target!==canvas)return;
   event.preventDefault();cancelAnimationFrame(drawing);held.clear();canvas.dataset.sceneFailed='context';
   report(T('3D 已中断，仍可返回网页观展。','3D 已中斷，仍可返回網頁觀展。','3D was interrupted. Web browsing is still available.'));
  });
  try {
   setup();area=-2;lastTime=0;renderScale=1;slowFrames=0;lastRender='';
   if(entrance){
    camera=timeForest.cameraTrack(-timeForest.approachSeconds);
    const activeGl=gl,view=canvas;
    timeForest.create(gl).then(scene=>{
     if(gl!==activeGl||!scene)return;
     outside=scene;canvas.dataset.astra='ready';sceneRevision++;
    }).catch(error=>{
     if(gl!==activeGl)return;
     console.error(error);view.dataset.sceneFailed='astra';report(T('入口素材载入失败','入口素材載入失敗','Entrance assets could not load'));
    });
   }else moveTo(start);
   bindInput();
   canvas.focus({preventScroll:true});
   drawing=requestAnimationFrame(frame);
  }catch(error){
   canvas.dataset.sceneFailed='webgl';
   console.warn(error.message);
   report(T('此浏览器无法开启 3D。请返回网页观展。','此瀏覽器無法開啟 3D。請返回網頁觀展。','3D could not start. Return to the web gallery.'));
   $('.walk-rooms').hidden=true;
   $('.walk-pad').hidden=true;
   $('.walk-exit').focus();
  }
 }

 function close() {
  if(!layerOpen)return;
  if(sheet.open)closeSheet();
  cancelAnimationFrame(drawing);
  held.clear();pathTarget=null;route=[];
  layerOpen=false;layer.hidden=true;layer.innerHTML='';
  display.inert=false;topbar.inert=false;
  if(gl&&!gl.isContextLost()){
   // Release the context and GPU resources when returning to 2D.
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  gl=null;mesh=null;foyer=null;classic=null;map=null;outside=null;
  finishFlight();
  if(!room.firstElementChild)render();
  (homeFocus?.isConnected && homeFocus.closest('#scroller')?homeFocus:document.querySelector('[data-a=walk]'))?.focus({preventScroll:true});
 }

 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!layerOpen||sheet.open||$('#tea-preview')?.open)return;
  const key=e.key.toLowerCase();
  if(key==='escape'){if(flightArmed)moveTo(0);else close();e.preventDefault();return}
  if(key==='e'){if(!e.repeat)approach();e.preventDefault();return}
  if(movement.has(key)){held.add(key);e.preventDefault()}
 });
 window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>held.clear());
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){held.clear();if(flightArmed)flightPaused=performance.now()}
  else if(flightPaused!==null){
   if(flightArmed&&flightStart!==null)flightStart+=performance.now()-flightPaused;
   flightPaused=null;
  }
 });
 return {open,close,moveTo,beginFlight,get active(){return layerOpen},
   get metrics(){return outside?.stats??null}};
})();
