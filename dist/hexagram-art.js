import { esc } from "./text.js";

// Each four-by-four sheet follows King Wen order. All styles share this sequence.
const motifs = [
  "金龍躍入曉天", "農人耕耘廣闊梯田", "嫩芽破開冰層", "孩童與長者坐在山泉旁",
  "行人坐等河上雲過", "兩人分立石橋兩端", "隊伍沿河列隊而行", "水邊村落燈火相連",
  "一顆種子隨風飄過田野", "旅人跟在虎後越過山脊", "天光與大地交會於沃野", "高空下緊閉的城門",
  "行旅共守山頭篝火", "糧倉迎日開門分穀", "矮山安於平原中央", "雷聲與村人鼓聲相應",
  "背包客循小徑前進", "村人修整樹根上方的木橋", "湖岸小路通往聚落", "觀者登高俯看原野",
  "雷落橫木斷裂的門", "紙燈映亮山腳暗徑", "崖下牆土剝落與枯葉", "雪中重返的一株新芽",
  "赤足行者迎風走進草地", "健馬停在山門前", "雙手捧起一碗飯", "重物壓彎屋樑",
  "峭壁間的狹窄水道", "雙爐照亮同一間屋子", "山影下的湖面泛起漣漪", "風車在雷雨中轉動",
  "山鹿退入遠處霧中", "公羊雙角逼近木欄", "朝陽掃過開闊原野", "旅人將燈火藏於斗篷中",
  "家人在熱騰騰的廚房分工", "二人隔著一道圍欄各自轉身", "跋涉者在崖邊急流前停步", "雨中繩結正在鬆開",
  "取出籃中一顆石頭", "水路引流至果園", "堤口打開而水勢奔流", "行人的披巾忽被風吹起",
  "村民會聚水邊祠堂", "幼苗從坡土向上伸展", "水澤乾涸露出裂地", "村中石井與汲水木桶",
  "湖邊火光與樹上的蟬蛻", "火上三足鼎烹煮草藥", "閃電驚起群鳥", "靜坐者對望兩座山峰",
  "雁群越過層層雪坡", "紅衣新娘乘船入村", "盛日與雷光同在金色稻田上方", "旅人在山腳路旁歇火",
  "微風穿過層層葦簾", "水澤相通與眾人交談", "風正在吹散湖面薄霧", "水閘將水流分往各渠",
  "兩隻鳥隔水相對", "雷雲下低飛的小鳥", "河已渡過而餘火未熄", "小狐狸試探河水"
];

