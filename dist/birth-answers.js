// 八字與紫微的白話結論。規則、出處與沒有收的部分見 docs/birth-answers.md。
// 兩套都回答三件事：你問的這一塊、今年、這十年。只說輪到什麼、助力和阻力在哪，不斷人好壞。
import { answerCard, moneyHint } from "./answer-card.js";
import { trad } from "./text.js";

const page = name => "https://zh.wikisource.org/zh-hant/" + name;
const BOOK = {
  yuanhai: ["《淵海子平》", page("淵海子平")],
  sanming2: ["《三命通會》卷二", page("三命通會/卷二")],
  sanming5: ["《三命通會》卷五", page("三命通會/卷五")],
  quanshu1: ["《紫微斗數全書》卷一", page("紫微斗數全書/卷一")],
  quanshu3: ["《紫微斗數全書》卷三", page("紫微斗數全書/卷三")]
};
const quote = (text, book, section) => ({ text, title: `${BOOK[book][0]}〈${section}〉`, url: BOOK[book][1] });

// 提問主題與範例提問。主題名稱會存進手記，只能新增，不能改名。
export const birthTopics = {
  今年整體: "今年的力氣該放在哪裡？",
  工作事業: "我現在的工作，接下來會怎麼發展？",
  錢財收支: "今年在錢的事情上，要注意什麼？",
  感情婚姻: "我的感情，今年該把心思放在哪裡？",
  人際朋友: "我和同事朋友相處，要留意什麼？",
  家人長輩: "家裡的事，今年要多留意什麼？"
};
// 第一句給順的時候，第二句給還沒輪到或阻力較多的時候。都是現代建議。
const FIRST = {
  今年整體: ["挑一件最想推進的事，寫下三個月後要看到什麼。", "先把手上的事收尾，留一點餘裕給臨時的變化。"],
  工作事業: ["把做出來的成果列清楚，主動去談你想要的位置。", "先補上一項現在缺的能力或紀錄，等下一個機會。"],
  錢財收支: ["先列清楚固定收支，再去談該收的錢。", "先守住固定開銷，大筆支出多放幾天再決定。"],
  感情婚姻: ["挑一句想說的話，當面說。", "先聽對方最近在煩什麼，不急著要答案。"],
  人際朋友: ["約一個想合作的人，先把分工和錢說清楚。", "維持平常的往來就好，牽涉到錢的事寫下來。"],
  家人長輩: ["開口請家人幫一個具體的忙。", "先主動問候，把要照顧的事分工寫下來。"]
};

// 家長常替孩子排盤。未成年時不談感情與工作，這是本站的界線，不是古書的規定。
const ADULT = 18;
const tooYoung = (topic, year, age) => age < ADULT && ["工作事業", "感情婚姻"].includes(topic) && {
  topic, lines: [[topic, { label: "還早，先不看", tone: "mixed", text: `${year} 年虛歲 ${age}。未成年時，這裡不談${topic === "工作事業" ? "工作" : "感情"}。可以改看「今年整體」或「家人長輩」。` }]],
  first: "把主題改成「今年整體」再看一次。", quotes: [], basis: `虛歲未滿 ${ADULT} 不看工作與感情，是本站的界線，不是古書的規定。`
};

// ── 八字 ──
const STEMS = "甲乙丙丁戊己庚辛壬癸", CYCLE = "木火土金水";
const elementOf = stem => CYCLE[Math.floor(STEMS.indexOf(stem) / 2)];
const BRANCH_ELEMENT = { 子: "水", 丑: "土", 寅: "木", 卯: "木", 辰: "土", 巳: "火", 午: "火", 未: "土", 申: "金", 酉: "金", 戌: "土", 亥: "水" };
// 地支藏干的第一個，也就是主氣。
const BRANCH_STEM = { 子: "癸", 丑: "己", 寅: "甲", 卯: "乙", 辰: "戊", 巳: "丙", 午: "丁", 未: "己", 申: "庚", 酉: "辛", 戌: "戊", 亥: "壬" };

