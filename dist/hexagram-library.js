import { artControls, artFigure, setupArtStyle } from "./hexagram-art.js";
import { lineNote, readingTextHTML } from "./iching-reading.js";
import { hexagrams } from "./hexagrams.js";
import { readingNotes } from "./hexagram-reading.js";
import { esc } from "./text.js";

const faces = { 乾:"天", 坤:"地", 震:"雷", 巽:"風", 坎:"水", 離:"火", 艮:"山", 兌:"澤" };
const $ = selector => document.querySelector(selector);
const linkedHexagram = () => /^#\d{1,2}$/.test(location.hash) ? hexagrams[Number(location.hash.slice(1)) - 1] : undefined;
const symbols = hexagram => faces[hexagram.upper] + faces[hexagram.lower];

function showIndex() {
  const selected = linkedHexagram();
  const query = $("#hex-search").value.trim();
  const found = hexagrams.filter(hexagram => !query || Number(query) === hexagram.number
    || (symbols(hexagram) + hexagram.name).includes(query)
    || String.fromCodePoint(0x4dbf + hexagram.number) === query);
  $("#hex-list").innerHTML = found.map(hexagram => `<li><a class="hex-card" href="#${hexagram.number}" ${hexagram === selected ? 'aria-current="true"' : ""}>
    ${artFigure(hexagram)}<span class="hex-card-title"><strong>${esc(hexagram.name)}</strong><span class="meta">${hexagram.number} · ${esc(symbols(hexagram))}</span></span>
    </a></li>`).join("");
  $("#hex-count").textContent = found.length ? `顯示 ${found.length} 卦` : "沒有符合的卦。";
}
function showEntry() {
  const hexagram = linkedHexagram();
  const entry = $("#library-entry");
  $("#hex-list a[aria-current]")?.removeAttribute("aria-current");
  entry.hidden = !hexagram;
  if (!hexagram) {
    entry.replaceChildren();
    if (location.hash === "#cards") {
      $("#cards").scrollIntoView({ block:"start" });
      $("#cards-title").focus({ preventScroll:true });
    }
    return;
  }
  $(`#hex-list a[href="#${hexagram.number}"]`)?.setAttribute("aria-current", "true");
  entry.innerHTML = `<a class="gallery-back" href="#cards">← 返回卡片庫</a>
    <div class="sectionhead art-heading"><span class="redline"></span><h2 tabindex="-1">${hexagram.number} · ${esc(hexagram.name)}</h2><span class="meta">${esc(symbols(hexagram))} · 上${hexagram.upper}下${hexagram.lower}</span>${artControls()}</div>
    <div class="hex-library-layout">${artFigure(hexagram)}${readingNotes(hexagram)}</div>
    <details class="more"><summary>逐爻閱讀</summary><ol class="hex-library-lines">${hexagram.lines.map((line, i) => `<li>${readingTextHTML({ hexagram, kind:"line", position:i + 1, text:line, note:lineNote(hexagram, i + 1) })}</li>`).join("")}</ol></details>`;
  entry.scrollIntoView({ block:"start" });
  entry.querySelector("h2").focus({ preventScroll:true });
}
$("#hex-search").addEventListener("input", showIndex);
$("#hex-search").addEventListener("keydown", event => {
  if (event.key === "Enter") $("#hex-list a")?.click();
});
setupArtStyle();
$("#gallery-style").innerHTML = artControls();
$("#hex-list").addEventListener("click", event => {
  const card = event.target.closest("a");
  if (card?.getAttribute("href") === location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    $("#library-entry").scrollIntoView({ block:"start" });
    $("#library-entry h2").focus({ preventScroll:true });
  }
});
window.addEventListener("hashchange", showEntry);
showIndex();
showEntry();
