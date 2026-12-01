import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { artControls, artFigure } from "../dist/hexagram-art.js";
import { hexagrams } from "../dist/hexagrams.js";
import { castHexagram, exampleValues, ichingChart } from "../dist/iching.js";

const css = readFileSync(new URL("../dist/hexagram-art.css", import.meta.url), "utf8");
const sheets = new Set();
assert.match(artControls(), /<option value="gta" selected>/);
for (const style of ["gta", "playful", "handpainted", "tarot"]) {
  assert.ok(artControls().includes(`value="${style}"`));
  for (let sheet = 1; sheet <= 4; sheet++) {
    const path = `hexagram-art/${style}-${sheet}.webp`;
    assert.ok(css.includes(`url("${path}")`));
    const file = readFileSync(new URL(`../dist/${path}`, import.meta.url));
    assert.equal(file.toString("ascii", 0, 4), "RIFF");
    assert.equal(file.toString("ascii", 8, 12), "WEBP");
    sheets.add(createHash("sha256").update(file).digest("hex"));
  }
}
assert.equal(sheets.size, 16);

const slots = new Set();
for (const hexagram of hexagrams) {
  const figure = artFigure(hexagram);
  const [, sheet, row, col] = figure.match(/data-sheet="([1-4])" data-row="([0-3])" data-col="([0-3])"/);
  assert.equal((Number(sheet) - 1) * 16 + Number(row) * 4 + Number(col) + 1, hexagram.number);
  assert.ok(figure.includes(`aria-label="${hexagram.name}卦插畫"`));
  assert.match(figure, /<figcaption>[^<>]+<\/figcaption>/);
  slots.add(`${sheet}:${row}:${col}`);
}
assert.equal(slots.size, 64);

const result = castHexagram(exampleValues);
const chart = ichingChart({ ...result, mutual: hexagrams[63] }, false);
for (const name of ["歸妹", "隨", "未濟"]) assert.ok(chart.includes(`${name}卦插畫`));
console.log("Four styles, all 64 gallery positions, and chart artwork passed.");
