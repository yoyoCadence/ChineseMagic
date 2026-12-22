// 問點「可以先做」的主題，按文王卦序，每卦七碼：卦辭，再由初爻到上爻。
// p 暫停待時 · s 協作支援 · c 調整轉折 · l 界線負荷 · t 穩定核對
// 2026-12-22 逐條覆核。選主題的規則與每次改動的原文依據見 docs/iching-theme-review.md。
// 改動單一條目時直接改這張表，不再讓關鍵字規則一次牽動多卦。
export const themeCodes = [
  "tpstpsl", // 1 乾
  "slttltl", // 2 坤
  "lsplsll", // 3 屯
  "tttlstl", // 4 蒙
  "pppllpt", // 5 需
  "ltltctl", // 6 訟
  "tltlptl", // 7 師
  "ssslssl", // 8 比
  "pcclssl", // 9 小畜
  "tttltlt", // 10 履
  "tsttstl", // 11 泰
  "lstlctc", // 12 否
  "sssplst", // 13 同人
  "tttttst", // 14 大有
  "tttttsc", // 15 謙
  "sltlslc", // 16 豫
  "tslttst", // 17 隨
  "cccclct", // 18 蠱
  "tttctst", // 19 臨
  "ttttstt", // 20 觀
  "tlttttl", // 21 噬嗑
  "ttttstt", // 22 賁
  "llllltt", // 23 剝
  "ccccctl", // 24 復
  "tttltpl", // 25 无妄
  "tpptttt", // 26 大畜
  "tlllspt", // 27 頤
  "lttlltl", // 28 大過
  "llplsll", // 29 坎
  "tttlltl", // 30 離
  "ttplttl", // 31 咸
  "tltlctl", // 32 恆
  "tltlttt", // 33 遯
  "tltlttp", // 34 大壯
  "spssltc", // 35 晉
  "llslttl", // 36 明夷
  "tltctst", // 37 家人
  "ststsss", // 38 睽
  "spllsss", // 39 蹇
  "tttlstt", // 40 解
  "tsttcts", // 41 損
  "tstsssl", // 42 益
  "tlttctl", // 43 夬
  "lltllpt", // 44 姤
  "ssstttt", // 45 萃
  "ssttstl", // 46 升
  "tlslstc", // 47 困
  "tllsttt", // 48 井
  "cpptcct", // 49 革
  "ccttltt", // 50 鼎
  "ttpllll", // 51 震
  "plllltt", // 52 艮
  "tttlctt", // 53 漸
  "lttlptl", // 54 歸妹
  "tstlssl", // 55 豐
  "tlslttl", // 56 旅
  "sttltcl", // 57 巽
  "tttlllt", // 58 兌
  "tsstttt", // 59 渙
  "lllcttl", // 60 節
  "sssltsl", // 61 中孚
  "llslcpl", // 62 小過
  "ttptltl", // 63 既濟
  "lltlttl" // 64 未濟
];

const specialThemes = { 1: "s", 2: "t" }; // 乾用九群龍分權、坤用六長久持守
const names = { p: "pause", s: "support", c: "change", l: "limits", t: "steady" };

export function readingTheme(ref) {
  const code = ref.kind === "special" ? specialThemes[ref.hexagram.number]
    : themeCodes[ref.hexagram.number - 1][ref.position ?? 0];
  return names[code];
}
