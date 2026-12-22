/* 四柱八字。改寫自 Numerologist_skills 的 bazi_cli.py（MIT，授權見 LICENSE-upstream.txt）。
   四柱、藏干、十神、納音與長生取自曆法套件，交運日、大運年份與虛歲在這裡算。口徑見輸出的 ruleset。 */
import { EightChar } from "./lunar.js";
import {
  BRANCHES, DAY, JIAZI, STEMS, chartClock, civilClock, clockWarnings, dateText, fields, gender, hourBoundaryWarning,
  lunarAt, minuteText, mod, physicalLunar, secondText, tableToUtc, toClock, toUtc, toWall, zoneName
} from "./clock.js";

const STEM_ELEMENTS = "木木火火土土金金水水";
// 曆法套件的 sect：1 = 23 時起日柱取次日；2 = 夜子時，日柱仍取當日。
const LATE_ZI_RULES = {
  next_day: [1, "23:00 起换日，日柱取次日（早晚子不分），与本仓库紫微斗数、奇门遁甲脚本口径相同（用户口径为 23 点换日时使用）"],
  same_day: [2, "夜子时（默认）：23:00-00:00 日柱仍取当日，时柱按次日日干起子时"]
};
const PILLARS = { year: "Year", month: "Month", day: "Day", time: "Time" };
const JIE_WARNING_HOURS = 24;

// 年柱、月柱取實際瞬間（換成 UTC+8 節氣表），日柱、時柱取當地排盤時間，合成一個來源交給套件排四柱。
function splitLunar(local, physical) {
  return new Proxy(local, {
    get(_, name) {
      const source = /^get(Year|Month)/.test(name) ? physical : local, value = source[name];
      return typeof value === "function" ? value.bind(source) : value;
    }
  });
}

function pillar(chart, key) {
  const get = name => chart[`get${PILLARS[key]}${name}`]();
  const gan = get("Gan"), elements = get("WuXing"), gods = get("ShiShenZhi");
  return {
    ganzhi: get(""),
    gan,
    zhi: get("Zhi"),
    gan_wuxing: elements[0],
    zhi_wuxing: elements[1],
    gan_yinyang: STEMS.indexOf(gan) % 2 ? "阴" : "阳",
    shishen_gan: get("ShiShenGan"),
    hide_gan: get("HideGan").map((stem, i) => ({ gan: stem, shishen: gods[i] })),
    nayin: get("NaYin"),
    dishi: get("DiShi"),
    xun: get("Xun"),
    xunkong: get("XunKong")
  };
}

// 出生到節的分鐘數折成交運時間，從當地出生時刻起算。
// 三天折一年，等於 4320 分 1 年、360 分 1 個月、12 分 1 天、1 分 2 小時。
function luckStart(civil, minutes) {
  const years = Math.floor(minutes / 4320), months = Math.floor(minutes % 4320 / 360);
  const days = Math.floor(minutes % 360 / 12), hours = minutes % 12 * 2;
  const born = fields(civil), monthIndex = born.month - 1 + months;
  const year = born.year + years + Math.floor(monthIndex / 12), month = monthIndex % 12 + 1;
  const lastDay = fields(toClock({ year, month: month + 1, day: 0 })).day;
  const at = toClock({ ...born, year, month, day: Math.min(born.day, lastDay) }) + days * DAY + hours * 3600;
  return [{ years, months, days, hours, solar_date: dateText(at), precision: "minute" }, fields(at).year];
}

