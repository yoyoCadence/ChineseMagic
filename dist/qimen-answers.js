// 奇門的白話結論。規則、出處與沒有收的部分見 docs/qimen-answers.md。
// 事情和時辰分開講：先說這件事本身，再說這個時辰適不適合動手。
import { esc, trad } from "./text.js";

const BOOK = {
  volume: ["《古今圖書集成．藝術典》第 707 卷", "https://zh.wikisource.org/zh-hant/欽定古今圖書集成/博物彙編/藝術典/第707卷"],
  song: ["《煙波釣叟歌》", "https://zh.wikisource.org/wiki/煙波釣叟歌"],
  yanyi: ["《遁甲演義》", "https://zh.wikisource.org/wiki/遁甲演義"]
};
const quote = (text, book, section = "") => ({ text, title: BOOK[book][0] + (section && "〈" + section + "〉"), url: BOOK[book][1] });

// 提問主題與範例提問。結果頁、表單與手記都用這份名稱。
export const qimenTopics = {
  其他事情: "這次提案，現在適合送出去嗎？",
  升遷職位: "這次的主管職，我現在爭取有機會嗎？",
  求財收款: "這筆尾款，現在去談收得回來嗎？",
  合作合夥: "我和這位朋友合開工作室，合得來嗎？",
  見人談事: "這週約對方談，談得成嗎？",
  感情婚事: "我們現在談結婚，談得攏嗎？"
};

const CYCLE = "木火土金水";
// 0 相同、1 a 生 b、2 a 剋 b、3 b 剋 a、4 b 生 a
const step = (a, b) => (CYCLE.indexOf(b) - CYCLE.indexOf(a) + 5) % 5;
const clash = (a, b) => [2, 3].includes(step(a, b));
// 旺相看所落的宮：同類為旺，宮生它為相。
const thrives = (element, palace) => [0, 4].includes(step(element, palace.element));
const STEM_ELEMENT = { 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };

// 這些是整盤或整個時辰的事，只放在「時辰」那一句。
const WHOLE = ["伏吟", "门伏吟", "反吟", "门反吟", "五不遇时", "六仪击刑", "时干入墓"];
const WONDERS = ["乙", "丙", "丁"];
const LUCKY = ["青龙返首", "飞鸟跌穴"];
const BAD_STARS = ["天蓬", "天芮", "天英", "天柱"];

const place = p => `第 ${p.palace} 宮（${trad(p.name)}，屬${p.element}）`;
const names = list => [...new Set(list)].map(trad).join("、");

function reader(chart) {
  const at = palace => chart.palaces.find(p => p.palace === palace);
  const local = p => chart.detected_patterns.filter(x => x.palace === p.palace && !WHOLE.includes(x.name));
  return {
    home: at,
    door: name => chart.palaces.find(p => p.door === name),
    // 「落宮」指天盤。中宮的天干跟著天芮走，已經列在 sky_stems。
    stem: name => chart.palaces.find(p => p.sky_stems.includes(name)),
    bad: p => local(p).filter(x => x.nature === "凶").map(x => x.name),
    // 三奇入墓時不算得奇。
    luck: p => [
      ...(local(p).some(x => x.name === "三奇入墓") ? [] : p.sky_stems.filter(s => WONDERS.includes(s)).map(s => s + "奇")),
      ...local(p).filter(x => LUCKY.includes(x.name)).map(x => x.name)
    ]
  };
}

const DOORS = {
  开门: ["開門", "開始接洽、出門拜訪", "先把第一個要聯絡的人聯絡好。", quote("宜遠行，所向通達。", "volume")],
  休门: ["休門", "和人談、把意見湊在一起", "約對方坐下來談，先聽他要什麼。", quote("宜和集萬事。", "volume")],
  生门: ["生門", "求人幫忙、談條件", "找最能幫上忙的那個人，把請求講清楚。", quote("宜見貴人，求事皆獲。", "volume")],
  伤门: ["傷門", "催討、追進度", "列出別人欠你的東西，一項一項去要。", quote("只宜捕物、索債、博戲吉。", "volume")],
  杜门: ["杜門", "保密、擋掉干擾", "先不要公開，把還沒準備好的部分補齊。", quote("杜好邀遮及隱形。", "song")],
  景门: ["景門", "提案、送文件", "把想法寫成一頁，送給能決定的人。", quote("小利，宜上書獻策選士。", "volume")],
  死门: ["死門", "收尾、告別", "先把該結束的事結束，不要在這時開新的。", quote("若問死門何所主，只宜弔死與行刑。", "song")],
  惊门: ["驚門", "爭取權益、把爭議講清楚", "把爭議的事實和證據排好順序，再開口。", quote("驚能擒訟有聲名。", "song")]
};

