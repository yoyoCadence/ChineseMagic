import { hexagrams } from "./hexagrams.js";
import { castHexagram, linePositions } from "./iching.js";
import { esc } from "./text.js";

const trigrams = ["111", "110", "101", "100", "011", "010", "001", "000"];
const branches = "子丑寅卯辰巳午未申酉戌亥";
const source = "https://zh.wikisource.org/zh-hant/梅花易數/卷一";
const positiveRemainder = (total, divisor) => (total % divisor) || divisor;
const isIntegerIn = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
export const isMeihua = method => method === "meihua-time" || method === "meihua-observation";

export function castMeihua(method, calendar, observations = []) {
  const { yearBranch, month, day, hour } = calendar;
  const yearValue = typeof yearBranch === "string" && yearBranch.length === 1
    ? branches.indexOf(yearBranch) + 1 : 0;
  if (!yearValue || !isIntegerIn(month, 1, 12) || !isIntegerIn(day, 1, 30) || !isIntegerIn(hour, 0, 23)) {
    throw new Error("農曆年月日或時辰不在有效範圍。");
  }
  const hourValue = Math.floor((hour + 1) / 2) % 12 + 1;
  const isTime = method === "meihua-time";
  if (!isMeihua(method)) throw new Error("無法識別梅花起卦方式。");
  if (!isTime && (observations.length !== 2 || !observations.every(n => isIntegerIn(n, 1, 999999)))) {
    throw new Error("請依次輸入兩個 1 到 999999 的整數。");
  }
  const dateSum = yearValue + month + day;
  const upperTotal = isTime ? dateSum : observations[0];
  const lowerTotal = isTime ? dateSum + hourValue : observations[1];
  const movingTotal = isTime ? lowerTotal : observations[0] + observations[1] + hourValue;
  const upperIndex = positiveRemainder(upperTotal, 8);
  const lowerIndex = positiveRemainder(lowerTotal, 8);
  const movingIndex = positiveRemainder(movingTotal, 6);
  const pattern = trigrams[lowerIndex - 1] + trigrams[upperIndex - 1];
  // The plot uses the same four line states as other methods. These are derived states.
  const values = Array.from(pattern, (bit, index) => {
    const yang = bit === "1";
    return index + 1 === movingIndex ? (yang ? 9 : 6) : (yang ? 7 : 8);
  });
  const mutualPattern = pattern.slice(1, 4) + pattern.slice(2, 5);
  return {
    ...castHexagram(values),
    method: method + "-v1",
    mutual: hexagrams.find(hexagram => hexagram.pattern === mutualPattern),
    calculation: {
      calendar, yearValue, hourValue, hourBranch: branches[hourValue - 1],
      observations: [...observations], upperTotal, lowerTotal, movingTotal,
      upperIndex, lowerIndex, movingIndex
    }
  };
}

export function meihuaForm() {
  return `<div id="meihua-clock" hidden>
    <div class="field"><div class="labelrow"><label for="meihua-time">當地日期與時間</label><button id="meihua-now" class="linebtn" type="button">使用此刻</button></div>
    <input id="meihua-time" type="datetime-local" min="1900-01-01T00:00" max="2099-12-31T23:59" disabled required></div>
    <div class="field"><label for="meihua-zone">所在地時區</label><select id="meihua-zone" disabled></select></div>
    <p class="hint">填入事件發生或你確定問題的當地時間。同一時辰內，分鐘變動通常不會改卦。</p>
  </div>
  <div id="meihua-observations" hidden>
    <div class="row"><div class="field"><label for="first-observation">第一個數</label><input type="number" id="first-observation" min="1" max="999999" step="1" disabled required></div>
    <div class="field"><label for="second-observation">第二個數</label><input type="number" id="second-observation" min="1" max="999999" step="1" disabled required></div></div>
    <div class="field"><label for="observation-note">數字怎麼來的？（選填）</label><input id="observation-note" maxlength="150" placeholder="例如先聽到一聲，稍後又聽到五聲" disabled></div>
    <p class="hint">保持觀察順序。兩個數決定上下卦，兩數加當時時支取動爻。</p>
  </div>`;
}

export function meihuaTrace(result) {
  const { calendar, yearValue, hourValue, hourBranch, upperTotal, lowerTotal, movingTotal,
    upperIndex, lowerIndex, movingIndex, observations } = result.calculation;
  const isTime = result.method === "meihua-time-v1";
  const lunarDate = `${calendar.lunarYear} 年${calendar.isLeap ? "閏" : ""}${calendar.month} 月 ${calendar.day} 日`;
  const dateLine = calendar.civil ? `<p>${esc(calendar.civil)} · ${esc(calendar.timezone)}${calendar.ambiguous ? " · 此鐘錶時間在夏令時切換日重複出現" : ""}</p>` : "";
  const inputs = isTime
    ? `<p>農曆 ${lunarDate} · ${calendar.yearBranch}年取 ${yearValue} · ${hourBranch}時取 ${hourValue}</p><p>年月日合計 ${yearValue} + ${calendar.month} + ${calendar.day} = ${upperTotal}，再加時支得 ${lowerTotal}。</p>`
    : `<p>依序取 ${observations[0]}、${observations[1]}，${hourBranch}時取 ${hourValue}。動爻合計 ${observations[0]} + ${observations[1]} + ${hourValue} = ${movingTotal}。</p>`;
  const remainder = (total, divisor, index) => `${total} 除以 ${divisor}，餘 ${total % divisor}${total % divisor ? "" : "，取 " + index}`;
  return `<div class="reading casting-trace"><h3>起卦算式</h3>${dateLine}${inputs}${result.calculation.observationNote ? `<p>數字來源　${esc(result.calculation.observationNote)}</p>` : ""}
    <p>上卦　${remainder(upperTotal, 8, upperIndex)} → ${result.primary.upper}<br>
    下卦　${remainder(lowerTotal, 8, lowerIndex)} → ${result.primary.lower}<br>
    動爻　${remainder(movingTotal, 6, movingIndex)} → ${linePositions[movingIndex - 1]}</p>
    <p>互卦　${result.mutual.number} · ${esc(result.mutual.name)}（上${result.mutual.upper}、下${result.mutual.lower}）</p>
    <details class="more"><summary>曆法口徑與原典</summary>
    <p>農曆正月初一換年，閏月按同月號。日期在當地午夜換日，23:00 起取子時，使用民用鐘錶時間。</p>
    <p><a href="${source}#${isTime ? "年月日時起例" : "鄰夜扣門借物占"}" target="_blank" rel="noopener">《梅花易數》${isTime ? "年月日時起例" : "鄰夜扣門借物占"} ↗</a></p></details></div>`;
}
