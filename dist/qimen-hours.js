// 奇門說「換個時間再動手」時，找出接下來適合的時辰。判斷和結果頁用同一套規則。
import { qimenHour } from "./qimen-answers.js";

const MINUTE = 60e3, DAY = 1440;
const parse = ({ date, time }) => Date.parse(`${date}T${time}:00Z`) / MINUTE;
const format = minute => new Date(minute * MINUTE).toISOString().slice(0, 16).replace("T", " ");

// from 是當地的日期與時間。時辰的分界會受夏令時與真太陽時影響，所以用排盤核心找，不假設在單數整點。
export function usableHours(buildChart, input, from, { openOnly = false, count = 3, days = 3 } = {}) {
  const read = minute => {
    // 夏令時開始那天有一個小時不存在，排不出來就略過。
    try { return buildChart("qimen", { ...input, calendar_type: "solar", is_leap_month: false, time_input: format(minute) }); } catch { return null; }
  };
  const pillar = minute => { const chart = read(minute); return chart && chart.ganzhi.day + chart.ganzhi.time; };
  const nextStart = (minute, name) => {
    if (pillar(minute + 119) === name && pillar(minute + 120) !== name) return minute + 120;
    let low = minute, high = minute + 120;
    while (high - low > 1) { const middle = (low + high) >> 1; if (pillar(middle) === name) low = middle; else high = middle; }
    return high;
  };
  const first = parse(from), found = [];
  for (let start = first; start < first + days * DAY && found.length < count;) {
    const chart = read(start);
    if (!chart) { start += 30; continue; }
    const end = nextStart(start, chart.ganzhi.day + chart.ganzhi.time), hour = qimenHour(chart);
    const awake = start % DAY >= 7 * 60 && (start % DAY) + (end - start) <= 23 * 60;
    if (awake && hour.usable && (hour.open || !openOnly)) {
      found.push({ date: format(start).slice(0, 10), start: format(start).slice(11), end: format(end).slice(11), label: hour.label, tone: hour.tone });
    }
    start = end;
  }
  return found;
}

const dayName = (date, today) => ["今天", "明天", "後天"][(Date.parse(date) - Date.parse(today)) / (DAY * MINUTE)] ?? date.slice(5).replace("-", "/");

export function usableHoursHTML(list, now, place) {
  if (!list.length) return '<p class="hint">三天內的白天都沒有合適的時辰。</p>';
  return `<h3>接下來可以動手的時辰</h3><ul>${list.map(x => `<li><b>${dayName(x.date, now.date)} ${x.date === now.date && x.start === now.time ? "現在" : x.start} 到 ${x.end}</b> <span class="reading-verdict" data-tone="${x.tone}">${x.label}</span></li>`).join("")}</ul>
 <p class="hint">以${place}時間計算，只列早上 7 點到晚上 11 點。到時候不用重排，事情怎麼看以這張盤為準。</p>`;
}
