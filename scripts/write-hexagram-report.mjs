import { writeFileSync } from "node:fs";
import { hexagrams } from "../dist/hexagrams.js";
import { hexagramResearch } from "../dist/hexagram-research.js";

const header = `# 搖個籤六十四卦研究報告

查讀日期 2026-11-30。循文王卦序，逐卦核對《周易》卦辭、朱熹《周易本義》、易學網《周易全解》與觀易齋《高島易斷讀本》。逐一核對了 192 頁解讀的卦名或卦序。下文為搖個籤摘要，共 64 條，每條附三份逐卦解讀及一份《周易》原文。

## 讀法

- 朱熹從卦體、爻位、卦象與德性切入。朱熹條目與易學網現代解讀由同一網站提供，作者及文本不同。
- 易學網的現代《周易全解》較常比較訓詁、帛書及異本。資料作者的異讀以「比較」或「提到」呈現。
- 觀易齋是現代整理的《高島易斷》讀本。摘要取其占例與情境應用，引用或考證原作者時回查原書。
- 最後一問為搖個籤設計，用來把卦象轉成可觀察的問題。個別卦象的可讀處，還要配合實際動爻與問題背景。

### 跨卦對照

- **乾、坤**。乾重發起與出手時位，坤重承接與持續。兩卦都要求辨責任與界線。
- **無妄、渙**。這兩卦能看見異本與傳統講法的用字分歧，適合作為查原頁的起點。
- **既濟、未濟**。既濟讀完成後的警戒，未濟讀最後一段的條件。問題分別落在維持和交付。
- **校正方式**。以 \`dist/hexagram-research.js\` 為單一編輯來源，連結保留確切卦頁。若有更好的底本，補充術語、頁碼或公開版本，執行 \`node scripts/write-hexagram-report.mjs\` 重建本報告。

## 逐卦札記
`;
const entries = hexagrams.map((hexagram, index) => {
  const notes = hexagramResearch[index];
  return `### ${hexagram.number}. ${hexagram.name}（上${hexagram.upper}下${hexagram.lower}）

**${notes.theme}**

- **朱熹《周易本義》**　${notes.zhu} [卦頁](${notes.links.zhu})
- **易學網《周易全解》**　${notes.eee} [卦頁](${notes.links.eee})
- **觀易齋《高島易斷讀本》**　${notes.gao} [卦頁](${notes.links.gao})

**給自己的提問**　${notes.prompt} [《周易》原文](${hexagram.source})
`;
});
writeFileSync(new URL("../docs/iching-64-hexagrams.md", import.meta.url), header + "\n" + entries.join("\n"));
