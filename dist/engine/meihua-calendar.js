/* 梅花易數起卦用的農曆年月日時。年支依正月初一換年，不是立春。
   看體卦盛衰另用月支，依交節的實際瞬間換月，和八字、奇門相同。 */
import { DAY, civilClock, fields, lunarAt, minuteText, physicalLunar, wallExists, wallRepeats, wallState } from "./clock.js";

function lunarFields(clock) {
  const lunar = lunarAt(clock);
  return {
    lunarYear: lunar.getYear(),
    yearBranch: lunar.getYearZhi(),
    month: Math.abs(lunar.getMonth()),
    isLeap: lunar.getMonth() < 0,
    day: lunar.getDay()
  };
}

export function meihuaCalendar({ civil: text, timezone }) {
  const civil = civilClock({}, text), { year } = fields(civil);
  if (year < 1900 || year > 2099) throw new Error("請輸入 1900 至 2099 年的有效當地日期與時間。");
  if (!wallExists(timezone, civil)) throw new Error("所選時區的這個鐘錶時間不存在，請檢查夏令時與輸入。");

  // 時辰屬太陽時。夏令時鐘錶時間先扣回標準時間，再取日期與時辰。
  const { dst } = wallState(timezone, civil), standard = civil - dst, { hour } = fields(standard);
  return {
    civil: minuteText(civil),
    timezone,
    ...lunarFields(standard),
    monthBranch: physicalLunar(timezone, civil).getMonthZhiExact(),
    hour,
    ambiguous: wallRepeats(timezone, civil),
    dstMinutes: dst / 60,
    standard: minuteText(standard),
    // 本站午夜換日。23 時另附子初換日的次日曆日，供結果頁提示兩種口徑。
    ...(hour === 23 ? { nextDay: lunarFields(standard + DAY) } : {})
  };
}