export function bazi(payload) {
  const civil = civilClock(payload, payload.birth_time);
  const lateZi = payload.late_zi_rule || "same_day";
  if (!Object.hasOwn(LATE_ZI_RULES, lateZi)) throw new Error("late_zi_rule 只接受 next_day 或 same_day");
  const [birth, trueSolar] = chartClock(payload, civil), born = fields(birth), sex = gender(payload.gender);
  const zone = zoneName(payload), [sect, lateZiText] = LATE_ZI_RULES[lateZi];

  const lunar = lunarAt(birth), physical = physicalLunar(zone, civil);
  const chart = EightChar.fromLunar(splitLunar(lunar, physical));
  chart.setSect(sect);
  const pillars = Object.fromEntries(Object.keys(PILLARS).map(key => [key, pillar(chart, key)]));

  const warnings = [...hourBoundaryWarning(birth, "时柱会改变"), ...clockWarnings(payload, civil)];
  const rollover = born.hour === 23 && lateZi === "next_day";
  if (rollover) warnings.push("出生于 23 点后，已按次日排日柱；若用户既定口径为夜子时，请改用 late_zi_rule=same_day 重排。");
  else if (born.hour === 23) warnings.push("出生于 23 点后，按夜子时口径日柱仍取当日、时柱按次日日干起子时；若用户口径为 23 点换日，请改用 late_zi_rule=next_day 重排。");
  if (physical.getYearGanIndexExact() !== mod(born.year - 4, 10)) {
    warnings.push(`出生于 ${born.year} 年立春前，年柱属上一年；大运与流年的虚岁按公历年计，比按立春/农历年算的虚岁少 1 岁，向用户报年龄时请说明。`);
  }

  const instant = toUtc(zone, civil), jieInfo = {}, jieMinutes = {};
  for (const [label, jie] of [["prev_jie", physical.getPrevJie()], ["next_jie", physical.getNextJie()]]) {
    const at = tableToUtc(jie.getSolar()), local = toWall(zone, at), seconds = Math.abs(at - instant);
    jieInfo[label] = { name: jie.getName(), time: secondText(local) };
    jieMinutes[label] = Math.floor(seconds / 60);
    if (seconds / 3600 < JIE_WARNING_HOURS) {
      const affected = jie.getName() === "立春" ? "年柱与月柱" : "月柱";
      warnings.push(`出生时间距节气 ${jie.getName()}（${minuteText(local)}）仅 ${(seconds / 3600).toFixed(1)} 小时，出生时间有误差时${affected}可能改变，请向用户确认准确时间。`);
    }
  }

  // 陽年男、陰年女順排，其餘逆排。大運從月柱起逐柱推。
  const forward = (physical.getYearGanIndexExact() % 2 === 0) === (sex === "男");
  const [start, startYear] = luckStart(civil, jieMinutes[forward ? "next_jie" : "prev_jie"]);
  const birthYear = fields(civil).year, monthIndex = JIAZI.indexOf(pillars.month.ganzhi);
  const periods = Array.from({ length: 10 }, (_, index) => {
    const first = index ? startYear + (index - 1) * 10 : birthYear, last = index ? first + 9 : startYear - 1;
    return {
      index,
      ganzhi: JIAZI[mod(monthIndex + (forward ? index : -index), 60)], // 交運前以月柱為大運
      start_age: first - birthYear + 1,
      end_age: last - birthYear + 1,
      start_year: first,
      end_year: last
    };
  });

  const output = {
    normalized_input: {
      calendar_type: payload.calendar_type || "solar",
      original_birth_time: payload.birth_time,
      civil_solar_datetime: minuteText(civil),
      true_solar_time: trueSolar,
      gender: sex,
      late_zi_rule: lateZi
    },
    ruleset: {
      id: payload.ruleset || "bazi-ziping-v1",
      source: "历法与四柱由 lunar-javascript 计算",
      year_rule: "以立春交节时刻换年。节气表为 UTC+8，按出生的实际瞬间比较（不受真太阳时与夏令时影响）。",
      month_rule: "以十二节交节时刻换月，月干按年上起月法。节气交接按实际瞬间判断，交节时间以所选时区显示。",
      late_zi_rule: lateZiText,
      yun_rule: "阳年男、阴年女顺排，阴年男、阳年女逆排；起运时间 = 出生至下一个（顺）或上一个（逆）节的实际分钟数，依三天折一年换算（6 小时 1 个月、12 分钟 1 天、1 分钟 2 小时），交运日从当地出生时刻起算。",
      age_rule: "虚岁 = 公历年 − 出生地公历年 + 1（立春前出生者比农历虚岁少 1）；交运前以月柱为大运；流年 query_year 为公历年，流年干支取该年立春后的干支。",
      time_rule: trueSolar ? "按真太阳时排盘（经度时差 + 均时差，见 normalized_input.true_solar_time）。" : "按输入时区的标准时间排时辰（夏令时已扣回），未做真太阳时校正。"
    },
    calendar: {
      lunar_text: `${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${lunar.getTimeZhi()}时`,
      day_rollover_applied: rollover,
      ...jieInfo
    },
    day_master: { gan: pillars.day.gan, wuxing: STEM_ELEMENTS[STEMS.indexOf(pillars.day.gan)], yinyang: pillars.day.gan_yinyang },
    pillars,
    dayun: { direction: forward ? "顺排" : "逆排", start, periods },
    warnings
  };

  if (payload.query_year != null && payload.query_year !== "") {
    const year = Number(payload.query_year), period = periods.find(p => p.start_year <= year && year <= p.end_year);
    if (!period) throw new Error(`流年 ${year} 不在大運範圍 ${periods[0].start_year}–${periods.at(-1).end_year} 內。`);
    output.liunian = {
      year,
      ganzhi: STEMS[mod(year - 4, 10)] + BRANCHES[mod(year - 4, 12)],
      age: year - birthYear + 1,
      dayun_ganzhi: period.ganzhi
    };
  }
  return output;
}
