import { readingTopic, topicFocusHTML, topicLabel, topicOptions } from "./iching-topics.js";
import { artControls, artFigure } from "./hexagram-art.js";
import { defaultHint } from "./question-help.js";
import { lineNote, readingFocusHTML, referenceLabel, selectIChingReading } from "./iching-reading.js";
import { readingNotes } from "./hexagram-reading.js";
import { hexagrams } from "./hexagrams.js";
import { esc, trad } from "./text.js";

const byPattern = new Map(hexagrams.map(hexagram => [hexagram.pattern, hexagram]));
export const linePositions = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
export const lineTypes = { 6: "老陰", 7: "少陽", 8: "少陰", 9: "老陽" };
export const exampleValues = Object.freeze([7, 9, 8, 7, 6, 8]);
// 互卦的取用跟著起卦法走：朱熹變占只取本卦、之卦；梅花體用才把互卦當作事情的中段。
export const mutualPolicy = "此法依朱熹《易學啟蒙》變占，只取本卦與之卦的卦辭、爻辭，不另取互卦。互卦屬梅花體用法，用來看事情的中段。兩套方法分開使用，判讀依據才清楚。";
const meihuaMutualNote = "梅花取互卦上下兩卦的五行對照體卦，看事情中段，判斷見上方「體、用與後續變化」。以下是互卦卦辭的各家讀法，只作參考，不取代體用判斷。";

export function tossCoins() {
  return Array.from(crypto.getRandomValues(new Uint8Array(3)), byte => 2 + (byte & 1));
}

export function castHexagram(values) {
  if (!Array.isArray(values) || values.length !== 6 || !values.every(value => Number.isInteger(value) && value >= 6 && value <= 9)) {
    throw new Error("請從初爻到上爻，依序填入六個 6、7、8 或 9。");
  }
  const lines = values.map((value, index) => ({
    position: index + 1,
    value,
    yang: value === 7 || value === 9,
    moving: value === 6 || value === 9
  }));
  const pattern = lines.map(line => Number(line.yang)).join("");
  const transformed = lines.map(line => Number(line.yang !== line.moving)).join("");
  return {
    method: "three-coins-v1",
    values: [...values],
    lines,
    primary: byPattern.get(pattern),
    changed: transformed === pattern ? null : byPattern.get(transformed)
  };
}

export function ichingDetails(result) {
  const { primary, changed, lines } = result;
  return {
    grid: "bgrid",
    metrics: [`本卦 ${primary.number} ${primary.name}`, changed ? `變卦 ${changed.number} ${changed.name}` : "無動爻"],
    question: "如果採用卦辭提醒的角度，我會觀察哪項具體跡象來修正判斷？",
    tiles: lines.map((line, index) => ({
      top: linePositions[index],
      main: lineTypes[line.value],
      center: line.moving,
      detail: [["爻辭", primary.lines[index]], ["搖個籤讀法提示", lineNote(primary, line.position)], ["變化", line.moving ? (line.yang ? "陽轉陰" : "陰轉陽") : "此爻未變"]]
    }))
  };
}

