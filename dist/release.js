// 版本與更新公告。新版本加在最前面，再執行 node scripts/stamp-release.mjs 更新 sw.js。
export const releases = [
  {
    version: "2026.12.22",
    date: "2026-12-22",
    title: "梅花體用依原典校正",
    items: [
      "梅花易數的體用判語已逐句對照卷二〈體用總訣〉改正。之前「體克用」寫成「可成，須出力」，原典是「諸事吉」；「用克體」寫成「不利」，原典是「諸事凶」。",
      "補上原典的先後規則：開頭吉、結果凶為「先吉後凶」，反過來為「先凶後吉」。",
      "選財運、升遷、工作、感情或人際時，會引用卷二對應的分類占原文，並附連結。",
      "互卦改為只列生剋關係，不再直接標吉凶。"
    ]
  },
  {
    version: "2026.12.21",
    date: "2026-12-21",
    title: "排盤時間與易經判讀修正",
    items: [
      "海外時區：奇門與八字改按節氣的實際交接時刻判斷。之前在紐約、洛杉磯、倫敦、東京等非 UTC+8 時區，節氣前後約半天內可能排錯陰陽遁、局數或年柱、月柱。",
      "夏令時：奇門、梅花、八字與紫微的時辰一律扣回標準時間，結果會標示扣回多少。",
      "奇門：年干、月干遇甲時，改按所在旬首遁儀，例如甲辰年取壬，與日干、時干同一規則。",
      "梅花：23 點後用年月日時起卦，會提示子初換日時得出的另一卦，請先定好口徑再看結果。",
      "易經：互卦只用在梅花體用，三錢與揲蓍依朱熹變占只讀本卦與變卦。梅花體用改用「用生體」「體克用」等原書用語並附判向。",
      "問點建議改用逐條覆核的主題表，結果頁加列所取的原文。",
      "設定頁的主題選單恢復可用，並新增版本紀錄與檢查更新。",
      "有新版本時，頁面底部會出現「更新」按鈕。"
    ]
  }
];

export const APP_VERSION = releases[0].version;

// 回訪使用者看到上次之後的所有公告；第一次使用的人只看使用聲明，不看更新公告。
export function pendingReleases(seenVersion, returning) {
  if (seenVersion === APP_VERSION) return [];
  if (!seenVersion) return returning ? [releases[0]] : [];
  const index = releases.findIndex(release => release.version === seenVersion);
  return index === -1 ? [releases[0]] : releases.slice(0, index);
}
