// 易經提問欄的提示：問法不適合時建議怎麼改，正常的問題不打擾。
import assert from "node:assert/strict";
import { choices } from "../dist/choose.js";
import { defaultHint, questionHint } from "../dist/question-help.js";
import { trad } from "../dist/text.js";

const cases = {
  號碼: ["這檔股票會漲嗎？", "下期樂透號碼", "我今年會賺多少", "會跌嗎"],
  日期: ["我什麼時候會升官？", "他多久會回我", "哪一年結婚", "幾號去比較好"],
  兩件事: ["A 還是 B？", "要去台北還是高雄", "該不該去？要不要帶人？", "先買房還是先結婚？"],
  自己能做的事: ["他會不會回來？", "這次面試會過嗎", "提案會成嗎"]
};
for (const [word, questions] of Object.entries(cases)) for (const question of questions) assert.match(questionHint(question), new RegExp(word), question);

// 這些都是好問題，或只是剛好用到同樣的字。
for (const question of ["", "  ", "要不要換工作？", "我還是該去嗎？", "工作三年了，要不要換？", "漲價後要不要續約？", "媽媽跌倒，我該請假嗎？", "我該怎麼跟爸爸談", "這週要不要答應接下新專案？",
  ...choices.find(choice => choice.kind === "iching").examples.map(([text]) => text)]) assert.equal(questionHint(question), defaultHint, question);

const hints = Object.values(cases).map(([question]) => questionHint(question));
assert.equal(new Set(hints).size, hints.length);
for (const hint of hints) {
  assert.equal(trad(hint), hint);
  assert.ok(hint.length <= 45, "手機上最多兩行：" + hint);
}
console.log("Question hints appear only when rephrasing helps.");
