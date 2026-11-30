# 玄觀 · ChineseMagic

繁體中文的個人術數工作台。三套 Python 排盤核心在瀏覽器的 Web Worker 內運行。易經三錢法使用瀏覽器原生 JavaScript。出生資料與提問留在裝置。預設時區為 Asia/Taipei。

## 使用

- 奇門遁甲以單一事件起局，可查看九宮、值符值使、旬空、時馬、各宮格局及取用依據。
- 紫微斗數以生辰排盤，提供命身宮、主輔星、四化、大限及農曆流年。
- 四柱八字提供四柱、十神、藏干、日主、大運與立春後的流年。
- 易經的占問文字選填，留空也可起卦。可逐次擲三枚銅錢或輸入實體擲幣的六爻，顯示本卦、動爻、變卦與對應的《周易》原文。
- 梅花易數支援年月日時與兩次觀察取數。選擇事件或起問當時的當地時間，結果可查看曆法、上下卦、動爻算式與互卦。
- 大衍揲蓍依朱熹《筮儀》指引，逐步記錄實物分堆，驗算十八變與六爻。
- 一鍵得卦可完成剩餘銅錢或揲蓍模擬、用已錄入的六爻排卦，或依梅花選項補入時刻和數字。盤面會標記程式代填的項目。
- 結果附本卦、變卦與互卦的三家讀法及原頁直連，也可瀏覽完整的[六十四卦研究報告](docs/iching-64-hexagrams.md)。
- 本卦、變卦、互卦與研究條目都能切換玄觀的動畫手繪與古典塔羅插畫。兩套各 64 張，風格設定會留在瀏覽器。
- 首頁的「互動導覽」可選四套術數中的任一套，實際計算虛構案例、點選格位、練習寫下可驗證的判斷。練習資料只有明確按下儲存才會寫入。
- 「寫入手記」保存當時的完整盤面、判斷與驗證條件。從「我的手記」補記事後結果、匯出或刪除。資料僅儲存在該瀏覽器的 localStorage。
- 網頁自動提供規則式讀盤提示。「複製 AI 解讀稿」將問題、口徑與完整盤面交給剪貼簿，供使用者貼到自己的 AI 對話。

## 本機啟動

需要 Linux、Python 3.10 以上與系統時區資料，首次建置會下載兩個有 SHA-256 驗證的固定版本套件。之後使用本地快取。

```sh
python scripts/build.py
python -m http.server 8000 --directory dist
```

開啟 http://localhost:8000 。部署時將整個 dist 目錄（包含產生的 runtime）放在同一個來源，並允許 WebAssembly 與同源 Worker。第一次排盤才載入執行環境。

## 驗證

```sh
node tests/engine-smoke.cjs
node tests/display-smoke.mjs
node tests/iching-smoke.mjs
node tests/meihua-smoke.mjs
node tests/yarrow-smoke.mjs
node tests/instant-cast-smoke.mjs
```

固定計算、口徑與授權見 [THIRD_PARTY.md](THIRD_PARTY.md)。固定盤面與傳統詮釋分開呈現，使用者可檢視完整計算結果。

易經各起卦方式的古籍、App 對照、設計取捨與後續驗證方式見 [易經起卦研究與實作沿革](docs/iching-casting-research.md)。
