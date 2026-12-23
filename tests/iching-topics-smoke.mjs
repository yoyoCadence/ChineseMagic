import assert from "node:assert/strict";
import { castHexagram, ichingChart, ichingForm } from "../dist/iching.js";
import { castMeihua } from "../dist/meihua.js";
import { lineNote, selectIChingReading } from "../dist/iching-reading.js";
import { hexagrams } from "../dist/hexagrams.js";
import { readingVerdict } from "../dist/iching-interpretations.js";
import { readingTopic, topicFocus, topicFocusHTML, topicFocusText } from "../dist/iching-topics.js";
import { comparisonHTML } from "../dist/iching-source-comparisons.js";
import { readingTheme, themeCodes } from "../dist/iching-themes.js";

const observation = castHexagram([8, 8, 8, 6, 7, 7]);
const reading = selectIChingReading(observation);
const health = topicFocus(reading, "health");
const wealth = topicFocus(reading, "wealth");
const promotion = topicFocus(reading, "promotion");
assert.match(health.interpretation, /用藥清單/);
assert.match(wealth.interpretation, /會收到的錢/);
assert.match(promotion.check, /替我說話/);
assert.equal(promotion.basis, "本卦 · 觀 · 六四");
assert.match(topicFocusText(reading, "promotion"), /問點 升遷/);
assert.equal(topicFocus(reading, "general"), null);
assert.equal(readingTopic("__proto__"), "general");
assert.equal(readingTopic("toString"), "general");

