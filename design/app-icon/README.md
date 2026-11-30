# 玄觀主畫面圖示

![深青玉與金色卦爻的主畫面圖示，在深淺背景上的縮圖](preview.png)

圖示以生成插畫重畫。深青玉為底，金色卦爻截面以三道粗筆畫呈現，在 29 pt 縮圖下仍可分辨哪一道有斷口。全出血方形底圖交由 iPhone 裁切，主體置於中央。

`icon-1024.webp` 是留存的 1024 px 版本。部署使用 180 px 的 iPhone 主畫面 PNG，以及 192、512 px 的網頁圖示 PNG。後續換圖時，將方形不透明母圖等比輸出為這三個尺寸，覆蓋 `dist/icons/` 下的 PNG。

使用 [Iphone_Icon_AI-skill](https://github.com/yoyoCadence/Iphone_Icon_AI-skill/tree/6c8a13916ff4f12c258e3cb252e597c9b2675acf) 的 `scripts/inject.py` 更新 `dist/index.html` 與 `dist/hexagram-library.html`，參數為 `--name 玄觀 --theme '#163b36' --bg '#052724'`。兩頁同層，沿用相對路徑。執行 `node tests/mobile-install-smoke.mjs` 確認尺寸和快取版本。
