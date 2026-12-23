// 行事曆檔的格式，以及不外洩提問。
import assert from "node:assert/strict";
import { calendarFile } from "../dist/calendar-file.js";

const note = { id: "3f2c9a", reviewOn: "2026-12-31", question: "要不要離婚？", hypothesis: "先談談", topic: "relationship" };
const file = calendarFile(note, "https://example.com/" + "long-path/".repeat(12), new Date("2026-12-23T01:02:03.456Z"));
const lines = file.split("\r\n");

assert.ok(file.endsWith("END:VCALENDAR\r\n") && !/[^\r]\n/.test(file), "RFC 5545 要求以 CRLF 換行");
for (const line of lines) assert.ok(new TextEncoder().encode(line).length <= 75, "每行最多 75 個位元組：" + line);
assert.ok(lines.includes("DTSTAMP:20261223T010203Z"));
assert.ok(lines.includes("DTSTART;VALUE=DATE:20261231"));
assert.ok(lines.includes("DTEND;VALUE=DATE:20270101"), "全天事件的結束日是隔天，要能跨年");
assert.ok(calendarFile({ ...note, reviewOn: "2028-02-28" }, "x").includes("DTEND;VALUE=DATE:20280229"));
for (const name of ["VCALENDAR", "VEVENT", "VALARM"]) assert.equal(lines.filter(line => line === "BEGIN:" + name).length, lines.filter(line => line === "END:" + name).length);
assert.match(file, /TRIGGER:PT9H/, "當天早上九點提醒");
assert.doesNotMatch(file, /離婚|先談談|relationship/, "行事曆常和別人共用，不能寫出提問");
const again = calendarFile({ ...note, reviewOn: "2027-01-05" }, "x", new Date("2026-12-24T00:00:00Z"));
const field = (text, name) => text.match(new RegExp(`^${name}:(.*)\r$`, "m"))[1];
assert.equal(field(again, "UID"), field(file, "UID"));
assert.ok(Number(field(again, "SEQUENCE")) > Number(field(file, "SEQUENCE")), "改日期後要能取代舊的那筆");
console.log("Calendar reminders are well formed and private.");
