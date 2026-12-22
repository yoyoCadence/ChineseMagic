/* 時家轉盤奇門。改寫自 Numerologist_skills 的 qimen_cli.py（MIT，授權見 LICENSE-upstream.txt）。
   拆補定局，中五寄坤。格局條件見 docs/qimen-patterns.md。 */
import {
  DAY, JIAZI, chartClock, civilClock, clockWarnings, lunarAt, mod, physicalLunar, secondText, tableToUtc, toUtc, toWall, zoneName
} from "./clock.js";

const RULESET = "mainline-cn-v1", DEFAULT_ZONE = "Asia/Shanghai";
// 二十四節氣的上元、中元、下元局數（《奇門遁甲統宗》陰陽二遁順逆起例）
const YANG_JU = {
  冬至: "174", 小寒: "285", 大寒: "396", 立春: "852", 雨水: "963", 惊蛰: "174",
  春分: "396", 清明: "417", 谷雨: "528", 立夏: "417", 小满: "528", 芒种: "639"
};
const YIN_JU = {
  夏至: "936", 小暑: "825", 大暑: "714", 立秋: "258", 处暑: "147", 白露: "936",
  秋分: "714", 寒露: "693", 霜降: "582", 立冬: "693", 小雪: "582", 大雪: "471"
};
const YUAN = ["上元", "中元", "下元"];
const EARTH_STEMS = { 阳遁: [..."戊己庚辛壬癸丁丙乙"], 阴遁: [..."戊乙丙丁癸壬辛庚己"] };

// 八宮順時針：坎艮震巽離坤兌乾。九星、八門的本宮依同一順序；天禽寄天芮。
const RING = [1, 8, 3, 4, 9, 2, 7, 6];
const STARS = ["天蓬", "天任", "天冲", "天辅", "天英", "天芮", "天柱", "天心"];
const DOORS = ["休门", "生门", "伤门", "杜门", "景门", "死门", "惊门", "开门"];
// 兩個序列都按順時針列出：陰遁逆布時，值符順時針的下一位是九天。
const GODS = {
  阳遁: ["值符", "螣蛇", "太阴", "六合", "白虎", "玄武", "九地", "九天"],
  阴遁: ["值符", "九天", "九地", "玄武", "白虎", "六合", "太阴", "螣蛇"]
};
const homeOf = (ring, name) => RING[ring.indexOf(name)];
const opposite = palace => RING[(RING.indexOf(palace) + 4) % 8];
const hosted = palace => palace === 5 ? 2 : palace;

const HIDDEN_STEM = { 甲子: "戊", 甲戌: "己", 甲申: "庚", 甲午: "辛", 甲辰: "壬", 甲寅: "癸" };
const BRANCH_PALACE = { 子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6 };
// 驛馬依三合局：申子辰在寅、寅午戌在申、亥卯未在巳、巳酉丑在亥
const YIMA = { 申: "寅", 子: "寅", 辰: "寅", 寅: "申", 午: "申", 戌: "申", 亥: "巳", 卯: "巳", 未: "巳", 巳: "亥", 酉: "亥", 丑: "亥" };
const PALACES = {
  1: ["坎宫", "北", "坎", "水"], 2: ["坤宫", "西南", "坤", "土"], 3: ["震宫", "东", "震", "木"],
  4: ["巽宫", "东南", "巽", "木"], 5: ["中宫", "中", "中", "土"], 6: ["乾宫", "西北", "乾", "金"],
  7: ["兑宫", "西", "兑", "金"], 8: ["艮宫", "东北", "艮", "土"], 9: ["离宫", "南", "离", "火"]
};
const GRID_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6];

