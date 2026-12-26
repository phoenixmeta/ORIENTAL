'use strict';
const $=s=>document.querySelector(s), room=$('main'), sheet=$('dialog'), topbar=$('header'), foot=$('footer');
let lang=1,hall=0,mode='',tech=0,index=0,muted=true,ctx,gain,next,scale=1,dx=0,dy=0;
const localMedia = window.ORIENTAL_LOCAL_MEDIA === true;
const mediaPlaceholder = 'data:image/svg+xml,' + encodeURIComponent(
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900"><path fill="#12352b" d="M0 0h1200v900H0z"/><path fill="none" stroke="#a58555" stroke-width="2" d="M40 40h1120v820H40z"/><text x="600" y="452" fill="#e4c38b" text-anchor="middle" font-size="40">LOCAL ASSET</text></svg>'
);
const asset = path => localMedia ? path : mediaPlaceholder;
const screenPhoto = angle => asset('assets/haoyunlai-' + angle + (angle === 'detail' ? '.webp' : '.jpg'));
const imgPath=s=>asset(s==='foyer'?'assets/foyer-approved.png':'assets/'+s+'.webp'), logo=asset('assets/phoenix Oriental_logo.png'), bg=['foyer','studio','gallery'];
const T=(a,b,c)=>[a,b,c][lang], num=i=>String(i+1).padStart(2,'0'), title=()=>T('麟吐玉书','麟吐玉書','Qilin Spitting a Jade Scroll');
const nav=()=>T(['首页','品牌故事','四大艺术系列','工艺厅','珍藏厅'],['首頁','品牌故事','四大藝術系列','工藝廳','珍藏廳'],['Home','Our story','Collections','Studio','Gallery']);
const hallLabel=i=>i>=3?T(...wings[i-3].label):T(['序厅','工艺厅','珍藏厅'],['序廳','工藝廳','珍藏廳'],['Foyer','Studio','Gallery'])[i];
const legend=()=>T('一针一线，织就东方。','一針一線，織就東方。','One stitch, one thread, weaving the East.');
const actions=['home','story','series','craft','gallery'];
const icons={right:'M3 12H21M14 5l7 7-7 7',left:'M21 12H3m7-7-7 7 7 7',close:'M5 5l14 14M19 5 5 19',menu:'M2 7H22M2 16H22',down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',minus:'M5 12h14',view:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',zoom:'M16.5 16.5 22 22M6 10.5h9m-4.5-4.5v9M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',map:'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zm6-3v17m8-14v17',sound:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-10v6',mute:'M2 11v2m4-5v8m4-12v16m4-11v6m4-8v10m4-6v2M2 2l20 20'};
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>';
const btn=(a,html,cl='',label='')=>'<button data-a="'+a+'" class="'+cl+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+'>'+html+'</button>';
const btnIcon=(a,i,l,cl='circle')=>btn(a,icon(i),cl,l);
const closeBtn=()=>btnIcon('close','close',T('关闭','關閉','Close'),'circle close');
const brand=()=>'<b>鳳啟東方</b><small>PHOENIX ORIENTAL</small>';
const word=s=>'<div class="kicker">'+s+'</div>';
const cta=(a,v)=>btn(a,v+icon('right'),'cta');
const small=(a,v)=>btn(a,v+icon('right'),'link');
const zoomLabel=()=>T('放大原图','放大原圖','Enlarge image');
const nextPrev=(a,b)=>btnIcon(a,'left',T('上一张','上一張','Previous'))+btnIcon(b,'right',T('下一张','下一張','Next'));
const focusPoints={6:[.55,.58],3:[.29,.42],4:[.26,.42]};
const detailPicture=i=>'<span class="detailCrop" style="background-image:url('+asset(original.file)+');background-position:'+focusPoints[i].map(v=>v*100+'%').join(' ')+'" aria-hidden="true"></span>';
const picture=(i,cl='')=>'<img draggable="false" class="'+cl+'" src="'+asset(original.file)+'" alt="'+original.labels[lang]+'">';
function header(){
 topbar.innerHTML=btn('home',logoImg()+brand(),'brand')+'<nav>'+nav().map((s,i)=>btn(actions[i],s,i===[0,3,4][hall]?'active':'')).join('')+'</nav><div class="tools">'+btnIcon('sound',muted?'mute':'sound',muted?T('开启音乐','開啟音樂','Sound on'):T('关闭音乐','關閉音樂','Sound off'),'audio')+'<label><select aria-label="Language"><option>简</option><option>繁</option><option>EN</option></select>'+icon('down')+'</label>'+btnIcon('menu','menu',T('展厅目录','展廳目錄','Directory'),'menu')+'</div>';
 $('select').selectedIndex=lang;
 $('select').onchange=e=>{let old=document.querySelector('nav .active')?.dataset.a;lang=e.target.selectedIndex;render();if(old==='story'||old==='series')jump(old)};
}
const topics=()=>[
 [6,T('盘金与钉金','盤金與釘金','Gold couching'),'GOLD COUCHING',T('沿鳞片的边缘，找一找横跨金线的短针。','沿鱗片的邊緣，找一找橫跨金線的短針。','Follow one scale and look for the short stitches crossing the gold.'),T('金线顺着纹样盘曲，细丝线横过金线，将它钉在绣面上。视线从鳞片尖端往回走，能看见线条怎样折返，围出一层层弧。','金線順著紋樣盤曲，細絲線橫過金線，將它釘在繡面上。視線從鱗片尖端往回走，能看見線條怎樣折返，圍出一層層弧。','The gold thread follows the outline. Short stitches across it hold it in place. Trace a scale from its tip to see how the lines double back into nested arcs.'),'故宫博物院 · 钉金线','https://www.dpm.org.cn/lemmas/243050.html'],
 [3,T('彩绒与丝光','彩絨與絲光','Colour and silk'),'SILK & COLOUR',T('从麟眼下方的蓝色看起，比较彩线与金线的光泽。','從麟眼下方的藍色看起，比較彩線與金線的光澤。','Compare the blue beneath the eye with the surrounding gold.'),T('潮绣可将绒线与金银线合用。看麟首下方，蓝、白、紫几种颜色紧挨着铺开。细密的彩线把目光引向面部，金色轮廓则向外舒展。','潮繡可將絨線與金銀線合用。看麟首下方，藍、白、紫幾種顏色緊挨著鋪開。細密的彩線把目光引向面部，金色輪廓則向外舒展。','Chaozhou embroiderers can combine coloured threads with gold or silver threads. Beneath the head, blue, white and violet draw the eye inward as the gold outlines sweep away.'),'商务部 · 老字号数字博物馆','https://lzhbwg.mofcom.gov.cn/edi_ecms_web_front/thb/detail/ad2600d1d179447aacee1967fb1edb85'],
 [4,T('垫高与起伏','墊高與起伏','Padded relief'),'RAISED RELIEF',T('看看鬃毛边缘的阴影，辨认绣面的高低。','看看鬃毛邊緣的陰影，辨認繡面的高低。','Look for shadows at the edge of the mane to read the relief.'),T('潮绣的钉金垫绣可以用棉絮或纸丁随形铺垫，绣面因此有了浮雕般的层次。这张照片能看出明暗起伏，原作内部的垫料仍待核实。','潮繡的釘金墊繡可以用棉絮或紙丁隨形鋪墊，繡面因此有了浮雕般的層次。這張照片能看出明暗起伏，原作內部的墊料仍待核實。','Cotton or paper can be built up beneath Chaozhou gold embroidery to create relief. Light and shadow reveal the surface here. The padding in this particular piece is unconfirmed.'),'广东工业大学 · 岭南衣裳博物馆','https://lingnancostume.gdut.edu.cn/jczs/jdtp/cxcs/cx.htm']
];
const logoImg=()=>'<img class="mark" src="'+logo+'" alt="鳳啟東方 · PHOENIX ORIENTAL">';
const scroller=$('#scroller'), below=$('#below');
const series=()=>[
 [T('经典潮绣','經典潮繡','Chaozhou embroidery'),T('传世珍藏','傳世珍藏','Heritage collection'),'CHAOZHOU',T('入馆先见《好運來》原作座屏，从右侧绕入《麟吐玉书》主展墙。','入館先見《好運來》原作座屏，從右側繞入《麟吐玉書》主展牆。','Begin with Good Fortune and follow the right aisle to Qilin Spitting a Jade Scroll.')],
 [T('中国名画','中國名畫','Chinese painting'),T('锦绣新生','錦繡新生','Reimagined in silk'),'PAINTING',T('墨色有浓淡，丝线有明暗。如果用针脚去写一笔山水，会怎样留下画里的空白？这一系列将以中国传统名画为灵感，探索笔触与针脚之间的关系。','墨色有濃淡，絲線有明暗。如果用針腳去寫一筆山水，會怎樣留下畫裡的空白？這一系列將以中國傳統名畫為靈感，探索筆觸與針腳之間的關係。','How might a stitch preserve the open space in an ink landscape? This forthcoming series will explore brushwork and the play of light on silk through traditional Chinese painting.')],
 [T('鹤潼原创','鶴潼原創','By Hetong'),T('艺术典藏','藝術典藏','Original works'),'ORIGINALS',T('这里将展出鹤潼的原创艺术作品。每一件作品都将配上创作手记，让人从最初的构思看到最后一针。','這裡將展出鶴潼的原創藝術作品。每一件作品都將配上創作手記，讓人從最初的構思看到最後一針。','Future exhibitions will pair Hetong’s original work with notes tracing the making of each piece, from the first idea to the last stitch.')],
 [T('锦绣生活','錦繡生活','Everyday life'),T('东方雅礼','東方雅禮','Gifts and commissions'),'LIFESTYLE',T('潮州传统吉祥小标旗、潮绣文创、工夫茶具、茶叶与东方茶礼，将在这里陆续展出。|企业品牌定制与香港社团专属文化礼品定制，正在筹备中。','潮州傳統吉祥小標旗、潮繡文創、工夫茶具、茶葉與東方茶禮，將在這裡陸續展出。|企業品牌訂製與香港社團專屬文化禮品訂製，正在籌備中。','A future selection of traditional Chaozhou ceremonial pennants, embroidered objects, gongfu tea ware, tea and tea gifts.|Bespoke gifts for companies and Hong Kong associations are in preparation.')]
];
const founderCopy=[["我的故乡在潮州。", "我的故鄉在潮州。", "My hometown is Chaozhou."], ["无论走到哪里，我始终对这片土地怀有一份深深的眷恋。", "無論走到哪裡，我始終對這片土地懷有一份深深的眷戀。", "Wherever I go, I carry a deep affection for this place."], ["我喜欢白兰的清香，喜欢一席工夫茶的从容，也喜欢潮绣一针一线之间，那份细腻、华美而深厚的东方韵味。", "我喜歡白蘭的清香，喜歡一席工夫茶的從容，也喜歡潮繡一針一線之間，那份細膩、華美而深厚的東方韻味。", "I love the fragrance of white champaca, the unhurried grace of gongfu tea, and the subtle, resplendent beauty of every stitch of Chaozhou embroidery."], ["我热爱的不仅是故乡潮州，更是孕育了这片土地的中华文化。", "我熱愛的不僅是故鄉潮州，更是孕育了這片土地的中華文化。", "My love extends beyond Chaozhou to the Chinese culture that shaped it."], ["中国的书画、诗词、传统工艺与美学，承载着我们共同的文化记忆。那些经历岁月沉淀的美，值得被看见，也值得被珍惜。", "中國的書畫、詩詞、傳統工藝與美學，承載著我們共同的文化記憶。那些經歷歲月沉澱的美，值得被看見，也值得被珍惜。", "Chinese painting, calligraphy, poetry, crafts and aesthetics hold our shared cultural memory. Beauty refined over generations deserves to be seen and cherished."], ["这便是我创立凤启东方的初心。", "這便是我創立鳳啟東方的初心。", "That is why I founded Phoenix Oriental."], ["我希望从潮绣出发，将传统艺术与当代审美、数字科技相结合，让更多人有机会走近中国刺绣，欣赏它的精致，理解它的文化，也感受每一针、每一线背后的匠心。", "我希望從潮繡出發，將傳統藝術與當代審美、數字科技相結合，讓更多人有機會走近中國刺繡，欣賞它的精緻，理解它的文化，也感受每一針、每一線背後的匠心。", "Starting with Chaozhou embroidery, I hope to bring traditional art together with contemporary aesthetics and digital technology, so more people can appreciate Chinese embroidery, understand its culture, and discover the craftsmanship behind each stitch."], ["我希望传统艺术不只存在于展柜之中，也能走进今天的生活，成为值得欣赏的艺术、值得珍藏的心意，以及可以赠予亲友的东方祝福。", "我希望傳統藝術不只存在於展櫃之中，也能走進今天的生活，成為值得欣賞的藝術、值得珍藏的心意，以及可以贈予親友的東方祝福。", "I hope traditional art can live beyond display cases, as art to admire, keepsakes to treasure, and thoughtful gifts for family and friends."], ["从潮州出发，与香港相连，向世界分享东方之美。", "從潮州出發，與香港相連，向世界分享東方之美。", "From Chaozhou, through Hong Kong, sharing Eastern beauty with the world."], ["这是我的故乡情怀，也是凤启东方的文化初心。", "這是我的故鄉情懷，也是鳳啟東方的文化初心。", "This is my love of home, and the cultural purpose of Phoenix Oriental."]];
const paragraphs=lines=>lines.map(x=>'<p>'+x[lang]+'</p>').join('');
function founderSection(){
 return '<section id="founder-story" class="founder-story"><div class="founder-head">'+word('A LETTER FROM THE FOUNDER')+'<h2>'+T('我的故乡，我的东方','我的故鄉，我的東方','My hometown, my East')+'</h2><p class="founder-by">'+T('文｜鹤潼 · 鳳啟東方创办人','文｜鶴潼 · 鳳啟東方創辦人','Hetong Fiona · Founder of Phoenix Oriental')+'</p></div><div class="founder-grid"><div class="founder-portraits"><div class="portrait-pair"><figure><img loading="lazy" src="'+asset('founder/she-01.jpg')+'" alt="'+T('创办人畲族服饰照','創辦人畲族服飾照','Founder in She-style attire')+'"><figcaption>'+T('故乡衣韵','故鄉衣韻','Attire and heritage')+'</figcaption></figure><figure><img loading="lazy" src="'+asset('founder/she-02.jpg')+'" alt="'+T('创办人畲族服饰照','創辦人畲族服飾照','Founder in She-style attire')+'"><figcaption>'+T('东方风华','東方風華','Eastern elegance')+'</figcaption></figure></div><div class="photo-note">'+T('创办人照片 · 畲族服饰','創辦人照片 · 畲族服飾','Founder portraits · She attire')+'</div></div><div class="founder-letter">'+paragraphs(founderCopy)+'<p class="founder-sign">'+T('一针一线，绣见东方。','一針一線，繡見東方。','One stitch, one thread: discover the East.')+'<br>—— '+T('鹤潼 Fiona','鶴潼 Fiona','Hetong Fiona')+'</p></div></div><div class="artist-studies"><h3>'+T('人与绣 · 艺术演绎','人與繡 · 藝術演繹','The artist and the stitch · Visual studies')+'</h3><p>'+T('人物艺术演绎参考，非现场纪实照片，不作为馆藏作品作者或制作过程证明。','人物藝術演繹參考，非現場紀實照片，不作為館藏作品作者或製作過程證明。','Artistic character studies, not documentary photographs or proof of authorship or production.')+'</p><div class="study-grid"><figure><img loading="lazy" src="'+asset('founder/hanfu-study.webp')+'" alt="'+T('粉白汉服刺绣艺术演绎','粉白漢服刺繡藝術演繹','Hanfu embroidery study')+'"><figcaption>'+T('粉白汉服 · 刺绣意象','粉白漢服 · 刺繡意象','Hanfu · Embroidery study')+'</figcaption></figure><figure><img loading="lazy" src="'+asset('founder/she-study.webp')+'" alt="'+T('畲族服饰刺绣艺术演绎','畲族服飾刺繡藝術演繹','She attire embroidery study')+'"><figcaption>'+T('畲族服饰 · 刺绣意象','畲族服飾 · 刺繡意象','She attire · Embroidery study')+'</figcaption></figure></div></div></section>';
}
function shelves(){
 const start=T('从潮州出发，以锦绣致东方。','從潮州出發，以錦繡致東方。','From Chaozhou, in silk and gold.');
 const intro=T('鹤潼在潮州长大。她想把家乡的一门手艺，带到离潮州很远的人眼前。远看，一只麒麟立在红绸上。走近了，才看见每一片鳞上，都有细线横过金线，将它稳稳留在转弯处。','鶴潼在潮州長大。她想把家鄉的一門手藝，帶到離潮州很遠的人眼前。遠看，一隻麒麟立在紅綢上。走近了，才看見每一片鱗上，都有細線橫過金線，將它穩穩留在轉彎處。','Hetong grew up in Chaozhou. She wanted people far from her hometown to see its embroidery up close. From a distance, a qilin stands on red cloth. Lean in and tiny stitches appear, holding the gold in place at every turn.');
 const idea=T('她创立鳳啟東方，想与人分享这份对家乡和中华传统文化的热爱。从挂在厅堂的绣品，到茶席上的一份雅礼，她希望手艺也能留在今天的生活里。','她創立鳳啟東方，想與人分享這份對家鄉和中華傳統文化的熱愛。從掛在廳堂的繡品，到茶席上的一份雅禮，她希望手藝也能留在今天的生活裡。','She founded Phoenix Oriental to share her affection for her hometown and for traditional Chinese craft. From a piece hung in a room to a gift at the tea table, she hopes embroidery will find a place in everyday life.');
 const nameMeaning = T('「鳳啟」以凤凰为品牌图记，「東方」指向这里所展陈的东方刺绣与生活美学。','「鳳啟」以鳳凰為品牌圖記，「東方」指向這裡所展陳的東方刺繡與生活美學。','The phoenix names the brand and anchors its mark. “Oriental” names the embroidery and traditions of everyday life on display.');
 const notes=[
 [T('凤凰与玉兰','鳳凰與玉蘭','Phoenix and magnolia'),T('凤凰回首，朝向一朵舒展的白玉兰与一枚花苞。枝叶沿金弧向上，尾羽向内回旋。下方的中英文馆名与朱印，落在暖白纸色上。','鳳凰回首，朝向一朵舒展的白玉蘭與一枚花苞。枝葉沿金弧向上，尾羽向內迴旋。下方的中英文館名與朱印，落在暖白紙色上。','A phoenix faces a magnolia flower and bud. Leaves rise along a golden arc as the tail curves back. The two names and a red seal sit on warm ivory.')],
 [T('潮绣的线','潮繡的線','Lines of Chaozhou'),T('鹤潼用家乡潮绣的盘金、彩绒与丝线来讲述这个标识。看凤凰的羽翼，金色长线有书法的提按，青绿的短线像一束束铺开的绒。','鶴潼用家鄉潮繡的盤金、彩絨與絲線來講述這個標識。看鳳凰的羽翼，金色長線有書法的提按，青綠的短線像一束束鋪開的絨。','Hetong describes the mark through the goldwork and coloured threads of her hometown. Long golden strokes vary like brushwork. Short green strokes suggest strands of silk.')],
 [T('祖母绿与金','祖母綠與金','Emerald and gold'),T('展厅从羽尾和枝叶的墨绿、青绿中取意，铺成深邃的祖母绿。让墙面暗下来，绣面上微微发亮的金线便看得更清楚。','展廳從羽尾和枝葉的墨綠、青綠中取意，鋪成深邃的祖母綠。讓牆面暗下來，繡面上微微發亮的金線便看得更清楚。','The emerald walls draw on the deep greens of the feathers and leaves. Against the quieter background, small glints of gold on the embroidery come into focus.')]
 ];
 return '<section id="story"><div class="origin"><div>'+word('OUR STORY')+'<h2>'+start+'</h2><p>'+intro+'</p><p>'+idea+'</p><p>'+nameMeaning+'</p></div>'+btn('mark',logoImg()+'<span>'+icon('zoom')+T('细看品牌标识','細看品牌標識','View the mark')+'</span>','logoStudy')+'</div><div class="notes">'+notes.map(x=>'<div><h3>'+x[0]+'</h3><p>'+x[1]+'</p></div>').join('')+'</div></section>'+
 founderSection()+'<section id="series">'+word('THE COLLECTIONS')+'<h2>'+nav()[2]+'</h2><div class="tiles">'+series().map(([a,b,c],i)=>{
 let pics=['<img loading="lazy" src="'+asset(original.file)+'" alt="">','<img loading="lazy" src="'+imgPath('foyer')+'" alt="">','<img loading="lazy" src="'+imgPath('gallery')+'" alt="">','<img loading="lazy" src="'+imgPath('studio')+'" alt="">'];
 return btn('series'+i,'<div class="tilePic">'+pics[i]+'</div><span class="topline">0'+(i+1)+' &nbsp; / &nbsp; '+c+'</span><div class="tileText"><small>'+(i>0?T('策展预告','策展預告','Coming soon'):T('工艺与珍藏','工藝與珍藏','Craft and collection'))+'</small><b>'+a+'</b><em>'+b+'</em>'+icon('right')+'</div>','tile t'+i)
 }).join('')+'</div><div class="end">'+brand()+(localMedia?small('review-foyer',T('序厅审样','序廳審樣','Foyer review')):'')+small('home',T('返回序厅','返回序廳','Back to foyer'))+'</div></section>'
}
function entrance(){
 return '<section class="hero">'+word('PHOENIX ORIENTAL')+'<h1>'+T('东方艺术<br>与锦绣生活','東方藝術<br>與錦繡生活','Eastern art<br>and living')+'</h1><p>'+legend()+'</p><div class="row">'+cta('threshold',T('凤启时光之门','鳳啟時光之門','The Gate of Time'))+small('walk',T('进入 3D 展馆','進入 3D 展館','Enter the 3D museum'))+small('gallery',T('网页观展','網頁觀展','Browse the gallery'))+'</div></section><div class="hanging">'+btn('zoom',picture(0),'frame entranceFrame',zoomLabel())+btn('info',title()+icon('zoom'),'tag')+'</div>';
}
function jump(id){
 closeSheet();
 if(hall!==0){hall=0;render()}
 const y=$('#'+id).offsetTop;
 scroller.scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function remember(){
 if(hall!==0)return;
 let active=0;
 for(let i of [1,2])if($('#'+actions[i])?.getBoundingClientRect().top<innerHeight*.36)active=i;
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===active));
 topbar.classList.toggle('solid',scroller.scrollTop>20)
}
scroller.addEventListener('scroll',remember,{passive:true});

