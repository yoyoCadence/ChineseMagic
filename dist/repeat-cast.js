// 同一件事重複起卦前的提醒，依據是蒙卦卦辭「初筮告，再三瀆，瀆則不告」。
// 只提醒，不禁止：情況真的改變時，仍然可以再問。
import { isReviewed, noteTitle } from "./note-review.js";
import { esc } from "./text.js";

const noteDays = 30;
const blankMinutes = 10;
const plain = text => text.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
const pairs = text => Array.from({ length: Math.max(text.length - 1, 1) }, (_, index) => text.slice(index, index + 2));

// 「要不要換工作」與「我要不要換工作？」算同一件事，「要不要換手機」不算。
export function sameQuestion(first, second) {
  const [a, b] = [plain(first), plain(second)];
  if (!a || !b) return false;
  if (a === b) return true;
  const rest = pairs(b), size = pairs(a).length + rest.length;
  const shared = pairs(a).filter(pair => { const at = rest.indexOf(pair); if (at >= 0) rest.splice(at, 1); return at >= 0; }).length;
  return 2 * shared / size >= 0.75;
}

// previous 是這個分頁內問過的，新的在前。手記只看 30 天內、還沒寫結果的易經紀錄。
export function findRepeat(question, previous, notes, now = Date.now()) {
  const age = time => now - Date.parse(time);
  if (!plain(question)) {
    const last = previous[0];
    return last && !plain(last.question) && age(last.castAt) < blankMinutes * 60e3 ? last : null;
  }
  const match = item => sameQuestion(question, item.question ?? "");
  const saved = notes.find(note => note.kind === "iching" && !note.demo && !isReviewed(note) && age(note.created) < noteDays * 86400e3 && match(note));
  if (previous.find(match)) return previous.find(match);
  if (!saved) return null;
  const { id, created, hypothesis, evidence, outcome, match: compared, reviewOn, ...record } = saved;
  return { ...record, castAt: record.castAt ?? created, noteId: id };
}

export function repeatHTML(record) {
  const when = new Intl.DateTimeFormat("zh-TW", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(record.castAt));
  const answer = noteTitle({ ...record, question: "" });
  return `<h2>${record.question ? "這件事已經問過了" : "剛剛才起過一卦"}</h2>
    <p>${record.question ? `${esc(when)}問「${esc(record.question)}」，得到${esc(answer)}。` : `上一卦沒有寫問題，得到${esc(answer)}。如果是同一件事，先讀完上一卦。`}</p>
    <div class="note"><p>《周易》蒙卦卦辭：「初筮告，再三瀆，瀆則不告。」</p><p>第一次問會告訴你，一再追問就是輕慢，不再回答。</p></div>
    <p>一直重抽到滿意為止，最後留下的只會是自己想聽的答案。</p>
    <div class="actions"><button class="primary" type="button" id="repeat-back">看上次的結果</button><button class="secondarybtn" type="button" id="repeat-anyway">${record.question ? "情況變了，再問一次" : "是另一件事，繼續"}</button></div>`;
}
