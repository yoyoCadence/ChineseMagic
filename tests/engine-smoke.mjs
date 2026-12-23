// 排盤核心的固定盤例。核心改變後示範盤要重寫：node tests/engine-smoke.mjs --write-examples
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { buildChart } from "../dist/engine/index.js";
import { zones as zoneTable } from "../dist/engine/timezones.js";
import { zones as zoneChoices } from "../dist/forms.js";
import { trad } from "../dist/text.js";
import { project } from "../scripts/crosscheck/engine.mjs";

const json = name => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const attempt = (kind, input) => { try { return buildChart(kind, input); } catch (error) { return { error: error.message }; } };

// 曆法套件必須和 npm 發行檔一字不差。
const vendored = readFileSync(new URL("../dist/engine/lunar.js", import.meta.url), "utf8");
const original = vendored.split("// ---- lunar.js 開始 ----\n")[1].split("\n// ---- lunar.js 結束 ----")[0];
assert.equal(createHash("sha256").update(original).digest("hex"), "dbd3d2e84c84d6ebb1a302873b29159fce5d7934743b6c6115a432012dac9683");
assert.deepEqual(Object.keys(zoneTable).sort(), Object.keys(zoneChoices).sort(), "每個可選的時區都要有資料");

const fixtures = json("engine-fixtures.json");
for (const { name, kind, input, expected } of fixtures) {
  const actual = attempt(kind, input);
  for (const [key, value] of Object.entries(expected)) {
    assert.deepEqual(key.split(".").reduce((data, part) => data?.[part], actual), value, `${name} / ${key}`);
  }
}

// 期望值來自 iztro、sxtwl 與另寫的公式，不是本站核心自己算的。見 docs/engine-verification.md。
const independent = json("engine-crosscheck.json");
for (const { kind, input, expected } of independent) {
  const actual = project(kind, input);
  // 八字的交運日列出可接受的結果，因為兩套曆法的節氣可能差到 1 分鐘。
  if (kind === "bazi") {
    assert.ok(expected.start.includes(actual.start), `交運 ${actual.start} 不在 ${expected.start}：${JSON.stringify(input)}`);
    actual.start = expected.start;
  }
  assert.deepEqual(actual, expected, `${kind} 與獨立來源不一致：${JSON.stringify(input)}`);
}

// 《遁甲演義》逐格例題，節氣、局數、時辰與落宮都照原書。見 docs/qimen-patterns.md。
const classical = json("qimen-classical-examples.json");
for (const { pattern, palace, chart, input } of classical) {
  const { calendar, ganzhi, chart: board } = buildChart("qimen", input), found = board.detected_patterns;
  assert.equal(`${calendar.jieqi.active_jie} ${board.dun_type}${board.ju_number} ${ganzhi.day} ${ganzhi.time}`, chart, input.time_input);
  assert(found.some(p => p.name === pattern && (palace === null || p.palace === palace)), `${pattern} 應在 ${palace} 宮：${chart}`);
  if (found.some(p => ["伏吟", "反吟", "五不遇时"].includes(p.name))) {
    assert(!found.some(p => ["三奇配吉门", "天遁", "地遁", "人遁"].includes(p.name) && p.nature === "吉"), `${chart} 奇門不可用時不得標吉`);
  }
}

// 梅花曆法。農曆對照香港天文台 2025、2026 年公農曆對照表。
const meihua = (civil, timezone = "Asia/Taipei") => buildChart("meihua-calendar", { civil, timezone });
const lunar = ({ lunarYear, yearBranch, month, day, isLeap }) => [lunarYear, yearBranch, month, day, isLeap];
assert.deepEqual(lunar(meihua("2026-02-16T23:59")), [2025, "巳", 12, 29, false]);
assert.deepEqual(lunar(meihua("2026-02-17T00:00")), [2026, "午", 1, 1, false]);
assert.deepEqual(lunar(meihua("2025-07-25T10:00")), [2025, "巳", 6, 1, true]);
assert.equal(meihua("2025-11-02T01:30", "America/New_York").ambiguous, true);
assert.match(attempt("meihua-calendar", { civil: "2025-03-09T02:30", timezone: "America/New_York" }).error, /不存在/);
const summer = meihua("2026-07-01T11:30", "America/New_York");
assert.deepEqual([summer.hour, summer.dstMinutes, summer.standard], [10, 60, "2026-07-01 10:30"]);
const overlap = meihua("2025-11-02T00:30", "America/New_York");
assert.deepEqual([overlap.standard, overlap.day, overlap.hour], ["2025-11-01 23:30", 12, 23]);
const late = meihua("2026-02-16T23:30");
assert.deepEqual([late.day, late.hour], [29, 23]);
assert.deepEqual(lunar(late.nextDay), [2026, "午", 1, 1, false]);
assert.ok(!("nextDay" in meihua("2026-02-17T00:00")));
// 看盛衰用的月支依交節的實際瞬間。2026 年立春是 UTC+8 的 2 月 4 日 4 時 2 分，早於農曆正月。
for (const [civil, timezone, month] of [
  ["2026-02-04T04:00", "Asia/Taipei", "丑"], ["2026-02-04T04:04", "Asia/Taipei", "寅"],
  ["2026-02-03T15:00", "America/New_York", "丑"], ["2026-02-03T15:04", "America/New_York", "寅"],
  ["2025-08-06T12:00", "Asia/Taipei", "未"], ["2025-08-08T12:00", "Asia/Taipei", "申"] // 同在閏六月，立秋前後不同
]) assert.equal(meihua(civil, timezone).monthBranch, month, `${timezone} ${civil}`);

