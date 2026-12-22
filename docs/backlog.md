# 待辦

由上往下做。完成就刪掉該項，歷史看 git。規則見 [AGENTS.md](../AGENTS.md)。

## 需要連到原典網站

維基文庫、中國哲學書電子化計劃、識典古籍、易學網在部分開發環境連不到。

1. **梅花體用判向。** `dist/iching-reading.js` 的 `relationship()` 說明是現代摘要，要對照《梅花易數》卷二〈體用總訣〉逐條核對並補出處。
2. **高歧義爻辭。** 依 `docs/iching-reading-research.md` 末段的順序，補頤六三、大過上六、恆六五、井卦、困六三的異讀與出處。
3. **問點主題表。** `dist/iching-themes.js` 有 33 條經過人工覆核，其餘沿用舊規則的結果，尚未逐條對照註家。

## 需要擁有者決定或操作

- 確認部署流程會執行 `python scripts/build.py`，而且 `sw.js` 沒有被長時間快取。
- 在 GitHub 的 Settings → Branches 要求「網站與版本」「排盤核心」「瀏覽器流程」三個檢查通過才能合併 `main`。