function castSummary(result, reading, extras) {
  const { primary, changed } = result;
  return `<div class="cast-summary">
    <div class="cast-result-heading">${artFigure(primary, true)}<div>
      <p class="cast-result-meta">本次卦象 · 第 ${primary.number} 卦</p>
      <h2 id="cast-result-title" tabindex="-1">${esc(trad(primary.name))}</h2>
      <p class="cast-result-meta">${changed ? "變卦 " + esc(trad(changed.name)) : "無動爻"}</p>
    </div></div>
    ${extras.question ? `<p class="cast-question"><strong>占問</strong>　${esc(extras.question)}</p>` : ""}
    ${(extras.notices ?? []).map(text => `<p class="note cast-notice" role="note">${esc(text)}</p>`).join("")}
    <section class="cast-answer" aria-labelledby="cast-action-title">
      <div class="cast-answer-head"><h3 id="cast-action-title">${readingTopic(extras.topic) === "general" ? "結果" : esc(topicLabel(extras.topic)) + "結果"}</h3><label for="result-topic">問點</label><select id="result-topic">${topicOptions(extras.topic)}</select></div>
      <div id="topic-analysis" aria-live="polite">${topicFocusHTML(reading, extras.topic)}</div>
    </section>
    <section class="cast-read-next" aria-labelledby="cast-read-title">
      <h3 id="cast-read-title">系統選出的卦爻</h3>
      <ul>${reading.references.map((ref, i) => `<li><strong>${reading.tiyong ? "參讀" : i ? "兼讀" : "主讀"}</strong>　${esc(trad(referenceLabel(ref)))}</li>`).join("")}</ul>
      ${reading.tiyong ? '<p class="hint">先到完整解析看體用與五行，再對照動爻。</p>' : ""}
    </section>
    <div class="cast-result-actions"><button class="primary" id="writenote" type="button">儲存到我的手記</button><button class="secondarybtn" id="new-cast" type="button">問另一件事</button><button class="secondarybtn" id="share-cast" type="button">做成圖片分享</button></div>
  </div>`;
}

export function ichingChart(result, demo, extras = {}) {
  const { primary, changed, lines } = result;
  const reading = extras.reading ?? selectIChingReading(result);
  function figure(title, hexagram, original) {
    const side = original ? "primary" : "changed";
    const selected = new Set(reading.references.filter(ref => ref.side === side).map(ref => ref.position));
    return `<div class="hex-figure"><span class="tag">${title}</span>
      <h3>${hexagram.number} · ${esc(hexagram.name)}</h3>
      <p class="meta">上${hexagram.upper} · 下${hexagram.lower}</p>
      ${artFigure(hexagram)}
      <div class="hex-lines" aria-label="${title}六爻，由上往下顯示">${[...lines].reverse().map((line, index) => {
        const label = linePositions[line.position - 1];
        const yin = hexagram.pattern[5 - index] === "0";
        const focus = selected.has(line.position);
        return `<button class="hex-line ${line.moving ? "moving" : ""}${focus ? " yao-selected" : ""}" type="button" data-hex-line="${line.position - 1}" data-hex-side="${side}" aria-label="${label}，${yin ? "陰爻" : "陽爻"}${line.moving ? "，動爻" : ""}${focus ? "，本次選讀" : ""}"><span>${label}</span><i class="${yin ? "broken" : ""}" aria-hidden="true"></i><small>${original && !result.calculation ? line.value : ""}${line.moving ? " 動" : ""}</small></button>`;
      }).join("")}</div>
      <p class="hex-text">${esc(hexagram.judgment)}</p>
      <a class="meta" href="${esc(hexagram.source)}" rel="noopener" target="_blank">《周易》原文 ↗</a>
    </div>`;
  }
  const detailed = `<div class="sectionhead art-heading"><span class="redline"></span><h2>${demo ? "示範卦象" : "完整解析"}</h2>${artControls()}</div>
  <p class="chartintro">${extras.methodLabel ? esc(extras.methodLabel) + " · " : ""}初爻在圖底部。點選任一爻，可看原文與讀法提示。</p>
  ${readingFocusHTML(reading)}
  <div class="hex-pair">${figure("本卦", primary, true)}${changed ? figure("變卦", changed, false) : '<div class="hex-empty">六爻皆靜，讀本卦卦辭。</div>'}</div>
  ${result.calculation ? "" : `<p class="hint method-note">${esc(mutualPolicy)}</p>`}
  ${extras.trace ?? ""}
  <div class="sectionhead"><h2>各家解讀</h2><a class="meta tag" href="hexagram-library.html#${primary.number}">六十四卦研究報告 →</a></div>
  ${readingNotes(primary, {role:"本卦", open:!demo})}
  ${changed ? readingNotes(changed, {role:"變卦"}) : ""}
  ${result.mutual ? readingNotes(result.mutual, {role:"互卦 · 中段參考", art:true, lead:meihuaMutualNote}) : ""}
  <div id="chartactions" class="actions"><button class="secondarybtn" id="ai">複製 AI 解讀稿</button><button class="linebtn" id="raw">完整卦象 JSON</button></div>`;
  return demo ? detailed : `${castSummary(result, reading, extras)}
    <details class="cast-full-reading"><summary>查看完整解析與卦卡</summary>${detailed}</details>`;
}

