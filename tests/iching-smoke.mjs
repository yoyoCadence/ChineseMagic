import assert from "node:assert/strict";
import { castHexagram, exampleValues, ichingChart } from "../dist/iching.js";
import { hexagrams } from "../dist/hexagrams.js";

const trigrams = { 111: "乾", 110: "兌", 101: "離", 100: "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤" };
assert.equal(hexagrams.length, 64);
assert.equal(new Set(hexagrams.map(hexagram => hexagram.pattern)).size, 64);
for (const [index, hexagram] of hexagrams.entries()) {
  assert.equal(hexagram.number, index + 1);
  assert.match(hexagram.pattern, /^[01]{6}$/);
  assert.equal(trigrams[hexagram.pattern.slice(0, 3)], hexagram.lower);
  assert.equal(trigrams[hexagram.pattern.slice(3)], hexagram.upper);
  assert.ok(hexagram.judgment);
  assert.equal(hexagram.lines.length, 6);
  assert.match(hexagram.source, /^https:\/\/zh\.wikisource\.org\//);
  const values = Array.from(hexagram.pattern, bit => bit === "1" ? 7 : 8);
  assert.equal(castHexagram(values).primary.number, hexagram.number);
  assert.equal(castHexagram(values).changed, null);
}

const outcomes = ["01", "11", "00", "10"];
for (let code = 0; code < 4 ** 6; code++) {
  const values = Array.from(code.toString(4).padStart(6, "0"), digit => 6 + Number(digit));
  const result = castHexagram(values);
  const pairs = values.map(value => outcomes[value - 6]);
  assert.equal(result.primary.pattern, pairs.map(pair => pair[0]).join(""));
  const changed = pairs.map(pair => pair[1]).join("");
  assert.equal(result.changed?.pattern ?? result.primary.pattern, changed);
}
const example = castHexagram(exampleValues);
assert.deepEqual([example.primary.number, example.changed.number], [54, 17]);
assert.deepEqual(example.lines.filter(line => line.moving).map(line => line.position), [2, 5]);
const qian = castHexagram(Array(6).fill(9));
assert.deepEqual([qian.primary.number, qian.changed.number], [1, 2]);
assert.match(ichingChart(qian, false), /用九/);
const kun = castHexagram(Array(6).fill(6));
assert.deepEqual([kun.primary.number, kun.changed.number], [2, 1]);
assert.match(ichingChart(kun, false), /用六/);
assert.throws(() => castHexagram([7, 7, 7, 7, 7, 10]));
assert.throws(() => castHexagram([7, 7]));
console.log("64 hexagrams, 384 lines and all 4,096 six-line casts passed.");
