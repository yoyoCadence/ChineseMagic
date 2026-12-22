# 排盤核心的獨立驗證

`tests/engine-fixtures.json` 的期望值大多由本站核心自己算出，能防止結果無意間改變，不能證明結果正確。`tests/engine-crosscheck.json` 補上這一塊，期望值來自不共用程式碼的來源。

| 核心 | 獨立來源 | 比對欄位 |
| --- | --- | --- |
| 八字 | 節氣瞬間取自 [sxtwl](https://pypi.org/project/sxtwl/)（壽星萬年曆），其餘依口訣另寫公式 | 四柱、十神、藏干、納音、旬空、十二長生、大運順逆與干支 |
| 奇門 | 節氣同上，轉盤以封閉公式另寫 | 節氣、局數、四柱、地盤、天盤、九星、八門、八神、時空亡、天禽寄宮 |
| 紫微 | [iztro](https://github.com/SylarLong/iztro) 2.7.1（MIT） | 命宮、身宮、五行局、命主、身主、宮干、十四主星與亮度、輔星、生年四化、六顆雜曜、大限 |

## 2026-12-22 的結果

- 用網站提供的 9 個時區隨機抽樣，三分之一落在交節前後 8 分鐘到 5 小時，含夏令時與 23 時。每套核心 900 張，共 2700 張，沒有不一致。
- 同一工具用來檢查 2026-12-21 修正前的核心，900 張有 131 張不一致，表示它抓得到節氣時區與夏令時錯誤。
- 真太陽時另與 PyEphem 的太陽時角比對 3000 筆，最多差 0.98 分鐘，平均 0.3 分鐘。出生時間離時辰交界不到 1 分鐘時不能靠它定時辰。

## 沒有涵蓋

- **八字起運日。** lunar_python 以整個時辰計算，與精確到分鐘的算法最多差約兩週。這是口徑差異，列在待辦由擁有者決定。
- **奇門置閏法。** 本站採拆補法，沒有實作置閏。
- **紫微閏月的其他口徑。** 只比對預設的「十五日分界」。
- **流年與白話。** 沒有找到可比對的獨立來源。奇門格局改以《遁甲演義》的例題核對，見 [qimen-patterns.md](qimen-patterns.md)。

也試過以 kinqimen 0.0.6.6 比對奇門，但它有錯，不適合當標準：2089-02-11 05:17 判成寅時，時干落中五時天盤干沒有隨星移動。

## 重跑

平常不需要安裝任何東西，CI 只讀固定案例。改動核心或想加大抽樣時，在版本庫外安裝對照套件：

```sh
python -m venv /tmp/crosscheck && /tmp/crosscheck/bin/pip install lunar_python==1.4.8 sxtwl==2.0.7
npm install --prefix /tmp/crosscheck iztro@2.7.1
export NODE_PATH=/tmp/crosscheck/node_modules
/tmp/crosscheck/bin/python scripts/crosscheck/run.py --count 300 --seed 7
```

換 `--seed` 會抽到不同的盤。`--write` 重寫 `tests/engine-crosscheck.json`，只有全部一致時才會寫入。兩邊不一致時先查是誰錯，不要直接改 `expected.py` 來配合本站。
