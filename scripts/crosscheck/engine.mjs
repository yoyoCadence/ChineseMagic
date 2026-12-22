// 把排盤核心的輸出縮成可與獨立來源逐項比對的欄位。tests/engine-smoke.mjs 與 run.py 共用。
// 直接執行時從 stdin 讀 [{kind, input}]，輸出縮好的欄位。
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { buildChart } from "../../dist/engine/index.js";
import { BRANCHES } from "../../dist/engine/clock.js";

const RING = [1, 8, 3, 4, 9, 2, 7, 6]; // 八宮順時針：坎艮震巽離坤兌乾
// 依字碼排序，與 Python 的 sorted() 相同
const sorted = list => [...list].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);

const projections = {
  bazi({ pillars: columns, dayun }) {
    const pillars = ["year", "month", "day", "time"].map(key => columns[key]), first = dayun.periods[1];
    return {
      pillars: pillars.map(p => p.ganzhi),
      shishen: pillars.filter((_, i) => i !== 2).map(p => p.shishen_gan),
      hidden: pillars.map(p => sorted(p.hide_gan.map(h => h.gan + h.shishen))),
      nayin: pillars.map(p => p.nayin),
      xunkong: pillars.map(p => p.xunkong),
      dishi: pillars.map(p => p.dishi),
      direction: dayun.direction,
      dayun: dayun.periods.slice(1, 9).map(p => p.ganzhi),
      start: `${dayun.start.solar_date} ${first.start_year} ${first.start_age}`
    };
  },
  qimen({ chart, calendar, ganzhi }) {
    const at = palace => chart.palaces.find(p => p.palace === palace);
    return {
      jie: calendar.jieqi.active_jie,
      ju: chart.dun_type + chart.ju_number,
      pillars: ["year", "month", "day", "time"].map(key => ganzhi[key]),
      earth: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => at(n).earth_stem).join(""),
      sky: RING.map(n => at(n).sky_stem).join(""),
      star: RING.map(n => at(n).star),
      door: RING.map(n => at(n).door),
      god: RING.map(n => at(n).god),
      xunkong: chart.kongwang.join(""),
      center: [chart.center_hosting.center_stem, at(chart.center_hosting.sky_palace).star]
    };
  },
  ziwei({ chart, horoscope: { nominal_age, yearly, decadal } }) {
    const inOrder = [...chart.palaces].sort((a, b) => BRANCHES.indexOf(a.branch) - BRANCHES.indexOf(b.branch));
    return {
      ming: chart.ming_gong.branch,
      shen: chart.shen_gong.branch,
      ju: chart.wuxing_ju.name,
      lords: [chart.ming_zhu, chart.shen_zhu],
      palaces: Object.fromEntries(inOrder.map(p => [p.branch, [
        p.stem + p.name,
        sorted(p.major_stars.map(s => s.name + s.brightness + (s.sihua ?? ""))),
        sorted(p.minor_stars.map(s => s.name + (s.sihua ?? ""))),
        sorted(p.adjective_stars),
        p.decadal.start_age
      ]])),
      yearly: [nominal_age, yearly.ganzhi, yearly.ming_on_natal_palace, yearly.sihua.map(s => s.star)],
      decadal: decadal && [decadal.ganzhi, decadal.natal_palace, decadal.start_age, decadal.sihua.map(s => s.star)]
    };
  }
};
export const project = (kind, input) => projections[kind](buildChart(kind, input));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify(JSON.parse(readFileSync(0, "utf8")).map(({ kind, input }) => project(kind, input))));
}
