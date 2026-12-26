'use strict';

// The approved image is a still welcome screen. Movement uses museumWalk.
const timeGate=(()=>{
 const root=$('#time-gate'),walk=$('#walk'),canvas=$('#gate-image');
 const seal=$('#gate-seal'),call=$('#gate-call'),direct=$('#gate-direct'),back=$('#gate-web');
 const notice=root.querySelector('[role=status]'),language=$('#gate-lang'),retry=$('#gate-retry');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let state='hidden',token=0,raf=0,timer=0,poster=null,withFlight=false;
 const active=()=>!root.hidden;
 const label=()=>T('凤启时光之门','鳳啟時光之門','The Gate of Time');
 function text(){
  document.documentElement.lang=['zh-Hans','zh-Hant','en'][lang];
  language.selectedIndex=lang;
  $('#gate-title').textContent=label();
  call.textContent=reduced.matches?T('轻触圆徽入馆','輕觸圓徽入館','Touch the seal to enter'):
   T('轻触圆徽，唤醒丝凤','輕觸圓徽，喚醒絲鳳','Touch the seal to awaken the phoenix');
  seal.setAttribute('aria-label',call.textContent);
  direct.innerHTML=(state==='idle'||state==='error'?T('直接入馆','直接入館','Enter directly'):T('跳过','略過','Skip'))+icon('right');
  back.textContent=T('网页观展','網頁觀展','Web gallery');
  retry.textContent=T('重试','重試','Retry');
 }
 function phase(name,message=''){
  state=root.dataset.phase=name;notice.textContent=message;
  retry.hidden=name!=='error';
  const idle=name==='idle';
  seal.disabled=call.disabled=language.disabled=!idle;
  direct.disabled=name==='entering'||(name==='waiting'&&!withFlight);
  text();
 }
 function image(path,priority){
  const img=new Image();
  img.fetchPriority=priority;img.decoding='async';img.src='gate/'+path+'.webp';
  return img.decode().then(()=>img);
 }
 function fit(){
  const density=Math.min(devicePixelRatio||1,1.8);
  const width=Math.max(640,Math.min(1536,Math.round(canvas.getBoundingClientRect().width*density/16)*16));
  if(canvas.width!==width){canvas.width=width;canvas.height=width*9/16}
 }
 function clearRun(){
  ++token;cancelAnimationFrame(raf);clearTimeout(timer);poster=null;withFlight=false;
 }
 function unlock(){
  walk.inert=false;
  document.documentElement.classList.remove('gate-pending');
  topbar.inert=scroller.inert=museumWalk.active;
 }
 function web(){
  clearRun();
  root.hidden=true;root.style.opacity='';
  if(museumWalk.active)museumWalk.close();
  unlock();
  if(!room.firstElementChild||$('header select')?.selectedIndex!==lang)render();
  $('#scroller').scrollTop=0;
  $('[data-a=threshold]')?.focus({preventScroll:true});
 }
 function failed(reason){
  clearRun();
  if(museumWalk.active)museumWalk.close();
  walk.inert=true;topbar.inert=scroller.inert=true;
  root.style.opacity='';
  phase('error',reason);retry.focus({preventScroll:true});
 }
 function paintPoster(){
  if(!poster)return;
  fit();canvas.getContext('2d').drawImage(poster,0,0,canvas.width,canvas.height);
 }
 function loadGate(id){
  image('front','high').then(plate=>{
   if(token!==id)return;
   poster=plate;paintPoster();
   root.dataset.loaded='true';
   if(state==='idle')notice.textContent='';
  }).catch(()=>{
   if(token===id&&state==='idle')failed(T('入口画面加载失败，可直接入馆。','入口畫面載入失敗，可直接入館。','Artwork unavailable. You can enter directly.'));
  });
 }
 function show(){
  clearRun();
  const id=token;
  root.hidden=false;root.style.opacity='';
  document.documentElement.classList.add('gate-pending');
  walk.inert=true;topbar.inert=scroller.inert=true;
  delete root.dataset.loaded;
  phase('idle',T('正在载入时光之门…','正在載入時光之門…','Loading the gate…'));
  fit();loadGate(id);
  if(document.activeElement!==document.body)seal.focus({preventScroll:true});
 }
 function openWalk(){
  if(museumWalk.active)return;
  museumWalk.open(withFlight?-1:0);
  walk.inert=true;
  timer=setTimeout(()=>{if(active()&&!painted())failed(T('展馆加载超时，请重试或选择网页观展。','展館載入逾時，請重試或選擇網頁觀展。','The gallery took too long to load. Retry or browse the web gallery.'))},55000);
 }
 function painted(){
  const data=$('#walk-canvas')?.dataset;
  return data?.painted==='true'&&(!withFlight||data.astra==='ready');
 }
 function finish(){
  const id=token;
  phase('entering');clearTimeout(timer);
  walk.inert=false;root.style.opacity='0';
  const exit=()=>{
   if(token!==id)return;
   root.hidden=true;
   if(withFlight)museumWalk.beginFlight();
   clearRun();unlock();canvas.width=canvas.height=1;
   $('#walk-canvas')?.focus({preventScroll:true});
  };
  if(reduced.matches)exit();
  else timer=setTimeout(exit,340);
 }
 function tick(){
  if(!active()||document.hidden||state==='error'||state==='entering')return;
  if(state==='waiting'&&!museumWalk.active)openWalk();
  const failure=$('#walk-canvas')?.dataset.sceneFailed;
  if(failure){
   failed(failure==='webgl'?T('当前设备无法开启 3D，可选择网页观展。','目前裝置無法開啟 3D，可選擇網頁觀展。','3D is unavailable. Choose the web gallery.'):
    T('展馆载入中断，可重试或选择网页观展。','展館載入中斷，可重試或選擇網頁觀展。','Loading was interrupted. Retry or choose the web gallery.'));
   return;
  }
  if(state==='waiting'&&painted())return finish();
  raf=requestAnimationFrame(tick);
 }
 function skip(){
  if(!active()||state==='entering'||(state==='waiting'&&!withFlight))return;
  clearRun();
  if(museumWalk.active)museumWalk.close();
  walk.inert=true;topbar.inert=scroller.inert=true;
  phase('waiting',T('正在打开序厅…','正在開啟序廳…','Opening the foyer…'));
  back.focus({preventScroll:true});
  raf=requestAnimationFrame(tick);
 }
 function wake(){
  if(state!=='idle'||!active())return;
  if(reduced.matches){skip();return}
  withFlight=true;
  phase('waiting',T('正在载入实时入口…','正在載入即時入口…','Loading the 3D entrance…'));
  direct.focus({preventScroll:true});raf=requestAnimationFrame(tick);
 }
 function key(e){
  if(!active())return;
  if(e.target===language){e.stopImmediatePropagation();return}
  const k=e.key.toLowerCase();
  if(k==='escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)(state==='waiting'&&withFlight?skip:web)();return}
  if(e.target.tagName==='BUTTON'&&(k==='enter'||k===' '))return;
  if(['w','arrowup','enter',' '].includes(k)){
   e.preventDefault();if(!e.repeat)wake();
  }
  if(k!=='tab')e.stopImmediatePropagation();
 }
 seal.onclick=call.onclick=wake;
 direct.onclick=skip;back.onclick=web;retry.onclick=show;
 language.onchange=()=>{lang=language.selectedIndex;text();if(room.firstElementChild)render()};
 window.addEventListener('keydown',key,true);
 root.querySelector('.gate-view').addEventListener('wheel',e=>{
  if(e.deltaY>15&&!e.ctrlKey)wake();
 },{passive:true});
 let finger=null;
 root.addEventListener('touchstart',e=>{finger=e.touches.length===1?e.touches[0].clientY:null},{passive:true});
 root.addEventListener('touchend',e=>{if(finger!==null&&finger-e.changedTouches[0].clientY>52)wake();finger=null},{passive:true});
 document.addEventListener('visibilitychange',()=>{
  if(!active()||state!=='waiting')return;
  cancelAnimationFrame(raf);if(!document.hidden)raf=requestAnimationFrame(tick);
 });
 window.addEventListener('resize',()=>{if(active())paintPoster()});
 reduced.addEventListener('change',()=>{if(active()&&reduced.matches&&withFlight)skip()});
 return {show,web};
})();
if(location.hash==='#web')timeGate.web();else timeGate.show();
