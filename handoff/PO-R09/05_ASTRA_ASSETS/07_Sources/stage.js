(()=>{
'use strict';
const get=new URLSearchParams(location.search), cv=document.querySelector('#view'), W=+(get.get('w')||1280),H=Math.round(W*9/16);
cv.width=W;cv.height=H;
const ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true}),X=1280,Y=720,TAU=Math.PI*2;
const clip=x=>Math.max(0,Math.min(1,x)), remap=(a,b,t)=>clip((t-a)/(b-a)), U=u=>u*u*(3-2*u), sm=(a,b,t)=>U(remap(a,b,t)), sq=(a,b,t)=>{const u=remap(a,b,t);return u*u*u*(u*(6*u-15)+10)}, gauss=(t,c,w)=>Math.exp(-(((t-c)/w)**2)), mix=(a,b,x)=>a+(b-a)*x;
const {sin,cos,PI}=Math;
function load(path){let i=new Image;i.src=path;return i.decode().then(()=>i)}
let plate,grove,hall;
window.ready=Promise.all(['art/gate.png','art/forest.png','art/foyer.png'].map(load)).then(img=>{[plate,grove,hall]=img;return true;});
function stop(g,arr){for(let i=0;i<arr.length;i++)g.addColorStop(i/(arr.length-1),arr[i]);return g}
function line(a,b,w,col,alpha=1){
 ctx.save();ctx.strokeStyle=col;ctx.globalAlpha*=clip(alpha);ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.restore()
}
function brush(path,w,col,alpha=1){
 ctx.save();ctx.strokeStyle=col;ctx.globalAlpha*=clip(alpha);ctx.lineWidth=w;ctx.stroke(path);ctx.restore()
}
function bloom(x,y,w,h,a,shade='255,229,156',mode='screen',rot=0){
 if(a<=0.001)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(w,h);ctx.globalCompositeOperation=mode;
 ctx.globalAlpha*=clip(a);const g=ctx.createRadialGradient(0,0,0,0,0,1);
 for(const [p,f] of [[0,1],[.175,.76],[.45,.29],[.71,.068],[1,0]])g.addColorStop(p,'rgba('+shade+','+f+')');
 ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function glint(x,y,r,op,tint='255,230,143',tilt=0){
 bloom(x,y,r*2,r*1.75,.47*op,tint);bloom(x,y,r*.55,r*.5,.95*op,'255,252,222');
 bloom(x,y,r*1.65,r*.083,.8*op,'255,251,233','screen',tilt);
}
const seed=x=>{let a=sin(85.71*x+8.3)*42934.435;return a-Math.floor(a)};
function dust(t,num,alpha,drive,seedOff=0){
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let n=0;n<num;n++){
  let i=n+seedOff,x0=seed(i*18+1)*1500-750,y0=seed(i*18+2)*920-460;
  let z=seed(i*18+3),a=seed(i*18+4)*TAU,f=1+drive*(.2+.88*z*z),
  x=643+(x0+(13+10*z)*sin(t*.76+a)+10*t)*f,y=350+(y0-(8+23*z)*t+52+sin(t*1.4+a)*8)*f;
  if(x<0||x>X||y<0||y>Y) continue;
  let r=(.5+z*z*1.24)*Math.sqrt(f),o=(.25+.72*(.5+.5*cos(2.5*t+a))**3)*alpha;
  if(r>1.2)bloom(x,y,4*r,4*r,o*.65);
  ctx.globalAlpha=clip(o);ctx.fillStyle='#ffedae';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 }ctx.restore()
}
function ray(x,y,slant,w,reach,alpha){
 ctx.save();ctx.translate(x,y);ctx.rotate(slant);ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;
 ctx.fillStyle=stop(ctx.createLinearGradient(-w,0,w,0),['#fff0c000','#ffedc05c','#ffffe4','#ffffe470','#fff0c000']);ctx.fillRect(-w,0,w,reach);ctx.restore()
}
function atlas(im,x,y,px,py,s){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.translate(-px,-py);ctx.drawImage(im,0,0)
}
function interior(time){
 const t=time-.174;
 // A long-lens approach to the second bronze ring, followed by a match into the foyer.
 const p=sm(4.52,6.47,t),f=sm(6.13,6.55,t),w=sq(5.14,6.68,t),sx=.825+.012*p+1.20*w*w;
 const cx=659-23*p,cy=479-100*p;
 if(f<1){
 atlas(grove,cx,cy,893,553,sx);
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<12;i++)ray(1182+seed(i+21)*275+22*sin(.81*t+i),-140,.735+seed(i)*.2,18+seed(i+81)*88,1640,.013+seed(i+39)*.044);
 ctx.restore();
 bloom(1113,88,490,286,.19+.065*sin(t*3),'255,248,219');bloom(888,544,255,222,.09+.25*sm(5.6,6.42,t));
 // Threads quiver at the loom.
 for(let i=0;i<26;i++){let x=231+i*6.6;line([x,334+(x-231)*.235],[x+13+sin(t*3+i/12)*1.6,556],.78,'#fffbe6',.11+.17*(.5+.5*sin(5*t-i/6)))}
 ctx.restore();
 }
 if(f>0){
 let e=sm(6.08,7.07,t),hs=.795+.081*e;
 ctx.save();ctx.globalAlpha=f;
 atlas(hall,637,384-8*e,819,500,hs);
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<36;i++){
  const a=seed(i+55),b=seed(i+111);
  const path=new Path2D();path.moveTo(431,310);
  path.bezierCurveTo(601+45*a,140+140*b+18*sin(3*t+b),685,199+142*a,867+30*b,209+112*a);
  path.bezierCurveTo(1190,382-152*a,1310+120*b,32+119*b+26*sin(2.25*t+a*3),1662,3+157*b);
  brush(path,.65+.38*a,'#fff2b6',.12+.19*sin(2.15*t+b*2)**2)
 }
 ctx.restore();bloom(433,313,330,224,.21);bloom(811,481,194,178,.09,'255,253,232');
 const arrival=sm(6.23,6.99,t);
 glint(439+(arrival*854),307-95*arrival-49*sin(PI*arrival),22,.6*sin(PI*arrival),'255,239,201',-.08);
 ctx.restore();ctx.restore();
 }
 let exchange=gauss(t,6.306,.169);
 bloom(646,330,1100,912,exchange*.17,'255,249,219');bloom(866,81,927,790,.10*exchange,'255,251,240');
 dust(t,61,sm(4.25,5.32,t)*.29,2.75*p,10);
}
const aperture=new Path2D('M 645 245 Q 725 226 799 263 Q 845 282 896 262 Q 965 226 1056 245 L 1056 812 L 645 812 Z');

