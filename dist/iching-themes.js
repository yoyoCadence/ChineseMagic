// 問點「可以先做」的主題，按文王卦序，每卦七碼：卦辭，再由初爻到上爻。
// p 暫停待時 · s 協作支援 · c 調整轉折 · l 界線負荷 · t 穩定核對
// 2026-12-09 由舊版關鍵字規則一次產生，再逐條人工覆核與判向衝突或多重命中的 33 條，改正其中 14 條。
// 改動單一條目時直接改這張表，不再讓關鍵字規則一次牽動多卦。
export const themeCodes = [
  "tpttptl", // 1 乾
  "slttttl", // 2 坤
  "lsplstl", // 3 屯
  "tttlltt", // 4 蒙
  "pttllpt", // 5 需
  "ttltttl", // 6 訟
  "tltlttl", // 7 師
  "tstlstl", // 8 比
  "tttltsl", // 9 小畜
  "tttltlt", // 10 履
  "tsttstl", // 11 泰
  "lstpctc", // 12 否
  "stssltt", // 13 同人
  "tttttst", // 14 大有
  "ctttttc", // 15 謙
  "tltlslc", // 16 豫
  "tstttst", // 17 隨
  "ttlcltt", // 18 蠱
  "tttcttt", // 19 臨
  "ttttstt", // 20 觀
  "ttttttl", // 21 噬嗑
  "ttttttt", // 22 賁
  "llltltt", // 23 剝
  "tctcttl", // 24 復
  "tttlttl", // 25 无妄
  "tpttttt", // 26 大畜
  "tlllspt", // 27 頤
  "lttlltl", // 28 大過
  "llplsll", // 29 坎
  "tttlltl", // 30 離
  "ttplttl", // 31 咸
  "cltlttl", // 32 恒
  "tlttttt", // 33 遯
  "tltlttp", // 34 大壯
  "ststltc", // 35 晉
  "lltlttl", // 36 明夷
  "tltcttt", // 37 家人
  "stttsss", // 38 睽
  "tpllsts", // 39 蹇
  "tttlstt", // 40 解
  "tstttts", // 41 損
  "tstsssl", // 42 益
  "tlttctl", // 43 夬
  "lttllct", // 44 姤
  "tsttttt", // 45 萃
  "tsttstl", // 46 升
  "tlslttc", // 47 困
  "tlltttt", // 48 井
  "ccptctt", // 49 革
  "ctttltt", // 50 鼎
  "ttplllt", // 51 震
  "plllttt", // 52 艮
  "tttlctt", // 53 漸
  "lttlttl", // 54 歸妹
  "tstlstl", // 55 豐
  "tlslttl", // 56 旅
  "tttlttl", // 57 巽
  "tttltlt", // 58 兌
  "ttttttt", // 59 渙
  "lllcttl", // 60 節
  "ssslttl", // 61 中孚
  "lltlctl", // 62 小過
  "ttptltl", // 63 既濟
  "tlttttt" // 64 未濟
];

const specialThemes = { 1: "s", 2: "t" }; // 乾用九群龍分權、坤用六長久持守
const names = { p: "pause", s: "support", c: "change", l: "limits", t: "steady" };

export function readingTheme(ref) {
  const code = ref.kind === "special" ? specialThemes[ref.hexagram.number]
    : themeCodes[ref.hexagram.number - 1][ref.position ?? 0];
  return names[code];
}
