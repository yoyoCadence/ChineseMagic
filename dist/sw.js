/* 搖個籤 service worker：每個版本一個快取，使用者按「更新」才切換到新版。 */
// release:start（由 scripts/stamp-release.mjs 產生，請勿手改）
const VERSION = "2026.12.22.15+c423224a8d";
const PRECACHE = {
  "./": "63a1ba3cb8ab9fd6",
  "answer-card.js": "ad7dc92ea9c2139c",
  "app.js": "c4aca4b9eca53480",
  "birth-answers.js": "7e96d4093913a936",
  "calendar-file.js": "a0d4dd9e882a99e7",
  "chart-terms.js": "f991e1d75e685b3e",
  "charts.js": "ae1bbe2fea181f20",
  "choose.js": "15b27f493de6245f",
  "engine/bazi.js": "985c6bfa7f895d1e",
  "engine/clock.js": "8e360653d973f397",
  "engine/index.js": "2a7e4cd4e6f34e06",
  "engine/lunar.js": "4719e0adc5a31a17",
  "engine/meihua-calendar.js": "e61598957f63e1d4",
  "engine/qimen.js": "7489e575d49c58eb",
  "engine/timezones.js": "765ca1679740d1c4",
  "engine/ziwei.js": "a380ffb063138429",
  "examples.js": "3c427ea77755b89e",
  "forms.js": "d1a40bf3e8d44849",
  "fortune-hero.webp": "ed661921c8ce4b07",
  "hexagram-art.css": "1b54eab86599dbe3",
  "hexagram-art.js": "7d79f55470dd97ca",
  "hexagram-library.html": "a592893f3eb3840f",
  "hexagram-library.js": "9fa6fed27bb71bea",
  "hexagram-reading.js": "74fc5123cd2e96cb",
  "hexagram-research.js": "2ef535cc9928cac0",
  "hexagrams.js": "0949679d4a946ac7",
  "iching-flow.css": "3f0487377fd98420",
  "iching-interpretations.js": "20b2d7d426909615",
  "iching-line-notes.js": "ec18fb92d739bcf4",
  "iching-reading.js": "9932cce40e4a87cb",
  "iching-reveal.js": "ea10f48175d8712d",
  "iching-source-comparisons.js": "3f3967891d8cdc68",
  "iching-text-variants.js": "56b1ae674101a3f0",
  "iching-themes.js": "c418892d598d9e04",
  "iching-topic-results.js": "8cb739824a8a3623",
  "iching-topics.js": "aba70011b28ca6c6",
  "iching.js": "d614981abae050fa",
  "icons/brand-icon.png": "e1ae62a4cb3a2abe",
  "icons/topic-neon.webp": "8a828b0cb71295f7",
  "index.html": "63a1ba3cb8ab9fd6",
  "instant-cast.js": "33a341136f64444c",
  "luopan.webp": "fc3be395e8ea8eb1",
  "manifest.webmanifest": "c6f6ab45430c7457",
  "meihua.js": "493536080dae8477",
  "note-backup.js": "6e427981a27fd9dc",
  "note-review.js": "252999a124959aca",
  "note-store.js": "c7f6582aee321d6c",
  "personal.js": "5c2964e5ba4cd5cf",
  "qimen-answers.js": "de10c096de857fc9",
  "qimen-hours.js": "0b22824cd0e416b2",
  "question-help.js": "01323d3d446d7e16",
  "release.js": "6f032051077b84a1",
  "repeat-cast.js": "c1f0fa5d268ae2b3",
  "session.js": "26578787fa832dfd",
  "settings.html": "616e1b56fecb6601",
  "share-image.js": "8fbf749a6ca9e479",
  "site-theme.js": "fd861ee6b41ae329",
  "style.css": "efd6f456e92cc4de",
  "text.js": "e0905b2ecadba33c",
  "tour.js": "04fca8272bbe85ff",
  "update.js": "3e0ea62bb42e609a",
  "usage-notice.js": "b0e8fbb819215e64",
  "yarrow.js": "6cc9eb4ba8cf119f"
};
// release:end
const PREFIX = "yaogeqian-";
const CACHE = PREFIX + VERSION;

self.addEventListener("install", event => {
  event.waitUntil(precache());
});

// 全部齊了才寫入。少一個檔案就讓安裝失敗，使用者留在原本可用的版本。
// 內容和手機上的舊版相同就直接沿用，只下載改過的。不靠瀏覽器自己的快取，WebKit 在這裡不會用它。
async function precache() {
  const previous = (await caches.keys()).filter(key => key.startsWith(PREFIX) && key !== CACHE);
  const entries = await Promise.all(Object.entries(PRECACHE).map(async ([url, digest]) => {
    const kept = await unchanged(previous, url, digest);
    if (kept) return [url, kept];
    const response = await fetch(new Request(url, { cache: "no-cache" }));
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return [url, await withoutRedirect(response)];
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
}

// 以內容比對，不看版本號。主機若改寫過網頁內容就對不上，會照常重新下載。
async function unchanged(names, url, digest) {
  for (const name of names) {
    const response = await (await caches.open(name)).match(url);
    if (!response) continue;
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer()));
    if (Array.from(bytes.slice(0, 8), byte => byte.toString(16).padStart(2, "0")).join("") === digest) return response;
  }
  return null;
}

// 有些主機會把 settings.html 轉址到 settings。瀏覽器不接受用「轉址過的回應」開啟頁面，
// 直接存下來會讓該頁打不開，所以只留內容，去掉轉址紀錄。
async function withoutRedirect(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), { status: response.status, statusText: response.statusText, headers: response.headers });
}

// 清掉舊版，包含 2026.12.22.11 以前排盤用的 Python 執行環境（約 14 MB）。
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE)
    .map(key => caches.delete(key)))));
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(event));
});

async function respond(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    // 未預存的檔案（卦卡插畫）第一次使用時向伺服器確認後存入本版快取。
    const response = await fetch(request, { cache: "no-cache" });
    // 先交給頁面，存檔在背景完成。
    if (response.ok && response.type === "basic") {
      event.waitUntil(withoutRedirect(response.clone()).then(copy => cache.put(request, copy)));
    }
    return response;
  } catch (error) {
    const shell = request.mode === "navigate" && await cache.match("index.html");
    if (shell) return shell;
    throw error;
  }
}
