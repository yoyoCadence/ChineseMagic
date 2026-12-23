/* 紫微斗數。改寫自 Numerologist_skills 的 ziwei_cli.py（MIT，授權見 LICENSE-upstream.txt）。
   地支序號就是命盤宮位序號：子 0 … 亥 11，遞增為順時針。 */
import {
  BRANCHES, DAY, STEMS, chartClock, civilClock, clockWarnings, dateText, fields, gender, hourBoundaryWarning, lunarAt, minuteText, mod, timeRule
} from "./clock.js";

const YIN = 2;
const PALACES = ["命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "交友", "官禄", "田宅", "福德", "父母"];
const wrap = index => mod(index, 12);
const at = branch => BRANCHES.indexOf(branch);
const trine = branch => at(branch) % 4; // 三合組：0 申子辰、1 巳酉丑、2 寅午戌、3 亥卯未

// 定五行局：天干數（甲乙 1 … 壬癸 5）加地支數（子丑午未 1、寅卯申酉 2、辰巳戌亥 3），逢五去之。
const BUREAUS = { 1: ["木三局", 3], 2: ["金四局", 4], 3: ["水二局", 2], 4: ["火六局", 6], 5: ["土五局", 5] };
// 相對紫微、相對天府的宮位差
const ZIWEI_GROUP = { 紫微: 0, 天机: -1, 太阳: -3, 武曲: -4, 天同: -5, 廉贞: -8 };
const TIANFU_GROUP = { 天府: 0, 太阴: 1, 贪狼: 2, 巨门: 3, 天相: 4, 天梁: 5, 七杀: 6, 破军: 10 };
// 天魁、天鉞（丙丁豬雞位）
const KUI_YUE = { 甲: "丑未", 戊: "丑未", 庚: "丑未", 乙: "子申", 己: "子申", 丙: "亥酉", 丁: "亥酉", 辛: "午寅", 壬: "卯巳", 癸: "卯巳" };
const LUCUN = { 甲: "寅", 乙: "卯", 丙: "巳", 戊: "巳", 丁: "午", 己: "午", 庚: "申", 辛: "酉", 壬: "亥", 癸: "子" };
// 依三合組：火星起點、鈴星起點、天馬
const HUO_START = [..."寅卯丑酉"], LING_START = [..."戌戌卯戌"], TIANMA = [..."寅亥申巳"];
const SIHUA_TYPES = ["化禄", "化权", "化科", "化忌"];
const SIHUA = {
  甲: ["廉贞", "破军", "武曲", "太阳"], 乙: ["天机", "天梁", "紫微", "太阴"], 丙: ["天同", "天机", "文昌", "廉贞"],
  丁: ["太阴", "天同", "天机", "巨门"], 戊: ["贪狼", "太阴", "右弼", "天机"], 己: ["武曲", "贪狼", "天梁", "文曲"],
  庚: ["太阳", "武曲", "太阴", "天同"], 辛: ["巨门", "太阳", "文曲", "文昌"], 壬: ["天梁", "紫微", "左辅", "武曲"],
  癸: ["破军", "巨门", "太阴", "贪狼"]
};
// 十四主星廟旺利平陷（《紫微斗數全書》卷二），由子到亥
const BRIGHTNESS = Object.fromEntries(Object.entries({
  紫微: "平 庙 旺 旺 得地 旺 庙 庙 旺 旺 得地 旺",
  天机: "庙 落陷 得地 旺 利 平 庙 落陷 得地 旺 利 平",
  太阳: "落陷 不得地 旺 庙 旺 旺 旺 得地 得地 平 不得地 落陷",
  武曲: "旺 庙 得地 利 庙 平 旺 庙 得地 利 庙 平",
  天同: "旺 不得地 利 平 平 庙 落陷 不得地 旺 平 平 庙",
  廉贞: "平 利 庙 平 利 落陷 平 利 庙 平 利 落陷",
  天府: "庙 庙 庙 得地 庙 得地 旺 庙 得地 旺 庙 得地",
  太阴: "庙 庙 旺 落陷 落陷 落陷 不得地 不得地 利 旺 旺 庙",
  贪狼: "旺 庙 平 利 庙 落陷 旺 庙 平 利 庙 落陷",
  巨门: "旺 不得地 庙 庙 落陷 旺 旺 不得地 庙 庙 落陷 旺",
  天相: "庙 庙 庙 落陷 得地 得地 庙 得地 庙 落陷 得地 得地",
  天梁: "庙 旺 庙 庙 庙 落陷 庙 旺 落陷 得地 庙 落陷",
  七杀: "旺 庙 庙 旺 庙 平 旺 庙 庙 旺 庙 平",
  破军: "庙 旺 得地 落陷 旺 平 庙 旺 得地 落陷 旺 平"
}).map(([star, row]) => [star, row.split(" ")]));
// 命主看命宮地支，身主看年支，由子到亥
const MING_ZHU = ["贪狼", "巨门", "禄存", "文曲", "廉贞", "武曲", "破军", "武曲", "廉贞", "文曲", "禄存", "巨门"];
const SHEN_ZHU = ["火星", "天相", "天梁", "天同", "文昌", "天机"];
// 紫微與這些星同宮時，只可能落在這些宮位。排完用來自我檢查。
const PAIR_BRANCHES = { 天府: "寅申", 贪狼: "卯酉", 天相: "辰戌", 七杀: "巳亥", 破军: "丑未" };

const LEAP_MONTH_RULES = {
  current: "閏月整個月算本月",
  next: "閏月整個月算下個月",
  split_15: "閏月十五日以前算本月，十六日起算下個月"
};
const LATE_ZI_RULES = {
  next_day: "23:00 起算次日的子時，農曆日期取次日。",
  same_day: "23:00 起算子時，農曆日期仍取當日。"
};

function chartCalendar(birth, leapRule, lateZi) {
  const { hour } = fields(birth), rollover = hour === 23 && lateZi === "next_day";
  const date = birth + (rollover ? DAY : 0), lunar = lunarAt(date);
  const month = Math.abs(lunar.getMonth()), isLeap = lunar.getMonth() < 0, day = lunar.getDay();
  const following = isLeap && (leapRule === "next" || (leapRule === "split_15" && day > 15));
  return {
    date, rollover, month, isLeap, day,
    year: lunar.getYear(),
    chartMonth: following ? month % 12 + 1 : month,
    stem: STEMS[lunar.getYearGanIndex()],
    branch: BRANCHES[lunar.getYearZhiIndex()],
    hour: Math.floor((hour + 1) / 2) % 12,
    text: `${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
  };
}

// 安紫微：生日除以局數，商數從寅宮起數；不足數為奇就逆退，為偶就順進。
function ziweiPosition(bureau, day) {
  const quotient = Math.ceil(day / bureau), shortfall = quotient * bureau - day, base = YIN + quotient - 1;
  return wrap(shortfall % 2 ? base - shortfall : base + shortfall);
}

function placeStars({ stem, branch, chartMonth, hour, day }, bureau) {
  const ziwei = ziweiPosition(bureau, day), tianfu = 4 - ziwei; // 紫微、天府以寅申為軸對稱
  const shift = (group, base) => Object.fromEntries(Object.entries(group).map(([star, offset]) => [star, wrap(base + offset)]));
  const group = trine(branch), lucun = at(LUCUN[stem]), month = chartMonth - 1;
  const major = { ...shift(ZIWEI_GROUP, ziwei), ...shift(TIANFU_GROUP, tianfu) };
  const minor = {
    文昌: wrap(at("戌") - hour), 文曲: wrap(at("辰") + hour),
    左辅: wrap(at("辰") + month), 右弼: wrap(at("戌") - month),
    天魁: at(KUI_YUE[stem][0]), 天钺: at(KUI_YUE[stem][1]),
    禄存: lucun, 擎羊: wrap(lucun + 1), 陀罗: wrap(lucun - 1),
    火星: wrap(at(HUO_START[group]) + hour), 铃星: wrap(at(LING_START[group]) + hour),
    地空: wrap(at("亥") - hour), 地劫: wrap(at("亥") + hour),
    天马: at(TIANMA[group])
  };
  const luan = at("卯") - at(branch);
  const adjective = {
    天刑: wrap(at("酉") + month), 天姚: wrap(at("丑") + month),
    红鸾: wrap(luan), 天喜: wrap(luan + 6),
    天哭: wrap(at("午") - at(branch)), 天虚: wrap(at("午") + at(branch))
  };
  return { major, minor, adjective, all: { ...major, ...minor, ...adjective } };
}

function selfCheck(major) {
  const branch = BRANCHES[major.紫微];
  const partner = Object.keys(PAIR_BRANCHES).find(star => major[star] === major.紫微) ?? null;
  if (partner && !PAIR_BRANCHES[partner].includes(branch)) throw new Error(`紫微與${partner}不可能同在${branch}宮，排盤有誤，請回報這個問題。`);
  return { major_star_count: Object.keys(major).length, ziwei_branch: branch, ziwei_partner: partner, passed: true };
}

export function ziwei(payload) {
  const civil = civilClock(payload, payload.birth_time), sex = gender(payload.gender);
  const leapRule = payload.leap_month_rule || "split_15", leapSource = payload.leap_month_rule ? "explicit" : "default";
  const lateZi = payload.late_zi_rule || "next_day";
  if (!Object.hasOwn(LEAP_MONTH_RULES, leapRule)) throw new Error("不認得這個閏月歸屬的選項。");
  if (!Object.hasOwn(LATE_ZI_RULES, lateZi)) throw new Error("不認得這個子時換日的選項。");
  const [birth, trueSolar] = chartClock(payload, civil), cal = chartCalendar(birth, leapRule, lateZi);

  // 命宮從寅起正月順數到生月，再逆數到生時；身宮順數到生時。
  const monthPalace = YIN + cal.chartMonth - 1, ming = wrap(monthPalace - cal.hour), shen = wrap(monthPalace + cal.hour);
  const nameAt = index => PALACES[wrap(ming - index)];
  // 起寅首：甲己之年丙作首，每年往後兩干。
  const firstStem = STEMS.indexOf(cal.stem) % 5 * 2 + 2;
  const stemAt = index => STEMS[(firstStem + wrap(index - YIN)) % 10];
  const number = Math.floor(STEMS.indexOf(stemAt(ming)) / 2) + 1 + Math.floor(ming % 6 / 2) + 1;
  const [bureauName, bureau] = BUREAUS[number > 5 ? number - 5 : number];

  const { major, minor, adjective, all } = placeStars(cal, bureau), check = selfCheck(major);
  const transform = stem => SIHUA[stem].map((star, i) => ({ type: SIHUA_TYPES[i], star, branch: BRANCHES[all[star]], palace: nameAt(all[star]) }));
  const yearSihua = transform(cal.stem), sihuaOf = Object.fromEntries(yearSihua.map(item => [item.star, item.type]));

  // 陽男陰女順行，陰男陽女逆行。
  const direction = (STEMS.indexOf(cal.stem) % 2 === 0) === (sex === "男") ? 1 : -1;
  const decadalAt = index => {
    const start = bureau + 10 * wrap(direction * (index - ming));
    return { start_age: start, end_age: start + 9 };
  };
  const starsAt = (group, index) => Object.keys(group).filter(star => group[star] === index);
  const palaces = PALACES.map((name, i) => {
    const index = wrap(ming - i), stem = stemAt(index), branch = BRANCHES[index];
    return {
      name, branch, stem,
      ganzhi: stem + branch,
      is_shen_gong: index === shen,
      major_stars: starsAt(major, index).map(star => ({ name: star, brightness: BRIGHTNESS[star][index], sihua: sihuaOf[star] ?? null })),
      minor_stars: starsAt(minor, index).map(star => ({ name: star, sihua: sihuaOf[star] ?? null })),
      adjective_stars: starsAt(adjective, index),
      decadal: decadalAt(index)
    };
  });

  const warnings = [...hourBoundaryWarning(birth, "整張盤都會不同"), ...clockWarnings(payload, civil)];
  if (cal.rollover) warnings.push("23 點後出生，已按次日的子時排盤。要改成不換日，請到「曆法與進階設定」的「子時換日」改選。");
  if (cal.isLeap) {
    warnings.push(`生日是農曆閏 ${cal.month} 月 ${cal.day} 日，這裡算作 ${cal.chartMonth} 月（${LEAP_MONTH_RULES[leapRule]}）。要用其他算法，請到「曆法與進階設定」的「閏月歸屬」改選。`);
  }

  const output = {
    normalized_input: {
      calendar_type: payload.calendar_type || "solar",
      original_birth_time: payload.birth_time,
      civil_solar_datetime: minuteText(civil),
      true_solar_time: trueSolar,
      gender: sex,
      leap_month_rule: leapRule,
      leap_month_rule_source: leapSource,
      late_zi_rule: lateZi
    },
    calendar: {
      chart_solar_date: dateText(cal.date),
      day_rollover_applied: cal.rollover,
      lunar_year: cal.year,
      lunar_month: cal.month,
      lunar_day: cal.day,
      is_leap_month: cal.isLeap,
      chart_month: cal.chartMonth,
      lunar_text: cal.text,
      year_ganzhi: cal.stem + cal.branch,
      year_yinyang: STEMS.indexOf(cal.stem) % 2 ? "阴" : "阳",
      hour_branch: BRANCHES[cal.hour] + "时"
    },
    ruleset: {
      id: payload.ruleset || "ziwei-sanhe-v1",
      source: "安星與四化表取自 Numerologist_skills，亮度依《紫微斗數全書》卷二",
      year_rule: "以農曆正月初一換年，不是立春。",
      late_zi_rule: LATE_ZI_RULES[lateZi],
      leap_month_rule: { id: leapRule, source: leapSource, description: LEAP_MONTH_RULES[leapRule], applied: cal.isLeap },
      age_rule: "大限的年齡是虛歲，依農曆年計算。",
      time_rule: timeRule(trueSolar)
    },
    chart: {
      ming_gong: { branch: BRANCHES[ming], ganzhi: stemAt(ming) + BRANCHES[ming] },
      shen_gong: { branch: BRANCHES[shen], palace: nameAt(shen) },
      wuxing_ju: { name: bureauName, number: bureau },
      ming_zhu: MING_ZHU[ming],
      shen_zhu: SHEN_ZHU[at(cal.branch) % 6],
      decadal_direction: direction === 1 ? "顺行" : "逆行",
      year_sihua: yearSihua,
      star_index: Object.fromEntries(Object.entries(all).map(([star, index]) => [star, BRANCHES[index]])),
      palaces,
      self_check: check
    },
    notes: [],
    warnings
  };
  if (payload.query_year != null && payload.query_year !== "") output.horoscope = horoscope(Number(payload.query_year));
  return output;

  // 大限四化用大限宮干，流年命宮取流年地支，流年四化用流年天干。
  function horoscope(year) {
    const age = year - cal.year + 1, stem = STEMS[mod(year - 4, 10)], branch = mod(year - 4, 12);
    // 十二個大限各十年，從五行局數起算。出生前和排不到的年份沒有盤可看。
    const lastYear = cal.year + bureau + 118;
    if (!(age >= 1 && year <= lastYear)) throw new Error(`農曆 ${cal.year} 年出生，可以查 ${cal.year} 到 ${lastYear} 年。請修改要看的年份。`);
    const current = Array.from({ length: 12 }, (_, step) => wrap(ming + direction * step))
      .find(index => decadalAt(index).start_age <= age && age <= decadalAt(index).end_age);
    return {
      query_lunar_year: year,
      nominal_age: age,
      yearly: {
        ganzhi: stem + BRANCHES[branch],
        ming_branch: BRANCHES[branch],
        ming_on_natal_palace: nameAt(branch),
        palaces: PALACES.map((name, i) => ({ name, branch: BRANCHES[wrap(branch - i)], natal_palace: nameAt(wrap(branch - i)) })),
        sihua: transform(stem)
      },
      decadal: current === undefined ? null : {
        branch: BRANCHES[current],
        ganzhi: stemAt(current) + BRANCHES[current],
        natal_palace: nameAt(current),
        ...decadalAt(current),
        sihua: transform(stemAt(current))
      }
    };
  }
}
