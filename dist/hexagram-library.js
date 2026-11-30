import { artControls, artFigure, setupArtStyle } from "./hexagram-art.js";
import { lineNote } from "./iching-reading.js";
import { hexagrams } from "./hexagrams.js";
import { readingNotes } from "./hexagram-reading.js";
import { esc } from "./text.js";

const faces = { 乾:"天", 坤:"地", 震:"雷", 巽:"風", 坎:"水", 離:"火", 艮:"山", 兌:"澤" };
const $ = selector => document.querySelector(selector);
const linkedHexagram = () => hexagrams[Number(location.hash.slice(1)) - 1];
const current = () => linkedHexagram() ?? hexagrams[0];
const symbols = hexagram => faces[hexagram.upper] + faces[hexagram.lower];

function showIndex() {
  const selected = current();
  const query = $("#hex-search").value.trim();
  const found = hexagrams.filter(hexagram => !query || Number(query) === hexagram.number
    || (symbols(hexagram) + hexagram.name).includes(query)
    || String.fromCodePoint(0x4dbf + hexagram.number) === query);
  $("#hex-list").innerHTML = found.map(hexagram => `<a href="#${hexagram.number}" ${hexagram === selected ? 'aria-current="true"' : ""}>${hexagram.number} ${esc(hexagram.name)}</a>`).join("");
  $("#hex-count").textContent = found.length ? `顯示 ${found.length} 卦` : "沒有符合的卦。";
}
function showEntry() {
  const hexagram = current();
  showIndex();
  const entry = $("#library-entry");
  entry.innerHTML = `<div class="sectionhead art-heading"><span class="redline"></span><h2 tabindex="-1">${hexagram.number} · ${esc(hexagram.name)}</h2><span class="meta">${esc(symbols(hexagram))} · 上${hexagram.upper}下${hexagram.lower}</span>${artControls()}</div>
    <p>${esc(hexagram.judgment)}</p><div class="hex-library-layout">${artFigure(hexagram)}${readingNotes(hexagram, {open:true})}</div>
    <details class="more"><summary>逐爻閱讀</summary><ol class="hex-library-lines">${hexagram.lines.map((line, i) => `<li><p class="hex-text">${esc(line)}</p><p>${esc(lineNote(hexagram, i + 1))}</p></li>`).join("")}</ol></details>`;
  if (linkedHexagram()) {
    entry.scrollIntoView({ block:"start" });
    entry.querySelector("h2").focus({ preventScroll:true });
  }
}
$("#hex-search").addEventListener("input", showIndex);
$("#hex-search").addEventListener("keydown", event => {
  if (event.key === "Enter") $("#hex-list a")?.click();
});
setupArtStyle();
window.addEventListener("hashchange", showEntry);
showEntry();
