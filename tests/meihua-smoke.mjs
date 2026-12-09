import assert from "node:assert/strict";
import { castMeihua, meihuaNotices, meihuaTrace } from "../dist/meihua.js";
import { castHexagram, ichingChart, mutualPolicy } from "../dist/iching.js";

const time = (yearBranch, month, day, hour) => castMeihua("meihua-time", { yearBranch, month, day, hour });
const tuple = cast => [cast.primary.number, cast.calculation.movingIndex, cast.changed.number];
const plum = time("辰", 12, 17, 16);
assert.deepEqual(tuple(plum), [49, 1, 31]);
assert.equal(plum.mutual.number, 44);
assert.equal(plum.calculation.upperTotal, 34);
assert.equal(plum.calculation.lowerTotal, 43);
assert.deepEqual(tuple(time("巳", 3, 16, 6)), [44, 5, 50]);
assert.deepEqual(tuple(time("丑", 1, 5, 6)), [24, 6, 27]);
const knocked = castMeihua("meihua-observation", {yearBranch:"子", month:1, day:1, hour:18}, [1,5]);
assert.deepEqual(tuple(knocked), [44, 4, 57]);
assert.equal(knocked.calculation.movingTotal, 16);
assert.match(meihuaTrace(knocked), /1 \+ 5 \+ 10 = 16/);
assert.deepEqual(tuple(time("辰",12,17,15)), tuple(time("辰",12,17,16)));
assert.equal(time("辰",12,17,22).calculation.hourBranch, "亥");
assert.equal(time("辰",12,17,23).calculation.hourBranch, "子");
assert.equal(time("辰",12,18,0).calculation.hourBranch, "子");
assert.equal(time("辰",12,18,1).calculation.hourBranch, "丑");
assert.throws(() => time("辰", 13, 1, 1), /有效範圍/);
assert.throws(() => castMeihua("meihua-observation", {yearBranch:"子", month:1, day:1, hour:18}, [0,5]), /整數/);
// 23 時：本站午夜換日，另附子初換日的結果作警告。
const lateCalendar = { yearBranch:"辰", month:12, day:17, hour:23, civil:"2024-01-27 23:10", nextDay:{ lunarYear:2023, yearBranch:"辰", month:12, day:18, isLeap:false } };
const late = castMeihua("meihua-time", lateCalendar);
assert.equal(late.calculation.upperTotal, 5 + 12 + 17);
assert.deepEqual(late.calculation.lateZi.calendar.day, 18);
const nextDay = time("辰", 12, 18, 23);
assert.equal(late.calculation.lateZi.primary.number, nextDay.primary.number);
assert.equal(late.calculation.lateZi.movingIndex, nextDay.calculation.movingIndex);
assert.match(meihuaNotices(late).join(""), /子初（23 時）換日/);
assert.match(meihuaTrace(late), /子初（23 時）換日/);
// 兩次觀察取數只用時支，23 時不涉及換日。
const lateKnock = castMeihua("meihua-observation", lateCalendar, [1, 5]);
assert.equal(lateKnock.calculation.lateZi, undefined);
assert.deepEqual(meihuaNotices(lateKnock), []);
// 夏令時：時辰按標準時間，提示扣回的分鐘數。
const summer = castMeihua("meihua-time", { yearBranch:"午", month:5, day:17, hour:10, civil:"2026-07-01 11:30", standard:"2026-07-01 10:30", dstMinutes:60, timezone:"America/New_York" });
assert.equal(summer.calculation.hourBranch, "巳");
assert.match(meihuaNotices(summer)[0], /扣回 60 分鐘.*巳時/);
assert.match(meihuaTrace(summer), /標準時間 2026-07-01 10:30/);
// 互卦跟起卦法走：梅花保留互卦作中段參考，朱熹變占的結果說明不取互卦。
assert.ok(ichingChart(plum, false).includes("互卦 · 中段參考"));
assert.ok(!ichingChart(plum, false).includes(mutualPolicy));
const coinChart = ichingChart(castHexagram([7, 9, 8, 7, 6, 8]), false);
assert.ok(coinChart.includes(mutualPolicy) && !coinChart.includes("互卦 · "));
assert.ok(ichingChart(late, false, { notices: meihuaNotices(late) }).includes("cast-notice"));
console.log("Meihua: original cases, exact division, time boundaries, late-zi and DST notices, mutual policy and invalid input passed.");
