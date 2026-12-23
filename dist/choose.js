// 「怎麼選」頁：從想問的事出發，帶著問題去對的那一套。
import { esc } from "./text.js";

// 每個範例是 [提問, 主題]。易經的主題是 iching-topics.js 的代號，其他是表單上的主題名稱。
export const choices = [
  { kind: "iching", ask: "這件事，我該怎麼做？", fit: "有一件具體的事拿不定主意。看目前的處境，和可以先做什麼。", need: "只要一個問題",
    examples: [["要不要換工作？", "project"], ["該不該主動提加薪？", "promotion"], ["該不該先開口道歉？", "relationship"], ["這個合作要不要接？", "project"]] },
  { kind: "qimen", ask: "現在動手，時候對嗎？", fit: "事情已經想做了，想知道現在適不適合，或今天哪個時辰比較好。", need: "只要現在的時間，會自動填好",
    examples: [["這次提案，現在適合送出去嗎？", "其他事情"], ["現在去催那筆款，要得回來嗎？", "求財收款"], ["今天適合找他談嗎？", "見人談事"]] },
  { kind: "bazi", ask: "今年和這十年，輪到什麼？", fit: "不是問一件事，是看一段時間：工作、錢、感情，哪一塊會浮上來。", need: "出生年月日和時辰",
    examples: [["今年的力氣該放在哪裡？", "今年整體"], ["我的工作，哪幾年會有變化？", "工作事業"]] },
  { kind: "ziwei", ask: "我的工作、錢、感情，各是什麼樣子？", fit: "把生活分成十二塊，一塊一塊看助力和阻力在哪。", need: "出生年月日和時辰",
    examples: [["我的工作有哪些助力？", "工作事業"], ["感情裡我要留意什麼？", "感情婚姻"]] }
];

export function chooseHTML(systems) {
  return `<h2>你想問哪一種？</h2><div class="indexgrid choose">${choices.map(({ kind, ask, fit, need, examples }) => `<article>
 <h3>${esc(ask)}</h3><p><b>${esc(systems[kind].title)}</b>　${esc(fit)}</p><p class="hint">需要：${esc(need)}</p>
 <p class="choose-label" id="try-${kind}">點一題直接試</p><div class="choose-examples" role="group" aria-labelledby="try-${kind}">${examples.map(([question, topic]) => `<button class="secondarybtn" data-ask="${kind}" data-topic="${esc(topic)}">${esc(question)}</button>`).join("")}</div>
 <p><button class="linebtn" data-use="${kind}">自己寫問題</button></p></article>`).join("")}</div>
 <p class="note">不知道出生時辰？八字和紫微會排錯，先用易經或奇門。</p>
 <details class="more"><summary>各套怎麼排</summary>${choices.map(({ kind }) => `<p><b>${esc(systems[kind].title)}</b>　${esc(systems[kind].desc)}<span class="hint">（${esc(systems[kind].rule)}）</span>${systems[kind].source ? ` <a href="${esc(systems[kind].source)}" rel="noopener" target="_blank">查閱《周易》 ↗</a>` : ""}</p>`).join("")}</details>
 <p><a href="hexagram-library.html">瀏覽六十四卦卡片庫 →</a></p>
 <p class="hint">盤都在你的裝置上排，站內的話依固定規則產生。想要開放式的解讀，可以複製解讀稿貼給自己的 AI。涉及金錢、健康或工作的決定，請另外核對事實。</p>`;
}
