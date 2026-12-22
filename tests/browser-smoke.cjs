// 在真的瀏覽器裡走一遍單元測試碰不到的流程：更新提示、更新公告、離線排盤、設定頁與舊手記。
// 先執行 python scripts/build.py，並安裝 playwright 與 chromium。
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const types = { html: "text/html", js: "text/javascript", mjs: "text/javascript", css: "text/css", json: "application/json",
  webmanifest: "application/manifest+json", wasm: "application/wasm", webp: "image/webp", png: "image/png" };
const seenKey = "xuanguan.release-seen.v1";
const noticeKey = "xuanguan.usage-notice.v1";
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

// 每個案例各用一份網站複本，發布新版時互不影響，也不碰專案檔案。
// cleanUrls 模擬會把 settings.html 轉址到 settings 的主機。
async function openSite({ cleanUrls = false } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "yaogeqian-"));
  const dist = path.join(dir, "dist");
  const runtime = path.join(root, "dist", "runtime");
  fs.cpSync(path.join(root, "dist"), dist, { recursive: true, filter: source => source !== runtime });
  fs.symlinkSync(runtime, path.join(dist, "runtime"));
  fs.cpSync(path.join(root, "scripts"), path.join(dir, "scripts"), { recursive: true });
  const server = http.createServer((request, response) => {
    let name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    if (cleanUrls && name.endsWith(".html")) {
      response.writeHead(307, { Location: name.replace(/(index)?\.html$/, "") }).end();
      return;
    }
    name = name.replace(/\/$/, "/index.html");
    if (cleanUrls && !path.extname(name)) name += ".html";
    const file = path.join(dist, name);
    if (!file.startsWith(dist) || !fs.existsSync(file)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "Content-Type": types[path.extname(file).slice(1)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    publish(version, note) {
      const file = path.join(dist, "release.js");
      const entry = JSON.stringify({ version, date: "2099-01-01", title: "測試新版", items: [note] });
      fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace("export const releases = [", `export const releases = [${entry},`));
      execFileSync(process.execPath, [path.join(dir, "scripts", "stamp-release.mjs")]);
    },
    close() { server.closeAllConnections(); server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  };
}

const read = (page, key) => page.evaluate(name => localStorage.getItem(name), key);
const foreground = page => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
const openDialogs = page => page.locator("dialog[open]").count();
const underWorker = async page => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  assert.ok(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)), "page is served by the worker");
};

