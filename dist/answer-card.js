// 結論卡片的共用版型。奇門、八字、紫微都用這一張：先回答，再說怎麼看出來的。
import { esc } from "./text.js";

const badge = ({ label, tone }) => `<span class="reading-verdict" data-tone="${tone}">${esc(label)}</span>`;
const line = ([name, answer]) => `<div class="answer-line"><h3>${esc(name)}</h3><div><p>${badge(answer)}</p><p>${esc(answer.text)}</p></div></div>`;

// lines 是 [標題, { label, tone, text }] 的清單。middle 是已經處理過的 HTML。
export function answerCard({ question, demo, lines, middle = "", first, hints = [], basis, quotes }) {
  const sources = quotes.map(q => `<blockquote><p>${esc(q.text)}</p><a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.title)} ↗</a></blockquote>`).join("");
  return `<section class="answer-card" aria-label="結論">
 ${question ? `<p class="answer-question"><small>${demo ? "範例提問" : "你問的是"}</small> ${esc(question)}</p>` : ""}
 ${lines.map(line).join("")}
 ${middle}
 <p class="answer-first"><b>可以先做</b> ${esc(first)}</p>
 ${["這是古籍的看法，不保證結果。", ...hints].map(hint => `<p class="hint">${esc(hint)}</p>`).join("")}
 <details class="more"><summary>怎麼看出來的</summary><p>${esc(basis)}</p>${sources}<p class="hint">「可以先做」是現代的建議，不是原典的話。</p></details>
</section>`;
}
export const moneyHint = "只用來想收款、談價和收支，不用來判斷買賣什麼或什麼價位。";
