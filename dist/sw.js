/* 搖個籤 service worker：每個版本一個快取，使用者按「更新」才切換到新版。 */
// release:start（由 scripts/stamp-release.mjs 產生，請勿手改）
const VERSION = "2026.12.22.15+8e6e9ff5ef";
const PRECACHE = [
  "./",
  "app.js",
  "chart-terms.js",
  "charts.js",
  "engine/bazi.js",
  "engine/clock.js",
  "engine/index.js",
  "engine/lunar.js",
  "engine/meihua-calendar.js",
  "engine/qimen.js",
  "engine/timezones.js",
  "engine/ziwei.js",
  "examples.js",
  "forms.js",
  "fortune-hero.webp",
  "hexagram-art.css",
  "hexagram-art.js",
  "hexagram-library.html",
  "hexagram-library.js",
  "hexagram-reading.js",
  "hexagram-research.js",
  "hexagrams.js",
  "iching-flow.css",
  "iching-interpretations.js",
  "iching-line-notes.js",
  "iching-reading.js",
  "iching-reveal.js",
  "iching-source-comparisons.js",
  "iching-text-variants.js",
  "iching-themes.js",
  "iching-topic-results.js",
  "iching-topics.js",
  "iching.js",
  "icons/apple-touch-icon.png",
  "icons/brand-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/topic-neon.webp",
  "index.html",
  "instant-cast.js",
  "luopan.webp",
  "manifest.webmanifest",
  "meihua.js",
  "note-backup.js",
  "note-review.js",
  "note-store.js",
  "personal.js",
  "qimen-answers.js",
  "qimen-hours.js",
  "release.js",
  "repeat-cast.js",
  "session.js",
  "settings.html",
  "share-image.js",
  "site-theme.js",
  "style.css",
  "text.js",
  "tour.js",
  "update.js",
  "usage-notice.js",
  "yarrow.js"
];
// release:end
const PREFIX = "yaogeqian-";
const CACHE = PREFIX + VERSION;

self.addEventListener("install", event => {
  event.waitUntil(precache());
});

// 全部下載成功才寫入。少一個檔案就讓安裝失敗，使用者留在原本可用的版本。
async function precache() {
  const entries = await Promise.all(PRECACHE.map(async url => {
    const response = await fetch(new Request(url, { cache: "reload" }));
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return [url, await withoutRedirect(response)];
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(entries.map(([url, response]) => cache.put(url, response)));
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
