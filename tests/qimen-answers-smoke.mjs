// 奇門白話結論。盤面依原文條件手工擺出來，不靠排盤核心，條件與出處見 docs/qimen-answers.md。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildChart } from "../dist/engine/index.js";
import { qimenAnswer, qimenAnswerHTML, qimenAnswerLines, qimenTopics } from "../dist/qimen-answers.js";
import { noteFacts, noteReading } from "../dist/note-review.js";
import { usableHours, usableHoursHTML } from "../dist/qimen-hours.js";
import { trad } from "../dist/text.js";

const ELEMENTS = { 1: "水", 2: "土", 3: "木", 4: "木", 5: "土", 6: "金", 7: "金", 8: "土", 9: "火" };
// spots：{ 宮: { door, star, sky_stems } }；patterns：[[格局, 宮, 吉凶]]
function board(spots, { patterns = [], hour = "丙", duty = "开门", dutyPalace = 6 } = {}) {
  return {
    ganzhi: { time: hour + "寅" },
    chart: {
      time_stem_visible: hour, zhishi: { door: duty, palace: dutyPalace },
      detected_patterns: patterns.map(([name, palace, nature = "凶"]) => ({ name, palace, nature })),
      palaces: Object.entries(ELEMENTS).map(([key, element]) => ({
        palace: Number(key), name: "宫", element, door: null, star: "天心", sky_stems: [], ...spots[key]
      }))
    }
  };
}
const matter = (topic, ...args) => qimenAnswer(board(...args), topic).matter.label;
const hour = (options, topic = "其他事情") => qimenAnswer(board({ 6: { door: "开门" }, 9: { door: "生门" } }, options), topic).hour;

// 占陞遷：「開門加生旺宮，再有三奇德合吉格者」。開門屬金，生旺在坤艮乾兌。
assert.equal(matter("升遷職位", { 8: { door: "开门", sky_stems: ["丙"] } }), "有機會");
assert.equal(matter("升遷職位", { 7: { door: "开门", sky_stems: ["戊"] } }, { patterns: [["青龙返首", 7, "吉"]] }), "有機會");
assert.equal(matter("升遷職位", { 2: { door: "开门", sky_stems: ["乙"] } }, { patterns: [["三奇入墓", 2]] }), "還差一項", "入墓的奇不算");
assert.equal(matter("升遷職位", { 6: { door: "开门", sky_stems: ["己"] } }), "還差一項");
assert.equal(matter("升遷職位", { 3: { door: "开门", sky_stems: ["丁"] } }), "還差一項");
for (const palace of [1, 3, 4, 9]) assert.equal(matter("升遷職位", { [palace]: { door: "开门", sky_stems: ["庚"] } }), "條件未到");

// 占求財：「吉格吉星求必遂，一有不吉所求乖；休囚死廢全無用」。生門屬土，旺在坤艮、相在離。
for (const palace of [2, 8, 9]) {
  assert.equal(matter("求財收款", { [palace]: { door: "生门", star: "天辅" } }), "可望");
  assert.equal(matter("求財收款", { [palace]: { door: "生门", star: "天蓬" } }), "會打折");
  assert.equal(matter("求財收款", { [palace]: { door: "生门", star: "天辅" } }, { patterns: [["大格", palace]] }), "會打折");
}
for (const palace of [1, 3, 4, 6, 7]) assert.equal(matter("求財收款", { [palace]: { door: "生门", star: "天辅", sky_stems: ["丙"] } }), "時機未到");
assert.equal(matter("求財收款", { 8: { door: "生门", star: "天辅" } }, { patterns: [["门伏吟", 8], ["伏吟", 8]] }), "可望", "整盤格局只算在時辰，不重複扣");

// 占合夥：地盤生門在艮八，屬土。
for (const [palace, label] of [[9, "合得來"], [6, "對雙方都好"], [7, "對雙方都好"], [1, "談不成"], [3, "對出資的人不利"], [4, "對出資的人不利"], [2, "看不出好壞"], [8, "看不出好壞"]]) {
  assert.equal(matter("合作合夥", { [palace]: { door: "生门" } }), label, `生門在 ${palace} 宮`);
}

