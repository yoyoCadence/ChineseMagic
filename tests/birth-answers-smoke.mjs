// 八字與紫微的白話結論。規則見 docs/birth-answers.md。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { birthAnswer, birthAnswerHTML, birthTopics, godOf, judgePalace, topicFamily } from "../dist/birth-answers.js";
import { buildChart } from "../dist/engine/index.js";
import { examples } from "../dist/examples.js";
import { noteFacts, noteReading } from "../dist/note-review.js";
import { trad } from "../dist/text.js";

const location = { timezone: "Asia/Taipei" };
const chart = (kind, birth_time, gender, query_year) => buildChart(kind, { birth_time, gender, location, query_year });
const lineOf = (answer, name) => answer.lines.find(([title]) => title === name)?.[1];

// 用大量命盤確認：十神和排盤核心（已用 sxtwl 比對過）一致，每個主題都有完整的答案。
const outcomes = { bazi: new Set(), ziwei: new Set() };
// 出生年到 2000 年，查詢年份都已成年。
for (let i = 0; i < 300; i++) {
  const birth = new Date(Date.UTC(1940, 0, 1) + i * 73.19 * 86400e3).toISOString().slice(0, 16).replace("T", " ");
  const gender = i % 2 ? "女" : "男", bazi = chart("bazi", birth, gender, 2024 + i % 6), ziwei = chart("ziwei", birth, gender, 2024 + i % 6);
  for (const key of ["year", "month", "time"]) {
    const { gan, shishen_gan } = bazi.pillars[key];
    assert.equal(godOf(bazi.day_master.gan, gan), shishen_gan, birth + key);
  }
  for (const pillar of Object.values(bazi.pillars)) for (const item of pillar.hide_gan) {
    if (item.shishen !== "日主") assert.equal(godOf(bazi.day_master.gan, item.gan), item.shishen, birth);
  }
  for (const [kind, result] of [["bazi", bazi], ["ziwei", ziwei]]) for (const topic of Object.keys(birthTopics)) {
    const answer = birthAnswer(kind, result, topic), text = JSON.stringify(answer);
    assert.doesNotMatch(text, /undefined|null|NaN/, `${birth} ${kind} ${topic}`);
    assert.doesNotMatch(text, /死亡|夭|克妻|克夫|貧賤|必死/, "不收原書嚇人的斷語");
    assert.ok(answer.first && answer.lines.length >= 2);
    if (topic !== "今年整體") outcomes[kind].add(answer.lines[0][1].label.replace(/^\d+ 年/, "那一年"));
  }
}
assert.deepEqual([...outcomes.bazi].sort(), ["這一年和這十年都輪到", "這十年輪到", "那一年輪到", "還沒輪到"].sort());
assert.deepEqual([...outcomes.ziwei].sort(), ["助力較多", "平淡，要多出力", "平穩", "有助力也有阻力", "有起有落", "阻力較多"].sort());

// 庚日生在巳月，2026 丙午年的丙是七殺，丁丑大運的丑藏己土，是正印。逐項用手算對照。
const bazi = chart("bazi", "1990-05-15 10:30", "女", 2026);
const work = birthAnswer("bazi", bazi, "工作事業");
assert.deepEqual(work.lines.map(([name, item]) => [name, item.label]), [
  ["工作事業", "2026 年輪到"], ["2026 年", "職位與責任"], ["這十年", "學習與靠山"], ["你的底子", "底子要補"]
]);
assert.match(lineOf(work, "工作事業").text, /藏在地支。.*接下來 2027、2036 年也會輪到/);
assert.match(lineOf(work, "你的底子").text, /庚，屬金，生在巳月，火當令，月令克制你/);
// 查以前的年份，不能說成今年。
assert.doesNotMatch(JSON.stringify(birthAnswer("bazi", chart("bazi", "1990-05-15 10:30", "女", 2020), "工作事業").lines), /今年/);
// 感情依古書，男命看財、女命看官，並說明這是古代的分法。
assert.deepEqual([topicFamily("感情婚姻", "男"), topicFamily("感情婚姻", "女")], [2, 3]);
assert.match(birthAnswer("bazi", bazi, "感情婚姻").lines[0][1].text, /女命用官星看丈夫。這是古代的分法，不合你的情況就只當參考/);
// 還沒交運的幼兒沒有大運以外的錯誤，也不會壞掉。
assert.ok(birthAnswer("bazi", chart("bazi", "2025-05-15 10:30", "女", 2026), "今年整體"));

