import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseBackup, planImport } from "../dist/note-backup.js";

const legacy = JSON.parse(readFileSync(new URL("legacy-notes.json", import.meta.url), "utf8"));
const parse = value => parseBackup(JSON.stringify(value));

// 舊版手記原樣讀回，缺少的文字欄補空白。
assert.deepEqual(parse(legacy), { notes: legacy, unreadable: 0 });
const { outcome, evidence, ...sparse } = legacy[1];
assert.equal(parse([sparse]).notes[0].outcome, "");
assert.equal(parse([{ ...legacy[1], future: { keep: 1 } }]).notes[0].future.keep, 1, "不認得的欄位照樣保留");
assert.deepEqual(parse([]), { notes: [], unreadable: 0 });

// 選錯檔要說清楚。
for (const text of ["", "hello", "{}", '"x"', "null", "42"]) assert.throws(() => parseBackup(text), /不是手記備份檔/, text);
assert.throws(() => parse([{ a: 1 }]), /沒有可以讀取的手記/);

// 壞掉或被改過的項目逐則略過，不影響其他手記。
const base = legacy[1];
const broken = [
  null, 1, "x", [], { ...base, id: undefined }, { ...base, id: "" }, { ...base, id: "../x" }, { ...base, id: 5 },
  { ...base, kind: "constructor" }, { ...base, kind: "__proto__" }, { ...base, kind: "tarot" }, { ...base, kind: "bazi" },
  { ...base, created: "昨天" }, { ...base, created: 5 }, { ...base, result: null }, { ...base, result: {} },
  { ...base, question: { a: 1 } }, { ...base, hypothesis: 5 }, { ...base, outcome: ["x"] }
];
assert.deepEqual(parse([...broken, base]), { notes: [base], unreadable: broken.length });

// 只新增。內容不同時保留目前這份，備份檔裡重複的只算一次。
const [first, second, third] = legacy;
// 比對結果跟著備份走；認不出的值當作還沒比對，不影響其他內容。
assert.equal(parse([{ ...legacy[1], match: "opposite" }]).notes[0].match, "opposite");
for (const match of ["toString", 3, "<b>", null]) assert.ok(!("match" in parse([{ ...legacy[1], match }]).notes[0]), String(match));
const reviewed = { ...second, outcome: "目前這份已補結果" };
const plan = planImport([first, reviewed], [first, second, third, third]);
assert.deepEqual(plan.add, [third]);
assert.equal(plan.same, 2);
assert.equal(plan.different, 1);
assert.equal(reviewed.outcome, "目前這份已補結果");
assert.deepEqual(planImport([], []), { add: [], same: 0, different: 0 });

console.log(`Backups of ${legacy.length} notes read back; ${broken.length} damaged entries skipped.`);
