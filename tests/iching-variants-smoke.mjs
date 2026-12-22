import assert from "node:assert/strict";
import { hexagrams } from "../dist/hexagrams.js";
import { castHexagram } from "../dist/iching.js";
import { lineDetailHTML, readingFocusHTML, readingFocusText, selectIChingReading } from "../dist/iching-reading.js";
import { textVariant, textVariants } from "../dist/iching-text-variants.js";

// 異文表引的站內用字必須真的出現在該爻，改了經文就要同步更新這張表。
assert.equal(Object.keys(textVariants).length, 27);
for (const [key, [here, received]] of Object.entries(textVariants)) {
  const [number, position] = key.split("/").map(Number);
  const line = hexagrams[number - 1].lines[position - 1];
  assert.ok(line.includes(here), `${key} 站內沒有「${here}」：${line}`);
  assert.notEqual(here, received, key);
  if (received) assert.ok(!line.includes(received), `${key} 站內已是「${received}」`);
  assert.match(lineDetailHTML(hexagrams[number - 1], position, "primary", false, false), /異文　/);
}
assert.equal(textVariant("35/5"), "「矢得勿恤」，朱熹本作「失得勿恤」。白話依朱熹本。");
assert.equal(textVariant("59/1"), "朱熹本沒有「悔亡」。");
assert.equal(textVariant("1/1"), "");

// 晉六五單爻動：畫面與複製文字都要帶異文。
const jin = [...hexagrams[34].pattern].map(Number);
const reading = selectIChingReading(castHexagram(jin.map((yang, i) => i === 4 ? (yang ? 9 : 6) : (yang ? 7 : 8))));
assert.equal(reading.references[0].hexagram.number, 35);
assert.match(readingFocusHTML(reading), /異文　「矢得勿恤」/);
assert.match(readingFocusText(reading), /（異文：「矢得勿恤」，朱熹本作「失得勿恤」。/);
console.log("27 textual variants match the site text and are shown with it");
