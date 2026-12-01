import assert from "node:assert/strict";
import { castHexagram, ichingChart, ichingForm } from "../dist/iching.js";
import { lineNote, selectIChingReading } from "../dist/iching-reading.js";
import { hexagrams } from "../dist/hexagrams.js";
import { readingVerdict } from "../dist/iching-interpretations.js";
import { readingTopic, topicFocus, topicFocusText } from "../dist/iching-topics.js";

const observation = castHexagram([8, 8, 8, 6, 7, 7]);
const reading = selectIChingReading(observation);
const health = topicFocus(reading, "health");
const wealth = topicFocus(reading, "wealth");
const promotion = topicFocus(reading, "promotion");
assert.match(health.interpretation, /用藥清單/);
assert.match(wealth.interpretation, /款項/);
assert.match(promotion.check, /提名人/);
assert.equal(promotion.basis, "本卦 · 觀 · 六四");
assert.match(topicFocusText(reading, "promotion"), /問點 升遷/);
assert.equal(topicFocus(reading, "general"), null);
assert.equal(readingTopic("__proto__"), "general");
assert.equal(readingTopic("toString"), "general");

const wait = selectIChingReading(castHexagram([9, 7, 7, 7, 7, 7]));
assert.notEqual(topicFocus(wait, "promotion").check, promotion.check);
assert.match(ichingChart(observation, false, { topic: "health" }), /<option value="health" selected>健康/);
const chart = ichingChart(observation, false, { topic: "health", question: "<我的問題>" });
assert.match(chart, /健康結果[\s\S]*用藥清單[\s\S]*系統選出的卦爻[\s\S]*本卦 · 觀 · 六四[\s\S]*查看完整解析與卦卡/);
assert.match(chart, /&lt;我的問題&gt;/);
assert.match(ichingChart(castHexagram([7, 7, 7, 7, 7, 7]), false), /主讀<\/strong>\s+本卦 · 乾 · 卦辭/);
const form = ichingForm();
assert.match(form, /id="instant-cast"[\s\S]*id="cast-question"[\s\S]*id="cast-settings"/);
assert.ok(!Object.hasOwn(observation, "topic"));
for (const hexagram of hexagrams) {
  const refs = [
    { hexagram, kind:"judgment" },
    ...hexagram.lines.map((_, i) => ({ hexagram, kind:"line", position:i + 1, note:lineNote(hexagram, i + 1) })),
    ...(hexagram.special ? [{hexagram,kind:"special"}] : [])
  ];
  for (const ref of refs) {
    const {label,tone,meaning}=readingVerdict(ref);
    assert.match(label,/^(大吉|吉|有利|可免咎|平|待時|宜慎|凶|吉凶有條件)$/);
    assert.ok(["good","neutral","warn","mixed"].includes(tone));
    assert.ok(meaning.length>8);
  }
}
const centralTrust = hexagrams[60];
const values = [...centralTrust.pattern].map(bit => bit === "1" ? 7 : 8);
assert.equal(readingVerdict(selectIChingReading(castHexagram(values)).references[0]).label,"吉");
values[5]=9;
const finalLine=selectIChingReading(castHexagram(values));
assert.equal(readingVerdict(finalLine.references[0]).label,"凶");
assert.match(topicFocus(finalLine,"wealth").outcome,/交付/);
assert.match(ichingChart(castHexagram(values),false,{topic:"wealth"}), /財運結果[\s\S]*各家怎麼解這句[\s\S]*6212/);
console.log("Reading topics retain the same cast and select distinct checks by topic and source line.");
