// 紫微的獨立期望值，由 iztro（MIT）排盤。從 stdin 讀 [{date, timeIndex, gender, dayDivide, fixLeap, year}]，輸出與 engine.mjs 相同的欄位。
// timeIndex：0 是早子時，12 是晚子時。日期與時辰必須已扣掉夏令時。
const { astro } = require("iztro");

const cases = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
const palaceNames = { 仆役: "交友" };
const brightness = { 得: "得地", 陷: "落陷", 不: "不得地" };
const adjectives = new Set(["天刑", "天姚", "红鸾", "天喜", "天哭", "天虚"]); // 本站只安這六顆
const change = star => star.mutagen ? "化" + star.mutagen : "";

const nameOf = palace => palaceNames[palace.name] ?? palace.name;

const charts = cases.map(({ date, timeIndex, gender, dayDivide, fixLeap, year }) => {
  astro.config({ dayDivide });
  const chart = astro.bySolar(date, timeIndex, gender, fixLeap, "zh-CN");
  // 國曆 7 月 1 日必定在同一個農曆年內。還沒進第一個大限時 iztro 給童限，本站不列。
  const { age, yearly, decadal } = chart.horoscope(`${year}-07-01`, 0);
  const palaces = Object.fromEntries(chart.palaces.map(p => [p.earthlyBranch, [
    p.heavenlyStem + nameOf(p),
    p.majorStars.filter(s => s.type === "major").map(s => s.name + (brightness[s.brightness] ?? s.brightness) + change(s)),
    [...p.minorStars, ...p.majorStars.filter(s => s.type !== "major")].map(s => s.name + change(s)),
    p.adjectiveStars.map(s => s.name).filter(name => adjectives.has(name)),
    p.decadal.range[0]
  ]]));
  return { ming: chart.earthlyBranchOfSoulPalace, shen: chart.earthlyBranchOfBodyPalace,
    ju: chart.fiveElementsClass, lords: [chart.soul, chart.body], palaces,
    yearly: [age.nominalAge, yearly.heavenlyStem + yearly.earthlyBranch, nameOf(chart.palaces[yearly.index]), yearly.mutagen],
    decadal: decadal.name === "童限" ? null
      : [decadal.heavenlyStem + decadal.earthlyBranch, nameOf(chart.palaces[decadal.index]), chart.palaces[decadal.index].decadal.range[0], decadal.mutagen] };
});
process.stdout.write(JSON.stringify(charts));