// 依五行距離排：同類、日主所生、日主所克、克日主、生日主。
const FAMILIES = [
  { star: "比劫", names: ["比肩", "劫财"], about: "同輩與競爭", text: "身邊和你條件相近的人會變多，有伴也有競爭。牽涉到錢的事要先說清楚怎麼分。", quote: quote("財怕劫，被劫則分。", "sanming5", "論古人立印食官財名義") },
  { star: "食傷", names: ["食神", "伤官"], about: "表達與作品", text: "適合把想法做出來、說出去。原書說這類人多才藝，也容易傲氣，話不要說滿。", quote: quote("傷官主人多才藝、傲物氣高。", "yuanhai", "論傷官") },
  { star: "財星", names: ["正财", "偏财"], about: "錢與資源", text: "錢和資源的事會變多，進和出都是。也容易因為錢和人起爭執。", quote: quote("財者，起爭之端也。", "yuanhai", "論正財") },
  { star: "官星", names: ["正官", "七杀"], about: "職位與責任", text: "要求和責任會變多，是位子，也是壓力。", quote: quote("我受制於人之義。", "sanming5", "論古人立印食官財名義") },
  { star: "印星", names: ["正印", "偏印"], about: "學習與靠山", text: "適合學東西，也容易得到長輩或前輩的幫忙。", quote: quote("有父母之義。", "sanming5", "論古人立印食官財名義") }
];
const familyOf = (day, stem) => (CYCLE.indexOf(elementOf(stem)) - CYCLE.indexOf(elementOf(day)) + 5) % 5;
export function godOf(day, stem) {
  const same = STEMS.indexOf(day) % 2 === STEMS.indexOf(stem) % 2, family = familyOf(day, stem);
  // 正財、正官、正印是陰陽相反，比肩、食神是陰陽相同。
  return FAMILIES[family].names[family < 2 ? (same ? 0 : 1) : (same ? 1 : 0)];
}
const yearStem = year => STEMS[(year % 10 + 6) % 10];
export const topicFamily = (topic, gender) => ({ 工作事業: 3, 錢財收支: 2, 感情婚姻: gender === "男" ? 2 : 3, 人際朋友: 0, 家人長輩: 4 })[topic];
const TOPIC_STAR = { 工作事業: "工作", 錢財收支: "錢財", 人際朋友: "朋友和同輩", 家人長輩: "父母長輩" };

// 五行在當令月份的五種狀態，依《三命通會》「春木旺，火相，水休，金囚，土死」類推。
const SEASON = [
  ["和你同類的五行當令", true], ["月令要靠你去生，比較耗力", false], ["你要去克制月令，比較耗力", false],
  ["月令克制你", false], ["月令正好生你", true]
];
function strength(result) {
  const day = result.day_master.gan, branch = result.pillars.month.zhi, element = BRANCH_ELEMENT[branch];
  const [how, strong] = SEASON[(CYCLE.indexOf(element) - CYCLE.indexOf(elementOf(day)) + 5) % 5];
  return {
    label: strong ? "底子有力" : "底子要補", tone: strong ? "good" : "mixed", strong,
    text: `你的日主是${day}，屬${elementOf(day)}，生在${branch}月，${element}當令，${how}。${strong ? "事情來了比較接得住，要留意的是太衝。" : "事情來了先找幫手、留餘裕，再往前走。"}`
  };
}

