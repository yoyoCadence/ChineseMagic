import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castHexagram } from "../dist/iching.js";
import { parseBackup } from "../dist/note-backup.js";
import { dateAfter, noteFacts, noteReading, noteTitle, reviewStatus } from "../dist/note-review.js";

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
