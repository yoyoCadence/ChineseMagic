# Sources and calculation conventions

The four Python calculation modules for Qimen, Bazi, Ziwei, and shared calendar calculations are unmodified copies from FANzR-arch/Numerologist_skills at commit e99443b6e04cef45b19db9091265b44562eb7b55. They are checked into `dist/engine` and built into a same-origin archive. The build and the site do not fetch the upstream repository or track its branch. The upstream MIT copyright and permission notice are retained in `dist/engine/LICENSE-upstream.txt` and included in the downloadable `dist/runtime/engine.zip` alongside the modules.

The browser runs Pyodide 314.0.8 (MPL-2.0, https://github.com/pyodide/pyodide/tree/314.0.8) with lunar_python 1.4.8 (MIT). The build verifies both archive hashes, includes the lunar license and packages time zone data from the build host. No external runtime CDN or model API is needed.

奇門使用時家轉盤、拆補法與中五寄坤。紫微採三合派，保留生年四化、大限與流年。八字按節氣排四柱與大運。紫微預設 23 時換日，八字預設夜子時保留當日日柱。三者共用真太陽時換算。各系統的固定計算與詮釋層分開。

## 2026-11-30 依賴與排盤驗證

| 來源 | 用途 | 查核 |
| --- | --- | --- |
| Numerologist_skills `e99443b` | 奇門、八字、紫微與共同曆法四個 Python 模組 | 與指定提交逐位元比對。檢視模組匯入、檔案操作與輸入進入點。網站只調用 `build_output`，CLI 的讀寫路徑不由網頁呼叫。 |
| Pyodide `314.0.8` | 瀏覽器內的 CPython/WebAssembly 執行環境 | 透過 npm 發行檔及 SHA-256 鎖定。網站同源提供需要的執行檔，無動態套件安裝。原版本 `0.27.7` 內含 CPython `3.12.7`，本次更新 Pyodide；新發行檔內的 CPython 為 `3.14.2`。 |
| lunar_python `1.4.8` | 國曆、農曆、干支及節氣 | 透過 PyPI 發行檔與 SHA-256 鎖定。建置只封裝 Python 模組與授權，無須執行套件安裝腳本。 |
| IANA 時區資料 | 真太陽時換算與夏令時提示 | 建置從 Linux 主機封裝九個指定時區。本次驗證使用 `2026c`。 |

- GitHub Advisory Database 與 OSV 對 `pyodide@0.27.7`、`lunar-python@1.4.8` 的套件版本查詢未回傳紀錄。這些查詢的範圍是套件公告；CPython 內含元件的安全修補進度由 Pyodide 發行版本決定。
- 在原作提交執行 `pytest -q`，共 437 項通過。涵蓋原作的獨立算式、紫微比對資料、曆法與奇門規則案例。
- `tests/engine-fixtures.json` 的期望值由上述原版核心在原生 CPython 產出。以 `node tests/engine-smoke.cjs` 比對瀏覽器同款 WebAssembly 核心，涵蓋三套盤、冬至、夜子時、真太陽時、夏令時重疊及有效／無效閏月。
- 網頁使用同源資源政策，使用者輸入交給頁面建立的 Worker。這份審查涵蓋可見來源、打包與計算路徑，未對第三方 WebAssembly 二進位做完整逆向稽核。通過的測試範圍是曆法與傳統規則的實作。

## 易經卜卦

- [奧勒岡大學站點的三錢法說明](https://hexadecimal.uoregon.edu/ching/explain.html)用於確認六爻從下往上、6 為老陰、9 為老陽以及兩者的翻轉方式。起卦與查表使用專案原生 JavaScript。線上起卦每次使用瀏覽器 Web Crypto 取得三枚等機率的二值結果。
- 文王卦序先依[維基文庫《周易》六十四卦表](https://zh.wikisource.org/wiki/Special:PermanentLink/7907208)及 [Unicode U+4DC0–U+4DFF](https://www.unicode.org/charts/nameslist/n_4DC0.html)核對，再把六十四組卦形逐一與 [The Hexagrams v1.0.0](https://thehexagrams.com/iching-data/) 的 CC0 二進位卦形比對。
- `dist/hexagrams.js` 保存公版《周易》的 64 則卦辭、384 則爻辭及乾坤用九、用六。字形及標點依維基文庫各頁版本，逐筆保留頁面版本連結。取用經文區，排除現代釋文、註解及異文提示。各爻標籤與卦形的陰陽逐一核對。
- 多爻同變時並列本卦動爻、兩卦卦辭及可點開的爻辭，讓使用者自行選擇取辭口徑。