export function ichingForm(extraFields = "") {
  return `<div class="field cast-ask" id="cast-question">
    <label for="question">你想問什麼？</label><textarea id="question" maxlength="500" rows="2" placeholder="例如：這週要不要答應接下新專案？" aria-describedby="question-purpose"></textarea>
    <p class="hint" id="question-purpose" aria-live="polite">${defaultHint}</p>
  </div>
  <div class="field cast-topic"><label for="cast-topic">哪方面的事？</label><select id="cast-topic">${topicOptions()}</select></div>
  <button class="primary cast-start" type="button" id="instant-cast" aria-describedby="instant-hint">一鍵起卦 <span aria-hidden="true">→</span></button>
  <p id="instant-hint" class="cast-start-hint"></p>
  <p id="error" role="alert" class="err"></p>
  <details class="cast-option" id="cast-settings"><summary>起卦方式與手動操作 <span id="cast-method-name"></span></summary>
  <div class="field"><label for="castmethod">起卦方式</label><select id="castmethod" aria-describedby="cast-method-order"><option value="yarrow">大衍揲蓍 · 實物記錄</option><option value="manual">三錢 · 實擲六爻</option><option value="meihua-time">梅花 · 年月日時</option><option value="meihua-observation">梅花 · 兩次觀察取數</option><option value="coins">三錢 · 電腦模擬</option></select>
    <details class="more" id="cast-method-order"><summary>為什麼預設大衍揲蓍？</summary>
      <p class="hint">依古籍依據與實作保留的步驟排序。揲蓍依《繫辭上》及朱熹《筮儀》記錄十八變。實擲三錢保留本人投擲，梅花依《梅花易數》卷一取時或取數。電腦模擬放在最後。</p>
      <p class="hint">這是傳統依據的排序，尚無可比較的預測準確率。</p>
      <p class="hint"><a href="https://zh.wikisource.org/zh-hant/原本周易本義_(四庫全書本)/卷末下" target="_blank" rel="noopener">《周易本義》</a> · <a href="https://zh.wikisource.org/zh-hant/梅花易數/卷一" target="_blank" rel="noopener">《梅花易數》卷一</a></p>
    </details></div>
  <div id="coin-progress"><p class="hint">背面計 3，字面計 2。從初爻開始，每次擲三枚銅錢並記下總和。</p><p id="tosslog" aria-live="polite" class="note">等待擲出初爻</p></div>
  <div id="manual-lines" class="manual-lines" hidden>${linePositions.map((label, i) => `<div class="field"><label for="hexvalue-${i}">${label}</label><select id="hexvalue-${i}" disabled required><option value="">選擇</option>${Object.entries(lineTypes).map(([value, label]) => `<option value="${value}">${value} · ${label}</option>`).join("")}</select></div>`).join("")}</div>
  ${extraFields}
  <button class="secondarybtn full" id="submit" type="submit">記下這一變</button>
  <details class="more"><summary>三錢法與原文來源</summary><p class="hint">6 老陰與 9 老陽是動爻，變卦中翻轉陰陽。7 少陽與 8 少陰維持原狀。前三爻組下卦，後三爻組上卦。</p><p class="hint"><a href="https://hexadecimal.uoregon.edu/ching/explain.html" target="_blank" rel="noopener">奧勒岡大學站點的起卦規則</a> · <a href="https://zh.wikisource.org/wiki/周易" target="_blank" rel="noopener">維基文庫《周易》</a></p></details></details>
  <button class="linebtn" type="button" id="resetcast" hidden>重新起卦</button>`;
}