function baziAnswer(result, topic) {
  const { liunian, pillars, dayun, day_master: { gan: day } } = result;
  if (!liunian) return null;
  const early = tooYoung(topic, liunian.year, liunian.age);
  if (early) return early;
  const yearGod = godOf(day, liunian.ganzhi[0]), yearFamily = familyOf(day, liunian.ganzhi[0]);
  const luck = liunian.dayun_ganzhi, decadeStem = luck && BRANCH_STEM[luck[1]];
  const decadeFamily = luck ? familyOf(day, decadeStem) : -1;
  const period = luck && dayun.periods.find(p => p.ganzhi === luck && p.start_year <= liunian.year && liunian.year <= p.end_year);
  const thisYear = `${liunian.year} 年`;
  const lines = [
    [thisYear, { label: FAMILIES[yearFamily].about, tone: "mixed", text: `這一年的天干是${liunian.ganzhi[0]}，對你是${yearGod}。${FAMILIES[yearFamily].text}` }],
    ...(period ? [["這十年", { label: FAMILIES[decadeFamily].about, tone: "mixed", text: `${period.start_year} 到 ${period.end_year} 年走${luck}大運。看地支${luck[1]}，對你是${godOf(day, decadeStem)}。${decadeFamily === yearFamily ? "和這一年同一類，兩邊疊在一起會更明顯。" : FAMILIES[decadeFamily].text}` }]] : [])
  ];
  const own = strength(result), quotes = [quote("大運看支，歲君看干。", "yuanhai", "論大運")];
  let good = own.strong;
  if (topic !== "今年整體") {
    const family = topicFamily(topic, result.normalized_input.gender), { star, names } = FAMILIES[family];
    const visible = ["year", "month", "time"].some(key => names.includes(pillars[key].shishen_gan));
    const hidden = Object.values(pillars).some(pillar => pillar.hide_gan.some(item => names.includes(item.shishen)));
    const byYear = yearFamily === family, byDecade = decadeFamily === family;
    const next = Array.from({ length: 10 }, (_, i) => liunian.year + 1 + i).filter(year => familyOf(day, yearStem(year)) === family);
    const about = topic === "感情婚姻" ? `傳統上，${result.normalized_input.gender === "男" ? "男命用財星看妻子" : "女命用官星看丈夫"}。這是古代的分法，不合你的情況就只當參考。` : `傳統用${star}（${names.join("、")}）看${TOPIC_STAR[topic]}。`;
    const natal = visible ? "你的盤裡看得到這顆星" : hidden ? "你的盤裡有這顆星，藏在地支" : "你的盤裡沒有這顆星";
    const when = byYear && byDecade ? `${thisYear}和這十年都輪到，這件事會是重點` : byYear ? `${thisYear}輪到，這件事容易浮上檯面`
      : byDecade ? `這十年正輪到，是長期的主軸，${thisYear}不是最明顯的時候` : `${thisYear}和這十年都沒有輪到，照平常的步調就好`;
    lines.unshift([topic, {
      label: byYear && byDecade ? "這一年和這十年都輪到" : byYear ? `${thisYear}輪到` : byDecade ? "這十年輪到" : "還沒輪到",
      tone: byYear || byDecade ? "good" : "mixed",
      text: `${about}${natal}。${when}。接下來 ${next.join("、")} 年${byYear ? "也會" : "會"}輪到。`
    }]);
    quotes.unshift(quote("原有官，行官運發官；原有財，行財運發財。", "sanming2", "論大運"));
    good = byYear || byDecade;
  }
  lines.push(["你的底子", own]);
  return {
    topic, lines, first: FIRST[topic][good ? 0 : 1],
    quotes: [...quotes, FAMILIES[yearFamily].quote, quote("看命先看提綱，方看其餘。", "yuanhai", "正官論")],
    basis: `流年看天干，大運看地支，和日主比出十神，再看是不是你問的那一類。「輪到」是說這件事會變明顯，不是說結果好。你的底子只看月令（出生月份），是粗略的看法，沒有合看整張盤的強弱。`
  };
}