function render(){
 document.documentElement.lang=['zh-Hans','zh-Hant','en'][lang];header();
 room.className=bg[hall];let html='<div class="set" style="background-image:url('+imgPath(bg[hall])+')"></div><div class="wash"></div>';
 if(hall===0){
 html+=entrance();
 }else if(hall===1){
 let [id,name,en,hint]=topics()[tech];
 html+='<section class="copy">'+word('02 &nbsp; / &nbsp; '+T('工艺厅','工藝廳','STUDIO')+' &nbsp; · &nbsp; '+en)+'<h1>'+name+'</h1><p>'+hint+'</p><div class="tabs">'+topics().map((t,i)=>btn('tab'+i,'0'+(i+1)+'<span>'+t[1]+'</span>',tech===i?'active':'',t[1])).join('')+'</div>'+small('detail',T('读懂这一针','讀懂這一針','How it works'))+'</section>'+btn('zoom',detailPicture(id)+'<i>'+icon('zoom')+'</i>','lens l'+tech,zoomLabel());
 }else{
 html+='<div class="screenIntro">'+btn('screen','<img src="'+screenPhoto('front')+'" alt="">','screenThumb')+'<div><small>01 / '+T('迎宾屏风','迎賓屏風','Welcome screen')+'</small>'+small('screen','《好運來》')+'</div></div><div class="wall">'+btn('zoom',picture(0)+'<i>'+icon('zoom')+'</i>','frame',zoomLabel())+'<div class="plaque"><span>PO · 001</span><h1>'+title()+'</h1>'+small('info',T('作品档案','作品檔案','Object record'))+'</div></div>'+btn('zoom',icon('zoom')+T('原图细览','原圖細覽','Inspect artwork'),'look');
 }
 room.innerHTML=html;
 below.innerHTML=hall===0?shelves():'';
 topbar.classList.toggle('solid',hall===0&&scroller.scrollTop>20);

 foot.innerHTML=(hall===0?btn('story',icon('down')+nav()[1],'scrollHint'):'')+'<div class="sequence"><strong>'+num(hall)+'</strong><div class="track">'+[0,1,2].map(i=>btn(['home','craft','gallery'][i],'',i===hall?'active':'',hallLabel(i))).join('')+'</div><span>03</span><b>'+hallLabel(hall)+'</b></div><div class="directions">'+btn('directory',icon('map')+T('展厅导览','展廳導覽','Explore'),'map')+btnIcon('prev','left',T('上一厅','上一廳','Previous room'))+btnIcon('next','right',T('下一厅','下一廳','Next room'))+'</div>';
}
function closeSheet(){if(mode==='zoom'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{}); mode='';if(sheet.open)sheet.close();sheet.innerHTML=''}
function dialog(name,content,style='panel'){
 mode=name;sheet.className=style;sheet.innerHTML=content;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;sheet.querySelector('button')?.focus({preventScroll:true});
}
function go(n){closeSheet();hall=(n+3)%3;index=0;scroller.scrollTop=0;render()}
function directory(menu=false){
 let titles=T(['一线启东方','一针一线','经典潮绣'],['一線啟東方','一針一線','經典潮繡'],['Origin','The art of thread','The collection']);
 if(menu)return dialog('menu',closeBtn()+word('PHOENIX ORIENTAL')+'<div class="list">'+nav().map((t,i)=>btn(actions[i],'<span>0'+(i+1)+'</span>'+t+icon('right'))).join('')+'</div>');
 dialog('directory',closeBtn()+word('MUSEUM GUIDE')+'<h2>'+T('展厅导览','展廳導覽','Choose a room')+'</h2><div class="rooms">'+bg.map((a,i)=>btn(['home','craft','gallery'][i],'<div style="background-image:url('+imgPath(a)+')">'+(i===2?picture(0):'')+'</div><small>0'+(i+1)+' &nbsp; '+hallLabel(i)+'</small><b>'+titles[i]+icon('right')+'</b>')).join('')+'</div><div class="future">'+small('story',nav()[1])+small('series',nav()[2])+'</div>','guide');
}
function article(a){
 if(a==='screen'){
  const titleLabel = T('好運來原作全件照','好運來原作全件照','Full photograph of Good Fortune');
  const images = localMedia
   ? '<img class="workPhoto" src="'+screenPhoto('front')+'" alt="'+titleLabel+'">' +
     '<details><summary>'+T('查看原作斜侧细节','查看原作斜側細節','View the original detail photograph')+'</summary>' +
     '<img class="workPhoto" loading="lazy" src="'+screenPhoto('detail')+'" alt="'+T('原作斜侧细节','原作斜側細節','Oblique detail photograph')+'"></details>'
   : '<p>'+T('原作影像可在配有授权素材的审阅包中查看。','原作影像可在配有授權素材的審閱包中查看。','Original photographs are available in the local review pack.')+'</p>';
  return dialog('screen',closeBtn()+word(T('迎宾屏风','迎賓屏風','WELCOME SCREEN'))+'<h2>《好運來》</h2>'+images +
   '<p>'+T('原绣面、红木透雕框及原底座完整保留。展厅按原照比例显示，实物尺寸待量测。','原繡面、紅木透雕框及原底座完整保留。展廳按原照比例顯示，實物尺寸待量測。','The original embroidery, carved rosewood frame and base are shown in photographic proportion. Physical dimensions remain unmeasured.')+'</p>')
 }
 let topic=topics()[tech],p='',h='',pre='',tail='';
 if(a==='mark')return dialog(a,closeBtn()+logoImg(),'enlarged');
 if(a.startsWith('series')){
  let i=+a.slice(-1),[v,w,tag,txt]=series()[i];pre='0'+(i+1)+' &nbsp; / &nbsp; '+tag;h=v+' · '+w;p=txt;
  if(i>0)pre+=' · '+T('策展预告','策展預告','PREVIEW');
  tail=i===0?btn('info',picture(0),'miniRecord',title())+'<br>'+small('info',title()+' · '+T('作品档案','作品檔案','Record'))+'<br><br>'+cta('gallery',nav()[4])+' &nbsp; '+small('craft',nav()[3]):small('series',T('返回系列','返回系列','Back to collections'));
  tail+='<div class="row">'+cta('enter-room-'+(i+2), T('进入三维展馆','進入三維展館','Enter gallery'))+'</div>';
 }else if(a==='detail'){
 pre=topic[2];h=topic[1];p=topic[4];tail=btn('zoom',detailPicture(topic[0])+icon('zoom'),'detailimg',zoomLabel())+'<p class="source"><a href="'+topic[6]+'" target="_blank" rel="noopener noreferrer">'+topic[5]+' ↗</a></p>'+small('zoom',zoomLabel());
 }else if(a==='info'){
 pre='COLLECTION &nbsp; / &nbsp; PO-001';h=title();
 p=T('麟首仰起，玉书悬在右上方。目光从书卷沿着金线落下，经过卷曲的尾羽、层层相叠的鳞片，最后停在蹄下的云纹。','麟首仰起，玉書懸在右上方。目光從書卷沿著金線落下，經過捲曲的尾羽、層層相疊的鱗片，最後停在蹄下的雲紋。','The qilin lifts its head towards the scroll. Follow the gold down from the scroll, past the curling tail and overlapping scales, to the clouds beneath its hooves.');
 const pending=T('待补充','待補充','Pending');
 const tale=T('相传孔子将生时，麒麟吐出玉书。后人以这一祥瑞传说寄托对文才的期许。绣面上，麟首与书卷之间留着一小片红。','相傳孔子將生時，麒麟吐出玉書。後人以這一祥瑞傳說寄託對文才的期許。繡面上，麟首與書卷之間留著一小片紅。','Legend places the appearance of a qilin bearing a jade scroll just before the birth of Confucius. Here, a sliver of red separates the scroll from the upturned head.');
 const story=T('本次展览选用这件经典潮绣作为工艺示例。点开原图即可放大，对照麟首的彩线与鳞片上的盘金。','本次展覽選用這件經典潮繡作為工藝示例。點開原圖即可放大，對照麟首的彩線與鱗片上的盤金。','Open the original image to zoom in. Compare the coloured threads in the head with the gold couching in the scales.');
 tail='<h3>'+T('麒麟吐书的传说','麒麟吐書的傳說','A traditional legend')+'</h3><p>'+tale+'</p><a class="ref" target="_blank" rel="noopener noreferrer" href="https://www.dpm.org.cn/lemmas/239341.html">'+T('故宫博物院 · 麒麟吐书','故宮博物院 · 麒麟吐書','The Palace Museum')+' ↗</a><h3>'+T('经典潮绣 · 展品记录','經典潮繡 · 展品記錄','Collection record')+'</h3><p>'+story+'</p>'+small('needle',T('放大鳞片针脚','放大鱗片針腳','Inspect the scales'))+'<dl>'+T(['创作者','工艺类别','材料','创作年代','创作缘起','收藏状态','展示状态','原始影像'],['創作者','工藝類別','材料','創作年代','創作緣起','收藏狀態','展示狀態','原始影像'],['Creator','Tradition','Materials','Date','Inspiration','Ownership','Display','Images']).map((z,i)=>'<dt>'+z+'</dt><dd>'+[pending,T('潮绣','潮繡','Chaozhou embroidery'),pending,pending,pending,pending,T('馆内预展','館內預展','Preview'),T('完整原作照片','完整原作照片','Full artwork photograph')][i]+'</dd>').join('')+'</dl>'+cta('zoom',zoomLabel());
 }
 dialog(a,closeBtn()+word(pre)+'<h2>'+h+'</h2>'+p.split('|').map(x=>'<p>'+x+'</p>').join('')+tail)
}
function viewer(i){
 scale=1;dx=dy=0;
 const p=original;
 dialog('zoom',closeBtn()+'<div class="caption">'+title()+'<small>'+p.ref+' &nbsp; / &nbsp; '+p.dimensions+'</small></div><div id="field"><span class="loading">'+T("载入原图…","載入原圖…","Loading…")+'</span>'+picture(0)+'</div><div class="zoomtools">'+btnIcon('out','minus','−')+btn('reset','100%','pct',T('复位','復位','Reset'))+btnIcon('in','plus','+')+btnIcon('full','view',T('全屏','全屏','Fullscreen'))+'</div>','viewer');
 const f=$('#field'), im=$('#field img'), pts=new Map();
 const distance=()=>{let [a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
 f.onpointerdown=e=>{f.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)};
 f.onpointermove=e=>{if(!pts.has(e.pointerId))return;
 let prev=pts.get(e.pointerId),d=pts.size===2?distance():0;pts.set(e.pointerId,e);
 if(d>0){magnify(distance()/d);return}
 if(scale>1){dx+=e.x-prev.x;dy+=e.y-prev.y;updateZoom()}
 };
 f.onlostpointercapture=f.onpointercancel=f.onpointerup=e=>pts.delete(e.pointerId);
 f.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)};
 f.ondblclick=e=>magnify(scale>1?1/scale:2.5,e.clientX,e.clientY);
 const ready=()=>{f.querySelector('.loading')?.remove();
 if(focusPoints[i]){
  const [x,y]=focusPoints[i];
  scale=4;
  dx=(.5-x)*im.clientWidth*scale;
  dy=(.5-y)*im.clientHeight*scale;
 }
 updateZoom()}; im.onload=ready;if(im.complete&&im.naturalWidth)ready();
}
function magnify(r,x,y){
 let b=$('#field').getBoundingClientRect(),m=Math.min(6,Math.max(1,scale*r)),k=m/scale;
 dx=dx*k+(x==null?0:x-b.x-b.width/2)*(1-k);dy=dy*k+(y==null?0:y-b.y-b.height/2)*(1-k);scale=m;updateZoom()
}
function updateZoom(){
 const f=$('#field'),i=$('#field img');if(!i)return;
 let w=Math.max(0,(i.clientWidth*scale-f.clientWidth)/2),h=Math.max(0,(i.clientHeight*scale-f.clientHeight)/2);
 dx=Math.min(w,Math.max(-w,dx));dy=Math.min(h,Math.max(-h,dy));
 i.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';$('.pct').textContent=Math.round(scale*100)+'%';f.style.cursor=scale>1?'grab':'zoom-in'
}
function audio(){
 if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination);
 let chord=()=>{if(muted){next=null;return}[146.83,220,293.66,440,493.88,659.25,587.33,440,329.63,293.66].forEach((n,i)=>{
 let start=ctx.currentTime+[0,0,0.4,2.1,3.45,5.2,7.8,9.1,11,13][i];
 [1,2.002,3.01].forEach((h,j)=>{let a=ctx.createOscillator(),g=ctx.createGain();a.frequency.value=n*h;g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime((i<2?.085:.06)/((j+1)**2),start+(i<2?2:.029));g.gain.exponentialRampToValueAtTime(.00001,start+(i<2?17:6)/(1+j));a.connect(g);g.connect(gain);a.start(start);a.stop(start+18)})});next=setTimeout(chord,15500)};
 ctx.chord=chord}
 muted=!muted;ctx.resume();gain.gain.setTargetAtTime(muted?0:.8,ctx.currentTime,.12);
 if(!muted&&!next)ctx.chord();header();
}
function act(a){
 if(a.startsWith('enter-room-')){
  const i=Number(a.slice(-1));
  closeSheet();
  return museumWalk.active?museumWalk.moveTo(i):museumWalk.open(i);
 }
 if(a.startsWith('exhibit-')){
  const exhibit=wingExhibits.find(item=>item.id===a.slice(8));
  if(!exhibit)return;
  const label=T(...exhibit.label);
  const image=localMedia&&exhibit.photo?'<img class="workPhoto" src="'+asset('assets/'+exhibit.photo)+'" alt="'+label+'">':'';
  const files=localMedia?window.ORIENTAL_LOCAL_ARCHIVE?.[exhibit.id]:null;
  const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const archive=files?.length?'<details><summary>'+T('原始设计图档案','原始設計圖檔案','Original design archive')+'</summary><ul>'+
   files.map(([name,url])=>'<li><a target="_blank" rel="noopener noreferrer" href="'+escapeText(url)+'">'+escapeText(name)+'</a></li>').join('')+'</ul></details>':'';
  return dialog(a,closeBtn()+'<h2>'+label+'</h2>'+image+'<p>'+T(...exhibit.detail)+'</p>'+archive);
 }

 if(a==='review-foyer'||a==='review-classic'){location.href='reviews/'+a.slice(7)+'/index.html';return}
 if(a==='threshold')return timeGate.show();
 if(a==='walk')return museumWalk.open(hall);
 if(a==='return-web')return museumWalk.close();
 if(a==='walk-story'){museumWalk.close();return jump('story')}
 if(a==='walk-screen')return article('screen');
 if(a==='walk-archive')return article('info');
 if(a==='walk-original')return viewer(0);
 if(a==='walk-focus')return viewer(6);
 if(a.startsWith('walk-room-'))return museumWalk.moveTo(Number(a.slice(-1)));
 if(a.startsWith('walk-tech-')){tech=Number(a.slice(-1));return article('detail')}

 if(a==='sound'){audio();remember();return}
 if(a==='close')return closeSheet();
 if(a==='story'||a==='series')return jump(a);
 if(a==='needle')return viewer(6);
 if(a==='home')return go(0);if(a==='craft')return go(1);if(a==='gallery')return go(2);
 if(a==='next'||a==='prev')return go(hall+(a==='next'?1:-1));
 if(a==='menu'||a==='directory')return directory(a==='menu');
 if(a.startsWith('tab')){tech=Number(a.slice(-1));return render()}
 if(a==='zoom')return viewer((hall===1||mode==='detail')&&mode!=='info'?topics()[tech][0]:0);
 if(a==='in'||a==='out'||a==='reset')return magnify(a==='reset'?1/scale:a==='in'?1.45:1/1.45);
 if(a==='full'){if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>sheet.classList.toggle('clean'));else sheet.classList.toggle('clean');return}
 if(a==='retry'){location.reload();return}article(a)
}
document.onclick=e=>{let b=e.target.closest('button');if(b?.dataset.a)act(b.dataset.a);else if(e.target===sheet&&sheet.classList.contains('panel')){if(e.clientX<sheet.getBoundingClientRect().x)closeSheet()}};
sheet.oncancel=e=>{e.preventDefault();closeSheet()};
window.onresize=()=>{if(mode==='zoom')updateZoom()};
window.onkeydown=e=>{
 if(e.target.tagName==='SELECT')return;
 if(e.key==='Escape'&&mode){e.preventDefault();closeSheet();return}
 let d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(mode==='zoom'){if(['+','=','-','0'].includes(e.key))act(e.key==='-'?'out':e.key==='0'?'reset':'in')}
 else if(!mode&&d&&!museumWalk.active)go(hall+d)
};
document.addEventListener('error',e=>{if(e.target.tagName!=='IMG')return;const b=e.target.parentNode;b.querySelector('.loading')?.remove();e.target.alt=T('影像读取失败','影像讀取失敗','Image unavailable');if(!b.querySelector('.retry'))b.insertAdjacentHTML('beforeend',btn('retry',T('重新加载','重新載入','Reload'),'retry'))},true);
// The time gate initializes the web home only when needed.

