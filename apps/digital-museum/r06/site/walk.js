'use strict';

const museumWalk = (() => {
 const layer = $('#walk');
 const roomStarts = [{x:0,z:4,yaw:0},{x:0,z:-8,yaw:0},{x:0,z:-17.35,yaw:-.20}, ...wings.map(wing=>wing.start)];
 const doors = [-4, -16];
 const wingAt=(x,z)=>wings.find(wing=>wing.side*x>5.90 && z>=wing.min && z<=wing.max);
 const roomAt=(x,z)=>wingAt(x,z)?.id ?? (z > doors[0] ? 0 : z > doors[1] ? 1 : 2);
 const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
 // The original photo's outer bounds are 1034 × 923 pixels.
 // Height is a preview scene unit. The width must always follow the photo ratio.
 const screen = {x:-1.62, z:-20.95, h:1.05, base:.66, aspect:646/367, buffer:.27};
 const screenWidth = screen.h * screen.aspect;
 const point = {
  logo: [-5.76, 2, 0.1], gold: [-5.74, 2.18, -10],
  colour: [5.74, 2.18, -10], relief: [5.74, 2.18, -13.6],
  screen: [screen.x, screen.base+screen.h*.53, screen.z], art: [0, 2.36, -28.78]
 };
 const materials = {
  wall:[exhibitionColor.celadon,1], dark:[exhibitionColor.plaster,1], floor:[exhibitionColor.limestone,2],
  wood:[exhibitionColor.ash,3], walnut:[[.49,.37,.24],3], brass:[exhibitionColor.gilt,4],
  trim:[[.76,.66,.49],3], stone:[[.83,.78,.68],2], ceiling:[exhibitionColor.plaster,1],
  mat:[[.51,.32,.19],1], light:[[1,.94,.78],5], silk:[[.91,.79,.53],6],
  sheer:[exhibitionColor.silk,9], emerald:[exhibitionColor.emerald,1],
  mountainNear:[[.48,.61,.55],1], mountainMid:[[.60,.71,.66],1], mountainFar:[[.72,.79,.73],1],
  logo:[[1,1,1],7], screen:[[1,1,1],8], art:[[1,1,1],7]
 };

 const vertex = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  attribute vec3 aPos;
  attribute vec3 aNormal;
  attribute vec2 aUV;
  uniform vec3 uEye;
  uniform vec3 uRight;
  uniform vec3 uUp;
  uniform vec3 uForward;
  uniform vec2 uScale;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vUV;
  void main() {
   vec3 delta = aPos-uEye;
   float depth = dot(delta,uForward);
   vPos=aPos; vNormal=aNormal; vUV=aUV;
   gl_Position=vec4(dot(delta,uRight)*uScale.x,dot(delta,uUp)*uScale.y,1.002*depth-.121,depth);
  }
 `;
 const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec2 vUV;
  uniform sampler2D uImage;
  uniform vec3 uTint;
  uniform vec3 uEye;
  uniform float uKind;
  uniform float uTime;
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
   if(uKind>8.5){
    float weave=.95+.05*sin(vUV.x*272.);
    gl_FragColor=vec4(uTint*weave,.32);return;
   }
   if(uKind>7.5){
    // View the original face from the entrance, with no invented reverse.
    // The same source plane is visible from the reverse; full reverse photography is pending.
    vec4 photo=texture2D(uImage,vUV);
    if(photo.a<.5)discard;
    gl_FragColor=vec4(photo.rgb,1.);
    return;
   }
   if(uKind>6.5){
    vec3 rgb=texture2D(uImage,vUV).rgb;
    gl_FragColor=vec4(mix(rgb,fog,falloff*.50),1.);return;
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
   // Slanting daylight and a diffuse pale base, consistent across the wings.
   float stripe=.5+.5*cos(p.z*5.4+p.x*2.9+p.y*.84);
   float daylight=.75+.15*smoothstep(.24,.91,stripe);
   float ambient=uKind<1.5 && n.y<-.5?.89:daylight;
   rgb=mix(rgb,uTint*ambient,.77);
   if(uKind>1.5 && uKind<2.5 && n.y>.2){
    float contact=ellipse(vec2(p.x-(${screen.x}),p.z-(${screen.z})),vec2(${screenWidth.toFixed(3)},.43));
    rgb*=1.-contact*${localMedia ? '.25' : '.00'};
   }
   gl_FragColor=vec4(mix(rgb,fog,falloff*.18),1.);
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

  box('floor',0,-.09,-11.4,12,.18,35.8);
  box('ceiling',0,4.68,-11.4,12,.22,35.8);
  for(const side of [-1,1]){
   let edge=-29.2;
   for(const wing of wings.filter(w=>w.side===side).sort((a,b)=>a.gate-b.gate)){
    const gapStart=wing.gate-1.35, gapEnd=wing.gate+1.35;
    box('wall',side*6.05,2.3,(edge+gapStart)/2,.30,4.6,gapStart-edge);
    box('wood',side*6.05,4.30,wing.gate,.34,.48,2.78);
    edge=gapEnd;
   }
   box('wall',side*6.05,2.3,(edge+6.5)/2,.30,4.6,6.5-edge);
  }
  for(const wing of wings){
   const span=wing.max-wing.min, mid=(wing.min+wing.max)/2, xc=wing.side*10.75;
   box('floor',xc,-.09,mid,9.5,.18,span);
   box('ceiling',xc,4.68,mid,9.5,.22,span);
   box('dark',wing.side*15.55,2.3,mid,.20,4.6,span);
   box('dark',xc,2.3,wing.min,9.5,4.6,.20);
   box('dark',xc,2.3,wing.max,9.5,4.6,.20);
   for(let z=wing.min+.45;z<wing.max;z+=.42)box('wood',xc,4.54,z,9.4,.13,.064);
   for(const z of [wing.min+2.0,wing.min+4.05,wing.min+6.1]){
    box('wood',wing.side*14.05,4.23,z,2.26,.05,.065);
    panel('sheer',wing.side*14.05,2.45,z,2.18,3.52);
   }
  }
  for(let z=-28.9;z<6.3;z+=.45)box('wood',0,4.53,z,11.85,.12,.063);
  for(const z of [-28,-25.5,-23,-20.5,-18]){
   panel('sheer',-5.24,2.35,z,1.55,3.94,-1);
   panel('sheer',5.24,2.35,z,1.55,3.94,1);
  }
  // Layered silhouettes beyond the painting gallery's celadon silk.
  for(let layer=0;layer<3;layer++){
   const x=-14.76-layer*.21;
   const tones=['mountainNear','mountainMid','mountainFar'];
   let last=1.55;
   for(let i=0;i<45;i++){
    const u=i+1,z=-15.75+i*.25;
    const next=1.62+layer*.43+.31*Math.sin(u*.33+layer*3)+.44*Math.sin(u*.13+layer*1.2)+.105*Math.cos(u*.97);
    quad(tones[layer],[[x,.20,z],[x,.20,z+.25],[x,next,z+.25],[x,last,z]],[1,0,0]);
    last=next;
   }
  }
  // Empty long-scroll study case and furniture at the living arts wing.
  box('wood',-11.95,.42,-14.7,5.7,.84,.75);
  box('stone',-11.95,.86,-14.7,5.68,.055,.72);
  box('wood',-11,.82,-1.45,4.2,.11,1.13);
  for(const x of [-12.73,-9.27])for(const z of [-1.87,-1.03])box('wood',x,.42,z,.12,.84,.12);
  for(const x of [-13.8,-11.9,-10.0])cyl('wood',x,.29,-.26,.27,.58);
  // Original design boards are displayed as archive images, with clean plinths below.
  for(const e of wingExhibits.filter(item=>['motif','silk','ring'].includes(item.id))){
   box('stone',e.x,.46,e.z+.56,1.25,.92,.80);
   frame(localMedia?e.id:e.id+'Label',e.x,2.12,e.z-.22,1.83,1.12);
  }
  frame(localMedia?'journal':'journalLabel',15.48,2.05,-8.3,1.13,1.62,1);
  for(const z of [-6.15,-6.60])panel('sheer',12.23,2.45,z,2.74,3.28);
  panel('mountainLabel',-11.5,1.65,-15.84,2.1,.7);
  // Plain flag-shaped samples indicate future exhibits, with no invented product designs.
  for(const [i,x] of [-14,-12.3,-10.6].entries()){
   const z=-.90-i*.51, top=3.85, bottom=1.75+i*.17, w=.74;
   box('wood',x,top,z,.86,.037,.036);
   const color=i===1?'wall':'sheer';
   quad(color,[[x-w/2,bottom+.25,z],[x+w/2,bottom+.25,z],[x+w/2,top,z],[x-w/2,top,z]],[0,0,1]);
   quad(color,[[x-w/2,bottom+.25,z],[x,bottom,z],[x,bottom+.25,z],[x-w/2,bottom+.25,z]],[0,0,1]);
   quad(color,[[x,bottom,z],[x+w/2,bottom+.25,z],[x+w/2,bottom+.25,z],[x,bottom+.25,z]],[0,0,1]);
  }
  panel('giftsLabel',-12.6,1.7,-3.55,2.1,.7);

  box('dark',0,2.3,6.48,12,4.6,.24);
  box('wall',0,2.3,-29.0,12,4.6,.20);
  for(const x of [-5.84,5.84]){
   const side=x<0?-1:1;
   for(const y of [.105,4.38])box('brass',x,y,-11.4,.044,.03,35.55);
   for(const y of [.066,4.31])box('wood',x,y,-11.4,.125,.095,35.55);
   for(const z of [4.1,2,-2.2,-5.6,-7.8,-12,-14.55,-17.6,-20,-23.5,-26.3]){
    box('wood',x,2.3,z,.23,4.6,.39);
    box('trim',x-side*.132,2.31,z,.034,4.5,.022);
    for(const offset of [-.24,-.32,.24,.32]) box('walnut',x,2.3,z+offset,.15,4.6,.045);
   }
   for(const z of [1,-9,-13,-23,-27])box('light',x-side*.18,4.53,z,.058,.035,2.80);
  }
  for(let k=0;k<3;k++){
   const z=2-k*12;
   box('wood',0,4.48,z,10.9,.23,1.35);
   box('ceiling',0,4.35,z,8.5,.09,.89);
   for(const x of [-4.2,-2.6,0,2.6,4.2])cyl('trim',x,4.29,z,.115,.10);
   for(const x of [-4.2,-2.6,0,2.6,4.2])cyl('light',x,4.23,z,.082,.012);
  }

  // Segment the circular doorway by height, leaving an actual opening in the wall.
  for(const z of doors){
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

  frame('logo',...point.logo,2.56,1.92,-1);
  panel('brandLabel',-5.72,1.53,-2.02,1.58,.56,-1);
  // Suspended loose gold strands. Each strand is a curved 3D strip with its own position.
  for(let strand=0;strand<(localMedia?0:66);strand++){
   const ribbon=(t,offset=0)=>{
    const u=strand/65;
    const width=.93+.24*Math.sin(t*Math.PI);
    return [4.88-t*3.92-.65*Math.sin(Math.PI*2.17*t)+(u-.5)*width+offset,
      4.48-1.83*Math.sin(t*Math.PI*.76)+.28*Math.sin(t*8.+u*.9)+(u-.5)*.68*Math.sin(t*2.8),
      2.34-t*5.95+(u-.5)*.85];
   };
   for(let i=0;i<86;i++){
    const t=i/86,s=(i+1)/86;
    quad('silk',[ribbon(t),ribbon(s),ribbon(s,.010),ribbon(t,.010)],[0,1,0],[[t,strand/66],[s,strand/66],[s,strand/66],[t,strand/66]]);
   }
  }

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

  for(const x of [-4.93,4.93]){
   box('wood',x,2.28,-28.82,.70,4.56,.42);
   for(let i=0;i<9;i++)box('walnut',x+(i-4)*.07,2.28,-28.58,.033,4.54,.060);
   box('brass',x*.888,2.28,-28.88,.037,4.56,.09);
   box('light',x*.886,3.01,-28.817,.017,2.12,.019);
  }
  box('emerald',0,2.35,-28.88,7.94,4.7,.13);
  // A front-face photographic exhibit. The mask follows the original base and frame.
  // Independent stand with a two-sided textile plane and clear passage to the right.
  if (localMedia) {
   const mid=screen.base+screen.h/2;
   panel('screen',screen.x,mid,screen.z,screenWidth,screen.h);
   for(const side of [-1,1]){
    const x=screen.x+side*(screenWidth/2+.055);
    box('stone',x,.045,screen.z,.15,.09,.62);
    box('wood',x,(screen.base+screen.h+.12)/2,screen.z,.064,screen.base+screen.h+.12,.075);
    box('brass',screen.x+side*(screenWidth/2+.012),mid,screen.z,.026,screen.h+.044,.05);
   }
   for(const y of [screen.base,screen.base+screen.h])
    box('brass',screen.x,y,screen.z,screenWidth+.045,.028,.05);
  } else panel('screenLabel',screen.x,screen.base+screen.h*.52,screen.z,1.35,.52);
  frame('art',...point.art,1.89,2.52);
  panel('artLabel',1.89,1.34,-28.60,1.45,.59);
  box('brass',0,.31,-28.69,8.2,.018,.034);
  for(const x of [-1.24,1.24])cyl('trim',x,4.43,-26.72,.09,.17);
  return batches;
 }

 let canvas, gl, mesh, program, locations, camera, display, drawing, lastTime;
 let homeFocus, layerOpen=false, pathTarget=null, area=-1;
 let renderScale=1, slowFrames=0;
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
  gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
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
     const data=new Float32Array(bytes,group.offset,group.count*8);
     const buffer=gl.createBuffer();
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     mesh.push({buffer,tint:group.tint,kind:3,texture:blank,count:group.count});
    }
   }).catch(()=>{if(gl===renderer)report(T('环境装置文件未载入。','環境裝置檔案未載入。','Environmental installation assets are unavailable.'));});
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.83,.85,.77,1);
  gl.uniform1i(locations.uImage,0);
 }

 function report(message){
  const notice=$('#walk-status');
  if(notice)notice.textContent=message;
 }

 function moveTo(index) {
  if(!layerOpen)return;
  if(!Number.isInteger(index)||index<0||index>=roomStarts.length)return;
  camera={...roomStarts[index],pitch:index===2?-.10:0};
  pathTarget=null;
  updateArea();
 }

 function updateArea() {
  const current=roomAt(camera.x,camera.z);
  if(current===area)return;
  area=current;
  $('#walk-current').textContent=hallLabel(area);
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

 function canStand(x,z){
  if(Math.abs(x)>5.50){
   const wing=wings.find(w=>w.side*x>0&&z>w.min+.30&&z<w.max-.30);
   if(!wing||Math.abs(x)>15.15)return false;
   if(Math.abs(x)<6.42&&Math.abs(z-wing.gate)>.97)return false;
   if(wing.id===3&&Math.abs(x+11.95)<3.05&&Math.abs(z+14.7)<.66)return false;
   if(wing.id===4&&wingExhibits.slice(1,5).some(e=>Math.abs(x-e.x)<.81&&Math.abs(z-e.z-.56)<.62&&['motif','silk','ring'].includes(e.id)))return false;
   if(wing.id===5&&Math.abs(x+11)<2.33&&Math.abs(z+1.45)<.86)return false;
   return true;
  }
  if(z>6.08||z< -28.2)return false;
  if(Math.abs(x-screen.x)<screenWidth/2+screen.buffer&&Math.abs(z-screen.z)<.61)return false;
  if(doors.some(door=>Math.abs(z-door)<.53&&Math.abs(x)>1.18))return false;
  if(localMedia && ((Math.hypot(x+3.24,z+1.82)<1.19) ||
    (x>2.35&&x<4.83&&z>-3.87&&z< -2.88) || (x>2.40&&x<4.75&&z>-15.85&&z< -14.42) ||
    (x>4.95&&z>-25.2&&z< -19.88)))return false;
  if(Math.abs(x+3.8)<1.1 && Math.abs(z+11.45)<1.34) return false;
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
  if(advance||side||turn)pathTarget=null;
  if(advance||side)drift(speed*(Math.sin(camera.yaw)*advance+Math.cos(camera.yaw)*side),
    speed*(-Math.cos(camera.yaw)*advance+Math.sin(camera.yaw)*side));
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
  if(reduced()){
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
  if(sheet.open||document.hidden)return;
  step(dt);
  updateArea();
  slowFrames=elapsed>.038?slowFrames+1:Math.max(0,slowFrames-2);
  if(slowFrames>=12){renderScale=Math.max(.55,renderScale*.80);slowFrames=0}
  const ratio=Math.min(1.4,devicePixelRatio||1,1500/canvas.clientWidth,1050/canvas.clientHeight)*renderScale;
  const width=Math.floor(canvas.clientWidth*ratio),height=Math.floor(canvas.clientHeight*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  gl.viewport(0,0,width,height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const eye=position(),r=right(),u=up(),f=forward(),[sx,sy]=projection();
  gl.uniform3fv(locations.uEye,eye);
  gl.uniform3fv(locations.uRight,r);
  gl.uniform3fv(locations.uUp,u);
  gl.uniform3fv(locations.uForward,f);
  gl.uniform2f(locations.uScale,sx,sy);
  gl.uniform1f(locations.uTime,reduced()?0:(time/1000)%100);
  for(const pass of [false,true]){
   gl.depthMask(!pass);
   if(pass){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);}
   for(const {buffer,tint,kind,texture,count} of mesh){
   if((kind===9)!==pass)continue;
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
  }
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  placeHotspot(eye,f,r,u,sx,sy);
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
   pathTarget=null;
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
    step(.075);
   };
   b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>held.delete(b.dataset.move);
   b.onclick=e=>{if(e.detail===0){held.add(b.dataset.move);step(.09);held.delete(b.dataset.move)}};
  }
 }

 function open(start=0){
  if(layerOpen)return;
  homeFocus=document.activeElement;
  layer.hidden=false;
  layer.innerHTML=`<canvas id="walk-canvas" tabindex="0" aria-label="${immersiveLabel()}"></canvas>
   <header class="walk-head"><div class="walk-identity"><img src="${logo}" alt="鳳啟東方 · PHOENIX ORIENTAL"><div><span>鳳啟東方</span><small id="walk-current"></small></div></div>
   <nav class="walk-rooms" aria-label="${T('选择展厅','選擇展廳','Choose room')}">
   ${roomStarts.map((_,i)=>'<button data-a="walk-room-'+i+'" data-room="'+i+'">'+hallLabel(i)+'</button>').join('')}
   ${localMedia?'<button data-a="review-foyer">序廳審樣</button><button data-a="review-classic">經典展架審樣</button>':''}</nav>
   ${btn('return-web',T('返回网页','返回網頁','Back to web'),'walk-exit')}</header>
   <button id="walk-label" type="button" hidden></button>
   <div class="walk-bottom"><div class="walk-info"><div id="walk-exhibits"></div><p class="desktop-instructions">${T('W A S D 行走 · 拖动转向 · E 查看 · Esc 返回','W A S D 行走 · 拖動轉向 · E 查看 · Esc 返回','W A S D to walk · Drag to look · E to inspect · Esc to return')}</p><p class="touch-instructions">${T('按住方向键行走 · 拖动转向','按住方向鍵行走 · 拖動轉向','Hold arrows to walk · Drag to look')}</p><p id="walk-status" role="status"></p></div>
   <div class="walk-pad" aria-label="${T('行走控制','行走控制','Movement controls')}">
   <button data-move="forward" aria-label="${T('前进','前進','Forward')}">↑</button><button data-move="strafe-left" aria-label="${T('左移','左移','Move left')}">←</button><button data-move="backward" aria-label="${T('后退','後退','Back')}">↓</button><button data-move="strafe-right" aria-label="${T('右移','右移','Move right')}">→</button></div></div>`;
  canvas=$('#walk-canvas');display=$('#scroller');
  layerOpen=true;display.inert=true;topbar.inert=true;
  canvas.addEventListener('webglcontextlost',event=>{
   if(!layerOpen||event.target!==canvas)return;
   event.preventDefault();cancelAnimationFrame(drawing);held.clear();
   report(T('3D 已中断，仍可返回网页观展。','3D 已中斷，仍可返回網頁觀展。','3D was interrupted. Web browsing is still available.'));
  });
  try {
   setup();area=-1;lastTime=0;renderScale=1;slowFrames=0;
   moveTo(start);
   bindInput();
   canvas.focus({preventScroll:true});
   drawing=requestAnimationFrame(frame);
  }catch(error){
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
  held.clear();pathTarget=null;
  layerOpen=false;layer.hidden=true;layer.innerHTML='';
  display.inert=false;topbar.inert=false;
  if(gl&&!gl.isContextLost()){
   // Release the context and GPU resources when returning to 2D.
   gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  gl=null;mesh=null;
  homeFocus?.focus({preventScroll:true});
 }

 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!layerOpen||sheet.open)return;
  const key=e.key.toLowerCase();
  if(key==='escape'){close();e.preventDefault();return}
  if(key==='e'){if(!e.repeat)approach();e.preventDefault();return}
  if(movement.has(key)){held.add(key);e.preventDefault()}
 });
 window.addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>held.clear());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)held.clear()});
 return {open,close,moveTo,get active(){return layerOpen}};
})();
