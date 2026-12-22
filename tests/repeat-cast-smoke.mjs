import assert from "node:assert/strict";
import { castHexagram } from "../dist/iching.js";
import { hexagrams } from "../dist/hexagrams.js";
import { findRepeat, repeatHTML, sameQuestion } from "../dist/repeat-cast.js";

for (const [a, b] of [["要不要換工作", "我要不要換工作？"], ["Ａ案 要不要接？", "A案要不要接"], ["搬家", "搬家！"]]) assert.ok(sameQuestion(a, b), a);
for (const [a, b] of [["要不要換工作", "要不要換手機"], ["要不要換工作", "這週要跟誰先談"], ["", ""], ["？", "？"], ["搬家", "回家"]]) assert.ok(!sameQuestion(a, b), a);

const now = Date.parse("2026-12-22T12:00:00Z"), ago = minutes => new Date(now - minutes * 60e3).toISOString();
const record = (question, minutes) => ({ kind: "iching", question, castAt: ago(minutes), result: castHexagram([7, 9, 8, 7, 6, 8]), demo: false });
const asked = record("要不要換工作", 200), blank = record("", 5);
assert.equal(findRepeat("我要不要換工作？", [blank, asked], [], now), asked);
assert.equal(findRepeat("要不要搬家", [blank, asked], [], now), null);
assert.equal(findRepeat("", [blank, asked], [], now), blank, "連續不寫問題就重抽");
assert.equal(findRepeat(" ", [record("", 11)], [], now), null, "隔一陣子再抽不提醒");
assert.equal(findRepeat("", [asked, blank], [], now), null);

const { castAt, ...old } = asked;
const note = { ...old, id: "n1", created: ago(60 * 24 * 10), hypothesis: "想換", evidence: "", outcome: "", reviewOn: "2027-01-01" };
const found = findRepeat("要不要換工作", [], [note], now);
assert.deepEqual([found.noteId, found.castAt, "hypothesis" in found, "outcome" in found, "id" in found], ["n1", note.created, false, false, false]);
assert.equal(findRepeat("要不要換工作", [], [{ ...note, outcome: "換了" }], now), null, "寫過結果就是新的一輪");
assert.equal(findRepeat("要不要換工作", [], [{ ...note, created: ago(60 * 24 * 31) }], now), null);
assert.equal(findRepeat("要不要換工作", [], [{ ...note, demo: true }], now), null);

const meng = hexagrams.find(hexagram => hexagram.name === "蒙").judgment;
const quoted = repeatHTML({ ...asked, question: "<b>" }).match(/蒙卦卦辭：「(.+?)」/)[1];
assert.ok(meng.includes(quoted.replace(/。$/, "")), "引文與站內經文一致");
assert.match(repeatHTML({ ...asked, question: "<b>" }), /&lt;b&gt;/);
console.log("Repeat-question reminders matched only the same matter.");
