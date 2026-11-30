import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hexagrams } from "../dist/hexagrams.js";
import { hexagramResearch } from "../dist/hexagram-research.js";
import { readingNotes } from "../dist/hexagram-reading.js";

assert.equal(hexagramResearch.length, 64);
const report = readFileSync(new URL("../docs/iching-64-hexagrams.md", import.meta.url), "utf8");
assert.equal([...report.matchAll(/^### \d+\. /gm)].length, 64);
const pages = new Set();

for (const [index, hexagram] of hexagrams.entries()) {
  const note = hexagramResearch[index];
  assert.equal(note.number, hexagram.number);
  assert.ok(note.theme && note.prompt);
  assert.match(report, new RegExp(`^### ${hexagram.number}\\. ${hexagram.name}（`, "m"));
  const html = readingNotes(hexagram, { open: true, role: "本卦" });
  assert.match(html, /<details class="more" open>/);
  assert.ok(html.includes(`hexagram-library.html#${hexagram.number}`));
  assert.ok(html.includes(hexagram.source));

  for (const [source, origin] of [
    ["eee", "https://www.eee-learning.com"],
    ["zhu", "https://www.eee-learning.com"],
    ["gao", "https://gaodaoyijing.com"]
  ]) {
    const page = new URL(note.links[source]);
    assert.equal(page.origin, origin);
    assert.ok(!pages.has(page.href));
    assert.ok(note[source] && html.includes(page.href) && report.includes(page.href));
    pages.add(page.href);
  }
  assert.equal(new URL(note.links.zhu).pathname, `/book/juicy${String(hexagram.number).padStart(2, "0")}`);
}

assert.equal(pages.size, 192);
console.log("64 research entries, 192 distinct commentary URLs and the generated report passed.");
