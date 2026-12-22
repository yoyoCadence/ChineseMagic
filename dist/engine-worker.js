/* Same-origin files only. Input and chart data stay inside this worker. */
import { loadPyodide } from "./runtime/pyodide.mjs";

let ready;
async function boot() {
  const base = new URL("./runtime/", self.location.href).href;
  const [py, bundle] = await Promise.all([loadPyodide({ indexURL: base }), fetch(base + "engine.zip").then(res => {
    if (!res.ok) throw new Error("排盤資料載入失敗");
    return res.arrayBuffer();
  })]);
  py.unpackArchive(bundle, "zip", { extractDir: "/engine" });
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
const prepare = () => ready ||= boot().then(py => {
  self.postMessage({ ready: true });
  return py;
}, error => { ready = null; throw error; });

self.onmessage = async ({ data }) => {
  const { id, kind, input } = data;
  // 只是先準備，失敗不打擾使用者；真的排盤時會重試並顯示原因。
  if (kind === "prepare") { prepare().catch(() => {}); return; }
  try {
    const py = await prepare();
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
