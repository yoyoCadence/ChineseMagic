# 玄觀主畫面圖示

![深淺桌布與兩個圖示設計比較](preview.png)

玄觀沿用工作台品牌的「玄」字，原先的朱砂印轉為宣紙底及朱砂字。字形以 SVG 筆畫繪成。比較稿是青綠底的刻字銅錢，取自三錢起卦。採用朱砂印是因為 29 pt 縮圖仍能辨認「玄」字，與網站原有字印也一致。鄰圖使用深淺桌布上的模擬圖示，構圖參考另查 App Store 的 Yi Jing Divination、觀物、易羅、易爻。

從 [Iphone_Icon_AI-skill](https://github.com/yoyoCadence/Iphone_Icon_AI-skill/tree/6c8a13916ff4f12c258e3cb252e597c9b2675acf) 使用品牌擷取、PNG 匯出、尺寸驗證與 HTML 整合。這一版使用 Inkscape 轉出 PNG。圖示在驗證器有 6.2:1 主體對比，版心置中、無透明像素。預覽和 1024 px 母圖留在此目錄。

## 重建

在本專案根目錄，以該 repo 的 `scripts/render.js` 讀取 `dist/icons/icon.svg` 的工作副本，用 `--out dist/icons --preview-dir design/app-icon --label 玄觀` 匯出。用 `scripts/validate.py` 驗證母圖。再以 `scripts/inject.py` 更新 `dist/index.html` 與 `dist/hexagram-library.html`，使用 `--name 玄觀 --theme '#163b36' --bg '#FAEFDA'`。兩頁同層，圖示與 manifest 均使用相對路徑。重新執行 `node tests/mobile-install-smoke.mjs` 確認尺寸與快取版本。
