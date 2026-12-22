// 格位細節裡的每個名詞都要有說明。用大量命盤涵蓋排盤核心可能輸出的名稱。
import assert from "node:assert/strict";
import { buildChart } from "../dist/engine/index.js";
import { dataFor, tileHTML } from "../dist/charts.js";
import { examples } from "../dist/examples.js";
import * as terms from "../dist/chart-terms.js";
import { trad } from "../dist/text.js";

const location = { timezone: "Asia/Taipei" };
const explained = {
  bazi: ["天干十神", "藏干十神", "納音", "十二長生", "旬空"],
  ziwei: ["主星", "輔星", "雜曜", "大限"],
  qimen: ["九星／寄星", "八門／八神"]
};
const seen = {};
for (let i = 0; i < 400; i++) {
  const time = new Date(Date.UTC(1950, 0, 1) + i * 67.37 * 86400e3).toISOString().slice(0, 16).replace("T", " ");
  for (const kind of Object.keys(explained)) {
    const chart = buildChart(kind, kind === "qimen" ? { time_input: time, location } : { birth_time: time, gender: i % 2 ? "女" : "男", location });
    for (const tile of dataFor(kind, chart).tiles) {
      const html = tileHTML(kind, tile);
      assert.doesNotMatch(html, /undefined|null|NaN/, kind + time);
      for (const [label, value, note] of tile.detail) {
        if (!explained[kind].includes(label) || !value) continue;
        assert.ok(note, `${time} ${label} ${value} 沒有說明`);
        for (const name of value.split("、")) (seen[label] ??= new Set()).add(name.replace(/（.*|化.$/g, ""));
      }
    }
  }
}
// 確認抽樣真的涵蓋每一個名稱，不是剛好沒遇到。
assert.deepEqual([seen.天干十神.size, seen.十二長生.size, seen.主星.size, seen["九星／寄星"].size, seen["八門／八神"].size], [11, 12, 14, 9, 16]);
for (const star of seen.主星) assert.match(terms.mainStars([{ name: star }]), new RegExp(`^${star}：「`));
for (const star of seen.輔星) assert.match(terms.helperStars([{ name: star }]), new RegExp(`^${star}看|^${star}是傳統`), star);

// 衰病死墓絕容易嚇到人，一定要說這是比喻；疾厄宮不能拿來判斷病情。
for (const name of ["衰", "病", "死", "墓", "绝"]) assert.match(terms.lifeStage(name), /這是比喻，不是預告。原書說「見休囚死絕未必便作凶言」/);
for (const name of ["长生", "临官", "帝旺"]) assert.match(terms.lifeStage(name), /未必便作吉論/);
assert.match(terms.palace("疾厄"), /請就醫/);
assert.match(terms.mainStars([]), /沒有主星/);
assert.match(terms.mainStars([{ name: "廉贞", sihua: "化忌" }]), /化忌：「多管之神」/);

for (const kind of Object.keys(explained)) {
  const html = tileHTML(kind, dataFor(kind, examples[kind]).tiles[1]);
  assert.match(html, /現代摘要[\s\S]*zh\.wikisource\.org/);
  assert.equal(trad(html), html, "畫面不留簡體字");
}
console.log("Every term in 1,200 charts has an explanation.");