const neonMotifs = [
  "金龍躍過棕櫚海灣的高樓上空", "農人在城郊梯田插秧", "新芽從凍裂的道路縫冒出", "孩童與長者在城市公園的山泉旁",
  "旅人在濱河岸邊等風雨過去", "兩人分立在濱海天橋兩端", "工班沿防洪堤列隊前行", "水岸社區的窗燈彼此相連",
  "種子隨風越過沿海高架道", "健行者跟在虎後越過城市邊緣的山脊", "天光照進海灣平原與城市綠地", "厚重鐵門隔開港口與街道",
  "旅人共守海灣邊的篝火", "倉庫開門，社區共同分送糧食", "矮丘安靜地坐在市區公園中央", "鼓手對著海灣雷光擊鼓",
  "背包客循著濱海步道前行", "工班修整盤根上方的木棧橋", "沿潟湖的步道通往燈火街區", "觀者在高樓露臺俯看城市",
  "雷光劈開貨場入口的橫欄", "紙燈照亮濱海街區的暗巷", "擋土牆剝落，落葉散在路肩", "返暖之際，一株新芽從路邊薄雪冒出",
  "赤足行者穿過濱海公園的草地", "騎手牽著健馬在港區閘口停步", "雙手捧起街角餐車送出的飯碗", "一屋重物壓彎倉庫橫樑",
  "高聳防洪牆夾住幽深水道", "兩盞火照亮同一間修車廠", "潟湖水面映出遠山與一圈漣漪", "濱海風機在雷雨中持續轉動",
  "鹿從海灣公園退入晨霧", "公羊在海灣牧場逼近圍欄", "朝陽掃過海灣大道", "旅人在地道裡把燈藏入外套",
  "一家人在城市公寓的廚房備餐", "兩人隔著停車場圍欄各自轉身", "單車旅人停在湍急的城市水道前", "雨中打開纜繩上的結",
  "手從堤岸的工具籃取出一塊石頭", "引水溝把水送進屋頂果園", "港口水閘打開，水向外奔流", "風捲走行人的圍巾",
  "眾人在水邊廣場會合", "小苗從屋頂花台的斜坡冒出", "潟湖退乾，裂土出現在舊棧道旁", "街坊從小廣場的石井汲水",
  "湖邊火光照亮樹幹上的蟬蛻", "三足鼎在屋頂爐火上燉煮", "閃電驚起城市空地的群鳥", "靜坐者望著海灣外的兩峰",
  "雁群越過遠方雪山和高架路", "紅衣新娘坐渡船進入海港", "高掛日輪與雷光同照城市邊緣的稻田", "旅人在海灣公路旁停下歇腳",
  "風穿過海景陽台上層層葦簾", "友人在水道交會處聊天", "海風逐漸吹散水面薄霧", "水閘把水分進港區各道水渠",
  "兩隻水鳥隔著運河相望", "小鳥貼著雨中的河岸低飛", "人已過河，對岸火堆尚有餘燼", "小狐狸在城市河岸伸爪試水"
];

const styles = [["gta", "霓虹海報"], ["playful", "活潑剪紙"], ["handpainted", "動畫手繪"], ["tarot", "古典塔羅"]];
const preference = "xuanguan-hexagram-art-style-v2";
const styleExists = value => styles.some(([id]) => id === value);
let style = styles[0][0];

function artCell(hexagram) {
  const index = hexagram.number - 1;
  return { sheet: 1 + Math.floor(index / 16), row: Math.floor(index % 16 / 4), col: index % 4 };
}

// 圖檔網址要和 hexagram-art.css 一致，才會用到同一份快取。
export function artSource(hexagram) {
  const { sheet, row, col } = artCell(hexagram);
  return { src: `hexagram-art/${style}-${sheet}.webp${style === "gta" ? "?v=neon" : ""}`, row, col };
}

export function artImage(hexagram) {
  const { sheet, row, col } = artCell(hexagram);
  return `<span class="hex-art-image" data-sheet="${sheet}" data-row="${row}" data-col="${col}" role="img" aria-label="${esc(hexagram.name + "卦插畫")}"></span>`;
}

export function artFigure(hexagram, compact = false) {
  const index = hexagram.number - 1;
  return `<figure class="hex-art${compact ? " hex-art-small" : ""}">
    ${artImage(hexagram)}
    <figcaption><span class="hex-caption-classic">${esc(motifs[index])}</span><span class="hex-caption-neon">${esc(neonMotifs[index])}</span></figcaption>
  </figure>`;
}

export function artControls() {
  return `<label class="art-picker">插畫風格 <select data-art-picker>
    ${styles.map(([id, title]) => `<option value="${id}"${id === style ? " selected" : ""}>${title}</option>`).join("")}
  </select></label>`;
}

export function setupArtStyle() {
  try {
    const saved = localStorage.getItem(preference);
    if (styleExists(saved)) style = saved;
  } catch {
    // Preference persists for this page when browser storage is unavailable.
  }
  document.documentElement.dataset.artStyle = style;
  document.addEventListener("change", event => {
    if (!event.target.matches("select[data-art-picker]")) return;
    const selected = event.target.value;
    if (!styleExists(selected)) return;
    style = selected;
    document.documentElement.dataset.artStyle = style;
    document.querySelectorAll("select[data-art-picker]").forEach(picker => { picker.value = style; });
    try {
      localStorage.setItem(preference, style);
    } catch {
      // Continue displaying the choice for the current page.
    }
  });
}