// 夏令時不都是一小時。IANA：香港 1941 年 10 至 12 月是標準時間加 30 分，倫敦戰時夏季加 2 小時，新加坡 1933 至 1935 年加 20 分。
for (const [civil, timezone, standard] of [
  ["1941-11-01T12:00", "Asia/Hong_Kong", "1941-11-01 11:30"],
  ["1943-07-01T12:00", "Europe/London", "1943-07-01 10:00"],
  ["1934-07-01T12:00", "Asia/Singapore", "1934-07-01 11:40"],
  ["1970-07-01T12:00", "Europe/London", "1970-07-01 12:00"] // 1968 至 1971 年全年採 UTC+1 為標準時間
]) assert.equal(meihua(civil, timezone).standard, standard, `${timezone} ${civil}`);

// 輸入錯誤要說得清楚，不能露出套件的英文訊息。
const birth = { birth_time: "1990-05-15 10:00", gender: "女", location: { timezone: "Asia/Taipei" } };
for (const [change, message] of [
  [{ calendar_type: "lunar", birth_time: "2023-01-30 10:00" }, /2023 年 1 月只有 29 天/],
  [{ calendar_type: "lunar", birth_time: "2023-02-30 10:00", is_leap_month: true }, /2023 年閏 2 月只有 29 天/],
  [{ birth_time: "2023-02-30 10:00" }, /沒有這一天/],
  [{ birth_time: "2023-02-20" }, /缺少時間/],
  [{ birth_time: "1850-02-20 10:00" }, /超出範圍/],
  [{ gender: "" }, /性別/],
  [{ query_year: 1980 }, /大運排得到 1990 到 \d{4} 年，查不到 1980 年/],
  [{ true_solar_time: true }, /經度/]
]) assert.match(attempt("bazi", { ...birth, ...change }).error ?? "沒有報錯", message, JSON.stringify(change));

// 紫微出生前沒有流年。虛歲 1 歲可以查，最後一個大限走完就查不到。
const ziweiAt = query_year => attempt("ziwei", { ...birth, query_year });
assert.match(ziweiAt(1989).error ?? "沒有報錯", /農曆 1990 年出生，可以查 1990 到 \d{4} 年/);
assert.equal(ziweiAt(1990).horoscope.nominal_age, 1);
const lastAge = Math.max(...ziweiAt(1990).chart.palaces.map(palace => palace.decadal.end_age));
assert.equal(ziweiAt(1990 + lastAge - 1).horoscope.decadal.end_age, lastAge);
assert.match(ziweiAt(1990 + lastAge).error ?? "沒有報錯", new RegExp(`到 ${1990 + lastAge - 1} 年`));
// 農曆年還沒換時出生，出生的那個農曆年也查得到。
assert.equal(attempt("ziwei", { ...birth, birth_time: "1990-01-10 10:00", query_year: 1989 }).horoscope.nominal_age, 1);

// 口徑、提醒與錯誤訊息直接給使用者看，不能出現程式的欄位名稱或簡體字。節氣名稱例外，顯示時才轉換。
const texts = [...fixtures, ...independent].flatMap(({ kind, input }) => {
  const output = attempt(kind, input);
  if (output.error) return [output.error];
  const rules = Object.entries(output.ruleset).filter(([key]) => key.endsWith("_rule")).map(([, rule]) => rule.description ?? rule);
  return [...rules, ...output.notes, ...output.warnings];
});
for (const text of new Set(texts)) {
  assert.doesNotMatch(text, /[a-z]{3,}/i, text);
  assert.equal(trad(text), text.replace(/惊蛰|谷雨|小满|芒种|处暑/g, trad), text);
}

// 首頁示範盤由核心產生。
const demoBirth = { calendar_type: "solar", ...birth, query_year: 2026 };
const demos = {
  qimen: buildChart("qimen", { calendar_type: "solar", time_input: "2026-11-30 10:00", question_goal: "如何準備專案提案？", location: { timezone: "Asia/Taipei" } }),
  ziwei: buildChart("ziwei", demoBirth),
  bazi: buildChart("bazi", demoBirth)
};
const examplesFile = new URL("../dist/examples.js", import.meta.url);
if (process.argv.includes("--write-examples")) writeFileSync(examplesFile, `export const examples = ${JSON.stringify(demos)};\n`);
else assert.deepEqual((await import(examplesFile)).examples, demos, "示範盤已過時，執行 node tests/engine-smoke.mjs --write-examples");

console.log(`${fixtures.length} fixed charts, ${independent.length} independent charts, ${classical.length} examples from 遁甲演義 and the calendar checks passed.`);
