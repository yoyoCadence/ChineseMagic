# 搖個籤 · ChineseMagic

繁體中文的個人術數工作台。三套 Python 排盤核心在瀏覽器的 Web Worker 內運行。易經三錢法使用瀏覽器原生 JavaScript。出生資料與提問留在裝置。預設時區為 Asia/Taipei。

## 使用

- 奇門遁甲以單一事件起局，可查看九宮、值符值使、旬空、時馬、各宮格局及取用依據。
- 紫微斗數以生辰排盤，提供命身宮、主輔星、四化、大限及農曆流年。
- 四柱八字提供四柱、十神、藏干、日主、大運與立春後的流年。
- 首頁先開易經，預設大衍揲蓍。起卦法按古籍依據及保留步驟排列，沒準備實物時可用一鍵模擬。占問文字選填，留空也可起卦。可逐次擲三枚銅錢或輸入實體擲幣的六爻，顯示本卦、動爻、變卦與對應的《周易》原文。
- 梅花易數支援年月日時與兩次觀察取數。選擇事件或起問當時的當地時間，結果可查看曆法、上下卦、動爻算式與互卦。夏令時會扣回標準時間取時辰；23 時後起卦會另列子初換日的結果，請在起卦前定好口徑。
- 大衍揲蓍依朱熹《筮儀》指引，逐步記錄實物分堆，驗算十八變與六爻。
- 易經首頁的「一鍵起卦」預設模擬大衍揲蓍。可展開來寫下問題或選擇起卦方式。程式可完成剩餘銅錢或揲蓍模擬、用已錄入的六爻排卦，或依梅花選項補入時刻和數字。完整解析會標記程式代填的項目。
- 起卦完成會翻開本卦卦卡並停在牌面。點牌放大，按「看結果」進入解析。啟用系統的減少動態效果時會直接展示牌面。結果先顯示問點的行動提示，以及要主讀或兼讀的卦辭、爻辭。展開完整解析可看原文、六爻、各家讀法和梅花體用。
- 起卦前後均可選健康、財運、升遷、工作／專案、感情或人際。易經結果可直接儲存占問、問點及卦象到本機手記，事後再補判斷、驗證條件及結果。
- 結果附本卦、變卦的三家讀法及原頁直連，也可瀏覽完整的[六十四卦研究報告](docs/iching-64-hexagrams.md)。互卦只用在梅花：三錢與揲蓍依朱熹《易學啟蒙》變占只讀本卦與之卦；梅花用互卦的上下卦看事情中段的體用生克，互卦卦辭僅列為參考。
- 本卦、變卦、互卦與研究條目都能切換 霓虹海報、活潑剪紙、動畫手繪與古典塔羅四套原創插畫，每套 64 張。六十四卦卡片庫可依文王卦序瀏覽或搜尋，點選即可查閱卦爻辭與各家解讀。預設 霓虹海報，選擇其他畫風後會留在瀏覽器並與結果同步。
- 首頁的「互動導覽」可選四套術數中的任一套，實際計算虛構案例、點選格位、練習寫下可驗證的判斷。練習資料只有明確按下儲存才會寫入。
- 「寫入手記」保存當時的完整盤面、判斷與驗證條件。從「我的手記」補記事後結果、匯出、匯入備份或刪除。匯入只新增，不覆寫。資料僅儲存在該瀏覽器的 localStorage。
- 網頁自動提供規則式讀盤提示。「複製 AI 解讀稿」將問題、口徑與完整盤面交給剪貼簿，供使用者貼到自己的 AI 對話。

## 參與開發

接手前先看 [AGENTS.md](AGENTS.md)，內有工作循環、已定的卜卦口徑與發布步驟。待辦在 [docs/backlog.md](docs/backlog.md)。

## 本機啟動

需要 Linux、Python 3.10 以上與系統時區資料，首次建置會下載兩個有 SHA-256 驗證的固定版本套件。之後使用本地快取。

