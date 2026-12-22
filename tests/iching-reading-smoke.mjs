import assert from "node:assert/strict";
import { hexagrams } from "../dist/hexagrams.js";
import { castHexagram, ichingChart, ichingForm } from "../dist/iching.js";
import { castMeihua } from "../dist/meihua.js";
import { seasonText, topicFocusHTML } from "../dist/iching-topics.js";
import { bodySeason, lineDetailHTML, lineNote, readingFocusText, relationship, selectIChingReading, tiyongTrend } from "../dist/iching-reading.js";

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
assert.equal(reading.profile.version, "meihua-tiyong-v2");
assert.equal(reading.tiyong.body, "上卦 兌金");
// 〈觀梅占〉：離火克兌金體，互巽木受體克、互乾金比和，變艮土生體。
assert.deepEqual(reading.tiyong.stages.map(stage => [stage.trigram, stage.relation, stage.tone]), [
  ["離火", "用克體", "warn"], ["巽木", "體克互", "good"], ["乾金", "比和", "good"], ["艮土", "變生體", "good"]
]);
assert.ok(!/應卦/.test(readingFocusText(reading)));
assert.deepEqual(["乾", "坎", "坤", "離", "巽"].map(other => relationship("兌", other, "用").relation),
  ["比和", "體生用", "用生體", "用克體", "體克用"]);
// 判語逐字引自卷二〈體用總訣〉，不改寫。
assert.deepEqual(["乾", "坎", "坤", "離", "巽"].map(other => relationship("兌", other).note),
  ["百事順遂", "有耗失之患", "有進益之喜", "諸事凶", "諸事吉"]);
// 互卦只列生剋；原書斷此例「幸變為艮土，兌金得生……不至凶危」。
assert.deepEqual(reading.tiyong.stages.map(stage => stage.note), ["諸事凶", "", "", "有進益之喜"]);
assert.equal(tiyongTrend(reading.tiyong.stages), "先凶後吉");
assert.equal(tiyongTrend([{ tone:"good" }, { tone:"warn" }]), "先吉後凶");
assert.match(readingFocusText(reading), /體克互\n[\s\S]*先凶後吉/);
assert.match(readingFocusText(reading), /本卦 · 革 · 初九/);
const peony = selectIChingReading(castMeihua("meihua-time", { yearBranch: "巳", month: 3, day: 16, hour: 6 }));
assert.equal(peony.tiyong.body, "下卦 巽木");
assert.equal(peony.references[0].position, 5);
// 〈牡丹占〉：乾金克巽木體，變離火洩體，用、變同凶，不另下先後斷語。
assert.deepEqual(peony.tiyong.stages.map(stage => stage.relation), ["用克體", "互克體", "互克體", "體生變"]);
assert.equal(tiyongTrend(peony.tiyong.stages), "");

// 體卦盛衰，規則見 docs/meihua-season.md。others 依序是用、互下、互上、變。
const seasonOf = (body, month, others) => { const { state, text, quote } = bodySeason(body, month, [...others]); return [state, text.split("：")[1] ?? "", quote]; };
assert.deepEqual(seasonOf("木", "卯", "水火金土"), ["旺", "底氣足，又有助力。", "氣旺而又逢生則吉，重遇克則凶。"]);
assert.deepEqual(seasonOf("木", "卯", "金水金土"), ["旺", "底氣足，但阻力太多，不要硬撐。", "氣旺而又逢生則吉，重遇克則凶。"], "重遇克優先於逢生");
assert.deepEqual(seasonOf("木", "卯", "金火土土"), ["旺", "底氣足。", "體盛則吉，體衰則凶。"], "只遇一個克不算重遇");
assert.deepEqual(seasonOf("木", "酉", "金火土土"), ["衰", "底氣弱，又受壓，先不要硬碰。", "若體衰而逢克，則其凶甚矣。"]);
assert.deepEqual(seasonOf("木", "酉", "金水土土"), ["衰", "底氣弱，但有人幫。", "體衰而有生體之卦，則衰稍解。"]);
assert.deepEqual(seasonOf("木", "酉", "火土土火"), ["衰", "底氣弱，先求穩。", "體盛則吉，體衰則凶。"]);
assert.deepEqual(seasonOf("木", "午", "金金金金"), ["", "", ""], "不旺不衰時原文沒有斷語");
// 〈衰旺論〉列的旺衰逐一核對：春震巽旺坤艮衰，夏離旺乾兌衰，秋乾兌旺震巽衰，冬坎旺離衰，四季月坤艮旺坎衰。
for (const [months, strong, weak] of [["寅卯", "木", "土"], ["巳午", "火", "金"], ["申酉", "金", "木"], ["亥子", "水", "火"], ["辰戌丑未", "土", "水"]])
  for (const month of months) for (const body of "木火土金水")
    assert.equal(bodySeason(body, month, [...body.repeat(4)]).state, body === strong ? "旺" : body === weak ? "衰" : "", month + body);
assert.match(bodySeason("金", "午", [..."火金金金"]).party, /體之黨多/);
assert.match(bodySeason("金", "午", [..."火火火火"]).party, /用之黨多/);
assert.equal(bodySeason("金", "午", [..."火火火金"]).party, "", "三個都同類才算");
// 〈觀梅占〉丑月兌金體不旺不衰；沒有月支的舊手記不補算，也不顯示。
const plumIn = monthBranch => selectIChingReading(castMeihua("meihua-time", { yearBranch: "辰", month: 12, day: 17, hour: 15, monthBranch }));
assert.equal(reading.tiyong.season, null);
assert.match(readingFocusText(reading), /沒有記下月份/);
assert.equal(seasonText(reading, "work"), "");
assert.match(readingFocusText(plumIn("丑")), /月令 丑月（依節氣）土旺。體卦不旺也不衰/);
assert.equal(seasonText(plumIn("午"), "work"), "體卦代表你，屬金，在午月正衰：底氣弱，但有人幫。");
assert.equal(seasonText(plumIn("午"), "health"), "", "健康問點不放在結論，免得被當成身體狀況");
assert.match(topicFocusHTML(plumIn("午"), ""), /這個月<\/strong>　體卦代表你/);
assert.doesNotMatch(topicFocusHTML(plumIn("午"), "health"), /這個月/);
assert.doesNotMatch(topicFocusHTML(reading, ""), /這個月/);
console.log("All 4,096 reading selections, 384 line notes, and two Meihua cases passed.");
