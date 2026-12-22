/* 搖個籤 service worker：每個版本一個快取，使用者按「更新」才切換到新版。 */
// release:start（由 scripts/stamp-release.mjs 產生，請勿手改）
const VERSION = "2026.12.22.5+c5391379da";
const PRECACHE = [
  "./",
  "app.js",
  "charts.js",
  "engine-worker.js",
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
  "personal.js",
  "release.js",
  "settings.html",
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
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(PRECACHE.map(url => new Request(url, { cache: "reload" })))));
});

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
  event.respondWith(respond(request));
});

async function respond(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    // 未預存的檔案（卦卡插畫、排盤執行環境）第一次使用時向伺服器確認後存入本版快取。
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok && response.type === "basic") await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const shell = request.mode === "navigate" && await cache.match("index.html");
    if (shell) return shell;
    throw error;
  }
}
