import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castHexagram } from "../dist/iching.js";
import { parseBackup } from "../dist/note-backup.js";
import { dateAfter, judgementSummary, matchesNote, noteFacts, noteReading, noteTitle, reviewStatus } from "../dist/note-review.js";

assert.equal(dateAfter(0, new Date(2026, 11, 22, 23, 59)), "2026-12-22");
assert.equal(dateAfter(30, new Date(2026, 11, 22)), "2027-01-21");
assert.equal(dateAfter(7, new Date(2028, 1, 26)), "2028-03-04", "閏年二月");

const note = { id: "a", kind: "iching", created: "2026-12-22T00:00:00Z", question: "", hypothesis: "", evidence: "", outcome: "", topic: "project", result: castHexagram([7, 9, 8, 7, 6, 8]) };
assert.equal(reviewStatus(note).due, false, "舊手記沒有日期，不會突然跳提醒");
assert.deepEqual(reviewStatus({ ...note, reviewOn: "2026-12-29" }, "2026-12-28"), { due: false, label: "2026-12-29 回來對照" });
assert.equal(reviewStatus({ ...note, reviewOn: "2026-12-29" }, "2026-12-29").due, true);
assert.equal(reviewStatus({ ...note, reviewOn: "2026-12-29", outcome: "寫過了" }, "2027-01-01").due, false);

assert.match(noteTitle(note), /^.+卦，變.+卦$/);
assert.equal(noteTitle({ ...note, question: "要不要接？" }), "要不要接？");
assert.equal(noteFacts(note).length, 4);
assert.equal(noteFacts(note).at(-1), "工作／專案");
assert.ok(!noteFacts({ ...note, topic: "general" }).includes("整體（不指定）"));
const legacy = JSON.parse(readFileSync(new URL("./legacy-notes.json", import.meta.url), "utf8"));
for (const old of legacy) {
  assert.ok(noteFacts(old).length >= 2, old.question);
  assert.doesNotMatch(noteTitle({ ...old, question: "" }) + noteFacts(old).join(), /undefined|NaN/);
}
assert.match(noteReading(note)[1], /^放到工作／專案來看：/);
assert.match(noteReading(note)[2], /^可以先做：/);
assert.equal(noteReading(note).length, 4);
assert.equal(noteReading({ ...note, topic: undefined }).length, 2);
for (const old of legacy) assert.doesNotMatch(noteReading(old).join() || "undefined", /undefined|NaN/, old.question);
assert.deepEqual([noteTitle({ kind: "iching" }), noteFacts({ kind: "iching" })], ["易經卜卦", []], "壞掉的手記不會讓列表打不開");

const backup = reviewOn => parseBackup(JSON.stringify([{ ...note, reviewOn }])).notes[0];
assert.equal(backup("2026-12-29").reviewOn, "2026-12-29");
assert.equal(backup('"><img src=x>').reviewOn, undefined);
console.log(`Review dates, titles for ${legacy.length} old notes, and backup dates passed.`);

// 比對自己的判斷：選了就算回顧過，統計只算自己寫過判斷的，不含示範。
const today = "2027-01-01", judged = match => ({ ...note, hypothesis: "會成", match });
assert.equal(reviewStatus({ ...note, reviewOn: "2026-12-29", match: "partly" }, today).label, "已回顧");
assert.deepEqual(judgementSummary([note, { ...note, match: "same" }, { ...judged("same"), demo: true }], today), []);
assert.match(judgementSummary([judged("same")], today).join(), /比對過 1 則.*滿 5 則/);
const many = ["same", "same", "same", "partly", "opposite"].map(judged);
assert.match(judgementSummary(many, today)[0], /5 則.*3 則大致一樣，1 則一部分對，1 則相反/);
assert.match(judgementSummary(many, today).at(-1), /不是卦或盤準不準/);
assert.match(judgementSummary([...many, { ...note, reviewOn: "2026-12-29" }], today)[1], /還有 1 則到期.*高估自己/);
assert.match(judgementSummary(Array(5).fill(judged("same")), today)[1], /本來就有把握/);
assert.match(judgementSummary(["opposite", "opposite", "same", "same", "partly"].map(judged), today)[1], /同一類/);

// 查找：每個字詞都要出現，全形半形不分；篩選和回顧狀態一致。
const found = { ...note, question: "要不要換ＡＢＣ公司？", hypothesis: "先談薪水", outcome: "", reviewOn: "2026-12-29" };
for (const query of ["", "abc", "換 薪水", "易經", "工作／專案"]) assert.ok(matchesNote(found, query), query);
for (const query of ["搬家", "換 搬家"]) assert.ok(!matchesNote(found, query), query);
assert.deepEqual(["all", "due", "open", "opposite"].map(filter => matchesNote(found, "", filter, today)), [true, true, true, false]);
assert.deepEqual(["due", "open", "opposite", "same"].map(filter => matchesNote({ ...found, match: "opposite" }, "", filter, today)), [false, false, true, false]);
for (const old of legacy) assert.ok(matchesNote(old, old.question));
