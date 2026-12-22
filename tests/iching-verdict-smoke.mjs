import assert from "node:assert/strict";
import { hexagrams } from "../dist/hexagrams.js";
import { readingVerdict } from "../dist/iching-interpretations.js";

// 判向要和經文用字一致。例外都寫明理由，依據見 docs/iching-reading-research.md。
const rules = [
  { name: "經文寫吉、沒有險詞，標籤要承認吉",
    when: text => /吉/.test(text) && !/凶|吝|厲|不利|勿用|不可|无攸利|眚|有它/.test(text),
    allow: /吉/ },
  { name: "經文沒有吉字，不標吉",
    when: text => !/吉/.test(text), allow: /^(?!吉$|大吉$)/ },
  { name: "元吉、大吉與標籤互相對應",
    when: text => /元吉|大吉/.test(text) && !/凶|吝|厲|不可/.test(text), allow: /^大吉$/ },
  { name: "同時寫吉與凶，標籤要說明有條件",
    when: text => /吉/.test(text) && /凶/.test(text), allow: /^吉凶有條件$/ },
  { name: "只寫凶，標籤要是凶",
    // 井卦辭前段平穩，凶在汲水最後一步；革九三征凶，但三就有孚後可革。
    when: text => /凶/.test(text) && !/吉|亨|无咎|何咎|利/.test(text), allow: /^凶$/, except: ["48/0", "49/3"] },
  { name: "經文沒有凶字，不標凶",
    // 流血、哀泣、焚棄、墜落。坤上六朱熹明言「其凶可知」。
    when: text => !/凶/.test(text), allow: /^(?!凶$)/, except: ["2/6", "3/6", "30/4", "36/6"] },
  { name: "依身分分占，標籤要說明有條件",
    // 大壯九三兩種人都「貞厲」；家人主旨在先正家內；解六五小人退去是應驗，不是分占。
    when: text => /小人|婦人|夫子|女貞/.test(text), allow: /^吉凶有條件$/, except: ["34/3", "37/0", "40/5"] },
  { name: "寫亨、利貞或有尚，不標宜慎或凶",
    when: text => /亨|利貞|往有尚|行有尚/.test(text), allow: /^(?!宜慎$|凶$)/ },
  { name: "寫无咎，不標宜慎或凶",
    // 大過上六凶在事、无咎在義；姤九三仍厲；小過九四往厲必戒。
    when: text => /无咎|无大咎|無咎/.test(text), allow: /^(?!宜慎$|凶$)/, except: ["28/6", "44/3", "62/4"] }
];

const problems = [];
for (const rule of rules) {
  const unused = new Set(rule.except ?? []);
  for (const hexagram of hexagrams) for (let position = 0; position <= 6; position++) {
    const text = position ? hexagram.lines[position - 1] : hexagram.judgment;
    if (!rule.when(text)) continue;
    const { label } = readingVerdict({ hexagram, kind: position ? "line" : "judgment", position: position || undefined });
    const key = hexagram.number + "/" + position;
    if (rule.allow.test(label)) continue;
    if (!unused.delete(key)) problems.push(`${key} [${label}] ${rule.name}：${text.replace(/\s/g, "")}`);
  }
  // 用不到的例外要刪掉，避免日後遮住真的錯誤。
  for (const key of unused) problems.push(`${key} 不再是例外：${rule.name}`);
}
assert.deepEqual(problems, []);
console.log("I Ching verdict labels agree with the source wording");
