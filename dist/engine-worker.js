/* Same-origin files only. Input and chart data stay inside this worker. */
import { loadPyodide } from "./runtime/pyodide.mjs";

let ready;
async function boot() {
  const base = new URL("./runtime/", self.location.href).href;
  const py = await loadPyodide({ indexURL: base });
  const res = await fetch(base + "engine.zip");
  if (!res.ok) throw new Error("排盤資料載入失敗");
  py.unpackArchive(await res.arrayBuffer(), "zip", { extractDir: "/engine" });
  py.runPython(`
import sys, json, zoneinfo
sys.path.insert(0, "/engine")
zoneinfo.reset_tzpath(["/engine/zones"])
import qimen_cli, bazi_cli, ziwei_cli, meihua_calendar
engines = {"qimen":qimen_cli, "bazi":bazi_cli, "ziwei":ziwei_cli, "meihua-calendar":meihua_calendar}
def chart(kind, payload):
    return json.dumps(engines[kind].build_output(json.loads(payload)), ensure_ascii=False)
`);
  return py;
}
self.onmessage = async ({ data }) => {
  const { id, kind, input } = data;
  try {
    ready ||= boot().catch(error => { ready = null; throw error; });
    const py = await ready;
    const calculate = py.globals.get("chart");
    try {
      const result = JSON.parse(calculate(kind, JSON.stringify(input)));
      if (result.error) throw new Error(result.error);
      self.postMessage({ id, result });
    } finally { calculate.destroy(); }
  } catch (err) {
    const lines = String(err.message || err).trim().split("\n");
    self.postMessage({ id, error: lines.at(-1).replace(/^(ValueError|Exception):\s*/, "") });
  }
};