const STEM_ELEMENT = { 甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };
const STAR_ELEMENT = { 天蓬: "水", 天任: "土", 天冲: "木", 天辅: "木", 天英: "火", 天芮: "土", 天柱: "金", 天心: "金", 天禽: "土" };
const DOOR_ELEMENT = { 休门: "水", 生门: "土", 伤门: "木", 杜门: "木", 景门: "火", 死门: "土", 惊门: "金", 开门: "金" };
const GENERATES = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const CONTROLS = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };
// names 依序是：比和、a 生 b、b 生 a、a 剋 b、b 剋 a
function relation(a, b, names) {
  if (!a || !b) return null;
  return names[[a === b, GENERATES[a] === b, GENERATES[b] === a, CONTROLS[a] === b, CONTROLS[b] === a].indexOf(true)];
}
const stemRelation = (sky, earth) => relation(STEM_ELEMENT[sky], STEM_ELEMENT[earth], ["比和", "天生地", "地生天", "天克地", "地克天"]);
const elementRelation = (a, b) => relation(a, b, ["比和", "生", "被生", "克", "被克"]);

// ── 格局的條件表 ──
// 時干入墓。《煙波釣叟歌》「戊戌壬辰與壬癸，癸未丁丑亦同凶」；《統宗》多乙未、辛丑；《遁甲演義》多己丑。
const HOUR_TOMB = {
  丙戌: "丙火墓在戌", 戊戌: "戊土墓在戌", 壬辰: "壬水墓在辰",
  丁丑: "丁火墓在丑（阴干逆行取墓）", 癸未: "癸水墓在未（阴干逆行取墓）",
  乙未: "乙木随甲墓在未；仅《奇门遁甲统宗》列入，《烟波钓叟歌》未列",
  辛丑: "辛金随庚墓在丑；仅《奇门遁甲统宗》列入，《烟波钓叟歌》未列",
  己丑: "己土墓在丑；仅《遁甲演义》列入，《烟波钓叟歌》未列"
};
// 五不遇時：時干剋日干且陰陽相同（《遁甲演義》逐日列出）
const WU_BU_YU = { 甲: "庚午", 乙: "辛巳", 丙: "壬辰", 丁: "癸卯", 戊: "甲寅", 己: "乙丑", 庚: "丙子", 辛: "丁酉", 壬: "戊申", 癸: "己未" };
// 值符加所刑之地：「甲子值符愁向東，戌刑未上申刑虎，寅巳辰辰午刑午」
const PUNISHED = { 甲子: 3, 甲戌: 2, 甲申: 8, 甲午: 9, 甲辰: 4, 甲寅: 4 };
// 「六乙日奇下臨二宮，六丙月奇到六宮，六丁星奇下臨八宮」
const WONDER_TOMB = { 乙: [2, "未"], 丙: [6, "戌"], 丁: [8, "丑"] };
// 天盤干＋地盤干。三奇得使另有乙加辛、丙加庚、丁加癸，《遁甲演義》說「尚有微疵不吉」，只列為凶格。
const STEM_PAIRS = {
  乙辛: ["青龙逃走", "凶"], 辛乙: ["白虎猖狂", "凶"], 丁癸: ["朱雀投江", "凶"], 癸丁: ["螣蛇夭矫", "凶"],
  庚丙: ["太白入荧", "凶"], 丙庚: ["荧入太白", "凶"], 庚癸: ["大格", "凶"], 庚壬: ["小格", "凶"], 庚己: ["刑格", "凶"],
  乙己: ["三奇得使", "吉"], 丙戊: ["三奇得使", "吉"], 丁壬: ["三奇得使", "吉"]
};
const LUCKY_DOORS = ["开门", "休门", "生门"];