const cases = {
  async "新使用者只看使用聲明，之後能收到更新並看到一次公告"(page, site) {
    await page.goto(site.url);
    await page.click("dialog.usage-notice[open] button");
    assert.equal(await page.locator("dialog.release-notes").count(), 0);
    assert.ok(await read(page, seenKey));
    await underWorker(page);
    assert.equal(await page.locator(".update-banner").count(), 0, "no banner without a new version");

    site.publish("2099.01.01", "第一則測試公告");
    await foreground(page);
    await page.click("[data-update-later]");
    assert.equal(await page.locator(".update-banner").count(), 0);
    await foreground(page);
    await page.click("[data-update-now]");
    const notes = page.locator("dialog.release-notes[open]");
    await notes.waitFor();
    assert.match(await notes.textContent(), /第一則測試公告/);
    assert.equal(await notes.locator(".release-entry").count(), 1, "only the releases since the last visit");
    await notes.locator("button").click();
    assert.equal(await read(page, seenKey), "2099.01.01");
    await page.reload();
    assert.equal(await openDialogs(page), 0, "notes show once");
  },

  async "舊使用者第一次開新版會看到公告"(page, site) {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.addInitScript(key => localStorage.setItem(key, "read"), noticeKey);
    await page.goto(site.url);
    const notes = page.locator("dialog.release-notes[open]");
    await notes.waitFor();
    const total = await page.evaluate(async () => (await import("/release.js")).releases.length);
    assert.equal(await notes.locator(".release-entry").count(), total, "every release is new to them");
    assert.equal(await notes.locator(".release-entry[open]").count(), 1);
    assert.equal(await notes.evaluate(dialog => dialog.scrollTop), 0, "opens at the newest release");
    await notes.locator("button").click();
    await page.reload();
    assert.equal(await openDialogs(page), 0);
  },

  async "設定頁可換主題、檢查更新"(page, site) {
    await page.goto(site.url + "settings.html");
    await page.selectOption("#site-theme", "traditional");
    await underWorker(page);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "traditional");
    assert.ok(await page.textContent("[data-app-version]"));
    await page.click("[data-check-update]");
    await page.getByText("目前已是最新版本").waitFor();
    site.publish("2099.01.02", "第二則測試公告");
    await page.click("[data-check-update]");
    await page.locator(".update-banner").waitFor();
  },

  async "排過盤後離線仍可開啟並排盤"(page, site) {
    await page.addInitScript(keys => keys.forEach(([key, value]) => localStorage.setItem(key, value)), [[noticeKey, "read"], [seenKey, "2099.12.31"]]);
    await page.goto(site.url);
    if (await openDialogs(page)) await page.click("dialog.release-notes button");
    await underWorker(page);
    const cast = async question => {
      if (await openDialogs(page)) await page.click("dialog.release-notes button");
      await page.click('[data-kind="qimen"]');
      await page.fill("#question", question);
      await page.click("#submit");
      await page.getByText("本次盤局").waitFor({ timeout: 45000 });
      assert.equal(await page.locator(".qgrid .tile").count(), 9);
      await page.click("#qimen-patterns summary");
      assert.equal(await page.locator("#qimen-patterns .detailrow b").first().textContent(), "整盤");
      assert.equal(await page.textContent("#error"), "");
    };
    await cast("連線時起局");
    await page.context().setOffline(true);
    await page.reload();
    await cast("離線時起局");
  },

  async "舊版存下的手記仍可開啟"(page, site) {
    const notes = JSON.parse(fs.readFileSync(path.join(__dirname, "legacy-notes.json"), "utf8"));
    await page.addInitScript(([key, saved]) => {
      localStorage.setItem(key, "read");
      for (const note of saved) localStorage.setItem("xuanguan.note.v1." + note.id, JSON.stringify(note));
    }, [noticeKey, notes]);
    await page.goto(site.url);
    await page.click("dialog.release-notes[open] button");
    await page.click('[data-page="journal"]');
    assert.equal(await page.locator(".journalitem").count(), notes.length);
    for (const note of notes) {
      await page.locator(".journalitem", { hasText: note.question }).locator("[data-note]").click();
      const dialog = page.locator("#dialog[open]");
      assert.match(await dialog.locator("h2").textContent(), new RegExp(note.question));
      assert.ok(await dialog.locator(".metric").count() > 0, note.question);
      assert.doesNotMatch(await dialog.locator(".metrics").textContent(), /undefined|NaN/);
      await page.keyboard.press("Escape");
    }
  },

  async "主機會轉址網頁時，設定與卡片庫仍可開啟"(page, site) {
    await page.addInitScript(keys => keys.forEach(([key, value]) => localStorage.setItem(key, value)), [[noticeKey, "read"], [seenKey, "2099.12.31"]]);
    await page.goto(site.url);
    await underWorker(page);
    for (const offline of [false, true]) {
      await page.context().setOffline(offline);
      for (const [file, title] of [["settings.html", /設定/], ["hexagram-library.html", /卡片庫/]]) {
        await page.goto(site.url);
        if (await openDialogs(page)) await page.click("dialog[open] button");
        await page.locator(`a[href="${file}"]:visible`).first().click();
        await page.waitForURL(/settings|hexagram-library/);
        assert.match(await page.title(), title, `${file} offline=${offline}`);
      }
      await page.goto(site.url + "index.html");
      assert.match(await page.title(), /搖個籤/);
    }
  }
};
const siteOptions = { "主機會轉址網頁時，設定與卡片庫仍可開啟": { cleanUrls: true } };

async function main() {
  assert.ok(fs.existsSync(path.join(root, "dist/runtime/engine.zip")), "run python scripts/build.py first");
  const browser = await chromium.launch();
  const results = await Promise.all(Object.entries(cases).map(async ([name, run]) => {
    const site = await openSite(siteOptions[name]);
    const context = await browser.newContext(phone);
    context.setDefaultTimeout(20000);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    try {
      await run(page, site);
      assert.deepEqual(errors, [], "page errors");
      console.log("ok " + name);
      return true;
    } catch (error) {
      console.error(`FAIL ${name}\n${error.stack}`);
      return false;
    } finally {
      await context.close();
      site.close();
    }
  }));
  await browser.close();
  if (results.includes(false)) process.exit(1);
  console.log(`${results.length} browser flows passed.`);
}

main().catch(error => { console.error(error); process.exit(1); });
