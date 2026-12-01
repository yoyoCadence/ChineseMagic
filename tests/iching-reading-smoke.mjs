import assert from "node:assert/strict";
import { hexagrams } from "../dist/hexagrams.js";
import { castHexagram, ichingChart, ichingForm } from "../dist/iching.js";
import { castMeihua } from "../dist/meihua.js";
import { lineDetailHTML, lineNote, readingFocusText, selectIChingReading } from "../dist/iching-reading.js";

const sourceFor = (values) => selectIChingReading(castHexagram(values));
const selections = reading => reading.references.map(ref => [ref.side, ref.kind, ref.position]);
assert.match(ichingForm(), /<textarea id="question" maxlength="500"/);
assert.deepEqual([...ichingForm().match(/<select id="castmethod"[^>]*>(.*?)<\/select>/s)[1].matchAll(/<option value="([^"]+)"/g)].map(match => match[1]), ["yarrow", "manual", "meihua-time", "meihua-observation", "coins"]);
assert.equal(new Set(hexagrams.flatMap(hexagram =>
  hexagram.lines.map((_, line) => lineNote(hexagram, line + 1)))).size, 384);

const observed = castHexagram([8, 8, 8, 6, 7, 7]);
assert.deepEqual([observed.primary.name, observed.changed.name], ["觀", "否"]);
assert.match(selectIChingReading(observed).references[0].text, /觀國之光/);
assert.match(ichingChart(observed, false), /主讀 · 本卦 · 觀 · 六四/);
assert.match(ichingChart(observed, false), /yao-selected[^>]+data-hex-line="3" data-hex-side="primary"/);
assert.match(lineDetailHTML(observed.primary, 4, "primary", true, true), /近看一國制度/);

assert.deepEqual(selections(sourceFor([7, 9, 8, 7, 6, 8])), [["primary", "line", 5], ["primary", "line", 2]]);
assert.deepEqual(selections(sourceFor([9, 9, 9, 7, 7, 7])), [["primary", "judgment", undefined], ["changed", "judgment", undefined]]);
assert.deepEqual(selections(sourceFor([7, 9, 9, 9, 7, 7])), [["changed", "judgment", undefined], ["primary", "judgment", undefined]]);
const four = sourceFor([9, 7, 6, 9, 8, 6]);
assert.deepEqual(selections(four), [["changed", "line", 2], ["changed", "line", 5]]);
assert.equal(four.references[0].text, castHexagram([9, 7, 6, 9, 8, 6]).changed.lines[1]);
assert.deepEqual(selections(sourceFor([9, 9, 8, 9, 9, 6])), [["changed", "line", 3]]);
assert.match(sourceFor(Array(6).fill(9)).references[0].text, /^用九/);
assert.match(sourceFor(Array(6).fill(6)).references[0].text, /^用六/);

const expectedKinds = [["judgment"], ["line"], ["line", "line"], ["judgment", "judgment"], ["line", "line"], ["line"], ["judgment"]];
for (let code = 0; code < 4 ** 6; code++) {
  const values = Array.from(code.toString(4).padStart(6, "0"), digit => 6 + Number(digit));
  const result = castHexagram(values);
  const { references } = selectIChingReading(result);
  const count = result.lines.filter(line => line.moving).length;
  const special = count === 6 && result.primary.special;
  assert.deepEqual(references.map(ref => ref.kind), special ? ["special"] : expectedKinds[count]);
  for (const ref of references) {
    assert.ok(ref.text && ref.note);
    assert.equal(result[ref.side].number, ref.hexagram.number);
    if (ref.kind === "line") {
      assert.equal(ref.text, result[ref.side].lines[ref.position - 1]);
      assert.equal(result.lines[ref.position - 1].moving, ref.side === "primary");
    }
  }
}

const plum = castMeihua("meihua-time", { yearBranch: "辰", month: 12, day: 17, hour: 15 });
const reading = selectIChingReading(plum);
assert.equal(reading.profile.version, "meihua-tiyong-v1");
assert.equal(reading.tiyong.body, "上卦 兌金");
assert.deepEqual(reading.tiyong.stages.map(stage => [stage.trigram, stage.relation]), [
  ["離火", "應卦克體"], ["巽木", "體克應卦"], ["乾金", "比和"], ["艮土", "應卦生體"]
]);
assert.match(readingFocusText(reading), /本卦 · 革 · 初九/);
const peony = selectIChingReading(castMeihua("meihua-time", { yearBranch: "巳", month: 3, day: 16, hour: 6 }));
assert.equal(peony.tiyong.body, "下卦 巽木");
assert.equal(peony.references[0].position, 5);
console.log("All 4,096 reading selections, 384 line notes, and two Meihua cases passed.");
