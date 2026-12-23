# 接手指南

給任何接手這個專案的開發者或 agent。功能說明見 [README.md](README.md)，待辦見 [docs/backlog.md](docs/backlog.md)。

## 工作循環

專案擁有者在 2026-12-22 要求：每完成一段就開 PR 並合併，持續往下做，非必要不用問。這樣中斷時不會遺失進度，任何人都能接手。具體做法：

1. 從最新的 `main` 開分支，取 `docs/backlog.md` 最上面能做的一項。一個 PR 只做一段可以獨立完成的工作。
2. 改完跑測試，開 PR，等「網站與版本」「排盤核心」「瀏覽器流程」「iPhone 瀏覽器核心」四個檢查都通過後自行合併。
3. 同一個 PR 內更新 `docs/backlog.md`：刪掉完成的，補上新發現的。
4. 接著做下一項。只有需要擁有者決定的事才停下來問，例如改變卜卦口徑、付費、隱私、部署設定、刪除使用者資料。

檢查沒過不合併。不為了變綠燈而跳過或刪除測試。

## 結構

- `dist/` 就是網站原始碼，純 HTML、CSS、JavaScript module，沒有打包步驟，也沒有 npm 套件。
- `dist/engine/` 是排盤核心，入口是 `index.js`。`clock.js` 管時區、夏令時、真太陽時與輸入檢查，`bazi.js`、`qimen.js`、`ziwei.js`、`meihua-calendar.js` 各管一套。`lunar.js` 是曆法套件原檔，不要改；`timezones.js` 由 `scripts/build-timezones.py` 產生，不要手改。
- `dist/app.js` 是首頁主流程，`choose.js` 是「怎麼選」頁，`question-help.js` 是易經提問欄的改問提示，`answer-card.js` 是結論卡片的版型，`qimen-answers.js` 是奇門的白話結論，`birth-answers.js` 是八字與紫微的白話結論，`chart-terms.js` 是格位細節的名詞說明（見 `docs/chart-terms.md`），`personal.js` 管手記，`iching*.js` 是易經，`meihua.js` 是梅花，`yarrow.js` 是揲蓍，`share-image.js` 畫易經分享圖，`update.js` 與 `sw.js` 是更新機制。
- `session.js` 把還沒存的結果與表單暫存在 sessionStorage，只留到關閉分頁。
- 手記存在使用者瀏覽器的 localStorage，鍵以 `xuanguan` 開頭。舊手記必須一直讀得出來，改資料格式時要處理沒有新欄位的紀錄。`tests/legacy-notes.json` 是舊版實際產生的手記，不要更新它來配合新程式。匯入備份在 `note-backup.js`，只新增，不覆寫。Safari 會清除 7 天沒有互動的網站資料（[WebKit](https://webkit.org/tracking-prevention/)），主畫面版例外，但資料與 Safari 分開。

合併到 `main` 不會自動上線，部署與驗收見 [docs/deployment.md](docs/deployment.md)。

## 改網站檔案後一定要做

```sh
node scripts/stamp-release.mjs
```

它依 `dist/` 內容改寫 `sw.js` 的版本。沒做的話手機偵測不到更新，CI 也會失敗。使用者看得到的改變，另外在 `dist/release.js` 最前面加一筆，日期用上線日，內容寫給一般使用者看。

改了 `dist/engine/` 要跑 `node tests/engine-smoke.mjs`；示範盤過時時加 `--write-examples`。`tests/engine-fixtures.json` 的期望值只在確認新行為正確後更新，並在 `THIRD_PARTY.md` 記下原因。`tests/engine-crosscheck.json` 的期望值來自獨立來源，不能為了配合本站核心而改，重跑方法見 `docs/engine-verification.md`。

## 已定的口徑

這些是查證後的決定，不是疏漏。要改請先有依據，並問過擁有者。

| 項目 | 口徑 |
| --- | --- |
| 節氣 | 依實際瞬間換到 UTC+8 查表。日柱、時柱用當地時間。 |
| 夏令時 | 時辰一律扣回標準時間，結果標示扣了多少。扣多少依 IANA 規則，不都是一小時。 |
| 八字交運 | 依出生到節的分鐘數，三天折一年，交運日從當地出生時刻起算。擁有者 2026-12-22 決定。虛歲以當地公曆出生年計。 |
| 奇門遇甲 | 年、月、日、時干都依旬首遁儀。 |
| 梅花換日 | 午夜換日。23 時後只提醒子初換日的結果，不改用。 |
| 互卦 | 只屬梅花體用。三錢與揲蓍依朱熹變占，不取互卦。 |
| 梅花盛衰 | 月份從節氣算，不從農曆初一。起卦取數仍用農曆月。擁有者 2026-12-22 決定，見 `docs/meihua-season.md`。 |
| 奇門格局 | 只收《煙波釣叟歌》與《遁甲演義》條件一致的，見 `docs/qimen-patterns.md`。值符回本宮就是伏吟，不另標吉。 |
| 奇門結論 | 事情和時辰分開講，凶格只影響時辰那一句。擁有者 2026-12-22 決定。規則與引文見 `docs/qimen-answers.md`，只收找得到原文的。 |
| 八字紫微結論 | 只說「輪到什麼、助力和阻力在哪」，不斷人好壞、壽命、婚姻成敗。八字流年看天干、大運看地支；紫微只看本宮。規則見 `docs/birth-answers.md`。 |
| 取辭 | 依《易學啟蒙》考變占，見 `docs/iching-casting-research.md`。 |
| 問點主題 | 用 `dist/iching-themes.js` 逐條表，不用正規表示式比對白話。 |

## 內容守則

- 繁體中文，寫給一般人看。財運與健康不給投資建議、診斷或保證，見 `docs/usage-notice.md`。
- 引用古籍要有可查的出處。查不到原文時寫明是現代摘要，不要寫成原文。
- 不宣稱準確率或預測效力。
