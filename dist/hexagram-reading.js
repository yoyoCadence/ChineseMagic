import { artFigure } from "./hexagram-art.js";
import { hexagramResearch } from "./hexagram-research.js";
import { readingTextHTML } from "./iching-reading.js";
import { esc } from "./text.js";

const sources = [
  ["zhu", "朱熹《周易本義》"],
  ["eee", "易學網《周易全解》"],
  ["gao", "觀易齋《高島易斷讀本》"]
];
const link = (href, label) => `<a href="${esc(href)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a>`;

export function readingNotes(hexagram, { open = false, role, art = false, lead } = {}) {
  const notes = hexagramResearch[hexagram.number - 1];
  return `<section class="hex-reading">
    ${role ? `<p class="meta">${esc(role)} · ${hexagram.number} ${esc(hexagram.name)}</p>` : ""}
    ${lead ? `<p class="hint">${esc(lead)}</p>` : ""}
    <h3>${esc(notes.theme)}</h3>
    ${art ? artFigure(hexagram, true) : ""}
    ${readingTextHTML({ hexagram, kind:"judgment", text:hexagram.judgment })}
    <details class="more"${open ? " open" : ""}>
      <summary>朱熹、易學網與高島的讀法摘要</summary>
      <dl class="source-readings">${sources.map(([id, label]) => `<dt>${esc(label)}</dt><dd>${esc(notes[id])}</dd>`).join("")}</dl>
    </details>
    <p class="reading-question">${esc(notes.prompt)}</p>
    <p class="meta reading-links">${sources.map(([id, label]) => link(notes.links[id], label)).join("")} ${link(hexagram.source, "《周易》原文")}</p>
    ${role ? `<a class="meta" href="hexagram-library.html#${hexagram.number}">看此卦的研究條目 →</a>` : ""}
  </section>`;
}