export const doorUse = door => DOORS[door]?.[1] ?? "";

const MATTERS = {
  其他事情(chart) {
    const [door, fits, first, source] = DOORS[chart.zhishi.door];
    return {
      label: `適合${fits.split("、")[0]}`, tone: "",
      text: `值使是${door}，傳統上適合${fits}。你問的事如果屬於這一類，順著做；不是的話，這張盤沒有特別支持。`,
      basis: `值使門是這個時辰當班的門，落在第 ${chart.zhishi.palace} 宮。`, first, quotes: [source]
    };
  },
  升遷職位(chart) {
    const { door, luck, bad } = reader(chart), p = door("开门"), strong = thrives("金", p), good = luck(p), worst = bad(p);
    const flaw = worst.length ? `同宮另有${names(worst)}，是凶格，要多留餘地。` : "";
    const basis = `官位看開門，落在${place(p)}。開門屬金，在這裡${strong ? "得生旺" : "不得生旺"}；${good.length ? "同宮有" + names(good) : "同宮沒有可用的三奇或吉格"}。`;
    const quotes = [quote("《開門》加生旺宮，再有三奇德合吉格者，主陞遷。再遇太歲、月建乘吉神來生，高擢甚速。或吉格不旺相，或旺相無吉格，或旺相格各吉。太歲月建不來相生，亦為不利。", "volume", "占陞遷")];
    if (strong && good.length) return { label: "有機會", tone: "good", text: `位置和助力都有。${flaw}`, basis, quotes, first: "直接告訴能決定的人你想要這個位置，並附上一件做成的事。" };
    if (strong || good.length) return {
      label: "還差一項", tone: "mixed", basis, quotes,
      text: `${strong ? "位置對了，但還沒有人或事推你一把。" : "有助力，但位置還沒站穩。"}原典兩樣都要。${flaw}`,
      first: strong ? "找一位願意替你說話的人，先問他覺得你缺什麼。" : "先把現在的職責做出一個看得到的成果，再談職位。"
    };
    return { label: "條件未到", tone: "warn", text: `位置和助力都還沒有。${flaw}`, basis, quotes, first: "問清楚這個位置真正的要求，挑一項開始補。" };
  },
  求財收款(chart) {
    const { door, luck, bad } = reader(chart), p = door("生门"), strong = thrives("土", p), good = luck(p), worst = bad(p), badStar = BAD_STARS.includes(p.star);
    const basis = `求財看生門，落在${place(p)}。生門屬土，在這裡${strong ? "得旺相" : "休囚"}；同宮的${trad(p.star)}是${badStar ? "凶" : "吉"}星${good.length ? "，有" + names(good) : ""}${worst.length ? "，另有凶格" + names(worst) : ""}。`;
    const quotes = [
      quote("吉格吉星求必遂，一有不吉所求乖。（一有不吉所求減半）休囚死廢全無用，生旺相和事事諧。", "volume", "占求財"),
      quote("須憑生門所臨之宮。旺則多利，相則利平，休囚利微。", "volume", "占利息")
    ];
    if (!strong) return { label: "時機未到", tone: "warn", text: "現在去要，拿到的不多。", basis, quotes, first: "先把金額、期限和憑證整理好，等對方付得出來再談。" };
    if (badStar || worst.length) return { label: "會打折", tone: "mixed", text: "要得到，但拿不到全部。", basis, quotes, first: "先想好最低能接受的數字，再開口。" };
    return { label: "可望", tone: "good", text: "條件齊全，可以開口。", basis, quotes, first: "把金額和付款日期寫清楚，請對方確認。" };
  },
  合作合夥(chart) {
    const { door, home } = reader(chart), base = home(8), p = door("生门");
    const basis = p === base ? "地盤生門代表出資的一方，固定在第 8 宮（艮宮，屬土）。天盤生門代表夥伴，這次也在第 8 宮。"
      : `地盤生門代表出資的一方，固定在第 8 宮（艮宮，屬土）。天盤生門代表夥伴，落在${place(p)}。`;
    const quotes = [quote("地盤生門為財主，天盤生門落宮為夥計。地盤剋天盤不成，天盤剋地盤亦不利。天盤生地盤，和美……地盤生天盤，全美。", "volume", "占合夥")];
    return [
      { label: "看不出好壞", tone: "", text: "兩邊屬性相同，原典沒有寫這種情況，所以不替你判。", first: "先合作一件小事，看對方怎麼處理錢和期限。" },
      { label: "對雙方都好", tone: "good", text: "出資的一方養得起夥伴，原典說「全美」。", first: "把分工、出資和退場條件寫成一頁，雙方各留一份。" },
      { label: "談不成", tone: "warn", text: "出資的一方壓過夥伴，合作撐不久。", first: "先問對方最不能接受哪一條，改不了就不要合夥。" },
      { label: "對出資的人不利", tone: "warn", text: "夥伴壓過出資的一方，錢和決定權容易失衡。", first: "先寫清楚誰能動用多少錢、誰有最後決定權。" },
      { label: "合得來", tone: "good", text: "夥伴幫得上出資的一方，原典說「和美」。", first: "把分工、出資和退場條件寫成一頁，雙方各留一份。" }
    ].map(answer => ({ ...answer, basis, quotes }))[step(base.element, p.element)];
  },
  見人談事(chart) {
    const { door, stem, luck } = reader(chart), hour = chart.time_stem_visible, them = door("休门"), me = stem(hour), good = luck(me);
    const basis = `對方看休門，落在${place(them)}；自己看時干${hour}，落在${place(me)}，${good.length ? "同宮有" + names(good) : "同宮沒有可用的三奇"}。`;
    const quotes = [quote("休門宮生時干宮，時干宮再有三奇，必主遂意。相剋更無奇到，主不得見，或不喜悅。彼此旺相則見，休囚則不如意。", "volume", "干謁")];
    const wonder = good.some(x => x.endsWith("奇"));
    if (step(them.element, me.element) === 1) return wonder
      ? { label: "談得成", tone: "good", text: "對方願意幫你，你也有籌碼。", basis, quotes, first: "直接約時間，見面前先傳一句你想談什麼。" }
      : { label: "對方有意願", tone: "mixed", text: "對方傾向幫你，但你還少一個有力的理由。", basis, quotes, first: "先準備一個對方也得到好處的提議，再約時間。" };
    if (clash(them.element, me.element)) return wonder
      ? { label: "有阻力", tone: "mixed", text: "雙方立場相衝，但你手上有籌碼，不至於見不到。", basis, quotes, first: "先談雙方都同意的那一點，爭議放到最後。" }
      : { label: "不容易談成", tone: "warn", text: "可能約不到，或見了面不愉快。", basis, quotes, first: "先請中間人探口風，或改用文字把重點講清楚。" };
    return thrives("水", them) && thrives(STEM_ELEMENT[hour], me)
      ? { label: "見得到", tone: "good", text: "雙方狀態都好，見得到面。談成多少，看你準備了什麼。", basis, quotes, first: "先寫下這次見面一定要得到的一個答案。" }
      : { label: "未必如意", tone: "mixed", text: "見得到也未必合你的意，不要抱太高期待。", basis, quotes, first: "先寫下這次見面一定要得到的一個答案，其他的下次再談。" };
  },
  感情婚事(chart) {
    const { stem } = reader(chart), a = stem("乙"), b = stem("庚"), clashes = clash(a.element, b.element);
    const basis = a === b ? `雙方看天盤的乙和庚，兩個都在${place(a)}。` : `雙方看天盤的乙和庚。乙落在${place(a)}，庚落在${place(b)}。`;
    const quotes = [quote("以乙為女，庚為夫，兩處落宮相生合則成，相刑剋則不成。", "volume", "占婚姻"), ...(a.element === b.element ? [quote("兩宮相生，比者如期娶嫁。", "volume", "占娶婦")] : [])];
    return clashes
      ? { label: "不容易談攏", tone: "warn", text: "雙方在意的事互相牴觸。這是現在的狀態，不是對人的評價。", basis, quotes, first: "各自寫下最不能讓步的一件事，交換看，先不要急著定日期。" }
      : { label: "談得攏", tone: "good", text: "雙方方向一致，可以往下談。", basis, quotes, first: "把錢、住處和家人這三件事各談一次，再定日期。" };
  }
};

