// 分享圖上的文字。畫圖本身在 browser-smoke.cjs 測。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { artSource } from "../dist/hexagram-art.js";
import { hexagrams } from "../dist/hexagrams.js";
import { castHexagram } from "../dist/iching.js";
import { castMeihua } from "../dist/meihua.js";
import { noteReading } from "../dist/note-review.js";
import { shareContent, wrapText } from "../dist/share-image.js";

const record = { kind: "iching", question: "要不要離婚？", topic: "relationship", hypothesis: "我想離開", result: castHexagram([7, 8, 8, 8, 7, 9]) };
const plain = shareContent(record), asked = shareContent(record, true);
assert.doesNotMatch(JSON.stringify(plain), /離婚|離開/, "提問與手記預設不放");
assert.equal(plain.question, "");
assert.equal(asked.question, "要不要離婚？");
assert.deepEqual({ ...asked, question: "" }, plain, "只多了提問，其他都一樣");
assert.deepEqual(shareContent({ ...record, topic: "health" }), plain, "問點不影響圖上的內容");
assert.doesNotMatch(JSON.stringify(asked), /離開/, "手記內容一律不放");
assert.equal(shareContent({ ...record, question: undefined }, true).question, "", "沒寫問題也做得出來");

// 每一卦、每一種變法都要有完整的文字。
for (let seed = 0; seed < 4096; seed += 5) {
  const values = Array.from({ length: 6 }, (_, i) => [6, 7, 8, 9][Math.floor(seed / 4 ** i) % 4]);
  const content = shareContent({ kind: "iching", result: castHexagram(values) });
  for (const key of ["name", "number", "change", "label", "answer", "source"]) assert.ok(content[key] && !/undefined|\n/.test(content[key]), `${values} ${key}`);
  assert.equal(content.change === "無動爻", values.every(value => value === 7 || value === 8));
}
const meihua = shareContent({ kind: "iching", result: castMeihua("meihua-observation", { yearBranch: "午", month: 11, day: 14, hour: 20 }, [3, 8]) });
assert.ok(meihua.label && meihua.answer.includes("所問之事"), "梅花看體用");

// 斷行：不超寬、不掉字、標點不放行首、超過行數以刪節號結尾。
const measure = text => text.length, text = "訊息和資源暫時接不通。先保住核心工作與可信的同伴，別為了在堵塞中求快而放棄原則。";
for (let width = 4; width < 45; width++) {
  const lines = wrapText(measure, text, width);
  assert.equal(lines.join(""), text);
  assert.ok(lines.every(line => line.length <= width), `寬度 ${width}`);
  assert.ok(lines.every(line => !/^[，。]/.test(line)), `寬度 ${width}`);
}
const short = wrapText(measure, text, 10, 2);
assert.equal(short.length, 2);
assert.ok(short[1].endsWith("…") && short[1].length <= 10);
assert.deepEqual(wrapText(measure, "短句", 10, 2), ["短句"]);

// 圖檔網址要和樣式表一致，否則離線時找不到已經看過的卦卡。
const css = readFileSync(new URL("../dist/hexagram-art.css", import.meta.url), "utf8");
for (const hexagram of hexagrams) assert.ok(css.includes(`url("${artSource(hexagram).src}")`), hexagram.name);

// 用九、用六的原文不重複寫爻名。
assert.match(noteReading({ kind: "iching", result: castHexagram([9, 9, 9, 9, 9, 9]) }).at(-1), /用九：見羣龍/);

console.log("Share images keep the question private and wrap text cleanly.");