const wait = selectIChingReading(castHexagram([9, 7, 7, 7, 7, 7]));
assert.notEqual(topicFocus(wait, "promotion").check, promotion.check);
assert.match(ichingChart(observation, false, { topic: "health" }), /<option value="health" selected>健康/);
const chart = ichingChart(observation, false, { topic: "health", question: "<我的問題>" });
assert.match(chart, /健康結果[\s\S]*用藥清單[\s\S]*系統選出的卦爻[\s\S]*本卦 · 觀 · 六四[\s\S]*查看完整解析與卦卡/);
assert.match(chart, /&lt;我的問題&gt;/);
assert.match(ichingChart(castHexagram([7, 7, 7, 7, 7, 7]), false), /主讀<\/strong>\s+本卦 · 乾 · 卦辭/);
const form = ichingForm();
assert.match(form, /id="question"[\s\S]*id="cast-topic"[\s\S]*id="instant-cast"[\s\S]*id="cast-settings"/);
assert.ok(!Object.hasOwn(observation, "topic"));
for (const hexagram of hexagrams) {
  const refs = [
    { hexagram, kind:"judgment" },
    ...hexagram.lines.map((_, i) => ({ hexagram, kind:"line", position:i + 1, note:lineNote(hexagram, i + 1) })),
    ...(hexagram.special ? [{hexagram,kind:"special"}] : [])
  ];
  for (const ref of refs) {
    const {label,tone,meaning}=readingVerdict(ref);
    assert.match(label,/^(大吉|吉|有利|可免咎|平|待時|宜慎|凶|吉凶有條件)$/);
    assert.ok(["good","neutral","warn","mixed"].includes(tone));
    assert.ok(meaning.length>8);
  }
}
const centralTrust = hexagrams[60];
const values = [...centralTrust.pattern].map(bit => bit === "1" ? 7 : 8);
assert.equal(readingVerdict(selectIChingReading(castHexagram(values)).references[0]).label,"吉");
values[5]=9;
const finalLine=selectIChingReading(castHexagram(values));
assert.equal(readingVerdict(finalLine.references[0]).label,"凶");
assert.match(topicFocus(finalLine,"wealth").outcome,/說得比做得多/);
assert.match(ichingChart(castHexagram(values),false,{topic:"wealth"}), /財運結果[\s\S]*各家怎麼解這句[\s\S]*6212/);
// 標題要是這一爻自己的話。只用通用建議當標題時，問幾次就會看到同一句。
for (const topic of ["wealth", "promotion", "project", "relationship", "people"]) {
  const leads = hexagrams.flatMap(hexagram => hexagram.lines.map((_, moving) => {
    const cast = castHexagram([...hexagram.pattern].map((bit, i) => bit === "1" ? (i === moving ? 9 : 7) : (i === moving ? 6 : 8)));
    const focus = topicFocus(selectIChingReading(cast), topic);
    assert.ok(focus.outcome, "放到問點來看的那句也要在");
    assert.doesNotMatch([focus.outcome, focus.interpretation, focus.check].join(), /驗收|驗證|里程碑|前置條件|交付|依賴|指標|可逆|協作|職等/, "寫給一般人看，不用專案管理的說法");
    return focus.lead;
  }));
  assert.equal(new Set(leads).size, 384, topic);
}
// 健康以問點結果為先，爻辭裡傷亡的比喻不能當標題。
const wounded = selectIChingReading(castHexagram([7, 7, 7, 6, 7, 8]));
assert.equal(topicFocus(wounded, "health").lead, topicFocus(wounded, "health").outcome);
assert.match(topicFocusHTML(finalLine, "promotion"), /cast-action">[^<]+<[\s\S]*放到升遷來看[\s\S]*原文/);
// 主題表：64 卦 × 7 碼完整覆蓋，人工覆核的條目不再被關鍵字規則帶偏。
assert.equal(themeCodes.length, 64);
assert.ok(themeCodes.every(code => /^[psclt]{7}$/.test(code)));
const line = (number, position) => ({ hexagram: hexagrams[number - 1], kind: position ? "line" : "judgment", position: position || undefined });
assert.equal(readingTheme(line(41, 6)), "support"); // 損上九「弗損益之」：注釋裡的「無須耗損」是否定句
assert.equal(readingTheme(line(43, 6)), "limits");  // 夬上六「无號，終有凶」
assert.equal(readingTheme(line(49, 0)), "change");  // 革卦辭
assert.equal(readingTheme({ hexagram: hexagrams[0], kind: "special" }), "support");
for (const hexagram of hexagrams) for (let position = 0; position <= 6; position++) {
  const ref = { ...line(hexagram.number, position), text: position ? hexagram.lines[position - 1] : hexagram.judgment, note: position ? lineNote(hexagram, position) : "" };
  const tone = readingVerdict(ref).tone, key = hexagram.number + "/" + position;
  // 覆核後保留的例外：同人六二要擴大合作、蹇六四「來連」要回頭找人、蒙六四朱熹明言求剛明之德可免；同人九四因收手而吉。
  if (tone === "warn" && !["4/4", "13/2", "39/4"].includes(key)) assert.notEqual(readingTheme(ref), "support", key);
  if (tone === "good" && key !== "13/4") assert.notEqual(readingTheme(ref), "limits", key);
  // 相同措辭用相同主題。例外：訟卦辭重在終凶；屯卦辭勿用有攸往；屯六二十年乃字，都要先等或收斂。
  if (/[見见]大人/.test(ref.text) && key !== "6/0") assert.equal(readingTheme(ref), "support", key);
  if (/利建侯/.test(ref.text) && key !== "3/0") assert.equal(readingTheme(ref), "support", key);
  if (/匪寇婚媾/.test(ref.text) && key !== "3/2") assert.equal(readingTheme(ref), "support", key);
  if (/拯馬壯|攣如/.test(ref.text)) assert.equal(readingTheme(ref), "support", key);
  // 判向是待時就建議等待。例外：觀卦辭重在觀察；恆九四久非其位，要換位置而不是再等。
  if (readingVerdict(ref).label === "待時" && !["20/0", "32/4"].includes(key)) assert.equal(readingTheme(ref), "pause", key);
}
assert.match(topicFocusText(reading, "promotion"), /原文 六四：觀國之光/);
assert.match(chart, /不是古書原話/);
// 有異讀的五條要列出朱熹與今解兩個出處；判向不因白話改寫而變。
for (const [key, label] of [["27/3", "凶"], ["28/6", "凶"], ["32/5", "吉凶有條件"], ["47/3", "凶"], ["48/0", "吉凶有條件"]]) {
  const [number, position] = key.split("/").map(Number);
  assert.equal(readingVerdict(line(number, position)).label, label, key);
  assert.equal(comparisonHTML(key).match(/href="https:\/\/www\.eee-learning\.com\//g).length, 2, key);
}
assert.match(readingVerdict(line(28, 6)).meaning, /不是平安無事/);
// 每一卦至少有一條各家讀法的對照，附的連結要能指回那一卦的朱熹與今解。
for (const { number, name } of hexagrams) {
  const found = [0, 1, 2, 3, 4, 5, 6].map(position => comparisonHTML(`${number}/${position}`)).filter(Boolean);
  assert.ok(found.length, name);
  for (const html of found.filter(html => html.includes("朱熹《周易本義》"))) {
    assert.ok(html.includes(`朱熹《周易本義》${name}卦`) && html.includes(`易學網今解 ${name}卦`), name);
    assert.ok(html.includes(`/book/juicy${String(number).padStart(2, "0")}"`), name);
  }
}
// 改寫白話不能順便改判向。朱熹對比六三的判斷比本站重，要照實寫出來。
for (const [key, label] of [["8/3", "宜慎"], ["11/2", "有利"], ["19/0", "吉凶有條件"], ["37/3", "吉凶有條件"], ["39/4", "宜慎"], ["44/5", "平"], ["49/0", "有利"]]) {
  const [number, position] = key.split("/").map(Number);
  const ref = position ? line(number, position) : { hexagram: hexagrams[number - 1], kind: "judgment" };
  assert.equal(readingVerdict(ref).label, label, key);
}
assert.match(comparisonHTML("8/3"), /其占大凶，不言可知/);
assert.match(comparisonHTML("19/0"), /不要當成今年八月會出事/);

// 梅花問點引用卷二分類占原文；健康不引〈疾病占〉，三錢與揲蓍不引梅花。
const plumReading = selectIChingReading(castMeihua("meihua-time", { yearBranch:"辰", month:12, day:17, hour:15 }));
assert.deepEqual(["wealth", "promotion", "project", "relationship", "people"].map(topic => topicFocus(plumReading, topic).classic.text),
  ["無財", "名不可成", "求謀不成，謀亦有害", "不可成，成亦有害", "不宜"]);
assert.equal(topicFocus(plumReading, "health").classic, null);
assert.equal(topicFocus(reading, "wealth").classic, null);
assert.match(topicFocusHTML(plumReading, "wealth"), /先凶後吉[\s\S]*求財占[\s\S]*「無財」[\s\S]*供文化參考/);

// 經文直接提到疾病、死亡、生育、流血或身體受傷時，健康問點要有這一條專屬的說明，不能只給通用文字。
const alarming = /貞疾|有疾|其疾|介疾|之疾|疑疾|无疾|勿藥|死|孕|輿尸|血|膚|滅/;
const lineReading = (hexagram, position, extra = {}) => ({
  references: [{ hexagram, kind: position ? "line" : "judgment", position: position || undefined,
    side: "primary", text: position ? hexagram.lines[position - 1] : hexagram.judgment }], ...extra
});
const flagged = [];
for (const hexagram of hexagrams) {
  for (let position = 0; position <= 6; position++) {
    const own = lineReading(hexagram, position);
    if (!alarming.test(own.references[0].text)) continue;
    flagged.push(`${hexagram.number}/${position}`);
    assert.match(topicFocus(own, "health").outcome, /不是|不能/, `${hexagram.name} ${own.references[0].text}`);
    assert.match(topicFocus(own, "health").outcome, /醫/, `${hexagram.name} ${own.references[0].text}`);
  }
}
assert.deepEqual(flagged, ["2/6", "3/6", "5/4", "7/3", "7/5", "9/4", "16/5", "21/1", "21/2", "21/6", "23/4", "24/0", "25/5", "28/6", "30/4",
  "33/3", "38/5", "41/4", "43/4", "44/3", "50/2", "53/3", "53/5", "54/6", "55/2", "58/4", "59/6"]);
for (const key of ["2/6", "21/1", "21/2", "21/6", "23/1", "23/2", "23/4", "56/3", "56/6", "7/3", "16/5", "30/4", "33/3", "41/4", "53/3", "53/5", "55/2", "58/4"]) {
  assert.match(comparisonHTML(key), /朱熹《周易本義》[\s\S]*易學網今解/);
}
// 梅花不列爻辭結果，但動爻是「勿藥有喜」時仍要說明不是停藥。
const plumIllness = lineReading(hexagrams.find(h => h.number === 25), 5, { tiyong: plumReading.tiyong });
assert.equal(topicFocus(plumIllness, "health").outcome, null);
assert.match(topicFocusHTML(plumIllness, "health"), /動爻爻辭[\s\S]*勿藥有喜[\s\S]*不是叫你停藥/);
assert.match(topicFocusText(plumIllness, "health"), /不是叫你停藥/);
assert.equal(topicFocus(plumIllness, "wealth").caution, null);
console.log("Reading topics retain the same cast and select distinct checks by topic and source line.");