function detectPatterns({ palaces, zhifu, earth, hourPillar, xun, hidden, pillarStems, dayStem }) {
  const patterns = [];
  const push = (name, palace, detail, nature) => patterns.push({ name, palace, detail, nature });
  // 整盤格局標在時干（隨值符）所落之宮。
  if (HOUR_TOMB[hourPillar]) push("时干入墓", zhifu.palace, `${hourPillar}时，${HOUR_TOMB[hourPillar]}`, "凶");
  const mismatched = WU_BU_YU[dayStem] === hourPillar;
  if (mismatched) push("五不遇时", zhifu.palace, `${dayStem}日${hourPillar}时，时干克日干`, "凶");
  if (PUNISHED[xun] === zhifu.palace) push("六仪击刑", zhifu.palace, `${xun}值符加${zhifu.palace}宫，临所刑之地`, "凶");

  // 「反吟伏吟，門若遇此，雖得奇不可用」；五不遇時「縱有奇門不可行百事」（《遁甲演義》）
  const still = palaces.some(p => p.sky_stem && p.sky_stem === p.earth_stem);
  const reversed = palaces.some(p => p.star && opposite(homeOf(STARS, p.star)) === p.palace);
  const chartBlocks = [still && "伏吟", reversed && "反吟", mismatched && "五不遇时"].filter(Boolean);

  for (const p of palaces) {
    if (p.is_center) continue;
    const { palace, door, star } = p, add = (name, detail, nature) => push(name, palace, detail, nature);
    // 中五地盤干寄坤：《遁甲演義》「六庚下臨六丙於二宮」，丙在中五
    const earthStems = palace === 2 ? [p.earth_stem, earth[5]] : [p.earth_stem];
    const buried = stem => WONDER_TOMB[stem]?.[0] === palace;
    // 奇與吉門相合。遇原典說「縱有奇門」也不可用的情形，不標為吉。
    const addWonder = (name, detail, stem) => {
      const blocks = buried(stem) ? [...chartBlocks, "三奇入墓"] : chartBlocks;
      add(name, detail + (blocks.length ? `；遇${blocks.join("、")}，《遁甲演义》说虽得奇门也不可用` : ""), blocks.length ? "中" : "吉");
    };

    for (const stem of p.sky_stems) {
      if (!WONDER_TOMB[stem]) continue;
      if (LUCKY_DOORS.includes(door)) addWonder("三奇配吉门", `${stem}+${door}`, stem);
      if (buried(stem)) add("三奇入墓", `${stem}奇临${p.name}，墓在${WONDER_TOMB[stem][1]}`, "凶");
    }
    // 三遁：「生門六丙合六丁」「開門六乙合六己」「休門六丁共太陰」
    if (door === "生门" && p.sky_stems.includes("丙") && earthStems.includes("丁")) addWonder("天遁", "生门、天盘丙加地盘丁", "丙");
    if (door === "开门" && p.sky_stems.includes("乙") && earthStems.includes("己")) addWonder("地遁", "开门、天盘乙加地盘己", "乙");
    if (door === "休门" && p.sky_stems.includes("丁") && p.god === "太阴") addWonder("人遁", "休门、天盘丁、太阴同宫", "丁");

    // 天盤干加地盤干。同干相加就是伏吟，不重複列格。
    for (const sky of still ? [] : p.sky_stems) {
      for (const ground of earthStems) {
        if (sky === ground) continue;
        const pair = STEM_PAIRS[sky + ground], head = `${xun}旬首${hidden}`;
        if (pair) add(pair[0], `天盘${sky}加地盘${ground}`, pair[1]);
        if (sky === hidden && ground === "丙") add("青龙返首", `${head}加地盘丙`, "吉");
        if (sky === "丙" && ground === hidden) add("飞鸟跌穴", `天盘丙加${head}`, "吉");
        if (sky === "庚" && ground === hidden) add("伏宫格", `天盘庚加${head}`, "凶");
        if (sky === hidden && ground === "庚") add("飞宫格", `${head}加地盘庚`, "凶");
        if (sky === "庚") {
          for (const [label, name] of [["年", "岁格"], ["日", "伏干格"], ["时", "时格"]]) {
            if (ground === pillarStems[label]) add(name, `天盘庚加${label}干${ground}`, "凶");
          }
        }
        if (ground === "庚" && sky === pillarStems.日) add("飞干格", `日干${sky}加地盘庚`, "凶");
      }
    }

    // 星、門分別移宮，伏吟與反吟要各自判斷。
    if (p.sky_stem === p.earth_stem) add("伏吟", `${star}在本宫，天地盘同为${p.sky_stem}`, "凶");
    if (homeOf(DOORS, door) === palace) add("门伏吟", `${door}在本宫${palace}宫`, "凶");
    if (opposite(homeOf(STARS, star)) === palace) {
      add("反吟", `${star}本宫在${homeOf(STARS, star)}，落对冲${palace}宫；天盘${p.sky_stem}加地盘${p.earth_stem}`, "凶");
    }
    if (opposite(homeOf(DOORS, door)) === palace) add("门反吟", `${door}本宫在${homeOf(DOORS, door)}，落对冲${palace}宫`, "凶");

    // 「宮制其門不為迫，門制其宮是迫雄」（《遁甲演義》）
    const element = DOOR_ELEMENT[door];
    if (CONTROLS[element] === p.element) add("门迫", `${door}(${element})克${p.name}(${p.element})`, "凶");
    else if (CONTROLS[p.element] === element) add("门受制", `${door}(${element})受${p.name}(${p.element})克`, LUCKY_DOORS.includes(door) ? "凶" : "中");
  }
  return patterns;
}