// ── 紫微 ──
const TOPIC_PALACE = { 今年整體: "命宫", 工作事業: "官禄", 錢財收支: "财帛", 感情婚姻: "夫妻", 人際朋友: "交友", 家人長輩: "父母" };
const FOCUS = {
  命宫: "你自己", 兄弟: "兄弟姊妹與平輩", 夫妻: "婚姻與感情", 子女: "子女與晚輩", 财帛: "錢財", 疾厄: "作息與身體。不舒服請看醫生，這裡不做判斷",
  迁移: "外出與環境變動", 交友: "朋友與同事", 官禄: "工作", 田宅: "家與房產", 福德: "心情與享受", 父母: "父母與長輩"
};
const STAR_ABOUT = {
  紫微: "主導", 天机: "盤算與應變", 太阳: "名望與付出", 武曲: "錢財與決斷", 天同: "平和與享受", 廉贞: "規矩與權責", 天府: "積存", 太阴: "照顧與家",
  贪狼: "慾望與人緣", 巨门: "口舌與溝通", 天相: "輔佐與信用", 天梁: "庇蔭與照顧", 七杀: "衝勁", 破军: "變動"
};
const HELP = ["左辅", "右弼", "文昌", "文曲", "天魁", "天钺", "禄存"], HINDER = ["擎羊", "陀罗", "火星", "铃星", "地空", "地劫"];
const BRIGHT = ["庙", "旺", "得地", "利"], DIM = ["不得地", "落陷"];
const palaceName = name => name === "命宫" ? name : name + "宫";
const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";

export function judgePalace(palaces, name) {
  const palace = palaces.find(item => item.name === name), all = [...palace.major_stars, ...palace.minor_stars];
  const opposite = palaces.find(item => item.branch === BRANCHES[(BRANCHES.indexOf(palace.branch) + 6) % 12]);
  const borrowed = !palace.major_stars.length, majors = borrowed ? opposite.major_stars : palace.major_stars;
  const help = [...all.filter(star => HELP.includes(star.name)).map(star => star.name), ...all.filter(star => star.sihua && star.sihua !== "化忌").map(star => star.name + star.sihua)];
  const hinder = [...all.filter(star => HINDER.includes(star.name)).map(star => star.name), ...all.filter(star => star.sihua === "化忌").map(star => star.name + star.sihua)];
  const dim = majors.every(star => DIM.includes(star.brightness)), bright = majors.every(star => BRIGHT.includes(star.brightness));
  // 原書說煞星「為伴」時成敗不一，落在陷地或煞星多才是凶。這裡把兩顆以上當作多。
  const [label, tone] = help.length > hinder.length ? ["助力較多", "good"]
    : hinder.length > help.length ? (dim || hinder.length > 1 ? ["阻力較多", "warn"] : ["有起有落", "mixed"])
    : help.length ? ["有助力也有阻力", "mixed"] : dim ? ["平淡，要多出力", "mixed"] : ["平穩", "good"];
  const stars = `${borrowed ? "這一宮沒有主星，借對面的" : "主星是"}${majors.map(star => `${star.name}（${STAR_ABOUT[star.name]}）`).join("、")}，${dim ? "亮度偏暗，要多花力氣" : bright ? "亮度夠，發揮得出來" : "亮度普通"}。`;
  const weigh = [help.length && `助力有${help.join("、")}`, hinder.length && `阻力有${hinder.join("、")}`].filter(Boolean).join("；");
  return { label, tone, help, hinder, text: stars + (weigh ? weigh + "。" : "沒有明顯的助力或阻力。") };
}

