# Sources and calculation conventions

| 來源 | 用途 | 授權 |
| --- | --- | --- |
| [Numerologist_skills](https://github.com/FANzR-arch/Numerologist_skills) commit `e99443b6e04cef45b19db9091265b44562eb7b55` | `dist/engine/` 的 `clock.js`、`bazi.js`、`qimen.js`、`ziwei.js` 由它的 Python 模組改寫成 JavaScript | MIT，`dist/engine/LICENSE-upstream.txt` |
| [lunar-javascript](https://github.com/6tail/lunar-javascript) 1.7.9 | `dist/engine/lunar.js`：公農曆、干支、節氣、四柱。原檔不改，只在前後加上匯出 | MIT，`dist/engine/LICENSE-lunar.txt` |
| IANA 時區資料 2026e | `dist/engine/timezones.js`，由 `scripts/build-timezones.py` 產生 | 公有領域 |

`meihua-calendar.js` 是本站自己的程式。網站執行時不連到任何外部來源。`lunar.js` 取自 npm 發行檔 `lunar-javascript-1.7.9.tgz`（integrity `sha512-WAD1fC0ksKXcdf69gNQwyLPacYP5XFZMvgESgRptihngUDFfsgIOXPSReYQjWNHxcdNWRyXBBXTOuZ3ARCNnug==`），`tests/engine-smoke.mjs` 會核對內容的 SHA-256。檢視過原始碼，沒有連網、讀寫儲存空間或動態執行程式碼。

奇門使用時家轉盤、拆補法與中五寄坤。紫微採三合派，保留生年四化、大限與流年。八字按節氣排四柱與大運。紫微預設 23 時換日，八字預設夜子時保留當日日柱。三者共用真太陽時換算。各系統的固定計算與詮釋層分開。

## 2026-12-09 本地修改

| 問題 | 原行為 | 修改 |
| --- | --- | --- |
| 節氣交接時刻 | lunar_python 的節氣與朔望表固定以 UTC+8 表示，原核心拿使用者的當地時鐘直接比對。非 UTC+8 時區在節氣前後約半天內會排錯奇門陰陽遁、局數，以及八字年柱、月柱與起運。 | `calendar_core.physical_lunar()` 先把當地時間換成實際瞬間再轉 UTC+8 查表。年、月、節氣相關取值走實際瞬間；日柱、時柱與十神仍按當地（標準或真太陽）時間。八字大運起算日與節氣時刻換回當地時區顯示。 |
| 夏令時 | 只提示，時辰仍用鐘錶時間。 | 未開真太陽時時，奇門、八字、紫微與梅花一律扣回夏令時差，以標準時間取時辰，並在結果標示扣回多少。重疊時段取第一次（夏令時）。 |
| 奇門年干、月干遇甲 | 甲直接找不到地盤位置。 | 與日干、時干相同，依該干支所在旬首遁入的六儀落宮，並在格局說明列出例如「甲辰旬首遁壬」。 |
| 梅花 23 時 | 午夜換日，沒有提示。 | 仍以午夜換日。標準時間 23 時起另算子初換日的卦並提示兩派口徑，要求起卦前先定口徑。 |

## 2026-12-22 改寫成 JavaScript

排盤核心原本是 Python，由 Pyodide 在瀏覽器執行。現在全部改寫成 JavaScript，新舊輸出逐字比對過，方法與差異見[獨立驗證](docs/engine-verification.md)。`tests/engine-fixtures.json` 的盤面期望值沒有改變；之後口徑、提醒與錯誤訊息改寫成給一般人看的中文，四個案例的文字因此更新。以下 2026-12-22 以前的紀錄保留當時的檔名與套件。

夏令時扣除量改由 IANA 規則的標準時差推算，修正香港 1941 年 10 至 12 月與倫敦雙重夏令時的時辰。`tests/engine-crosscheck.json` 重新抽樣，加入 1933 至 1949 年的案例。

## 2026-12-22 八字交運日

lunar_python 預設以整個時辰換算交運。擁有者決定改為依分鐘換算，三天折一年，交運日從當地出生時刻起算。大運順逆與干支仍取自 lunar_python，交運日、各步年份、虛歲與流年干支由 `bazi_cli.py` 另算，因為 lunar_python 以 UTC+8 的年份計虛歲，海外跨年前後出生會差一歲。

固定盤例「八字四柱大運流年」的交運日由 1993-06-25 改為 1993-06-22，「紐約立春」由 2026-02-13 改為 2026-02-08，都以 sxtwl 的節氣時刻手算核對過。新增紐約跨年出生與跨夏令時切換兩例。比對結果見[獨立驗證](docs/engine-verification.md)。

## 2026-12-23 紫微可查的年份

原核心對任何年份都排流年，2000 年出生的人查 1950 年會得到虛歲 -49 和完整的流年。改為只接受出生的農曆年到最後一個大限結束，其餘說明可查的範圍。範圍內的結果不變，300 張盤與 iztro 比對一致。

## 2026-12-22 奇門格局

原核心偵測 9 種格局，其中「值符得位・吉」必然與全盤伏吟同時出現，與「就中伏吟最為凶」矛盾，已移除。另新增 24 種格局，時干入墓補《遁甲演義》的己丑。固定盤例「奇門九宮與干支」因此多三條格局，原有各條不變。條件與例題見[奇門格局](docs/qimen-patterns.md)。

`tests/engine-fixtures.json` 的期望值改由上述修改後的核心在原生 CPython 產出；新增紐約冬至換遁、紐約立春、紐約夏令時奇門與紫微、甲年與甲月遁儀等案例。原有案例只有「紐約夏令時重疊」的時柱因扣回標準時間而改變，其餘期望值未變。

## 2026-11-30 依賴與排盤驗證

| 來源 | 用途 | 查核 |
| --- | --- | --- |
| Numerologist_skills `e99443b` | 奇門、八字、紫微與共同曆法四個 Python 模組 | 與指定提交逐位元比對。檢視模組匯入、檔案操作與輸入進入點。網站只調用 `build_output`，CLI 的讀寫路徑不由網頁呼叫。 |
| Pyodide `314.0.8` | 瀏覽器內的 CPython/WebAssembly 執行環境 | 透過 npm 發行檔及 SHA-256 鎖定。網站同源提供需要的執行檔，無動態套件安裝。原版本 `0.27.7` 內含 CPython `3.12.7`，本次更新 Pyodide；新發行檔內的 CPython 為 `3.14.2`。 |
| lunar_python `1.4.8` | 國曆、農曆、干支及節氣 | 透過 PyPI 發行檔與 SHA-256 鎖定。建置只封裝 Python 模組與授權，無須執行套件安裝腳本。 |
| IANA 時區資料 | 真太陽時換算與夏令時提示 | 建置從 Linux 主機封裝九個指定時區。本次驗證使用 `2026c`。 |

- GitHub Advisory Database 與 OSV 對 `pyodide@0.27.7`、`lunar-python@1.4.8` 的套件版本查詢未回傳紀錄。這些查詢的範圍是套件公告；CPython 內含元件的安全修補進度由 Pyodide 發行版本決定。
- 在原作提交執行 `pytest -q`，共 437 項通過。涵蓋原作的獨立算式、紫微比對資料、曆法與奇門規則案例。
- 當時 `tests/engine-fixtures.json` 的期望值由上述原版核心在原生 CPython 產出（2026-12-09 起改由修改後的核心產出，見上節）。以 `node tests/engine-smoke.cjs` 比對瀏覽器同款 WebAssembly 核心，涵蓋三套盤、冬至、夜子時、真太陽時、夏令時重疊及有效／無效閏月。
- `tests/engine-crosscheck.json` 的期望值由 iztro 2.7.1（MIT）、sxtwl（BSD）與 `scripts/crosscheck/expected.py` 的獨立公式產生，網站不含這兩個套件。做法與結果見[獨立驗證](docs/engine-verification.md)。
- 網頁使用同源資源政策，使用者輸入交給頁面建立的 Worker。這份審查涵蓋可見來源、打包與計算路徑，未對第三方 WebAssembly 二進位做完整逆向稽核。通過的測試範圍是曆法與傳統規則的實作。

## 易經卜卦

- [奧勒岡大學站點的三錢法說明](https://hexadecimal.uoregon.edu/ching/explain.html)用於確認六爻從下往上、6 為老陰、9 為老陽以及兩者的翻轉方式。起卦與查表使用專案原生 JavaScript。線上起卦每次使用瀏覽器 Web Crypto 取得三枚等機率的二值結果。
- 文王卦序先依[維基文庫《周易》六十四卦表](https://zh.wikisource.org/wiki/Special:PermanentLink/7907208)及 [Unicode U+4DC0–U+4DFF](https://www.unicode.org/charts/nameslist/n_4DC0.html)核對，再把六十四組卦形逐一與 [The Hexagrams v1.0.0](https://thehexagrams.com/iching-data/) 的 CC0 二進位卦形比對。
- `dist/hexagrams.js` 保存公版《周易》的 64 則卦辭、384 則爻辭及乾坤用九、用六。字形及標點依維基文庫各頁版本，逐筆保留頁面版本連結。取用經文區，排除現代釋文、註解及異文提示。各爻標籤與卦形的陰陽逐一核對。2026-12-22 與[易學網收錄的朱熹《周易本義》](https://www.eee-learning.com/book/juicy01)逐字比對，卦辭全同，27 條爻辭用字不同，列在 `dist/iching-text-variants.js` 並顯示於原文下方。純字形異體不列。經文底本沒有改動。
- 多爻同變時並列本卦動爻、兩卦卦辭及可點開的爻辭，讓使用者自行選擇取辭口徑。
