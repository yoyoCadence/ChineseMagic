// 在真的瀏覽器裡走一遍單元測試碰不到的流程：更新提示、更新公告、離線排盤、設定頁與舊手記。
// 先安裝 playwright 與 chromium。設 BROWSER=webkit 會改用 WebKit（iPhone Safari 的核心）。
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const playwright = require("playwright");

const root = path.resolve(__dirname, "..");
const types = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json",
  webmanifest: "application/manifest+json", webp: "image/webp", png: "image/png" };
const seenKey = "xuanguan.release-seen.v1";
const noticeKey = "xuanguan.usage-notice.v1";
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

// 每個案例各用一份網站複本，發布新版時互不影響，也不碰專案檔案。
// 預設照正式站（Cloudflare）的行為：settings.html 轉址到 settings，每次使用前以 ETag 確認有沒有新版。
// plainHost 是不轉址、不帶快取標頭的一般伺服器。見 docs/deployment.md。
async function openSite({ plainHost = false } = {}) {
  const cleanUrls = !plainHost;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "yaogeqian-"));
  const dist = path.join(dir, "dist");
  fs.cpSync(path.join(root, "dist"), dist, { recursive: true });
  fs.cpSync(path.join(root, "scripts"), path.join(dir, "scripts"), { recursive: true });
  const requests = [];
  const delivered = [];   // 真的送出內容的檔案，不含 304
  const broken = new Set();
  let down = false;
  const server = http.createServer((request, response) => {
    let name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    if (down) { request.socket.destroy(); return; }
    requests.push(name);
    if (broken.has(name)) { response.writeHead(503).end(); return; }
    if (cleanUrls && name.endsWith(".html")) {
      response.writeHead(307, { Location: name.replace(/(index)?\.html$/, "") }).end();
      return;
    }
    name = name.replace(/\/$/, "/index.html");
    if (cleanUrls && !path.extname(name)) name += ".html";
    const file = path.join(dist, name);
    if (!file.startsWith(dist) || !fs.existsSync(file)) { response.writeHead(404).end(); return; }
    const headers = { "Content-Type": types[path.extname(file).slice(1)] ?? "application/octet-stream" };
    if (!plainHost) {
      headers["Cache-Control"] = "public, max-age=0, must-revalidate";
      headers.ETag = `"${createHash("sha256").update(fs.readFileSync(file)).digest("hex")}"`;
      if (request.headers["if-none-match"] === headers.ETag) { response.writeHead(304, headers).end(); return; }
    }
    delivered.push(path.relative(dist, file));
    response.writeHead(200, headers);
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    broken,
    count: name => requests.filter(item => item === name).length,
    delivered,
    // 讓伺服器斷線來代表離線。Playwright 的斷網模擬在 WebKit 上會出錯。
    offline(value) { down = value; if (down) server.closeAllConnections(); },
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

// 卦卡關閉後，瀏覽器稍晚才送出 close 事件，結果接著才畫出來。要等到結果取得焦點才能往下讀。
const finishReveal = async page => {
  await page.click("#skip-reveal");
  await page.locator("#cast-result-title:focus").waitFor();
};

const quiet = page => page.addInitScript(keys => keys.forEach(([key, value]) => localStorage.setItem(key, value)), [[noticeKey, "read"], [seenKey, "2099.12.31"]]);
const dismiss = async page => { if (await openDialogs(page)) await page.click("dialog[open] button"); };
const castQimen = async (page, question) => {
  await page.fill("#question", question);
  await page.click("#submit");
  await page.getByText("本次盤局").waitFor();
};

const cases = {
  async "四套排盤都排得出來，用到才載入核心"(page, site) {
    const core = "/engine/lunar.js";
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    // service worker 會在背景預存全部檔案，所以看頁面自己載入了什麼。
    const loaded = () => page.evaluate(name => performance.getEntriesByType("resource").some(entry => entry.name.endsWith(name)), core);
    assert.equal(await loaded(), false, "易經三錢用不到排盤核心");
    for (const id of ["#question", "#cast-topic", "#instant-cast"]) assert.ok(await page.locator(id).isVisible(), id + " 不用展開就看得到");
    await page.fill("#question", "我什麼時候會升官？");
    assert.match(await page.textContent("#question-purpose"), /不會給日期/, "打字時就提醒怎麼改問");
    await page.click('[data-kind="qimen"]');
    await page.click('[data-kind="iching"]');
    assert.match(await page.textContent("#question-purpose"), /不會給日期/, "換過去再回來，提示和問題一致");
    await page.fill("#question", "");
    assert.match(await page.textContent("#question-purpose"), /一次問一件事/);
    for (const [kind, tiles] of [["qimen", 9], ["ziwei", 12], ["bazi", 4]]) {
      await page.click(`[data-kind="${kind}"]`);
      assert.equal(await page.inputValue("#question"), "", "提問可以留空");
      if (kind !== "qimen") {
        await page.fill("#date", "1990-05-15");
        await page.fill("#time", "10:00");
        await page.selectOption("#gender", "女");
        await page.fill("#year", "2026");
      }
      await page.click("#submit");
      await page.getByText("本次盤局").waitFor();
      assert.equal(await page.locator("#chartgrid .tile").count(), tiles, kind);
      assert.equal(await page.textContent("#error"), "");
      assert.doesNotMatch(await page.textContent("#result"), /undefined|NaN/);
      if (kind !== "qimen") assert.match(await page.textContent("#result .answer-card"), /2026 年[\s\S]*這十年[\s\S]*可以先做/, "先回答再列盤");
      if (kind === "ziwei") {
        const decade = (await page.textContent("#result .answer-card")).match(/虛歲 (\d+) 到 (\d+) 的大限/);
        assert.ok(decade && decade[1] <= 37 && decade[2] >= 37, "要對照的是查詢那一年走到的大限");
      }
    }
    assert.equal(await loaded(), true);
    await page.click('[data-kind="iching"]');
    await page.evaluate(() => { document.querySelector("#cast-settings").open = true; });
    await page.selectOption("#castmethod", "meihua-time");
    await page.click("#meihua-now");
    await page.click("#submit");
    await page.locator("#skip-reveal:visible").waitFor();
    await finishReveal(page);
    await page.locator("#result .cast-answer, #result .topic-focus").first().waitFor();
    assert.equal(await page.textContent("#error"), "");
    assert.match(await page.textContent("#result"), /月令　[子丑寅卯辰巳午未申酉戌亥]月（依節氣）[木火土金水]旺/);
  },

  async "重新整理後結果與生辰還在，關掉分頁就清除"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.fill("#question", "要不要接新專案？");
    await page.selectOption("#cast-topic", "project");
    await page.click("#instant-cast");
    await finishReveal(page);
    const cast = await page.textContent("#cast-result-title");
    await page.click("#writenote");
    await page.goto(site.url + "settings");
    await page.goto(site.url);
    await dismiss(page);
    assert.equal(await page.textContent("#cast-result-title"), cast);
    assert.match(await page.textContent("#result"), /要不要接新專案？[\s\S]*工作／專案結果/);
    assert.equal(await page.textContent("#writenote"), "已儲存到手記", "不會重複存");
    await page.click("#new-cast");
    await page.reload();
    await dismiss(page);
    assert.equal(await page.locator("#cast-result-title").count(), 0, "再起一卦後不會跑回上一卦");
    assert.equal(await page.inputValue("#question"), "");

    // 手動揲蓍記到一半也留著。
    await page.click("#cast-settings > summary");
    for (const left of ["20", "18"]) { await page.fill("#yarrow-left", left); await page.click("#submit"); }
    const progress = await page.textContent("#yarrow-progress");
    await page.reload();
    await dismiss(page);
    assert.equal(await page.textContent("#yarrow-progress"), progress);

    await page.click('[data-kind="ziwei"]');
    await page.fill("#date", "1990-05-15");
    await page.fill("#time", "10:00");
    await page.selectOption("#gender", "女");
    await page.click("#submit");
    await page.getByText("本次盤局").waitFor();
    await page.click('[data-kind="bazi"]');
    assert.deepEqual([await page.inputValue("#date"), await page.inputValue("#time"), await page.inputValue("#gender")], ["1990-05-15", "10:00", "女"]);
    assert.equal(await page.inputValue("#latezi"), "same_day", "兩套各自的換日口徑不互相影響");
    await page.fill("#date", "1991-06-16");
    await page.reload();
    await dismiss(page);
    assert.equal(await page.inputValue("#date"), "1991-06-16");
    await page.click('[data-kind="ziwei"]');
    assert.equal(await page.inputValue("#date"), "1991-06-16");
    assert.match(await page.textContent("#result"), /1990-05-15/, "已排的盤不變");

    const other = await page.context().newPage();
    await quiet(other);
    await other.goto(site.url);
    await dismiss(other);
    await other.click('[data-kind="ziwei"]');
    assert.equal(await other.inputValue("#date"), "", "生辰不留在裝置上");
    await other.close();
  },

  async "手機不用捲動就按得到送出，字和按鈕夠大"(page, site) {
    await page.setViewportSize({ width: 430, height: 739 });
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    const check = name => page.evaluate(label => {
      const seen = element => element.offsetParent && element.getClientRects().length;
      const texts = [...document.querySelectorAll("main *")].filter(element => seen(element) && !["OPTION", "SUP"].includes(element.tagName)
        && [...element.childNodes].some(node => node.nodeType === 3 && node.textContent.trim()));
      const small = texts.filter(element => parseFloat(getComputedStyle(element).fontSize) < 12).map(element => element.textContent.trim().slice(0, 20));
      const flat = [...document.querySelectorAll("button, summary, select, nav a")].filter(element => seen(element) && element.getBoundingClientRect().height < 44)
        .map(element => element.textContent.trim().slice(0, 20));
      return { label, small, flat, wide: document.documentElement.scrollWidth > innerWidth };
    }, name).then(result => assert.deepEqual(result, { label: name, small: [], flat: [], wide: false }));
    const above = async id => {
      const [button, nav] = [await page.locator(id).boundingBox(), await page.locator(".bar nav").boundingBox()];
      const rows = await page.locator("#form :is(input, select, textarea, button, label, summary)").evaluateAll(list => list
        .filter(element => element.offsetParent).map(element => `${element.id || element.htmlFor || element.tagName} ${Math.round(element.getBoundingClientRect().top)}+${element.offsetHeight}`));
      assert.ok(button.y + button.height <= nav.y, `${id} 被擋住或在畫面外：底部 ${button.y + button.height}，選單 ${nav.y}\n${rows.join("\n")}`);
    };
    await above("#instant-cast");
    await check("易經");
    for (const kind of ["qimen", "ziwei", "bazi"]) {
      await page.click(`[data-kind="${kind}"]`);
      await above("#submit");
      await check(kind);
    }
    await page.click('[data-page="journal"]');
    await check("手記");
  },

  async "易經結果可以做成圖片，提問預設不放"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.fill("#question", "要不要換工作？");
    await page.selectOption("#cast-topic", "health");
    await page.click("#instant-cast");
    await finishReveal(page);
    const ready = () => page.waitForFunction(() => !document.querySelector("#share-send").disabled);
    await page.click("#share-cast");
    await ready();
    const image = () => page.evaluate(() => { const x = document.querySelector("#share-preview"); return { src: x.src, alt: x.alt, width: x.naturalWidth, height: x.naturalHeight }; });
    const plain = await image();
    assert.equal(plain.width, 1080, "預覽真的畫得出來");
    assert.ok(plain.height >= 1080);
    assert.doesNotMatch(plain.alt, /換工作|健康/);
    assert.equal(await page.isChecked("#share-question"), false);
    await page.check("#share-question");
    await ready();
    assert.notEqual((await image()).src, plain.src, "勾了才放提問");

    // 不能分享檔案的瀏覽器改用下載。
    await page.evaluate(() => { navigator.canShare = () => false; });
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#share-send")]);
    assert.match(download.suggestedFilename(), /^搖個籤-.+卦\.png$/);
    await page.evaluate(() => {
      navigator.canShare = data => data.files?.length === 1;
      navigator.share = async data => { window.shared = Object.keys(data).join() + " " + data.files[0].type + " " + (data.files[0].size > 20000); };
    });
    await page.click("#share-send");
    assert.equal(await page.evaluate(() => window.shared), "files image/png true");
    await page.click("#closedialog");

    // 插畫載不到時，仍做得出圖。
    await page.route("**/hexagram-art/*.webp*", route => route.abort());
    await page.click("#share-cast");
    await ready();
    assert.equal((await image()).width, 1080);
  },

  async "奇門直接回答，存進手記後也看得到"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-kind="qimen"]');
    await page.selectOption("#theme", "求財收款");
    await page.click("#fillquestion");
    await page.fill("#date", "2023-10-24");
    await page.fill("#time", "21:22");
    await page.click("#submit");
    const answer = page.locator("#result .answer-card", { hasText: "你問的是" });
    await answer.waitFor();
    assert.match(await answer.textContent(), /這筆尾款，現在去談收得回來嗎？[\s\S]*會打折[\s\S]*這個時辰[\s\S]*可以公開推進[\s\S]*可以先做/);
    await page.reload();
    await dismiss(page);
    assert.match(await page.textContent("#result .answer-card"), /會打折/, "重新整理後還在");
    await page.click("#writenote");
    await page.fill("#hyp", "對方會先付一半");
    await page.check("#add-calendar");
    const [reminder] = await Promise.all([page.waitForEvent("download"), page.click("#noteform button")]);
    assert.doesNotMatch(fs.readFileSync(await reminder.path(), "utf8"), /款|付/, "行事曆不寫提問與判斷");
    await page.click('[data-page="journal"]');
    const item = page.locator(".journalitem");
    assert.match(await item.textContent(), /求財收款 會打折/);
    await item.getByRole("button", { name: "開啟手記" }).click();
    assert.match(await page.textContent("#dialog[open]"), /可以先做：先想好最低能接受的數字/);
    await page.fill("#note-review", "2027-03-05");
    const [moved] = await Promise.all([page.waitForEvent("download"), page.click("#note-calendar")]);
    assert.match(fs.readFileSync(await moved.path(), "utf8"), /DATE:20270305/);
    await page.click("#dialog .close, #dialog [data-close], #dialog button:has-text('關閉')");
    assert.match(await item.textContent(), /2027-03-05 回來對照/, "首頁的提醒跟著改成同一天");
  },

  async "用命盤問眼前的決定時，可以帶著問題去易經或奇門"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.click("#instant-cast");
    await finishReveal(page);
    await page.click('[data-kind="bazi"]');
    await page.fill("#date", "1990-05-15");
    await page.fill("#time", "10:00");
    await page.selectOption("#gender", "女");
    await page.fill("#question", "今年哪件事最值得回顧？");
    await page.click("#submit");
    await page.getByText("本次盤局").waitFor();
    assert.equal(await page.locator("#ask-iching").count(), 0, "回顧類的問題不打擾");
    await page.selectOption("#theme", "工作事業");
    await page.fill("#question", "要不要換工作？");
    await page.click("#submit");
    await page.click("#ask-qimen");
    assert.deepEqual([await page.inputValue("#question"), await page.inputValue("#theme")], ["要不要換工作？", "升遷職位"]);
    await page.click('[data-kind="bazi"]');
    await page.click("#ask-iching");
    assert.equal(await page.inputValue("#question"), "要不要換工作？");
    assert.equal(await page.inputValue("#cast-topic"), "project");
    await page.click("#instant-cast");
    await finishReveal(page);
    assert.match(await page.textContent("#result"), /占問[\s\S]*要不要換工作？/);
  },

  async "不知道選哪套時，點一題就帶著問題過去"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-page="index"]');
    const total = await page.locator("[data-ask]").count();
    assert.ok(total >= 8);
    for (let i = 0; i < total; i++) {
      await page.click('[data-page="index"]');
      const button = page.locator("[data-ask]").nth(i);
      const [kind, topic, question] = await button.evaluate(node => [node.dataset.ask, node.dataset.topic, node.textContent]);
      await button.click();
      assert.equal(await page.getAttribute(`[data-kind="${kind}"]`, "aria-pressed"), "true", question);
      assert.equal(await page.inputValue("#question"), question);
      assert.equal(await page.inputValue(kind === "iching" ? "#cast-topic" : "#theme"), topic, question);
    }
    await page.click('[data-page="index"]');
    await page.click('[data-use="qimen"]');
    assert.equal(await page.getAttribute('[data-kind="qimen"]', "aria-pressed"), "true");
  },

  async "同一件事再起卦會先提醒"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    const cast = async question => { await page.fill("#question", question); await page.click("#instant-cast"); };
    const reveal = async () => { await finishReveal(page); return page.textContent("#cast-result-title"); };
    await page.selectOption("#cast-topic", "project");
    await cast("要不要換工作？");
    const first = await reveal();
    await page.click("#new-cast");
    await cast("我要不要換工作");
    assert.match(await page.textContent("#dialog[open]"), new RegExp(`已經問過了[\\s\\S]*「要不要換工作？」，得到${first}卦`));
    await page.click("#repeat-back");
    assert.equal(await page.textContent("#cast-result-title"), first);
    assert.equal(await page.inputValue("#question"), "要不要換工作？");
    assert.equal(await page.inputValue("#result-topic"), "project");
    await page.click("#writenote");
    await page.click("#new-cast");
    await cast("這週要跟誰先談？");
    await reveal();
    assert.equal(await page.locator("#dialog[open]").count(), 0, "不同的事不提醒");

    // 換一個分頁，仍認得手記裡還沒寫結果的同一件事。
    const other = await page.context().newPage();
    await quiet(other);
    await other.goto(site.url);
    await dismiss(other);
    await other.fill("#question", "要不要換工作");
    await other.click("#instant-cast");
    await other.click("#repeat-back");
    assert.equal(await other.textContent("#cast-result-title"), first);
    assert.equal(await other.textContent("#writenote"), "已儲存到手記");
    await other.click("#new-cast");
    await other.fill("#question", "要不要換工作");
    await other.click("#instant-cast");
    await other.click("#repeat-anyway");
    await finishReveal(other);
    assert.equal(await other.textContent("#writenote"), "儲存到我的手記", "情況變了可以再問，算新的一卦");
    await other.close();
  },

  async "手記認得出是哪一卦，到期會在首頁提醒"(page, site) {
    await quiet(page);
    await page.clock.install({ time: new Date("2026-12-22T01:00:00Z") });
    const open = async () => { await page.goto(site.url); await page.clock.runFor(1000); await dismiss(page); };
    await open();
    await page.selectOption("#cast-topic", "project");
    await page.click("#instant-cast");
    await finishReveal(page);
    await page.clock.runFor(1000);
    const name = await page.textContent("#cast-result-title");
    assert.equal(await page.locator("#after-save").count(), 0);
    await page.click("#writenote");
    assert.equal(await page.inputValue("#cast-review"), "30");
    await page.selectOption("#cast-review", "7");
    assert.match(await page.textContent("#after-save"), /預計 2026-12-29/);
    const calendarOf = async button => {
      const [download] = await Promise.all([page.waitForEvent("download"), page.click(button)]);
      return fs.readFileSync(await download.path(), "utf8");
    };
    assert.match(await calendarOf("#cast-calendar"), /DTSTART;VALUE=DATE:20261229\r\n/);
    await page.click("#write-judgement");
    await page.fill("#note-hypothesis", "先接一半的工作量");
    await page.click("#savenote");
    assert.equal(await page.textContent("#write-judgement"), "修改我的判斷");
    await page.click('[data-page="journal"]');
    const item = page.locator(".journalitem");
    assert.match(await item.textContent(), new RegExp(`2026-12-29 回來對照[\\s\\S]*${name}卦[\\s\\S]*本卦 \\d+ ${name}[\\s\\S]*工作／專案[\\s\\S]*先接一半`));

    await open();
    assert.equal(await page.locator("#review-due").isVisible(), false, "還沒到期不提醒");
    await page.clock.setSystemTime(new Date("2026-12-29T01:00:00Z"));
    await open();
    assert.match(await page.textContent("#review-due"), new RegExp(`${name}卦[\\s\\S]*該回來對照了`));
    assert.match(await page.textContent('[data-page="journal"]'), /1/);
    await page.click("#review-later");
    assert.equal(await page.locator("#review-due").isVisible(), false);
    await page.clock.setSystemTime(new Date("2027-01-06T01:00:00Z"));
    await open();
    await page.click("#review-open");
    assert.equal(await page.inputValue("#note-hypothesis"), "先接一半的工作量");
    await page.fill("#outcome", "接了一半，準時交付");
    await page.selectOption("#note-match", "same");
    await page.click("#savenote");
    assert.match(await page.textContent("#judgement"), /比對過 1 則/);
    assert.match(await item.textContent(), /已回顧/);
    assert.equal(await page.locator(".nav-count").count(), 0);
  },

  async "奇門沒改過時間就用送出的那一刻"(page, site) {
    await quiet(page);
    await page.clock.install({ time: new Date("2026-12-22T01:00:00Z") });
    await page.goto(site.url);
    await page.clock.runFor(1000);
    if (await openDialogs(page)) await page.click("dialog[open] button");
    await page.click('[data-kind="qimen"]');
    assert.equal(await page.inputValue("#time"), "09:00");
    await page.clock.setSystemTime(new Date("2026-12-22T07:30:00Z"));
    await castQimen(page, "放了一陣子才問");
    // 甲申時伏吟，要告訴使用者換到什麼時候。
    assert.match(await page.textContent("#result .answer-card"), /先準備，換個時間再動手/);
    await page.locator("#next-hours li").first().waitFor();
    assert.match(await page.textContent("#next-hours"), /今天 21:00 到 23:00[\s\S]*明天 15:00 到 17:00[\s\S]*以臺北時間/);
    assert.match(await page.textContent("#result .chartintro"), /2026-12-22 15:30/);
    await page.selectOption("#zone", "America/New_York");
    assert.deepEqual([await page.inputValue("#date"), await page.inputValue("#time")], ["2026-12-22", "02:30"], "換時區仍是同一刻");
    await page.fill("#time", "05:00");
    await page.clock.setSystemTime(new Date("2026-12-22T09:00:00Z"));
    await page.click("#submit");
    await page.getByText(/2026-12-22 05:00/).waitFor();
    assert.equal(await page.inputValue("#time"), "05:00", "自己填的時間不會被改掉");
  },

  async "輸入不存在的農曆日期會說明原因"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-kind="bazi"]');
    await page.click("details.advanced summary");
    await page.selectOption("#calendar", "lunar");
    await page.fill("#lunarinput", "2023-01-30");
    await page.fill("#time", "10:00");
    await page.selectOption("#gender", "男");
    await page.click("#submit");
    await page.locator("#error", { hasText: "農曆 2023 年 1 月只有 29 天" }).waitFor();
    await page.fill("#lunarinput", "2023-01-29");
    await page.click("#submit");
    await page.getByText("本次盤局").waitFor();
    assert.equal(await page.textContent("#error"), "", "改正後可以直接再排");
  },

  async "排盤核心載不到時說明原因，重新整理後恢復"(page, site) {
    await page.context().route("**/sw.js", route => route.abort());
    await quiet(page);
    site.broken.add("/engine/qimen.js");
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-kind="qimen"]');
    await page.waitForTimeout(300);
    assert.equal(await page.textContent("#error"), "", "還沒按排盤，不必報錯");
    await page.fill("#question", "載不到");
    await page.click("#submit");
    await page.locator("#error", { hasText: "排盤程式沒有載入" }).waitFor();
    assert.equal(await page.locator("#submit").isEnabled(), true);
    site.broken.clear();
    await page.reload();
    await dismiss(page);
    await page.click('[data-kind="qimen"]');
    await castQimen(page, "恢復連線");
  },

  async "更新後清掉舊版留下的快取"(page, site) {
    await quiet(page);
    await page.goto(site.url);
    await underWorker(page);
    await dismiss(page);
    await page.evaluate(async () => {
      for (const name of ["yaogeqian-pyodide-314.0.8", "yaogeqian-2026.12.22.11+1b813028c4"]) await (await caches.open(name)).put("/runtime/x", new Response("舊"));
    });
    await page.click('[data-kind="qimen"]');
    await castQimen(page, "更新前剛排的盤");
    site.publish("2099.01.01", "更新測試");
    await foreground(page);
    await page.click("[data-update-now]");
    await page.waitForFunction(async () => { const keys = await caches.keys(); return keys.length === 1 && keys[0].includes("2099.01.01"); });
    await page.waitForLoadState();
    await page.locator("#result", { hasText: "本次盤局" }).waitFor();
    assert.equal(await page.inputValue("#question"), "更新前剛排的盤", "更新後結果還在");
  },

  async "新使用者只看使用聲明，之後能收到更新並看到一次公告"(page, site) {
    await page.goto(site.url);
    await page.click("dialog.usage-notice[open] button");
    assert.equal(await page.locator("dialog.release-notes").count(), 0);
    assert.ok(await read(page, seenKey));
    await underWorker(page);
    assert.equal(await page.locator(".update-banner").count(), 0, "no banner without a new version");

    site.publish("2099.01.01", "第一則測試公告");
    site.delivered.length = 0;
    await foreground(page);
    await page.click("[data-update-later]");
    assert.deepEqual([...new Set(site.delivered)].sort(), ["release.js", "sw.js"], "只下載改過的檔案");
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
    assert.equal(await page.evaluate(() => document.activeElement.id), "release-notes-title", "從標題開始讀，不框住第一則");
    await notes.locator("button").click();
    await page.reload();
    assert.equal(await openDialogs(page), 0);
  },

  async "設定頁可換主題、檢查更新"(page, site) {
    await page.goto(site.url + "settings.html");
    await page.selectOption("#site-theme", "traditional");
    await underWorker(page);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "traditional");
    await page.selectOption("#site-theme", "night");
    for (const name of ["hexagram-library.html", "settings.html"]) {
      await page.goto(site.url + name);
      const [theme, background] = await page.evaluate(() => [document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor]);
      assert.equal(theme, "night", "換頁後還是夜間");
      assert.ok(background.match(/\d+/g).slice(0, 3).every(value => value < 60), background);
    }
    assert.ok(await page.textContent("[data-app-version]"));
    await page.click("[data-check-update]");
    await page.getByText("目前已是最新版本").waitFor();
    site.publish("2099.01.02", "第二則測試公告");
    await page.click("[data-check-update]");
    await page.locator(".update-banner").waitFor();
  },

  async "沒排過盤也能離線開啟並排盤"(page, site) {
    await page.addInitScript(keys => keys.forEach(([key, value]) => localStorage.setItem(key, value)), [[noticeKey, "read"], [seenKey, "2099.12.31"]]);
    await page.goto(site.url);
    if (await openDialogs(page)) await page.click("dialog.release-notes button");
    await underWorker(page);
    const cast = async question => {
      if (await openDialogs(page)) await page.click("dialog.release-notes button");
      await page.click('[data-kind="qimen"]');
      await page.fill("#question", question);
      await page.click("#submit");
      await page.getByText("本次盤局").waitFor();
      assert.equal(await page.locator(".qgrid .tile").count(), 9);
      await page.click("#qimen-patterns summary");
      assert.equal(await page.locator("#qimen-patterns .detailrow b").first().textContent(), "整盤");
      assert.equal(await page.textContent("#error"), "");
    };
    site.offline(true);
    await page.reload();
    await cast("離線時起局");
  },

  async "手記可以匯出，再匯入另一個瀏覽器"(page, site) {
    const notes = JSON.parse(fs.readFileSync(path.join(__dirname, "legacy-notes.json"), "utf8"));
    notes[0].question = '<img src=x onerror="window.injected=1">';
    await quiet(page);
    await page.goto(site.url);
    await dismiss(page);
    await page.evaluate(saved => { for (const note of saved) localStorage.setItem("xuanguan.note.v1." + note.id, JSON.stringify(note)); }, notes);
    await page.click('[data-page="journal"]');
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#exportall")]);
    const backup = await download.path();

    const other = await page.context().browser().newContext(phone);
    try {
      const target = await other.newPage();
      await target.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: false }));
      await quiet(target);
      await target.goto(site.url);
      await dismiss(target);
      await target.click('[data-page="journal"]');
      assert.match(await target.textContent("#journal .note"), /Safari 可能清除 7 天/);
      const pick = async (file, expected) => {
        const [chooser] = await Promise.all([target.waitForEvent("filechooser"), target.click("#importall")]);
        await chooser.setFiles(file);
        await target.locator("#dialog[open]", { hasText: expected }).waitFor({ timeout: 5000 });
        await target.click("#closedialog");
      };
      await pick({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("不是備份") }, "這不是手記備份檔");
      assert.equal(await target.locator(".journalitem").count(), 0);
      await pick(backup, `新增 ${notes.length} 則`);
      assert.equal(await target.locator(".journalitem").count(), notes.length);
      await pick(backup, `${notes.length} 則原本就有`);
      assert.equal(await target.locator(".journalitem").count(), notes.length, "重複匯入不會變多");
      for (let index = 0; index < notes.length; index += 1) {
        await target.locator("[data-note]").nth(index).click();
        assert.ok(await target.locator("#dialog[open] .metric").count() > 0);
        await target.click("#closedialog");
      }
      const saved = await target.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith("xuanguan.note.v1.")).map(key => JSON.parse(localStorage.getItem(key))));
      const byId = list => [...list].sort((a, b) => a.id.localeCompare(b.id));
      assert.deepEqual(byId(saved), byId(notes), "內容完整搬過去");
      assert.equal(await target.evaluate(() => window.injected), undefined, "檔案內的文字只當文字");
    } finally { await other.close(); }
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

  async "手記多了可以查找，也能只看判斷相反的"(page, site) {
    await quiet(page);
    const [first] = JSON.parse(fs.readFileSync(path.join(__dirname, "legacy-notes.json"), "utf8"));
    const names = ["搬家", "換工作", "出國", "進修", "買車", "合作"];
    await page.addInitScript(notes => notes.forEach(note => localStorage.getItem("xuanguan.note.v1." + note.id) ?? localStorage.setItem("xuanguan.note.v1." + note.id, JSON.stringify(note))),
      names.map((name, i) => ({ ...first, id: "find" + i, question: `要不要${name}？`, hypothesis: "先試試", outcome: "", ...(i === 1 ? { match: "opposite" } : {}) })));
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-page="journal"]');
    const shown = () => page.locator(".journalitem:visible h3").allTextContents();
    assert.equal((await shown()).length, 6);
    await page.fill("#note-search", "搬家");
    assert.deepEqual(await shown(), ["要不要搬家？"]);
    assert.match(await page.textContent("#note-count"), /找到 1 則，共 6 則/);
    await page.fill("#note-search", "沒有這件事");
    assert.match(await page.textContent("#note-count"), /沒有符合/);
    await page.fill("#note-search", "");
    await page.selectOption("#note-filter", "opposite");
    assert.deepEqual(await shown(), ["要不要換工作？"]);
    await page.locator(".journalitem:visible").getByRole("button", { name: "開啟手記" }).click();
    assert.match(await page.textContent("#dialog h2"), /換工作/, "篩選後打開的是同一則");
    await page.selectOption("#note-match", "same");
    await page.click("#savenote");
    assert.equal(await page.inputValue("#note-filter"), "opposite", "存檔後條件還在");
    assert.deepEqual(await shown(), []);
  },

  async "一則手記壞掉不影響其他手記，也還能匯出"(page, site) {
    const notes = JSON.parse(fs.readFileSync(path.join(__dirname, "legacy-notes.json"), "utf8"));
    const broken = '{"id":"broken","kin';
    await quiet(page);
    await page.addInitScript(([saved, text]) => {
      for (const note of saved) localStorage.setItem("xuanguan.note.v1." + note.id, JSON.stringify(note));
      localStorage.setItem("xuanguan.note.v1.broken", text);
    }, [notes, broken]);
    await page.goto(site.url);
    await dismiss(page);
    await page.click('[data-page="journal"]');
    assert.equal(await page.locator(".journalitem").count(), notes.length);
    assert.match(await page.locator("#journal").innerText(), /有 1 則手記的資料不完整，無法顯示/);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#exportall")]);
    assert.equal(JSON.parse(fs.readFileSync(await download.path(), "utf8")).length, notes.length);
    assert.equal(await page.evaluate(() => localStorage.getItem("xuanguan.note.v1.broken")), broken, "壞掉的資料留在原處");
  },

  async "主機會轉址網頁時，設定與卡片庫仍可開啟"(page, site) {
    await page.addInitScript(keys => keys.forEach(([key, value]) => localStorage.setItem(key, value)), [[noticeKey, "read"], [seenKey, "2099.12.31"]]);
    await page.goto(site.url);
    await underWorker(page);
    for (const offline of [false, true]) {
      site.offline(offline);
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
const siteOptions = { "設定頁可換主題、檢查更新": { plainHost: true } };

async function main() {
  // 沒設語系的機器會把中文下載檔名變成 download。
  const browser = await playwright[process.env.BROWSER || "chromium"].launch({ env: { ...process.env, LC_ALL: "C.UTF-8" } });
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