// 干謁：休門宮為對方，時干宮為自己。
const meet = (them, me, stem) => matter("見人談事", them === me ? { [them]: { door: "休门", sky_stems: [stem] } } : { [them]: { door: "休门" }, [me]: { sky_stems: [stem] } }, { hour: stem });
assert.equal(meet(3, 9, "丁"), "談得成", "木生火，又有丁奇");
assert.equal(meet(3, 9, "己"), "對方有意願", "相生但沒有奇");
assert.equal(meet(1, 9, "庚"), "不容易談成", "相剋又沒有奇");
assert.equal(meet(9, 1, "壬"), "不容易談成", "反過來剋也算");
assert.equal(meet(1, 9, "丙"), "有阻力", "相剋但有奇");
assert.equal(meet(7, 6, "壬"), "見得到", "金生水，彼此旺相");
assert.equal(meet(9, 9, "壬"), "未必如意", "水在離宮是囚死");

// 占婚姻：乙庚落宮相生或相同則成，相剋不成。
const couple = (a, b) => matter("感情婚事", a === b ? { [a]: { sky_stems: ["乙", "庚"] } } : { [a]: { sky_stems: ["乙"] }, [b]: { sky_stems: ["庚"] } });
for (const [a, b] of [[1, 3], [9, 4], [6, 7], [2, 2]]) assert.equal(couple(a, b), "談得攏");
for (const [a, b] of [[1, 9], [9, 1], [3, 8], [6, 4]]) assert.equal(couple(a, b), "不容易談攏");

// 時辰：整盤凶格一律先準備；其餘依五陽、五陰。
for (const name of ["伏吟", "门伏吟", "反吟", "门反吟", "五不遇时", "六仪击刑", "时干入墓"]) {
  const answer = hour({ patterns: [[name, 1]] });
  assert.equal(answer.label, "先準備，換個時間再動手");
  assert.ok(answer.text.includes(trad(name)) && answer.quotes.length, name);
}
assert.equal(hour({ patterns: [["大格", 1]] }).label, "可以公開推進", "單一宮位的凶格不擋整個時辰");
for (const stem of "乙丙丁戊") assert.equal(hour({ hour: stem }).label, "可以公開推進");
for (const stem of "己庚辛壬癸") assert.equal(hour({ hour: stem }).label, "適合私下準備");
// 「伏吟……惟宜收斂貨財」講九星與六儀，只對收款例外，遇到別的凶格就不例外。
assert.equal(hour({ patterns: [["伏吟", 1], ["门伏吟", 1]] }, "求財收款").label, "可以收款，別開新的");
assert.equal(hour({ patterns: [["门伏吟", 1]] }, "求財收款").label, "先準備，換個時間再動手");
assert.equal(hour({ patterns: [["伏吟", 1], ["五不遇时", 1]] }, "求財收款").label, "先準備，換個時間再動手");

