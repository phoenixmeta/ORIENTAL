'use strict';

// The same walkable footprint governs free movement and assisted returns.
function r08Path(start, goals, canStand){
 const spacing=.22, radius=2;
 const key=(x,z)=>x+','+z;
 const onGrid=([x,z])=>[Math.round(x/spacing),Math.round(z/spacing)];
 const point=([x,z])=>[x*spacing,z*spacing];
 const cost=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function clear(a,b){
  const n=Math.max(1,Math.ceil(cost(a,b)/.09));
  for(let i=0;i<=n;i++)if(!canStand(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;
  return true;
 }
 function nearest(pos){
  const [x,z]=onGrid(pos);
  let best=null,bestDistance=Infinity;
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
   const cell=[x+i,z+j],p=point(cell),distance=cost(pos,p);
   if(distance<bestDistance&&clear(pos,p)){best=cell;bestDistance=distance;}
  }
  return best;
 }
 function segment(from,to){
  if(clear(from,to))return [to];
  const a=nearest(from),b=nearest(to);
  if(!a||!b)return [];
  const first={cell:a,g:0,f:cost(a,b),previous:null};
  const open=[first],best=new Map([[key(...a),0]]);
  const target=key(...b);
  while(open.length){
   let at=0;
   for(let i=1;i<open.length;i++)if(open[i].f<open[at].f)at=i;
   const cur=open.splice(at,1)[0];
   const id=key(...cur.cell);
   if(id===target){
    const trail=[to];
    for(let c=cur;c;c=c.previous)trail.unshift(point(c.cell));
    const concise=[];
    let start=from;
    for(let i=0;i<trail.length;i++){
     let last=i;
     for(let j=i+1;j<trail.length&&clear(start,trail[j]);j++)last=j;
     start=trail[last];concise.push(start);i=last;
    }
    return concise;
   }
   if(cur.g>best.get(id))continue;
   for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
    if(!dx&&!dz)continue;
    const targetCell=[cur.cell[0]+dx,cur.cell[1]+dz];
    const nextId=key(...targetCell),g=cur.g+Math.hypot(dx,dz);
    if(best.has(nextId)&&best.get(nextId)<=g+1e-6)continue;
    if(!clear(point(cur.cell),point(targetCell)))continue;
    best.set(nextId,g);open.push({cell:targetCell,g,f:g+cost(targetCell,b),previous:cur});
   }
  }
  return [];
 }
 const path=[];
 for(const goal of goals){
  const steps=segment(start,goal);
  if(!steps.length)return [];
  path.push(...steps);start=goal;
 }
 return path;
}
