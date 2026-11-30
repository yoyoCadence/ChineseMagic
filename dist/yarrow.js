import { castHexagram, linePositions, lineTypes } from "./iching.js";

const initialStalks = 49;
const turnsPerLine = 3;
export const turnsPerCast = 6 * turnsPerLine;
const source = "https://zh.wikisource.org/zh-hant/原本周易本義_(四庫全書本)/卷末下";
const remainder = count => count % 4 || 4;

export function yarrowTurn(total, left) {
  const right = total - left;
  if (!Number.isInteger(total) || !Number.isInteger(left) || total < 2 || total > initialStalks || left < 1 || right < 2) {
    throw new Error("左堆至少一策，右堆至少兩策，右堆須留一策供掛一。");
  }
  const leftRemainder = remainder(left);
  const rightRemainder = remainder(right - 1);
  const removed = 1 + leftRemainder + rightRemainder;
  return { total, left, right, leftRemainder, rightRemainder, removed, remaining: total - removed };
}

export function yarrowProgress(turns) {
  const round = turns.length % turnsPerLine;
  return {
    line: Math.floor(turns.length / turnsPerLine),
    round,
    total: round === 0 ? initialStalks : turns.at(-1).remaining
  };
}

export function castYarrow(turns) {
  if (turns.length !== turnsPerCast) throw new Error("請記完十八變再排卦。");
  const verified = [];
  for (const entry of turns) {
    verified.push(yarrowTurn(yarrowProgress(verified).total, entry.left));
  }
  const values = verified.filter((_, i) => i % turnsPerLine === 2).map(turn => turn.remaining / 4);
  return { ...castHexagram(values), method: "yarrow-shiyi-physical-v1", yarrow: { turns: verified } };
}

export function yarrowForm() {
  return `<div id="yarrow-controls" hidden>
    <details class="more" open><summary>實物揲蓍怎麼做</summary>
      <ol class="yarrow-guide">
        <li>準備五十根蓍策，取一根另放。每爻從其餘四十九根開始。</li>
        <li>親手分為左右兩堆，從右堆掛出一策。</li>
        <li>左右兩堆分別以四策一組數過。剛好整除時最後一組四策算餘數。把左右餘策和掛出的一策移開。</li>
        <li>把兩堆數過的策合回，供同一爻的下一變使用。三變成一爻，下一爻重新用四十九策。</li>
      </ol>
      <p class="hint">用你原先分出的左堆數量驗算。依據 <a href="${source}" target="_blank" rel="noopener">朱熹《周易本義．筮儀》 ↗</a>。</p>
    </details>
    <p id="yarrow-progress" class="note" aria-live="polite"></p>
    <div class="field"><label for="yarrow-left">原先分出的左堆策數</label><input id="yarrow-left" type="number" min="1" step="1" required disabled></div>
    <p id="yarrow-last" class="hint" aria-live="polite"></p>
    <button type="button" class="linebtn" id="undo-yarrow" hidden>更正上一變</button>
  </div>`;
}

export function describeYarrowTurn(turn) {
  return `左堆 ${turn.left}、右堆 ${turn.right}。右掛一，左餘 ${turn.leftRemainder}、右餘 ${turn.rightRemainder}，移開 ${turn.removed}，合回 ${turn.remaining} 策。`;
}

export function yarrowTrace(result) {
  const turns = result.yarrow.turns;
  return `<details class="more"><summary>大衍揲蓍 · 十八變紀錄</summary>
    <p class="hint">每三變合成一爻，按初爻至上爻記錄。值由第三變的剩策除以四取得。</p>
    ${linePositions.map((position, i) => {
      const value = result.values[i];
      const rounds = turns.slice(i * turnsPerLine, (i + 1) * turnsPerLine);
      return `<h3>${position} · ${value} ${lineTypes[value]}</h3><ol class="yarrow-guide">${rounds.map(turn => `<li>${describeYarrowTurn(turn)}</li>`).join("")}</ol>`;
    }).join("")}
    <p><a href="${source}" target="_blank" rel="noopener">《周易本義．筮儀》 ↗</a></p></details>`;
}
