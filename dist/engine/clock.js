/* 四套排盤共用的日期、時區與真太陽時換算。
   改寫自 Numerologist_skills 的 calendar_core.py（MIT，授權見 LICENSE-upstream.txt）。
   鐘錶時間一律用秒數表示：把那個年月日時分當成 UTC 算出的秒數。加減時不會受時區影響。 */
import { Lunar, LunarYear, Solar } from "./lunar.js";
import { range, zones } from "./timezones.js";

export const STEMS = [..."甲乙丙丁戊己庚辛壬癸"];
export const BRANCHES = [..."子丑寅卯辰巳午未申酉戌亥"];
export const JIAZI = Array.from({ length: 60 }, (_, i) => STEMS[i % 10] + BRANCHES[i % 12]);
export const DAY = 86400;
export const mod = (value, size) => ((value % size) + size) % size;

const DEFAULT_ZONE = "Asia/Shanghai";
// 曆法套件的節氣、朔望表以固定的 UTC+8 表示。
const TABLE_OFFSET = 8 * 3600;
const pad = (value, size = 2) => String(value).padStart(size, "0");

// ── 鐘錶時間 ──
export const toClock = ({ year, month, day, hour = 0, minute = 0, second = 0 }) =>
  Date.UTC(year, month - 1, day, hour, minute, second) / 1000;
export function fields(clock) {
  const at = new Date(clock * 1000);
  return { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1, day: at.getUTCDate(),
    hour: at.getUTCHours(), minute: at.getUTCMinutes(), second: at.getUTCSeconds() };
}
export function dateText(clock) {
  const { year, month, day } = fields(clock);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}
export function minuteText(clock) {
  const { hour, minute } = fields(clock);
  return `${dateText(clock)} ${pad(hour)}:${pad(minute)}`;
}
export const secondText = clock => `${minuteText(clock)}:${pad(fields(clock).second)}`;

// ── 時區 ──
export const zoneName = payload => payload.location?.timezone || DEFAULT_ZONE;

function lastBefore(rows, seconds, startOf) {
  let low = 0, high = rows.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (startOf(middle) <= seconds) low = middle; else high = middle - 1;
  }
  return { offset: rows[low][1], dst: rows[low][2] };
}

function rowsFor(name, seconds) {
  if (!Object.hasOwn(zones, name)) throw new Error(`沒有「${name}」的時區資料。`);
  if (!(seconds >= range[0] + DAY && seconds < range[1] - DAY)) throw new Error("日期超出範圍，請輸入 1900 至 2099 年。");
  return zones[name];
}

// 鐘錶時間對應的時差。撥回後重複出現的時間取第一次（夏令時）；撥快而不存在的時間取撥快前的時差。
// second 為 true 時相反，只用來判斷是否落在這兩種時段。
export function wallState(name, clock, second = false) {
  const rows = rowsFor(name, clock);
  const pick = second ? Math.min : Math.max;
  return lastBefore(rows, clock, i => i ? rows[i][0] + pick(rows[i - 1][1], rows[i][1]) : -Infinity);
}
export const toUtc = (name, clock) => clock - wallState(name, clock).offset;
export function toWall(name, utc) {
  const rows = rowsFor(name, utc);
  return utc + lastBefore(rows, utc, i => rows[i][0]).offset;
}
export const wallExists = (name, clock) => toWall(name, toUtc(name, clock)) === clock;
export const wallRepeats = (name, clock) => wallState(name, clock).offset !== wallState(name, clock, true).offset;

// ── 曆法 ──
export function lunarAt(clock) {
  const { year, month, day, hour, minute, second } = fields(clock);
  return Solar.fromYmdHms(year, month, day, hour, minute, second).getLunar();
}
export const solarClock = solar => toClock({ year: solar.getYear(), month: solar.getMonth(), day: solar.getDay(),
  hour: solar.getHour(), minute: solar.getMinute(), second: solar.getSecond() });
// 節氣交接是天文上的同一瞬間。當地時間要先換到 UTC+8，才能和節氣表比較。
export const physicalLunar = (name, clock) => lunarAt(toUtc(name, clock) + TABLE_OFFSET);
export const tableToUtc = solar => solarClock(solar) - TABLE_OFFSET;

export function lunarToClock({ year, month, day, hour = 0, minute = 0, second = 0 }, isLeap) {
  if (isLeap && LunarYear.fromYear(year).getLeapMonth() !== month) throw new Error(`農曆 ${year} 年沒有閏 ${month} 月。`);
  const days = LunarYear.fromYear(year).getMonth(isLeap ? -month : month)?.getDayCount();
  if (!days || day < 1 || day > days) {
    throw new Error(days ? `農曆 ${year} 年${isLeap ? "閏" : ""} ${month} 月只有 ${days} 天。` : `農曆 ${year} 年沒有 ${month} 月。`);
  }
  return solarClock(Lunar.fromYmdHms(year, isLeap ? -month : month, day, hour, minute, second).getSolar());
}