// 真實的盤：每一類都要有結論，八個值使門都要遇得到，內容不能漏出簡體字或空值。
const seen = {};
for (let i = 0; i < 600; i++) {
  const time = new Date(Date.UTC(2024, 0, 1) + i * 101 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  const result = buildChart("qimen", { calendar_type: "solar", time_input: time, question_goal: "x", location: { timezone: "Asia/Taipei" } });
  for (const theme of Object.keys(qimenTopics)) {
    const answer = qimenAnswer(result, theme), text = JSON.stringify(answer);
    assert.doesNotMatch(text, /undefined|null|NaN|:""(?!,"text")/, time + theme);
    assert.equal(trad(answer.matter.text + answer.matter.basis + answer.hour.text), answer.matter.text + answer.matter.basis + answer.hour.text, time + theme);
    (seen[theme] ??= new Set()).add(answer.matter.label);
  }
}
assert.deepEqual(Object.values(seen).map(labels => labels.size), [8, 3, 3, 5, 6, 2], "每一種結論都遇得到");

// 接下來的時辰：每一段都要真的能用，前後一分鐘就是別的時辰，中間不能漏掉。
const cast = (input, time) => buildChart("qimen", { calendar_type: "solar", question_goal: "x", ...input, time_input: time });
for (const [input, from] of [
  [{ location: { timezone: "Asia/Taipei" } }, { date: "2026-12-22", time: "19:10" }],
  [{ location: { timezone: "America/New_York" } }, { date: "2026-03-07", time: "20:00" }],
  [{ location: { timezone: "Asia/Taipei", longitude: 120.2 }, true_solar_time: true }, { date: "2026-06-01", time: "06:30" }]
]) {
  for (const openOnly of [false, true]) {
    const list = usableHours(buildChart, input, from, { openOnly });
    assert.ok(list.length);
    const minutes = x => Date.parse(x + "Z") / 60e3, text = m => new Date(m * 60e3).toISOString().slice(0, 16).replace("T", " ");
    const usable = m => { let result; try { result = cast(input, text(m)); } catch { return false; } const { hour } = qimenAnswer(result, "其他事情"); return hour.usable && (hour.open || !openOnly); };
    let checked = minutes(`${from.date}T${from.time}`);
    for (const slot of list) {
      const start = minutes(`${slot.date}T${slot.start}`), end = minutes(`${slot.date}T${slot.end}`);
      const names = [start, end - 1, end].map(m => { const { ganzhi } = cast(input, text(m)); return ganzhi.day + ganzhi.time; });
      assert.equal(names[0], names[1]);
      assert.notEqual(names[1], names[2], "結束時間就是下一個時辰的開始");
      assert.ok(usable(start) && usable(end - 1), JSON.stringify(slot));
      assert.ok(slot.start >= "07:00" && slot.end <= "23:00");
      for (let m = checked; m < start; m += 30) {
        const clock = text(m).slice(11);
        if (clock >= "09:00" && clock < "21:00") assert.ok(!usable(m), `漏掉 ${text(m)}`);
      }
      checked = end;
    }
  }
}
const now = { date: "2026-12-31", time: "15:20" }, slot = { label: "可以公開推進", tone: "good" };
const listed = usableHoursHTML([{ ...slot, date: "2026-12-31", start: "15:20", end: "17:00" }, { ...slot, date: "2027-01-01", start: "09:00", end: "11:00" }, { ...slot, date: "2027-01-03", start: "09:00", end: "11:00" }], now, "臺北");
assert.match(listed, /今天 現在 到 17:00[\s\S]*明天 09:00 到 11:00[\s\S]*01\/03 09:00 到 11:00[\s\S]*以臺北時間/);
assert.match(usableHoursHTML([], now, "臺北"), /沒有合適的時辰/);

// 提問會放進畫面，要跳脫；沒有規則的舊主題維持原樣。
const result = buildChart("qimen", { calendar_type: "solar", time_input: "2023-10-24 21:22", question_goal: "x", location: { timezone: "Asia/Taipei" } });
const html = qimenAnswerHTML({ result, theme: "求財收款", question: "<img src=x>" });
assert.match(html, /&lt;img src=x&gt;/);
assert.match(html, /會打折[\s\S]*可以公開推進[\s\S]*可以先做[\s\S]*不用來判斷買賣什麼/);
assert.equal(qimenAnswer(result, "專案推進"), null);
assert.equal(qimenAnswerHTML({ result, theme: "專案推進", question: "x" }), "");
assert.deepEqual(noteFacts({ kind: "qimen", result, theme: "求財收款" }), ["求財收款 會打折", "可以公開推進"]);
assert.deepEqual(noteReading({ kind: "qimen", result, theme: "求財收款" }), qimenAnswerLines(result, "求財收款"));
const legacy = JSON.parse(readFileSync(new URL("legacy-notes.json", import.meta.url), "utf8"));
const old = Object.values(legacy.storage ?? legacy).flat().map(x => typeof x === "string" ? (() => { try { return JSON.parse(x); } catch { return null; } })() : x).filter(x => x?.kind === "qimen");
assert.ok(old.length, "舊手記裡要有奇門");
for (const note of old) assert.ok(noteFacts(note).length && noteReading(note)[0].includes("值使"), "舊手記照原樣顯示");

console.log("奇門 answers follow the sourced rules for every topic.");
