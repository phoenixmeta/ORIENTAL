'use strict';
(() => {
 const app = document.querySelector('#museum');
 const museumBase = new URL('../', document.currentScript.src);
 const media = path => new URL(path, museumBase).href;
 const home = media('../');
 const about = media('../about.html');
 const identity = media('../assets/identity.webp');
 const isHall = key => Object.hasOwn(HALLS, key);
 let locale = localStorage.getItem('phoenix-museum-language') === 'en' ? 'en' : 'zh';
 let renderedRoute = '';
 let gateSession;
 const copy = (zh, en) => locale === 'en' ? en : zh;
 const choose = pair => copy(...pair);
 const label = key => choose(HALLS[key].place) + ' · ' + choose(HALLS[key].name);
 const logo = `<img src="${identity}" alt="鳳啟東方 · PHOENIX ORIENTAL" width="64" height="48">`;
 const forest = media('immersive/forest.webp');
 const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const route = () => {
  const key = location.hash.slice(1);
  if (key === 'garden' || key === 'web') return 'garden';
  return isHall(key) ? key : 'gate';
 };

 function header(key) {
  return `<header class="masthead"><a class="identity" href="${home}">${logo}<span><strong>鳳啟東方</strong><small>PHOENIX ORIENTAL</small></span></a>
   <nav aria-label="${copy('展館導覽','Museum navigation')}">
   <a class="about-link" href="${about}">${copy('品牌與展藏','About & collections')}</a>
   ${key !== 'gate' && key !== 'garden' ? `<a class="garden-link" href="#garden">${copy('八方導覽','Garden map')}</a>` : ''}
   <button class="locale" type="button" data-action="language" aria-label="${copy('Switch to English','切換繁體中文')}" lang="${copy('en','zh-Hant')}">${copy('EN','繁體')}</button></nav></header>`;
 }
 function gate() {
  return `<section class="threshold" aria-labelledby="view-heading">
   <div class="gate-media">
    <img class="gate-still" src="${media('gate/front.webp')}" alt="" fetchpriority="high">
    <video id="gate-motion" playsinline muted preload="none" aria-hidden="true"></video>
    <img class="gate-forest" src="${forest}" alt="">
   </div>
   <button type="button" class="gate-seal" aria-label="${copy('啟門入境','Open the gate')}" data-action="open-gate"><span></span></button>
   <div class="gate-caption"><span class="eyebrow">${copy('鳳啟東方 · 五行繡境','PHOENIX ORIENTAL · THE EMBROIDERY GARDEN')}</span>
    <h1 id="view-heading" tabindex="-1">${copy('鳳啟時光之門','The Phoenix Gate of Time')}</h1>
    <p>${copy('以茶傳和，以繡承脈。','Through tea, harmony. Through embroidery, heritage.')}</p>
    <p class="mode-note">${copy('2D 影像導覽 · 7.2 秒','2D film preview · 7.2 seconds')}</p>
    <div class="gate-actions"><button class="primary" data-action="open-gate">${copy('啟門入境','Open the gate')} <span aria-hidden="true">↗</span></button>
     <a class="quiet" href="#garden">${copy('直達八方導覽','Go to the garden map')} <span aria-hidden="true">→</span></a></div>
    <p id="gate-status" class="visually-hidden" role="status"></p>
   </div>
  </section>`;
 }
 function garden() {
  const points = GARDEN_ORDER.map(key => {
   const hall = HALLS[key];
   return `<a class="hotspot" href="#${key}" data-room="${key}" aria-label="${escape(label(key))}" style="--x:${hall.point[0]}%;--y:${hall.point[1]}%"><i aria-hidden="true"></i><span>${choose(hall.name)}</span></a>`;
  }).join('');
  const mobileHalls = GARDEN_ORDER.map((key, index) => {
   const hall = HALLS[key];
   return `<a href="#${key}" aria-label="${escape(label(key))}"><small>${String(index+1).padStart(2,'0')}</small><span>${choose(hall.place)}<strong>${choose(hall.name)}</strong></span><i aria-hidden="true">↗</i></a>`;
  }).join('');
  const trigrams = ['☵','☶','☳','☴','☲','☷','☱','☰'];
  const circle = trigrams.map((symbol,i) => {
   const angle = i * Math.PI / 4;
   return `<span style="--x:${50+42*Math.sin(angle)}%;--y:${50-39*Math.cos(angle)}%">${symbol}</span>`;
  }).join('');
  const feathers = [[42,20],[36,25],[35,32],[37,40],[58,20],[65,25],[67,32],[64,40]].map(([x,y],i) =>
   `<i style="--x:${x}%;--y:${y}%;--wait:${i*.55}s"></i>`).join('');
  return `<section class="garden-layout" aria-labelledby="view-heading">
     <div class="garden-copy"><p class="eyebrow">PHOENIX ORIENTAL</p>
      <h1 id="view-heading" tabindex="-1">${copy('八方來風','Eight Directions')}</h1>
      <p class="garden-deck">${copy('五館三廊，循水尋繡。','Five pavilions and three corridors, linked by water and silk.')}</p>
      <dl class="garden-keys"><div><dt>${copy('天','Sky')}</dt><dd>${copy('鳳生八象','Phoenix and eight silk feathers')}</dd></div><div><dt>${copy('人','People')}</dt><dd>${copy('八方來風','Eight paths through the garden')}</dd></div><div><dt>${copy('地','Earth')}</dt><dd>${copy('八卦藏紋','Trigrams in pale gold')}</dd></div></dl>
      <p class="map-hint">${copy('輕觸圖中的館或廊，即可入內。','Select a pavilion or corridor on the map.')}</p>
      <a class="quiet map-return" href="#gate">← ${copy('返回時光之門','Back to the gate')}</a>
     </div>
     <figure class="garden-frame">
       <div class="garden-art" data-parallax>
        <img class="garden-image" src="${media('immersive/garden.webp')}" width="1536" height="1024" alt="${copy('八片絲羽環繞中央鳳凰，五館三廊沿水展開','Eight silk feathers encircle a phoenix, with five pavilions and three corridors around the water')}">
        <div class="water-glow" aria-hidden="true"></div>
        <div class="feather-lights" aria-hidden="true">${feathers}</div>
        <div class="trigram-ring" aria-hidden="true">${circle}<img src="${identity}" alt=""></div>
        ${points}
       </div>
       <figcaption>${copy('根在潮州　翼在深圳　窗在香港','Chaozhou roots · Shenzhen wings · Hong Kong window')}</figcaption>
     </figure>
     <nav class="mobile-hall-list" aria-label="${copy('八方館廊列表','Pavilions and corridors')}">${mobileHalls}</nav>
    </section>`;
 }
 function hall(key) {
  const room = HALLS[key];
  const links = (room.stops || []).map(next => `<a class="quiet" href="#${next}">${escape(label(next))} →</a>`).join('');
  const next = key === 'fire' ? `<a class="quiet" href="#lifestyle">${copy('錦繡生活','Everyday Life')} →</a>`
   : key === 'lifestyle' ? `<a class="quiet" href="#wood">${escape(label('wood'))} →</a>` : '';
  return `<article class="exhibition public-exhibition">
   <section class="room-opening" aria-labelledby="view-heading">
    <figure class="room-art" data-parallax>
      <img src="${media(room.image)}" alt="">
      <div class="silk-light" aria-hidden="true"></div>
      <figcaption class="concept-caption">${copy('五行繡境 · 場景意象','The Embroidery Garden · Concept art')}</figcaption>
    </figure>
    <div class="room-copy">
     <a class="quiet room-back" href="#garden">← ${copy('八方導覽','Garden map')}</a>
     <p class="eyebrow">${choose(room.place)}</p>
     <h1 id="view-heading" tabindex="-1">${choose(room.name)}</h1>
     <p class="room-line">${choose(room.line)}</p>
     <p class="room-introduction">${choose(room.introduction)}</p>
     ${room.chapters ? `<ul class="hall-chapters">${room.chapters.map(([zh,en,textZh,textEn])=>`<li><strong>${copy(zh,en)}</strong><p>${copy(textZh,textEn)}</p></li>`).join('')}</ul>` : ''}
     <div class="corridor-links">${links}${next}</div>
    </div>
   </section>
  </article>`;
 }
 function enhanceParallax() {
  if (!matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) return;
  for (const picture of app.querySelectorAll('[data-parallax]')) {
   picture.onpointermove = e => {
    const bounds = picture.getBoundingClientRect();
    picture.style.setProperty('--light-x', (e.clientX-bounds.left)/bounds.width*100+'%');
    picture.style.setProperty('--light-y', (e.clientY-bounds.top)/bounds.height*100+'%');
   };
  }
 }
 function render({preserveScroll=false} = {}) {
  const key = route();
  gateSession?.abort();
  document.documentElement.lang = copy('zh-Hant','en');
  document.body.dataset.scene = key;
  const view = key === 'gate' ? gate() : key === 'garden' ? garden() : hall(key);
  app.innerHTML = header(key) + `<main id="museum-content">${view}</main><div class="scene-veil" aria-hidden="true"></div>`;
  enhanceParallax();
  if (!preserveScroll) window.scrollTo(0,0);
  if (renderedRoute) document.querySelector('#view-heading').focus({preventScroll:true});
  renderedRoute = key;
 }

 function playGate() {
  const threshold = document.querySelector('.threshold');
  if (threshold.dataset.phase) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
   location.hash = 'garden';
   return;
  }
  gateSession = new AbortController();
  const {signal} = gateSession;
  const motion = document.querySelector('#gate-motion');
  const status = document.querySelector('#gate-status');
  threshold.dataset.phase = 'loading';
  status.textContent = copy('正在啟門','The gate is opening');
  const finish = () => {
   if (signal.aborted || threshold.dataset.phase === 'forest') return;
   clearTimeout(deadline);
   threshold.dataset.phase = 'forest';
   motion.pause();
   setTimeout(() => { if (!signal.aborted) location.hash = 'garden'; },650);
  };
  const deadline = setTimeout(finish,13500);
  signal.addEventListener('abort',() => { motion.pause(); clearTimeout(deadline); },{once:true});
  motion.addEventListener('playing',() => { threshold.dataset.phase = 'playing'; },{once:true,signal});
  motion.addEventListener('ended',finish,{once:true,signal});
  motion.addEventListener('error',finish,{once:true,signal});
  motion.src = media('immersive/phoenix-gate-7s2.mp4');
  motion.play().catch(finish);
 }

 app.addEventListener('click',event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  switch (button.dataset.action) {
   case 'language':
    locale = locale === 'zh' ? 'en' : 'zh';
    localStorage.setItem('phoenix-museum-language', locale);
    render({preserveScroll:true});
    app.querySelector('.locale').focus({preventScroll:true});
    break;
   case 'open-gate': playGate(); break;
  }
 });
 window.addEventListener('hashchange',() => render());
 render();
})();