function camera(t){
 const sc=.793+.059*sq(.04,1.42,t)-.055*sq(1.5,2.89,t)+.013*sq(2.89,3.7,t);
 const drive=remap(3.81,5.68,t),dz=drive*drive*(1.26-.26*drive);
 const f=1020,z=Math.max(42,f/sc-1360*dz);
 const s=f/z,cx=640,cy=342;
 const tx=cx-846*s,ty=cy-(451+76*drive)*s;
 return {s,f,z,tx,ty,cx,cy,drive}
}
function pano(cam){ctx.translate(cam.tx,cam.ty);ctx.scale(cam.s,cam.s)}
function glass(cam,t,side){
 const {f,z,tx,ty,s}=cam;
 const eyeX=(640-tx)/s,eyeY=(360-ty)/s;
 const turn=sm(3.70,5.30,t),a=turn*PI*.562,hinge=side<0?645:1056,span=side<0?202:209;
 const m=(u,v,depth=0)=>{
   let wz=u*span*sin(a)+depth*cos(a), q=z/(z+wz);
   return [eyeX+q*((hinge-side*u*span*cos(a)+depth*side*sin(a))-eyeX),eyeY+(v-eyeY)*q]
 };
 const panel=new Path2D();
 [m(0,210),m(0,811),m(1,811),m(1,210)].forEach(([x,y],i)=>i?panel.lineTo(x,y):panel.moveTo(x,y));panel.closePath();
 const edge=m(1,485)[0],d=Math.abs(edge-hinge);
 if(d>1){
 ctx.save();ctx.clip(panel);
 let wash=ctx.createLinearGradient(hinge,0,edge,0);
 const density=.28+.42*Math.sin(a);
 wash.addColorStop(0,'rgba(133,168,146,'+(.36+density*.65)+')');
 wash.addColorStop(.45,'rgba(199,221,196,'+density+')');
 wash.addColorStop(.83,'rgba(247,242,219,'+(.18+density*.45)+')');
 wash.addColorStop(1,'rgba(175,202,183,'+(.32+density*.64)+')');
 ctx.fillStyle=wash;ctx.fillRect(362,200,1011,671);
 let shine=ctx.createLinearGradient(hinge-side*d*(.12+.71*turn),600,hinge-side*d*(.47+.63*turn),589);
 stop(shine,['#fffcdf00','#ffface27','#fffdfc74','#fffcdf02']);ctx.fillStyle=shine;ctx.fillRect(380,191,940,680);
 // fine vertical silk and curving inlaid thread, projected on each hinge
 for(let i=1;i<83;i++){
   const u=i/83;line(m(u,224),m(u,811),.41,'#fffbd9',.035+.19*seed(i))
 }
 for(let i=0;i<19;i++){
  const u=i/18;let path=new Path2D();
  path.moveTo(...m(0,723+67*u));path.bezierCurveTo(...m(.4,714+44*u),...m(.57,652+103*u),...m(.88,765+31*u));
  brush(path,.88,'#fffde3',.28*(1-u*.7))
 }
 ctx.restore();
 }
 const g=stop(ctx.createLinearGradient(edge,240,edge,810),['#906a32','#e2c084','#fff2c6','#bc9353','#f6e8bb','#91662e']);
 line(m(0,810),m(1,810),5,g);line(m(0,807),m(1,807),1.3,'#fff3d8');
 // Projection of the upper rail and reflected undersides of the golden channel
 const edgeWeight=2.6+3.2*sin(a),fade=sm(3.55,4.12,t);
 const crown=225.5;
 line(m(0,crown),m(1,crown),6,'#785633',.82);
 line(m(0,crown),m(1,crown),4,'#e3bc74',.96);
 line(m(0,crown+1.8),m(1,crown+1.8),1,'#fff4ce');
 const y0=226;
 ctx.save();
 ctx.globalAlpha=fade;
 line(m(1,y0),m(1,811),edgeWeight+1.65,'#514623',.72);
 line(m(1,y0),m(1,811),edgeWeight,g);
 line(m(1,y0,2),m(1,811,2),1.35,'#fffce3');
 ctx.restore();
 if(d>1){
 // Soft light at the threshold, dark along the contact edge.
 ctx.save();
 const start=m(0,810),end=m(1,810);
 const ang=Math.atan2(end[1]-start[1],end[0]-start[0]);
 const len=Math.hypot(end[1]-start[1],end[0]-start[0]);
 const mx=(start[0]+end[0])/2,my=(start[1]+end[1])/2;
 bloom(mx,my+3,len*.79,9,.47,'74,61,43','multiply',ang);
 bloom(mx,my+6,len*.71,22,.22,'90,89,61','multiply',ang);
 glint(...end,13,turn*.57,'255,223,158',ang);
 ctx.restore()
 }
 const glow=gauss(t,4.21,.48);
 bloom(edge,527,16+24*turn,481,.27*glow);glint(...m(1,300+432*sm(3.92,4.95,t)),16,.52*glow,'255,219,144',1.53);
}
// Gauze is an independent suspension. A shallow track takes the ring up
// into the lintel while the glass leaves hinge into the forest.
function silk(cam,t){
 const up=sq(3.67,4.84,t), r=143;
 if(up>=1)return;
 ctx.save();
 const g=new Path2D('M 620 247 Q 730 217 799 263 Q 845 282 896 262 Q 965 226 1070 245 L 1070 812 L 620 812 Z');
 ctx.clip(g);ctx.translate(846,451-388*up);ctx.scale(1-.04*up,1-.27*up-.681*sm(.65,1,up));
 const circle=(x,y,r)=>{const p=new Path2D;p.arc(x,y,r,0,TAU);return p};
 const rim=circle(0,0,r);
 ctx.save();ctx.clip(rim);
 const tint=ctx.createRadialGradient(-10,-30,21,0,0,r);
 stop(tint,['#fffdf578','#fbfaf157','#fffdf548','#ffffe968']);
 ctx.fillStyle=tint;ctx.fillRect(-r,-r,2*r,2*r);
 ctx.lineWidth=.65;
 for(let n=-108;n<=108;n++){
  let v=n*1.38,a=.05+.08*seed(n);
  line([-r,v],[r,v+1.7],.6,'#fffbef',a);
  line([v,-r],[v+.8,r],.72,'#fffef1',.05+.13*seed(n+125));
 }
 const flow=sm(.78,1.74,t);
 for(let n=0;n<21;n++){
  let p=new Path2D(),f=n/21;
  p.moveTo(-157,34+27*f);
  p.bezierCurveTo(-78,120+48*f,55,72+52*f+8*flow,157,3+88*f);
  brush(p,.67,'#ffffed',.14+.14*f);
 }
 ctx.restore();
 const gil=stop(ctx.createLinearGradient(-126,-86,110,120),['#8c663b','#f3d59c','#e0c076','#fff8cf','#ab8041','#eacd92','#946934']);
 brush(rim,3.3,'#312418',.24);
 brush(rim,2.12,gil,.99);brush(circle(0,0,141.6),.72,'#fffdf1',.95);
 brush(circle(0,0,138.4),.5,'#c8934b',.65);
 const a=sm(.60,1.78,t),refract=sm(.60,1.12,t)*(1-sm(1.40,1.93,t));
 glint(143*cos(PI*(1.06+.84*a)),143*sin(PI*(1.06+.84*a)),15,.36*refract,'255,218,122',-.55);
 ctx.restore();
}
function gate(t,cam){
 const {s,cx,cy,drive}=cam;
 ctx.save();pano(cam);
 ctx.save();const cover=new Path2D(aperture);cover.rect(-2,-2,1679,947);ctx.clip(cover,'evenodd');ctx.drawImage(plate,0,0);ctx.restore();
 ctx.save();ctx.clip(aperture);
 glass(cam,t,-1);glass(cam,t,1);
 ctx.restore();
 // White silk takes the contrast of the sunlit forest down one stop.
 const shade=sm(.75,1.65,t)*(1-sm(3.75,4.94,t));
 const wash=.02+.16*shade;
 ctx.fillStyle='rgba(7,38,33,'+wash+')';ctx.fillRect(0,0,1672,941);
 bloom(1206+42*cos(t*1.31),45,440,407,.095+.035*sin(t*2),'255,248,219');
 bloom(324,766,140,169,.10+.07*sin(t*3));bloom(1398,781,162,179,.12+.04*sin(t*2.34));
 for(let i=0;i<48;i++){
  let phase=seed(i+17)*TAU,x=(i%2===0?0:1467)+seed(i+88)*212+sin(t*1.4+phase)*7;
  let y=869+seed(i+12)*72+sin(t*1.2+i)*1.4;
  bloom(x,y,4+seed(i)*17,1.44,.52*Math.pow(.5+.5*sin(t*3.35+phase),3),'255,247,213');
 }
 silk(cam,t);
 const touch=gauss(t,4.04,.195);
 // A small reflection follows the passing tail down the meeting stiles.
 const k=sm(3.78,4.35,t);
 if(k>0&&k<1){
  const a=sm(3.70,5.30,t)*PI*.562;
  for(const [hinge,span] of [[645,202],[1056,-209]]){
   const q=cam.z/(cam.z+Math.abs(span)*sin(a));
   const xx=(640-cam.tx)/cam.s;
   const yy=(360-cam.ty)/cam.s;
   const xp=xx+(hinge+span*cos(a)-xx)*q,yp=yy+(263+544*k-yy)*q;
   glint(xp,yp,15,.78*Math.pow(sin(PI*k),.6),'255,221,134',1.53);
   bloom(xp,yp,8,97,.5*sin(PI*k),'255,250,211');
  }
 }
 bloom(847,531,24,300,.39*touch,'255,219,142');
 bloom(848,823,263,26,.27*touch);
 ctx.restore();
}
let curve=[],bird;
function trail(t){
 const units=t*24;
 const op=sm(1.45,1.95,t)*(1-sm(4.26,4.86,t))+.64*sm(4.86,5.79,t)*(1-sm(6.06,6.98,t));
 if(op<.01||!curve.length)return;
 const at=q=>{
  const f=Math.floor(q),l=curve[Math.max(0,f)],r=curve[Math.min(curve.length-1,Math.max(0,f+1))];
  return [mix(l[0],r[0],q-f),mix(l[1],r[1],q-f)];
 };
 ctx.save();
 const n=59,span=(.38+1.37*sm(1.93,3.67,t))*(1-.77*sm(3.64,4.79,t));
 for(let k=-3;k<=3;k++) {
  let last=null,ss=seed(k*27);
  for(let j=0;j<=n;j++){
   const v=j/n,q=units-24*span*v-2-ss*.86;
   if(q<37)continue;
   const [x,y]=at(q),[x1,y1]=at(q+.4),dx=x1-x,dy=y1-y,l=Math.sqrt(dx*dx+dy*dy+.001);
   const w=k*(2.5+2*sin(q*.096+k*.29-t*2.6))*(.25+v)+14*Math.sin(v*4.83+q*.06)*v;
   const p=[x+w*dy/l,y-w*dx/l+v*v*26];
   if(last){
    const alpha=op*((1-v)**.95)*Math.min(1,v*24);
    if(!k)line(last,p,3.3,'#9c6230',.18*alpha);
    line(last,p,k===0?1.9:.88,k===-1?'#d09341':k===0?'#ffedb2':'#ffdda0',(k?.48:.94)*alpha)
   }
   last=p;
  }
 }
 ctx.restore()
}
function render(t){
 ctx.setTransform(W/X,0,0,H/Y,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.fillStyle='#d4ddce';ctx.fillRect(0,0,X,Y);
 // Apply the same lens push to every layer as the eye opens.
 const dolly=1+.36*(sq(.04,1.04,t)-sq(1.04,1.73,t));
 ctx.translate(640,342);ctx.scale(dolly,dolly);ctx.translate(-640,-342);
 const cam=camera(t);interior(t);if(cam.z>46)gate(t,cam);
 ctx.save();ctx.globalCompositeOperation='multiply';
 const v=ctx.createRadialGradient(650,330,260,643,344,808);v.addColorStop(0,'#ffffff');v.addColorStop(.68,'#f6f7f4');v.addColorStop(1,'#d1d9cd');ctx.fillStyle=v;ctx.fillRect(0,0,X,Y);ctx.restore();
 trail(t);
 if(bird){
  ctx.save();
  const cast=sm(0,1,1-sm(.965,1.5,t));
  if(cast>0){
   ctx.shadowColor='rgba(61,38,13,'+.29*cast+')';ctx.shadowOffsetY=3;ctx.shadowBlur=6;
  }
  ctx.drawImage(bird,0,0,X,Y);ctx.restore()
 }
}
window.frame=async(n,empty)=>{
 if(!empty){
  if(!curve.length)curve=window.motion;
  bird=await load('rgba/'+String(n).padStart(4,'0')+'.png');
 }
 render(n/24);
};
})();
