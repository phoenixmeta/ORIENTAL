'use strict';
const HALLS = {
 wood: {
  name:['鳳和茶境','Phoenix Tea & Harmony'], place:['木館','Wood Pavilion'], image:'immersive/forest.webp',
  line:['以茶傳和，從一席工夫讀懂待客的分寸。','Through a gongfu tea gathering, discover the care that shapes hospitality.'],
  introduction:['由陳香白老師師承走入潮州工夫茶。循七義一心、鳳凰單叢、二十一式與茶器四寶，從故鄉茶山走向天下和席。','Begin with the lineage of Master Chen Xiangbai. Explore the seven dimensions, Phoenix dancong, the 21 gongfu tea steps and the four utensils, from the tea mountains to a shared table.'],
  point:[85,23], detail:['走進茶席','Explore the tea exhibition']
 },
 earth:{
  name:['畲韻尋根','She Heritage'],place:['土館','Earth Pavilion'],image:'immersive/forest.webp',
  line:['一衣藏文脈，一紋生萬象。','A garment holds a lineage. A motif opens new possibilities.'],
  introduction:['循佘燕璇老師及團隊的鳳凰裝復原，走到鶴潼的獨立美術研究。從五類紋樣看色彩、點、線、面的拆解與轉譯。','Follow the costume restoration by Master She Yanxuan and her team, then explore Fiona’s independent studies in colour, point, line and plane across five motif families.'],
  point:[17,61],detail:['讀紋入館','Explore the motif exhibition']
 },
 gold:{
  name:['傳世珍藏','Heritage Collection'],place:['金館','Metal Pavilion'],image:'immersive/forest.webp',
  line:['在繡線的明暗之間，近讀潮繡原作。','Look closely at original Chaozhou embroidery.'],
  introduction:['從《好運來》與《麟吐玉書》讀經典潮繡，沿《繡裏有畫》系列的策展脈絡，重看針線的節奏。','Discover Good Fortune and Qilin and the Jade Scroll, and discover the curatorial story of Paintings Within Embroidery.'],
  point:[15,22],detail:['查看館藏','View collection']
 },
 water:{
  name:['錦繡新生','Painting in Silk'],place:['水館','Water Pavilion'],image:'immersive/forest.webp',
  line:['循絲線走入《清明上河圖》。','Follow silk threads into Along the River During the Qingming Festival.'],
  introduction:['佘燕璇老師創作的潮繡《清明上河圖》由鶴潼收藏。它讓我們從針法、層次和絲線光澤重新讀一幅名畫。','Master She Yanxuan’s embroidered interpretation is held in Fiona’s collection. Read the work through its stitches, layers and sheen.'],
  point:[50,12.5],detail:['查看實物照片','View archival photographs']
 },
 fire:{
  name:['東方雅禮','Eastern Gifts'],place:['火館','Fire Pavilion'],image:'immersive/forest.webp',
  line:['從鳳凰羽紋走向絲巾、珠寶與東方生活。','From phoenix feathers to silk, jewellery and everyday design.'],
  introduction:['鶴潼原創設計以歷史圖板呈現。獲獎證明與實物檔案留待原件核對。','Fiona’s original designs are shown through historical boards. Award and physical-object records await verification against originals.'],
  point:[84,61],detail:['打開原創檔案','Explore the design archive']
 },
 chaozhou:{
  name:['尋根廊','Roots Corridor'],place:['潮州','Chaozhou'],image:'immersive/forest.webp',
  line:['根在潮州。','Rooted in Chaozhou.'],
  introduction:['從鳳凰山、韓江與故鄉的飲茶待客，走近工夫茶與潮繡的兩條師承。','From Phoenix Mountain and the Han River, discover the two strands of apprenticeship in tea and embroidery.'],
  chapters:[['鳳凰山與韓江','Phoenix Mountain and the Han River', '從山場與江水回到鶴潼的故鄉，潮繡與茶席由此展開。','Phoenix Mountain and the Han River frame the story of Fiona’s hometown.'],['一茶一繡','Tea and embroidery','沿陳香白老師的工夫茶師承與佘燕璇老師的潮繡師承，進入兩個展館。','Follow the tea lineage of Master Chen Xiangbai and the embroidery lineage of Master She Yanxuan.']],
  point:[18,39],stops:['wood','earth']
 },
 shenzhen:{
  name:['展翼廊','Innovation Corridor'],place:['深圳','Shenzhen'],image:'immersive/forest.webp',
  line:['翼在深圳。','Taking flight in Shenzhen.'],
  introduction:['把深圳的創業實踐與當代設計連在一起，探索數字媒介如何傳遞刺繡故事。','Entrepreneurship and contemporary design in Shenzhen bring tools for studying motifs, preserving boards and sharing stories.'],
  chapters:[['深圳創業','Entrepreneurship in Shenzhen','在深圳的創業實踐中，鶴潼把文脈研究接上數字展示。','Fiona’s entrepreneurship in Shenzhen connects cultural research with digital exhibitions.'],['由紋入境','Explore the motifs','從傳統紋樣開始，理解點、線、面與色彩如何構成新的視覺語言。','Explore how point, line, plane and colour shape design.']],
  point:[83,42],stops:['earth','fire']
 },
 hongkong:{
  name:['遠航廊','Horizons Corridor'],place:['香港','Hong Kong'],image:'immersive/forest.webp',
  line:['窗在香港。','A window through Hong Kong.'],
  introduction:['以香港為文化交流的一扇窗，從一盞茶、一方繡，開展中英文的藝術對話。','From Hong Kong, a cup of tea and a piece of embroidery open a conversation across languages.'],
  chapters:[['海港之窗','A harbour window','香港是這條三城動線向外交流的一站。','Hong Kong is the outward-facing stop along the three-city route.'],['雙語觀展','A bilingual visit','沿展廊進入茶與繡的主題，透過中英文導覽讀作品與工藝。','Continue into tea and embroidery, with bilingual interpretation of artworks and craft.']],
  point:[50,80],stops:['wood','water']
 },
 lifestyle:{
  name:['錦繡生活','Everyday Life'],place:['東方雅禮','Eastern Gifts'],image:'../assets/silk.webp',
  line:['讓刺繡與茶，走進待客與贈禮的日常。','Embroidery and tea in the everyday art of hospitality and giving.'],
  introduction:['從潮州吉祥小標旗、潮繡文創到工夫茶具，延續鳳啟東方的生活策展。','The collection brings together Chaozhou ceremonial pennants, embroidered objects and gongfu tea ware.']
 }
};
const GARDEN_ORDER=['water','wood','shenzhen','fire','hongkong','earth','chaozhou','gold'];
