import assert from "node:assert/strict";
import { castHexagram, ichingChart } from "../dist/iching.js";
import { selectIChingReading } from "../dist/iching-reading.js";
import { readingTopic, topicFocus, topicFocusText } from "../dist/iching-topics.js";

const observation = castHexagram([8, 8, 8, 6, 7, 7]);
const reading = selectIChingReading(observation);
const health = topicFocus(reading, "health");
const wealth = topicFocus(reading, "wealth");
const promotion = topicFocus(reading, "promotion");
assert.match(health.check, /用藥清單/);
assert.match(wealth.check, /款項/);
assert.match(promotion.check, /提名人/);
assert.equal(promotion.basis, "本卦 · 觀 · 六四");
assert.match(topicFocusText(reading, "promotion"), /問點 升遷/);
assert.equal(topicFocus(reading, "general"), null);
assert.equal(readingTopic("__proto__"), "general");
assert.equal(readingTopic("toString"), "general");

const wait = selectIChingReading(castHexagram([9, 7, 7, 7, 7, 7]));
assert.notEqual(topicFocus(wait, "promotion").check, promotion.check);
assert.match(ichingChart(observation, false, { topic: "health" }), /<option value="health" selected>健康/);
assert.ok(!Object.hasOwn(observation, "topic"));
console.log("Reading topics retain the same cast and select distinct checks by topic and source line.");