// 替孩子排盤時不談感情與工作，滿虛歲 18 才看。其他主題照常。
for (const kind of ["bazi", "ziwei"]) for (const topic of ["工作事業", "感情婚姻"]) {
  const at = year => birthAnswer(kind, chart(kind, "2010-06-15 10:30", "女", year), topic).lines;
  assert.deepEqual(at(2026).map(([, item]) => item.label), ["還早，先不看"], kind + topic);
  assert.ok(at(2027).length > 1, "2027 年虛歲 18");
}
assert.ok(birthAnswer("ziwei", chart("ziwei", "2023-06-15 10:30", "女", 2026), "家人長輩").lines.length > 1);

// 紫微判一宮：吉多為助力，煞星為伴成敗不一，陷地或煞多才算阻力多。
const palaces = (major, minor, opposite = []) => [
  { name: "官禄", branch: "子", major_stars: major, minor_stars: minor }, { name: "子女", branch: "午", major_stars: opposite, minor_stars: [] }
];
const star = (name, brightness, sihua = null) => ({ name, brightness, sihua });
const judged = (...input) => judgePalace(palaces(...input), "官禄").label;
assert.equal(judged([star("贪狼", "旺")], []), "平穩");
assert.equal(judged([star("贪狼", "落陷")], []), "平淡，要多出力");
assert.equal(judged([star("贪狼", "旺")], [star("地劫")]), "有起有落");
assert.equal(judged([star("贪狼", "落陷")], [star("地劫")]), "阻力較多");
assert.equal(judged([star("贪狼", "旺")], [star("地劫"), star("擎羊")]), "阻力較多");
assert.equal(judged([star("贪狼", "旺", "化禄")], [star("地劫")]), "有助力也有阻力");
assert.equal(judged([star("贪狼", "旺", "化禄")], [star("左辅"), star("地劫")]), "助力較多");
assert.match(judgePalace(palaces([], [], [star("天机", "庙")]), "官禄").text, /這一宮沒有主星，借對面的天机/);

// 流年四化落在所問的宮位時要說出來。
const ziwei = chart("ziwei", "1985-11-02 03:10", "男", 2026);
assert.equal(ziwei.horoscope.yearly.sihua.find(item => item.type === "化禄").palace, "夫妻");
assert.equal(birthAnswer("ziwei", ziwei, "感情婚姻").lines[1][1].label, "資源較多");
assert.equal(birthAnswer("ziwei", ziwei, "工作事業").lines[1][1].label, "重心在別的地方");
// 流年命宮正好走到所問的那一宮時，標籤和內文要一致。
for (let year = 2024; year < 2036; year++) {
  const { label, text } = birthAnswer("ziwei", chart("ziwei", "1985-11-02 03:10", "男", year), "工作事業").lines[1][1];
  assert.equal(label === "重心在別的地方" && /重心在工作。/.test(text), false, String(year));
}

// 畫面：回答在最前面，附出處，提問當成文字處理，不留簡體字。
for (const kind of ["bazi", "ziwei"]) {
  const html = birthAnswerHTML({ kind, result: examples[kind], theme: "錢財收支", question: "<b>今年</b>？", demo: false });
  assert.match(html, /你問的是<\/small> &lt;b&gt;今年/);
  assert.match(html, /不保證結果[\s\S]*不用來判斷買賣什麼[\s\S]*zh\.wikisource\.org/);
  assert.equal(trad(html), html);
}

// 舊手記的主題沒有規則，照舊顯示；新手記看得到當時的結論。
const legacy = JSON.parse(readFileSync(new URL("legacy-notes.json", import.meta.url), "utf8")).filter(note => ["bazi", "ziwei"].includes(note.kind));
assert.ok(legacy.length);
for (const note of legacy) {
  assert.equal(birthAnswer(note.kind, note.result, note.theme), null);
  assert.equal(noteReading(note).length, 1);
}
const saved = { kind: "bazi", result: bazi, theme: "工作事業", question: "" };
assert.deepEqual(noteFacts(saved), ["工作事業 2026 年輪到", "1990-05-15 10:30 生"]);
assert.match(noteReading(saved).at(-1), /^可以先做：/);
console.log("Birth answers follow the documented rules in 600 charts.");