const BLOCKS = {
  伏吟: quote("就中伏吟最為凶，天蓬加著地天蓬。……八門返伏皆如此。", "song"),
  反吟: quote("反吟伏吟，門若遇此，雖得奇不可用。", "yanyi"),
  五不遇时: quote("五不遇時，縱得奇門吉，不可作百事。", "volume", "五不遇時"),
  六仪击刑: quote("其時極凶，不可用事。", "yanyi"),
  时干入墓: quote("皆凶，不可舉百事。", "volume", "時干入墓")
};
const base = name => name.replace(/^门/, "");

// usable：沒有整盤凶格。open：又屬五陽時，可以公開推進。
export function qimenHour({ chart, ganzhi }, topic) {
  const found = [...new Set(chart.detected_patterns.map(p => p.name).filter(name => WHOLE.includes(name)))];
  if (found.length) {
    const kinds = [...new Set(found.map(base))];
    // 這兩句原文講的是九星與六儀，只有八門伏吟、反吟時不套用。
    const still = found.includes("伏吟"), reversed = found.includes("反吟");
    const extra = still ? "《遁甲演義》說伏吟時只適合把錢財收回來，例如收款、盤點。"
      : reversed ? "《遁甲演義》說反吟時只適合把東西發出去，例如付清該付的、分配資源。" : "";
    // 收款正好是伏吟時唯一適合做的事。
    const collect = topic === "求財收款" && still && kinds.length === 1;
    return {
      ...(collect ? { label: "可以收款，別開新的", tone: "mixed", usable: true } : { label: "先準備，換個時間再動手", tone: "warn", usable: false }),
      open: collect,
      text: `這個時辰遇到${names(found)}，原典說不宜做事。${extra}`,
      quotes: [...kinds.map(name => BLOCKS[name]), ...(still ? [quote("不宜用兵，惟宜收斂貨財。", "yanyi", "伏吟格")] : []),
        ...(reversed ? [quote("此時不利舉兵動眾，惟宜散恤倉庫之事。", "yanyi", "反吟格")] : [])]
    };
  }
  // 甲時必定伏吟，走不到這裡。
  const stem = ganzhi.time[0];
  return "乙丙丁戊".includes(stem)
    ? { label: "可以公開推進", tone: "good", usable: true, open: true, text: `${stem}時屬五陽時，適合把事情攤開來做。`, quotes: [quote("五陽為喜神……造舉百事吉。", "volume", "五陽時吉凶斷")] }
    : { label: "適合私下準備", tone: "mixed", usable: true, open: false, text: `${stem}時屬五陰時，先不要張揚，適合盤算和等待。`, quotes: [quote("治事不可張揚……宜為密謀、籌策。", "volume", "五陰時吉凶斷")] };
}