```sh
python scripts/build.py
python -m http.server 8000 --directory dist
```

開啟 http://localhost:8000 。部署時將整個 dist 目錄（包含產生的 runtime）放在同一個來源，並允許 WebAssembly 與同源 Worker，步驟與驗收見 [docs/deployment.md](docs/deployment.md)。第一次排盤才載入執行環境。

## 驗證

```sh
node tests/engine-smoke.cjs
node tests/display-smoke.mjs
node tests/hexagram-art-smoke.mjs
node tests/hexagram-research-smoke.mjs
node tests/iching-smoke.mjs
node tests/iching-reading-smoke.mjs
node tests/iching-topics-smoke.mjs
node tests/iching-verdict-smoke.mjs
node tests/iching-variants-smoke.mjs
node tests/meihua-smoke.mjs
node tests/yarrow-smoke.mjs
node tests/instant-cast-smoke.mjs
node tests/mobile-install-smoke.mjs
node tests/update-smoke.mjs
node tests/note-backup-smoke.mjs
node tests/browser-smoke.cjs
```

`engine-smoke.cjs` 與 `browser-smoke.cjs` 需要先執行 `python scripts/build.py` 產生 runtime。`browser-smoke.cjs` 另外需要 Playwright：`npm install --no-save playwright@1.63.0`，再執行 `npx playwright install chromium`。

每次推送時，GitHub Actions（`.github/workflows/test.yml`）會檢查 `sw.js` 版本並執行以上全部測試。放在 `tests/` 的新 `.mjs` 測試會自動納入。

固定計算、口徑與授權見 [THIRD_PARTY.md](THIRD_PARTY.md)。固定盤面與傳統詮釋分開呈現，使用者可檢視完整計算結果。

易經各起卦方式的古籍、App 對照、設計取捨與後續驗證方式見 [易經起卦研究與實作沿革](docs/iching-casting-research.md)。

## 手機使用

手機寬度下，排盤、手記與索引位於底部導覽。起卦後可從結果回到輸入，主要欄位與卦爻按鈕適合觸控。iPhone 在 Safari 開啟網站，從「分享」選「加入主畫面」，可用搖個籤的紅籤筒圖示開啟網站。圖示來源、格式和重建方式見[主畫面圖示設計](design/app-icon/README.md)。

頁首的「主題」可在活潑籤筒插畫與傳統羅盤之間切換。偏好會保存在目前瀏覽器。

## 版本更新

網站以 service worker（`dist/sw.js`）快取目前版本，離線也能開啟並排盤。部署新版後，已開過網站的手機在下次開啟或回到前景時會下載新版，頁面底部出現「更新」；按下後重新載入，回訪使用者第一次看到新版時會跳出一次更新公告。第一次使用的人只看使用聲明。設定頁可手動檢查更新並查看完整版本紀錄。

排盤核心在瀏覽器裡用 Python（Pyodide）執行，第一次約下載 6.7 MB（壓縮後）。計算不到 0.1 秒，等待幾乎都在下載與啟動，所以選好奇門、八字、紫微，或梅花起卦（要換算農曆）時，就先在背景準備。Pyodide 另存一份快取，網站更新時不重新下載；只用三錢或揲蓍的人不會下載。

每次發布：

1. 在 `dist/release.js` 的 `releases` 最前面加一筆版本（`YYYY.MM.DD`）、日期、標題與給使用者看的更新項目。只修小錯不想跳公告時可以不加，但仍要做第 2 步。
2. 執行 `node scripts/stamp-release.mjs`，依網站檔案內容寫入 `sw.js` 的快取版本與預存清單。沒有這一步，手機偵測不到更新；`tests/update-smoke.mjs` 會檢查。

伺服器不要讓 `sw.js` 被長時間快取。正式站的預設值已符合，見 [docs/deployment.md](docs/deployment.md)。