const rotate = (list, start) => {
  const index = list.indexOf(start);
  return [...list.slice(index), ...list.slice(0, index)];
};
const zip = (keys, values) => Object.fromEntries(keys.map((key, i) => [key, values[i]]));

export function qimen(payload) {
  const civil = civilClock(payload, payload.time_input), [clock, trueSolar] = chartClock(payload, civil);
  const zone = zoneName(payload), warnings = clockWarnings(payload, civil);
  // 節氣、年柱、月柱看實際瞬間；日、時干支與三元看當地排盤時間。定局用二十四節氣，不只十二節。
  const lunar = lunarAt(clock), physical = physicalLunar(zone, civil);
  const jie = physical.getPrevJieQi(false), nextJie = physical.getNextJieQi(false);
  const dayPillar = lunar.getDayInGanZhiExact(), hourPillar = lunar.getTimeInGanZhi(), xun = lunar.getTimeXun();

  const dun = Object.hasOwn(YANG_JU, jie.getName()) ? "阳遁" : "阴遁", forward = dun === "阳遁";
  const yuanIndex = Math.floor(JIAZI.indexOf(dayPillar) / 5) % 3;
  const ju = Number((forward ? YANG_JU : YIN_JU)[jie.getName()][yuanIndex]);
  const earth = Object.fromEntries(EARTH_STEMS[dun].map((stem, i) => [mod(ju - 1 + i, 9) + 1, stem]));
  const findStem = stem => Number(Object.keys(earth).find(palace => earth[palace] === stem));

  const hidden = HIDDEN_STEM[xun], hourStem = hourPillar[0] === "甲" ? hidden : hourPillar[0];
  if (hourPillar[0] === "甲") warnings.push(`时干为甲，按旬首所遁之仪 ${hidden} 入盘。`);
  const xunRaw = findStem(hidden), hourRaw = findStem(hourStem), xunPalace = hosted(xunRaw), hourPalace = hosted(hourRaw);
  if (xunRaw === 5 || hourRaw === 5) warnings.push("本规则集中宫相关判断一律寄坤处理。");

  // 「值符常遣加時干，值使順逆遁宮去」（《煙波釣叟歌》）：值符隨時干，值使從旬首宮起逐時移一宮，陽順陰逆。
  const hours = JIAZI.indexOf(hourPillar) - JIAZI.indexOf(xun);
  const doorRaw = mod(xunRaw - 1 + (forward ? hours : -hours), 9) + 1, doorPalace = hosted(doorRaw);
  if (doorRaw === 5) warnings.push("值使移宫落中五，按寄坤处理。");

  // 星、門與天盤干整圈一起轉，彼此的相對位置不變，所以順著環排和逆著環排結果相同。
  const starMap = zip(rotate(RING, hourPalace), rotate(STARS, STARS[RING.indexOf(xunPalace)]));
  const doorMap = zip(rotate(RING, doorPalace), rotate(DOORS, DOORS[RING.indexOf(xunPalace)]));
  const skyMap = zip(rotate(RING, hourPalace), rotate(RING, xunPalace).map(palace => earth[palace]));
  const godMap = zip(rotate(RING, hourPalace), GODS[dun]);
  const zhifu = { star: starMap[hourPalace], palace: hourPalace };

  // 天禽與中五地盤干寄坤，隨天芮一起轉。
  const hostPalace = RING.find(palace => starMap[palace] === "天芮"), centerStem = earth[5];

  const now = toUtc(zone, civil), jieAt = tableToUtc(jie.getSolar()), nextAt = tableToUtc(nextJie.getSolar());
  if (now - jieAt <= DAY) warnings.push("当前时间距离节令起点较近，属于节气边界附近。");
  if (nextAt - now <= DAY) warnings.push("当前时间距离下一个节令较近，属于节气边界附近。");

  const palacesOf = branches => [...new Set(branches.map(branch => BRANCH_PALACE[branch]))].sort((a, b) => a - b);
  const hourVoid = [...lunar.getTimeXunKong()], dayVoid = [...lunar.getDayXunKongExact()];
  const yima = branch => ({ branch: YIMA[branch], palace: BRANCH_PALACE[YIMA[branch]], source_branch: branch });
  // 甲不直接入盤，遁於所在旬首之儀。
  const stemPlace = (stem, note) => ({ stem, raw_palace: findStem(stem), palace: hosted(findStem(stem)), note });
  const dayXun = lunar.getDayXunExact();
  const dayPlace = dayPillar[0] === "甲"
    ? stemPlace(HIDDEN_STEM[dayXun], `日干为甲，取日旬首(${dayXun})所遁之仪 ${HIDDEN_STEM[dayXun]} 入盘`) : stemPlace(dayPillar[0], null);
  const pillarPlace = (pillar, label) => {
    const stem = HIDDEN_STEM[pillar];
    return stem ? stemPlace(stem, `${label}干为甲，${pillar}旬首遁${stem}，取${stem}入盘`) : stemPlace(pillar[0], null);
  };
  const yearPillar = physical.getYearInGanZhiExact(), monthPillar = physical.getMonthInGanZhiExact();
  const yearPlace = pillarPlace(yearPillar, "年"), monthPlace = pillarPlace(monthPillar, "月");

  const palaces = Object.entries(PALACES).map(([key, [name, direction, trigram, element]]) => {
    const palace = Number(key), isCenter = palace === 5, hosting = palace === hostPalace;
    const star = starMap[palace] ?? null, door = doorMap[palace] ?? null, sky = skyMap[palace] ?? null, ground = earth[palace];
    const notes = [
      isCenter && `中宫地盘${centerStem}寄坤，天禽随天芮转出`,
      palace === 2 && "地盘寄坤：承载中五地盘干",
      hosting && `天盘随转：天禽与中干${centerStem}随天芮落此宫`
    ].filter(Boolean);
    return {
      palace, name, direction, trigram, element,
      earth_stem: ground,
      sky_stem: sky,
      sky_stems: [sky, hosting && centerStem].filter(Boolean),
      stem_relation: stemRelation(sky, ground),
      hosted_sky_stem: hosting ? centerStem : null,
      hosted_stem_relation: hosting ? stemRelation(centerStem, ground) : null,
      star,
      hosted_star: hosting ? "天禽" : null,
      star_element: STAR_ELEMENT[star] ?? null,
      star_palace_relation: elementRelation(STAR_ELEMENT[star], element),
      door,
      door_element: DOOR_ELEMENT[door] ?? null,
      door_palace_relation: elementRelation(DOOR_ELEMENT[door], element),
      god: godMap[palace] ?? null,
      is_center: isCenter,
      hosts_center: palace === 2,
      hosts_center_sky: hosting,
      hosting_note: notes.join("；") || null
    };
  });
  const indexBy = key => Object.fromEntries(palaces.filter(p => p[key]).map(p => [p[key], p.palace]));
  const detected = detectPatterns({
    palaces, zhifu, earth, hourPillar, xun, hidden, dayStem: dayPillar[0],
    pillarStems: { 年: yearPlace.stem, 日: dayPlace.stem, 时: hourStem }
  });
  const local = utc => secondText(toWall(zone, utc));

  return {
    normalized_input: {
      question_type: String(payload.question_type ?? "").trim(),
      question_goal: String(payload.question_goal ?? "").trim(),
      calendar_type: payload.calendar_type || "solar",
      ruleset: payload.ruleset || RULESET,
      timezone: zone,
      country: "",
      city: "",
      used_now: false,
      original_time_input: payload.time_input,
      true_solar_time: trueSolar
    },
    calendar: {
      solar: { ymd_hms: secondText(clock), timezone: zone },
      lunar: {
        year: lunar.getYear(),
        month: Math.abs(lunar.getMonth()),
        day: lunar.getDay(),
        month_text: lunar.getMonthInChinese(),
        day_text: lunar.getDayInChinese(),
        is_leap_month: lunar.getMonth() < 0
      },
      jieqi: { active_jie: jie.getName(), active_jie_started_at: local(jieAt), next_jie: nextJie.getName(), next_jie_at: local(nextAt) }
    },
    ganzhi: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      time: hourPillar,
      day_xun_exact: dayXun,
      day_xunkong_exact: lunar.getDayXunKongExact(),
      time_xun: xun,
      time_xunkong: lunar.getTimeXunKong()
    },
    ruleset: {
      id: payload.ruleset || RULESET,
      name: "时家转盘奇门（大陆默认）",
      timezone_default: DEFAULT_ZONE,
      time_rule: trueSolar ? "按真太阳时起局（经度时差 + 均时差，见 normalized_input.true_solar_time）。" : "按输入时区的标准时间起局（夏令时已扣回），未做真太阳时校正。",
      dun_type_rule: "冬至到芒种用阳遁，夏至到大雪用阴遁，按当前所处二十四节气（含中气）判定。节气表为 UTC+8，按起局的实际瞬间比较，交节时间以所选时区显示。",
      late_zi_rule: "23:00 起换日，日干支取次日（与紫微斗数 late_zi_rule=next_day 一致；八字脚本默认夜子时，不同）；calendar.lunar 的农历日期仅作显示，不换日。",
      yuan_rule: "按日干支所在六十甲子序列，每 5 日一元，循环上元/中元/下元。",
      ju_rule: "拆补法：按起局时刻所处节气和三元，从固定定局表（《奇门遁甲统宗》阴阳二遁顺逆起例）取局数。《统宗》《遁甲演义》用超神接气置闰，符头与节气错开的日子局数可能不同。",
      zhifu_zhishi_rule: "值符随时干落宫；值使从旬首地盘宫起逐时沿九宫数序移宫（阳顺阴逆，中五寄坤），二者分别移宫。",
      center_hosting_rule: "中宫地盘干寄坤；天禽与中干随天芮转到天芮所落之宫。",
      pattern_rule: "格局名称与条件取《烟波钓叟歌》与《遁甲演义》一致者；两书条件不一致的（勃格、月格、天网四张等）不列。时干入墓另列《统宗》《遁甲演义》各自多出的时辰并注明。",
      yima_rule: "hour_yima 取时支三合局驿马，day_yima 取日支三合局驿马，分别输出。"
    },
    chart: {
      dun_type: dun,
      yuan: YUAN[yuanIndex],
      ju_number: ju,
      xunshou: xun,
      hidden_yi: hidden,
      kongwang: hourVoid,
      kongwang_palaces: palacesOf(hourVoid),
      day_kongwang: dayVoid,
      day_kongwang_palaces: palacesOf(dayVoid),
      time_stem_visible: hourStem,
      day_stem: dayPlace,
      year_stem: yearPlace,
      month_stem: monthPlace,
      hour_yima: yima(hourPillar[1]),
      day_yima: yima(dayPillar[1]),
      zhifu,
      zhishi: { door: doorMap[doorPalace], palace: doorPalace, raw_palace: doorRaw, hours_from_xunshou: hours },
      center_hosting: { hosted_star: "天禽", center_stem: centerStem, earth_host_palace: 2, sky_palace: hostPalace, follows_star: "天芮" },
      door_index: indexBy("door"),
      star_index: { ...indexBy("star"), 天禽: hostPalace },
      detected_patterns: detected,
      grid_order: GRID_ORDER,
      palaces
    },
    warnings
  };
}