// ── 輸入 ──
export function parseClock(value) {
  const match = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?\s*$/.exec(String(value ?? ""));
  if (!match) throw new Error("日期或時間格式不正確，請重新輸入。");
  if (match[4] === undefined) throw new Error("缺少時間，排盤需要時辰。");
  const [year, month, day, hour, minute, second = 0] = match.slice(1).map(part => part === undefined ? undefined : Number(part));
  if (hour > 23 || minute > 59 || second > 59) throw new Error("時間超出範圍，小時是 0 到 23，分鐘是 0 到 59。");
  return { year, month, day, hour, minute, second };
}
// 依輸入曆法取得當地鐘錶時間。
export function civilClock(payload, value) {
  const raw = parseClock(value), type = payload.calendar_type || "solar";
  if (type === "lunar") return lunarToClock(raw, Boolean(payload.is_leap_month));
  if (type !== "solar") throw new Error("輸入曆法只能是國曆或農曆。");
  const clock = toClock(raw), found = fields(clock);
  if (found.month !== raw.month || found.day !== raw.day) throw new Error("沒有這一天，請檢查日期。");
  return clock;
}
export function gender(value) {
  if (value !== "男" && value !== "女") throw new Error("請選擇排運性別，它決定大運與大限的順逆。");
  return value;
}

// ── 提醒 ──
// 口徑、說明與提醒直接顯示給使用者看：用繁體中文，說清楚影響與怎麼改，不要出現程式的欄位名稱。
// 輸出的 warnings 會影響結果，直接列在盤面下；notes 只說明算法，收在「本盤口徑」裡。
export const timeRule = trueSolar => trueSolar
  ? "時辰依真太陽時，已計入經度時差與均時差。" : "時辰依所在地的標準時間。實施夏令時的話已經扣回，沒有做真太陽時校正。";
export function hourBoundaryWarning(clock, effect) {
  const { hour, minute } = fields(clock), past = mod(hour * 60 + minute - 60, 120);
  return Math.min(past, 120 - past) <= 15
    ? [`出生時間離時辰交界不到 15 分鐘。記錄若有誤差，${effect}，建議把相鄰的時辰也排一張對照。`] : [];
}
export function clockWarnings(payload, clock) {
  const name = zoneName(payload), text = minuteText(clock), warnings = [], unclear = wallRepeats(name, clock);
  if (unclear) {
    warnings.push(wallExists(name, clock)
      ? `${text} 這個時間當天出現兩次，因為夏令時結束，時鐘撥回。這裡取第一次。第二次比較晚，時辰可能不同。`
      : `${text} 這個時間在當地不存在，因為夏令時開始，時鐘撥快。這裡按標準時間排，請再確認時間。`);
  }
  const { dst } = wallState(name, clock);
  // 真太陽時已按實際時差換算，不必再提醒。
  if (dst && !payload.true_solar_time) {
    const fast = dst % 3600 ? `${dst / 60} 分鐘` : `${dst / 3600} 小時`;
    warnings.push(`當地那時實施夏令時，時鐘撥快 ${fast}，所以時辰按標準時間 ${minuteText(clock - dst)} 排。${unclear ? "" : `如果你填的本來就是標準時間，請加上 ${fast}再排一次。`}`);
  }
  return warnings;
}

// ── 排盤用的時間 ──
// 均時差（真太陽時 − 平太陽時，分鐘），依 NOAA《General Solar Position Calculations》。
function equationOfTime(utc) {
  const { year, hour } = fields(utc), start = toClock({ year, month: 1, day: 1 });
  const days = (toClock({ year: year + 1, month: 1, day: 1 }) - start) / DAY;
  const gamma = 2 * Math.PI / days * (Math.floor((utc - start) / DAY) + (hour - 12) / 24);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
}
const tenth = value => Number(value.toFixed(1));

function trueSolarTime(clock, longitude, name) {
  const { offset } = wallState(name, clock), utc = clock - offset, equation = equationOfTime(utc);
  const solar = Math.floor(utc + (longitude * 4 + equation) * 60);
  return [solar, {
    civil_datetime: secondText(clock),
    timezone: name,
    utc_offset_hours: offset / 3600,
    longitude,
    longitude_correction_minutes: tenth(longitude * 4 - offset / 60),
    equation_of_time_minutes: tenth(equation),
    true_solar_datetime: secondText(solar)
  }];
}
// 時辰屬太陽時。沒開真太陽時的話，夏令時是行政上的撥快，先扣回標準時間。
export function chartClock(payload, clock) {
  const name = zoneName(payload);
  if (!payload.true_solar_time) return [clock - wallState(name, clock).dst, null];
  const longitude = payload.location?.longitude;
  if (typeof longitude !== "number" || !(Math.abs(longitude) <= 180)) throw new Error("真太陽時校正需要所在地經度，請填 -180 到 180 之間的數字，東經為正。");
  return trueSolarTime(clock, longitude, name);
}