function ziweiAnswer(result, topic) {
  const { chart: { palaces }, horoscope } = result;
  if (!horoscope) return null;
  const { yearly, decadal, query_lunar_year: year } = horoscope, asked = TOPIC_PALACE[topic];
  const early = tooYoung(topic, year, horoscope.nominal_age);
  if (early) return early;
  const where = type => yearly.sihua.find(item => item.type === type)?.palace;
  const own = judgePalace(palaces, asked), yearPalace = yearly.ming_on_natal_palace;
  const overall = topic === "今年整體";
  const gains = overall ? [] : ["化禄", "化权", "化科"].filter(type => where(type) === asked), stuck = !overall && where("化忌") === asked;
  const judged = judgePalace(palaces, yearPalace);
  const flow = gains.length && stuck ? ["有資源也有阻礙", "mixed"] : stuck ? ["容易卡住", "warn"] : gains.length ? ["資源較多", "good"]
    : yearPalace === asked ? ["重心就在這裡", "good"] : ["重心在別的地方", "mixed"];
  const moved = gains.length || stuck
    ? [gains.length && `這一年的${gains.join("、")}落在你問的這一宮，做事比較有資源`, stuck && "這一年的化忌落在你問的這一宮，容易卡住，要多留時間"].filter(Boolean).join("；") + "。"
    : `這一年的化祿在${palaceName(where("化禄"))}（${FOCUS[where("化禄")].split("。")[0]}），比較順；化忌在${palaceName(where("化忌"))}（${FOCUS[where("化忌")].split("。")[0]}），要多留意。`;
  const center = `流年命宮走到本命的${palaceName(yearPalace)}，重心在${FOCUS[yearPalace]}。`;
  const lines = [
    overall ? [`${year} 年`, { ...judged, text: center + judged.text + moved }] : [topic, { ...own, text: `看${palaceName(asked)}。${own.text}` }],
    ...(overall ? [] : [[`${year} 年`, { label: flow[0], tone: flow[1], text: center + moved }]])
  ];
  if (decadal) {
    const decade = judgePalace(palaces, decadal.natal_palace);
    lines.push(["這十年", { ...decade, text: `虛歲 ${decadal.start_age} 到 ${decadal.end_age} 的大限走到${palaceName(decadal.natal_palace)}，重心在${FOCUS[decadal.natal_palace]}。${decade.text}` }]);
  }
  if (overall) lines.push(["你的底子", { ...own, text: `看命宮。${own.text}` }]);
  const smooth = overall ? judged.tone === "good" : own.tone === "good" && !stuck;
  return {
    topic, lines, first: FIRST[topic][smooth ? 0 : 1],
    quotes: [
      quote("諸星吉多逢凶也吉，諸星惡多逢吉也凶。", "quanshu1", "重補斗數彀率"),
      quote("無擎羊陀羅火鈴空劫者，主十年安靜……有擎羊陀羅火鈴空劫忌星為伴，成敗不一。", "quanshu3", "論大限十年禍福何如")
    ],
    basis: "先找到你問的那一宮，數裡面的助力和阻力，再看主星的亮度。助力是左輔、右弼、文昌、文曲、天魁、天鉞、祿存和化祿、化權、化科；阻力是擎羊、陀羅、火星、鈴星、地空、地劫和化忌。這裡只看本宮，沒有合看三方四正。流年四化是現在通行的看法，《全書》講的是小限。"
  };
}

// 以前的手記用的是舊主題，回傳 null，畫面照原樣顯示。
export function birthAnswer(kind, result, topic) {
  if (!Object.hasOwn(birthTopics, topic)) return null;
  const answer = kind === "bazi" ? baziAnswer(result, topic) : kind === "ziwei" ? ziweiAnswer(result, topic) : null;
  if (!answer) return null;
  return { ...answer, basis: trad(answer.basis), lines: answer.lines.map(([name, item]) => [name, { ...item, label: trad(item.label), text: trad(item.text) }]) };
}
export function birthAnswerHTML({ kind, result, theme: topic, question, demo }) {
  const answer = birthAnswer(kind, result, topic);
  return answer ? answerCard({ ...answer, question, demo, hints: topic === "錢財收支" ? [moneyHint] : [] }) : "";
}
export function birthAnswerLines(kind, result, topic) {
  const answer = birthAnswer(kind, result, topic);
  return answer && [...answer.lines.map(([name, item]) => `${name}：${item.label}。${item.text}`), `可以先做：${answer.first}`];
}
