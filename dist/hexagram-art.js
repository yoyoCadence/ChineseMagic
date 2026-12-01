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

const styles = [["gta", "GTA 都市漫畫"], ["playful", "活潑剪紙"], ["handpainted", "動畫手繪"], ["tarot", "古典塔羅"]];
const preference = "xuanguan-hexagram-art-style-v2";
const styleExists = value => styles.some(([id]) => id === value);
let style = styles[0][0];

export function artFigure(hexagram, compact = false) {
  const index = hexagram.number - 1;
  const sheet = 1 + Math.floor(index / 16);
  const row = Math.floor(index % 16 / 4);
  const col = index % 4;
  return `<figure class="hex-art${compact ? " hex-art-small" : ""}">
    <div class="hex-art-image" data-sheet="${sheet}" data-row="${row}" data-col="${col}" role="img" aria-label="${esc(hexagram.name + "卦插畫")}"></div>
    <figcaption>${esc(motifs[index])}</figcaption>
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
