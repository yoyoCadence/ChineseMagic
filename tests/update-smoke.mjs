import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { APP_VERSION, pendingReleases, releases } from "../dist/release.js";
import { skipped, stamp } from "../scripts/stamp-release.mjs";

const dist = new URL("../dist/", import.meta.url);

// 版本紀錄：最新在前、版本不重複、每則都有內容。
assert.ok(releases.length > 0);
assert.equal(APP_VERSION, releases[0].version);
assert.equal(new Set(releases.map(release => release.version)).size, releases.length);
for (const [index, release] of releases.entries()) {
  assert.match(release.version, /^\d{4}\.\d{2}\.\d{2}(\.\d+)?$/);
  assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(release.title && release.items.length > 0, release.version);
  if (index > 0) assert.ok(releases[index - 1].date >= release.date, "releases must be newest first");
}

// 公告：新使用者不跳、回訪使用者看上次之後的全部、看過就不再跳。
assert.deepEqual(pendingReleases(null, false), []);
assert.deepEqual(pendingReleases(null, true), releases); // 公告機制上線前的使用者，每則都沒看過
assert.deepEqual(pendingReleases(APP_VERSION, true), []);
assert.deepEqual(pendingReleases("1999.01.01", true), [releases[0]]);
if (releases.length > 1) assert.deepEqual(pendingReleases(releases[1].version, true), [releases[0]]);

// sw.js：版本與預存清單必須跟目前的網站檔案一致，否則手機偵測不到更新。
const { version, precache, current, next } = await stamp();
assert.equal(current, next, "sw.js is stale: run node scripts/stamp-release.mjs");
assert.ok(version.startsWith(APP_VERSION + "+"));
assert.ok(precache.includes("./") && precache.includes("index.html") && precache.includes("update.js"));
for (const path of precache.filter(path => path !== "./")) assert.ok(existsSync(new URL(path, dist)), path);
assert.ok(!precache.some(path => path.startsWith("runtime/") || path === "sw.js"));

// 版本只看會進版本庫的檔案，否則在別台機器或 CI 上會被判定過時。
for (const path of ["sw.js", "runtime/engine.zip", "engine/__pycache__/bazi_cli.cpython-313.pyc", ".DS_Store", "icons/.DS_Store"]) assert.ok(skipped(path), path);
for (const path of ["index.html", "engine/bazi_cli.py", "icons/icon-192.png"]) assert.ok(!skipped(path), path);

// 每個頁面都要載入更新提示；設定頁要有版本紀錄區塊。
for (const page of ["index.html", "settings.html", "hexagram-library.html"]) {
  const html = readFileSync(new URL(page, dist), "utf8");
  assert.match(html, /<script type="module" src="update\.js"><\/script>/, page);
  assert.match(html, /<meta name="theme-color"/, page);
}
const settings = readFileSync(new URL("settings.html", dist), "utf8");
for (const hook of ["data-app-version", "data-check-update", "data-update-status", "data-release-list"]) {
  assert.ok(settings.includes(hook), hook);
}
const index = readFileSync(new URL("index.html", dist), "utf8");
assert.ok(index.indexOf("usage-notice.js") < index.indexOf("update.js"), "update notes wait for the usage notice");

console.log(`Release ${APP_VERSION} (${version}) stamped; ${precache.length} files precached; update flow wired on 3 pages.`);
