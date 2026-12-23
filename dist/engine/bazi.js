/* 四柱八字。改寫自 Numerologist_skills 的 bazi_cli.py（MIT，授權見 LICENSE-upstream.txt）。
   四柱、藏干、十神、納音與長生取自曆法套件，交運日、大運年份與虛歲在這裡算。口徑見輸出的 ruleset。 */
import { EightChar } from "./lunar.js";
import {
  BRANCHES, DAY, JIAZI, STEMS, chartClock, civilClock, clockWarnings, dateText, fields, gender, hourBoundaryWarning,
  lunarAt, minuteText, mod, physicalLunar, secondText, tableToUtc, timeRule, toClock, toUtc, toWall, zoneName
} from "./clock.js";

const STEM_ELEMENTS = "木木火火土土金金水水";
// 曆法套件的 sect：1 = 23 時起日柱取次日；2 = 夜子時，日柱仍取當日。
const LATE_ZI_RULES = {
  next_day: [1, "23:00 起換日，日柱取次日。"],
  same_day: [2, "採夜子時：23:00 到午夜之前，日柱仍取當日，時柱依次日的天干起子時。"]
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
  if (!Object.hasOwn(LATE_ZI_RULES, lateZi)) throw new Error("不認得這個子時換日的選項。");
  const [birth, trueSolar] = chartClock(payload, civil), born = fields(birth), sex = gender(payload.gender);
  const zone = zoneName(payload), [sect, lateZiText] = LATE_ZI_RULES[lateZi];

  const lunar = lunarAt(birth), physical = physicalLunar(zone, civil);
  const chart = EightChar.fromLunar(splitLunar(lunar, physical));
  chart.setSect(sect);
  const pillars = Object.fromEntries(Object.keys(PILLARS).map(key => [key, pillar(chart, key)]));

  const warnings = [...hourBoundaryWarning(birth, "時柱會不同"), ...clockWarnings(payload, civil)];
  const rollover = born.hour === 23 && lateZi === "next_day";
  if (rollover) warnings.push("23 點後出生，日柱已取次日。要改成夜子時（日柱仍取當日），請到「曆法與進階設定」的「子時換日」改選。");
  else if (born.hour === 23) warnings.push("23 點後出生，依夜子時日柱仍取當日。要改成 23 點換日，請到「曆法與進階設定」的「子時換日」改選。");
  if (physical.getYearGanIndexExact() !== mod(born.year - 4, 10)) {
    warnings.push(`在 ${born.year} 年立春前出生，年柱屬於上一年。這裡的虛歲按西元年計算，比按立春換年計算的少 1 歲。`);
  }

  const instant = toUtc(zone, civil), jieInfo = {}, jieMinutes = {};
  for (const [label, jie] of [["prev_jie", physical.getPrevJie()], ["next_jie", physical.getNextJie()]]) {
    const at = tableToUtc(jie.getSolar()), local = toWall(zone, at), seconds = Math.abs(at - instant);
    jieInfo[label] = { name: jie.getName(), time: secondText(local) };
    jieMinutes[label] = Math.floor(seconds / 60);
    if (seconds / 3600 < JIE_WARNING_HOURS) {
      const affected = jie.getName() === "立春" ? "年柱與月柱" : "月柱";
      warnings.push(`出生時間離${jie.getName()}（${minuteText(local)}）只有 ${(seconds / 3600).toFixed(1)} 小時。記錄若有誤差，${affected}可能不同，請再確認出生時間。`);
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
      source: "曆法與四柱由 lunar-javascript 計算",
      year_rule: "年柱在立春交節的那一刻換年，不是正月初一。交節是全球同一瞬間，海外出生的時間會先換算再比。",
      month_rule: "月柱在立春、驚蟄等十二節交節的那一刻換月，不是農曆初一。",
      late_zi_rule: lateZiText,
      yun_rule: "陽年出生的男性與陰年出生的女性順排大運，其餘逆排。交運日依出生到下一個節（順排）或上一個節（逆排）的分鐘數換算，三天折一年，從當地出生時刻起算。",
      age_rule: "虛歲是西元年減出生年再加 1。交運之前以月柱為大運。流年干支取該年立春以後的。",
      time_rule: timeRule(trueSolar)
    },
    calendar: {
      lunar_text: `${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${lunar.getTimeZhi()}时`,
      day_rollover_applied: rollover,
      ...jieInfo
    },
    day_master: { gan: pillars.day.gan, wuxing: STEM_ELEMENTS[STEMS.indexOf(pillars.day.gan)], yinyang: pillars.day.gan_yinyang },
    pillars,
    dayun: { direction: forward ? "顺排" : "逆排", start, periods },
    notes: [],
    warnings
  };

  if (payload.query_year != null && payload.query_year !== "") {
    const year = Number(payload.query_year), period = periods.find(p => p.start_year <= year && year <= p.end_year);
    if (!period) throw new Error(`大運排得到 ${periods[0].start_year} 到 ${periods.at(-1).end_year} 年，查不到 ${year} 年。請修改要看的年份。`);
    output.liunian = {
      year,
      ganzhi: STEMS[mod(year - 4, 10)] + BRANCHES[mod(year - 4, 12)],
      age: year - birthYear + 1,
      dayun_ganzhi: period.ganzhi
    };
  }
  return output;
}
