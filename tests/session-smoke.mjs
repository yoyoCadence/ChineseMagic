import assert from "node:assert/strict";
import { chartHTML } from "../dist/charts.js";
import { examples } from "../dist/examples.js";
import { castHexagram, ichingChart } from "../dist/iching.js";
import { castMeihua } from "../dist/meihua.js";
import { keepHours, parseSession } from "../dist/session.js";
import { simulateYarrowTurns } from "../dist/instant-cast.js";
import { castYarrow } from "../dist/yarrow.js";

const now = Date.parse("2026-12-22T12:00:00Z");
const stored = (state, savedAt = now) => JSON.stringify({ ...state, savedAt });
const iching = [
  castHexagram([7, 7, 7, 7, 7, 7]), castHexagram([9, 9, 9, 9, 9, 9]), castHexagram([7, 9, 8, 7, 6, 8]),
  castYarrow(simulateYarrowTurns([])),
  castMeihua("meihua-time", { yearBranch: "午", month: 11, day: 14, hour: 10 })
];
for (const result of iching) {
  const back = parseSession(stored({ kind: "iching", results: { iching: { kind: "iching", result, demo: false } } }), now);
  assert.equal(ichingChart(back.results.iching.result, false, { topic: "project" }), ichingChart(result, false, { topic: "project" }), "存回來的卦要畫得一模一樣");
}
for (const kind of ["qimen", "ziwei", "bazi"]) {
  const back = parseSession(stored({ results: { [kind]: { kind, result: examples[kind], demo: false } } }), now);
  assert.equal(chartHTML(kind, back.results[kind].result, false), chartHTML(kind, examples[kind], false), kind);
}

// 壞掉、過期或讀不懂的資料只會少了那一份，頁面照常打開。
const good = { kind: "iching", result: iching[0], demo: false };
assert.deepEqual(parseSession(null, now), {});
assert.deepEqual(parseSession("{", now), {});
assert.deepEqual(parseSession("[]", now), {});
assert.deepEqual(parseSession(JSON.stringify({ results: {} }), now), {}, "沒有時間就不採用");
assert.deepEqual(parseSession(stored({ results: { iching: good } }, now - keepHours * 3600e3), now), {}, "過期");
const partly = parseSession(stored({ results: { iching: good, qimen: { result: {}, demo: false }, bazi: null, tarot: good } }), now);
assert.deepEqual(Object.keys(partly.results), ["iching"]);
console.log(`Session round trip kept ${iching.length + 3} results; broken and expired data ignored.`);
