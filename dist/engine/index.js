/* 排盤核心的唯一入口。輸入與結果都留在瀏覽器，不連網。 */
import { bazi } from "./bazi.js";
import { meihuaCalendar } from "./meihua-calendar.js";
import { qimen } from "./qimen.js";
import { ziwei } from "./ziwei.js";

const engines = { qimen, bazi, ziwei, "meihua-calendar": meihuaCalendar };
export function buildChart(kind, input) {
  if (!Object.hasOwn(engines, kind)) throw new Error(`沒有「${kind}」這套排盤`);
  return engines[kind](input);
}
