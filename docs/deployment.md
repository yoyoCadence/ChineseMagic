# 部署

合併到 `main` **不會**自動上線。網站由專案擁有者請 ChatGPT 的網站功能部署（擁有者於 2026-12-22 說明），這個專案裡沒有它的設定檔。

2026-12-22 當天，線上原本停在 #28 之前的版本，後來部署了 `2026.12.22.7`、`2026.12.22.9`，當晚再到 `2026.12.22.14+2fe730d928`（commit `5bbb80a`）。後兩次擁有者都確認過 `VERSION`，`.14` 也在 iPhone 上驗收過。這些都是問過擁有者才知道，專案裡看不出來。所以每次發布都要照最後一節驗收，不能只看合併紀錄。

## 步驟

1. 取得 `main` 最新的 commit。
2. 把整個 `dist/` 原樣發布到**原本的網址**。

`2026.12.22.12` 起**不需要建置**，沒有 `build.py`，也沒有 `dist/runtime/`。工作目錄若還留著以前產生的 `dist/runtime/`，請刪掉，不必發布。

## 不要做

- **不要換網址。** 手記存在使用者瀏覽器，綁定網址。換網址等於讓舊使用者的手記消失，除非他們先匯出、再到新網址匯入。
- **不要改寫、打包或轉成其他框架。** `sw.js` 的版本依 `dist/` 內容算出，部署時改檔案會讓手機偵測不到更新，也會和專案內容分岔。要改就改專案，再重新部署。
- **不要長時間快取 `sw.js`。** 正式站預設的 `Cache-Control: public, max-age=0, must-revalidate` 就可以，**不必另外設定，也不必加 `_headers`**。只有 `max-age` 是很大的數字時才需要處理。
- 不要用內容安全政策擋掉同源的 JavaScript module 或 service worker。

## 正式站的主機

由 ChatGPT 部署時的回報得知，網站放在 Cloudflare 的靜態檔案服務。以下是它的預設行為，「瀏覽器流程」的測試伺服器照著模擬：

- 每個檔案都帶 `max-age=0, must-revalidate` 與 `ETag`，瀏覽器每次使用前會確認有沒有新版。見 [Cloudflare：Headers](https://developers.cloudflare.com/workers/static-assets/headers/)。 更新時由 `sw.js` 比對內容雜湊，和手機上舊版相同的檔案直接沿用。主機若改寫過檔案內容，會對不上而重新下載，更新仍然正確。
- `settings.html` 會轉址到 `settings`。見 [Cloudflare：HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)。`2026.12.22.7` 在這種主機上，第二次開站後「設定」與「卡片庫」會打不開，`.8` 起修正。
- 瀏覽器檢查 `sw.js` 更新時本來就不看快取。見 [Chrome：Fresher service workers](https://developer.chrome.com/blog/fresher-sw)。

## 上線後驗收

先用無痕視窗，避免看到舊快取。

| 檢查 | 正確結果 | 不對時代表 |
| --- | --- | --- |
| 設定 → 版本紀錄 | 最新一筆與 `dist/release.js` 第一筆相同 | 部署到舊的 commit |
| 首頁排奇門、八字、紫微各一張 | 都排得出來，奇門有「本局格局」 | `dist/engine/` 沒有完整上傳 |
| 重新整理首頁兩次，再點「設定」 | 打得開 | `sw.js` 是舊的，或部署時改過檔案 |
| 開啟 `網址/sw.js` | 第一段的 `VERSION` 與專案的 `dist/sw.js` 相同 | 部署時改過檔案，或 `sw.js` 被快取 |