// 舊手記用的是以前的主題，沒有對應的規則，回傳 null。
export function qimenAnswer(result, topic) {
  if (!Object.hasOwn(MATTERS, topic)) return null;
  return { topic, matter: MATTERS[topic](result.chart), hour: qimenHour(result, topic) };
}

const badge = ({ label, tone }) => `<span class="reading-verdict" data-tone="${tone}">${esc(label)}</span>`;
const line = (name, answer) => `<div class="answer-line"><h3>${esc(name)}</h3><div><p>${badge(answer)}</p><p>${esc(answer.text)}</p></div></div>`;

export function qimenAnswerHTML({ result, theme: topic, question, demo }) {
  const answer = qimenAnswer(result, topic);
  if (!answer) return "";
  const { matter, hour } = answer;
  const quotes = [...matter.quotes, ...hour.quotes].map(q => `<blockquote><p>${esc(q.text)}</p><a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.title)} ↗</a></blockquote>`).join("");
  return `<section class="qimen-answer" aria-label="結論">
 ${question ? `<p class="answer-question"><small>${demo ? "範例提問" : "你問的是"}</small> ${esc(question)}</p>` : ""}
 ${line(topic === "其他事情" ? "這件事" : topic, matter)}${line("這個時辰", hour)}
 ${demo || hour.open ? "" : `<div id="next-hours" data-open-only="${hour.usable}"></div>`}
 <p class="answer-first"><b>可以先做</b> ${esc(matter.first)}</p>
 <p class="hint">這是古籍的看法，不保證結果。</p>
 ${topic === "求財收款" ? '<p class="hint">只用來想收款、談價和收支，不用來判斷買賣什麼或什麼價位。</p>' : ""}
 <details class="more"><summary>怎麼看出來的</summary><p>${esc(matter.basis)}</p>${quotes}<p class="hint">「可以先做」是現代的建議，不是原典的話。</p></details>
</section>`;
}

export function qimenAnswerLines(result, topic) {
  const answer = qimenAnswer(result, topic);
  return answer && [
    `${topic}：${answer.matter.label}。${answer.matter.text}`, `這個時辰：${answer.hour.label}。${answer.hour.text}`, `可以先做：${answer.matter.first}`
  ];
}
