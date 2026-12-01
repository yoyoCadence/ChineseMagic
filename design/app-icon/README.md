# 搖個籤主畫面圖示

![薄荷綠與紅籤筒圖示，在深淺背景上的縮圖](preview.png)

以選定的薄荷綠紅籤筒圖案，輸出工作台與圖鑑的 48 px 品牌圖示、180 px iPhone 主畫面 PNG，以及 192、512 px 的網頁圖示 PNG。留存的 `icon-1024.webp` 是從候選圖選中的方形原圖等比輸出的版本。

使用 [Iphone_Icon_AI-skill](https://github.com/yoyoCadence/Iphone_Icon_AI-skill/tree/6c8a13916ff4f12c258e3cb252e597c9b2675acf) 的 `scripts/inject.py` 更新 `dist/index.html` 與 `dist/hexagram-library.html`，參數為 `--name 搖個籤 --theme '#eaf9f1' --bg '#eaf9f1'`。同步更新兩頁的品牌圖示快取版本。執行 `node tests/mobile-install-smoke.mjs` 確認圖示、名稱和快取版本。
