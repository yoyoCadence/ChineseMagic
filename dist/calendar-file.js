// 「回來對照」的行事曆檔（iCalendar，RFC 5545）。網站不能發通知，交給使用者自己的行事曆提醒。
// 行事曆常和家人、同事共用，所以只寫要回來對照，不寫問了什麼。
const compact = date => date.replaceAll("-", "");
const nextDay = date => new Date(Date.parse(date + "T00:00:00Z") + 86400e3).toISOString().slice(0, 10);

export const calendarFileName = "搖個籤-回來對照.ics";

// 同一則手記的 UID 固定，改了日期再加一次時，行事曆可以更新同一筆。
export function calendarFile({ id, reviewOn }, site, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//yaogeqian//notes//ZH",
    "BEGIN:VEVENT", `UID:${id}@yaogeqian`, `DTSTAMP:${stamp}`, `SEQUENCE:${Math.floor(now / 1000) % 2 ** 31}`,
    `DTSTART;VALUE=DATE:${compact(reviewOn)}`, `DTEND;VALUE=DATE:${compact(nextDay(reviewOn))}`,
    "SUMMARY:回來對照搖個籤的手記", "DESCRIPTION:打開「我的手記」，寫下實際發生的事。",
    ("URL:" + site).match(/.{1,70}/g).join("\r\n "), "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:回來對照搖個籤的手記", "TRIGGER:PT9H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", ""
  ].join("\r\n");
}
