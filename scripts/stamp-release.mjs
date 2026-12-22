// 依 dist 內容與 release.js 的版本號，寫入 sw.js 的快取版本與預存清單。
// 任何網站檔案變動都會改變 sw.js，手機上的已安裝頁面才會偵測到更新。
// 用法：node scripts/stamp-release.mjs        寫入
//       node scripts/stamp-release.mjs --check 只檢查是否已是最新（測試使用）
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const swPath = join(dist, "sw.js");
const buildScript = fileURLToPath(new URL("./build.py", import.meta.url));
// 本地產物（__pycache__、.DS_Store 等隱藏檔）不進版本庫，計入會讓每台機器算出不同版本。
export const skipped = path => path === "sw.js" || path.startsWith("runtime/")
  || path.split("/").some(name => name === "__pycache__" || name.startsWith("."));
const precached = path => path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css")
  || path === "manifest.webmanifest" || path.startsWith("icons/") || /^[^/]+\.webp$/.test(path);

function files(dir = dist) {
  return readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    const path = relative(dist, full).split(sep).join("/");
    if (skipped(path) || skipped(path + "/")) return [];
    return statSync(full).isDirectory() ? files(full) : [path];
  }).sort();
}

// Pyodide 的固定版本以 build.py 為準。
const pyodideVersion = readFileSync(buildScript, "utf8").match(/"pyodide-([\d.]+)\.tgz"/)[1];
const releaseBlock = /\/\/ release:start[\s\S]*?\/\/ release:end/;

export async function stamp() {
  const { APP_VERSION } = await import(pathToFileURL(join(dist, "release.js")).href);
  const all = files();
  const hash = createHash("sha256");
  for (const path of all) hash.update(path + "\0").update(readFileSync(join(dist, path))).update("\0");
  // runtime/ 不進版本庫，改用固定執行環境版本的 build.py 代表它：升級 Pyodide 也會換版。
  hash.update(readFileSync(buildScript));
  // sw.js 自己的邏輯也算進去，只略過本腳本寫入的區塊。否則只改 sw.js 時版本不變，看不出線上是哪一版。
  const current = readFileSync(swPath, "utf8");
  hash.update(current.replace(releaseBlock, ""));
  const version = `${APP_VERSION}+${hash.digest("hex").slice(0, 10)}`;
  const precache = ["./", ...all.filter(precached)];
  const block = `// release:start（由 scripts/stamp-release.mjs 產生，請勿手改）\nconst VERSION = ${JSON.stringify(version)};\nconst PYODIDE = ${JSON.stringify(pyodideVersion)};\nconst PRECACHE = ${JSON.stringify(precache, null, 2)};\n// release:end`;
  const next = current.replace(releaseBlock, block);
  return { version, precache, current, next };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version, current, next } = await stamp();
  if (process.argv.includes("--check")) {
    if (current !== next) {
      console.error("sw.js 的版本或預存清單已過時，請執行 node scripts/stamp-release.mjs");
      process.exit(1);
    }
    console.log("sw.js is current: " + version);
  } else {
    writeFileSync(swPath, next);
    console.log("Stamped sw.js " + version);
  }
}
