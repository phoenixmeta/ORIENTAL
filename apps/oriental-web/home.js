'use strict';
const phrases = {
 story:'Our Story', collections:'Four Collections', museum:'The Embroidery Garden',
 title:'Eastern Art', title2:'and Living', tagline:'Discover the East, one stitch at a time.',
 enter:'Enter the Garden', chaozhou:'Chaozhou · Roots', shenzhen:'Shenzhen · Innovation', hongkong:'Hong Kong · Horizons',
 gate:'The Phoenix Gate of Time', visit:'Follow silk threads through the white champaca grove and into five pavilions and three corridors.',
 seriesLine:'From the gold and sheen of Chaozhou embroidery to original design and thoughtful gifts.',
 gold:'Chaozhou Embroidery', goldLine:'Heritage Collection', water:'Chinese Masterpieces', waterLine:'Reimagined in Silk',
 fire:'By Hetong', fireLine:'Original Works', gifts:'Everyday Life', giftsLine:'Eastern Gifts',
 emblem:'Golden Phoenix, the Fragrance of Home', founder:'A Letter from the Founder · My Hometown, My East',
 signature:'Hetong Fiona · Founder of Phoenix Oriental', top:'Back to top ↑'
};
const textNodes = [...document.querySelectorAll('[data-copy]')];
const mandarin = new Map(textNodes.map(node=>[node,node.textContent]));
const languageButton = document.querySelector('.language');
const languageKey = 'phoenix-museum-language';
let language = localStorage.getItem(languageKey) === 'en' ? 'en' : 'zh';
function displayLetter(id, lines) {
 const region = document.getElementById(id);
 const paragraphs = lines.map(line=>{
  const p = document.createElement('p');
  p.textContent = line[language==='en' ? 2 : 1];
  return p;
 });
 region.replaceChildren(...paragraphs);
}
function renderLanguage() {
 const english = language==='en';
 document.documentElement.lang = english ? 'en' : 'zh-Hant';
 document.querySelector('nav').setAttribute('aria-label',english ? 'Main navigation' : '主選單');
 document.querySelector('.skip').textContent = english ? 'Skip to content' : '跳至內容';
 for (const node of textNodes) node.textContent = english ? phrases[node.dataset.copy] : mandarin.get(node);
 languageButton.textContent = english ? '繁體' : 'EN';
 languageButton.lang = english ? 'zh-Hant' : 'en';
 languageButton.setAttribute('aria-label',english ? '切換繁體中文' : 'Switch to English');
 displayLetter('brand-letter',brandCopy);
 displayLetter('founder-copy',founderCopy);
}
languageButton.addEventListener('click',()=>{
 language = language==='en' ? 'zh' : 'en';
 localStorage.setItem(languageKey,language);
 renderLanguage();
});
window.addEventListener('pageshow',()=>{
 language = localStorage.getItem(languageKey)==='en' ? 'en' : 'zh';
 renderLanguage();
});
renderLanguage();
