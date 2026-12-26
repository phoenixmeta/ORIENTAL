'use strict';

// R05A circulation: central three rooms and three connected exhibition wings.
const wings = [
 {id:3, side:-1, min:-16, max:-4, gate:-6.7, start:{x:-8.0,z:-6.7,yaw:-.58}, label:['中国名画','中國名畫','Chinese Painting']},
 {id:4, side:1, min:-16, max:-4, gate:-6.7, start:{x:8.0,z:-6.7,yaw:.55}, label:['鹤潼原创','鶴潼原創','Original Art']},
 {id:5, side:-1, min:-3.7, max:6.2, gate:3.0, start:{x:-8.0,z:3.0,yaw:-.55}, label:['锦绣生活','錦繡生活','Lifestyle']}
];
const wingExhibits = [
 {id:'mountain', room:3, x:-10.6, z:-14.75, label:['山水长卷','山水長卷','Landscape scroll'], detail:['沿窗的长展柜预留中国名画刺绣再创作。','沿窗的長展櫃預留中國名畫刺繡再創作。','The long case is reserved for embroidered reinterpretations of Chinese painting.']},
 {id:'motif', room:4, x:10.9, z:-15.78, photo:'motif.webp', label:['纹样新生','紋樣新生','Motif studies'], detail:['畲族纹样历史研究板。','畲族紋樣歷史研究板。','Historical She motif studies.']},
 {id:'phoenix', room:4, x:11.2, z:-10.1, photo:'phoenix-review.webp', label:['凤羽之境','鳳羽之境','Phoenix installation'], detail:['悬浮凤凰审样。独立母版待核，展厅预留环看净空。','懸浮鳳凰審樣。獨立母版待核，展廳預留環看淨空。','Concept study. The approved master is pending. The center is reserved for a walk-around installation.']},
 {id:'silk', room:4, x:13.3, z:-4.46, face:-1, photo:'first-feather.webp', label:['锦巾流光','錦巾流光','Silk scarves'], detail:['《初羽》历史设计样稿。其余三章留位。','《初羽》歷史設計樣稿。其餘三章留位。','First Feather design study. The other three positions are reserved.']},
 {id:'ring', room:4, x:8.6, z:-4.46, face:-1, photo:'first-light.webp', label:['金羽成环','金羽成環','Jewellery designs'], detail:['初光戒历史设计图。','初光戒歷史設計圖。','First Light ring design board.']},
 {id:'journal', room:4, x:15.45, z:-8.3, photo:'journal.webp', label:['鹤潼设计手记','鶴潼設計手記','Design journal'], detail:['畲族服饰原照与设计手记展位。','畲族服飾原照與設計手記展位。','Founder photograph in She attire and design journal space.']},
 {id:'gifts', room:5, x:-12.6, z:-2.8, label:['东方雅礼','東方雅禮','Gifts and commissions'], detail:['预留潮绣小标旗、工夫茶礼、文创及定制展陈。','預留潮繡小標旗、工夫茶禮、文創及定製展陳。','Reserved space for silk pennants, gongfu tea gifts and commissions.']}
];
const exhibitionColor = {plaster:[.86,.83,.74], limestone:[.79,.75,.65], celadon:[.69,.79,.70], silk:[.85,.89,.80], ash:[.72,.58,.39], gilt:[.73,.57,.35], emerald:[.16,.31,.24]};
