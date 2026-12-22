import { lineNotes } from "./iching-line-notes.js";
import { hexagramResearch } from "./hexagram-research.js";
import { readingKey, readingVerdict, verdictBadge } from "./iching-interpretations.js";
import { textVariant } from "./iching-text-variants.js";
import { comparisonHTML } from "./iching-source-comparisons.js";
import { esc } from "./text.js";

const qimeng = {
  version: "zhu-xi-qimeng-v1",
  name: "《易學啟蒙》變占法",
  source: "https://www.shidianguji.com/zh/book/SK0061/chapter/1l9qr24ok8562"
};
const meihua = {
  version: "meihua-tiyong-v2",
  name: "《梅花易數》體用法",
  source: "https://zh.wikisource.org/zh-hant/梅花易數/卷二#體用總訣"
};

const byCount = [
  "六爻皆靜，讀本卦卦辭。內卦為貞，外卦為悔。",
  "一爻變，主讀本卦在該爻位的爻辭。",
  "二爻變，讀本卦兩條動爻辭，較高的一爻為主。",
  "三爻變，兼讀本卦（貞）與變卦（悔）的卦辭。",
  "四爻變，讀變卦兩個靜爻的爻辭，較低的一爻為主。",
  "五爻變，讀變卦唯一靜爻的爻辭。",
  "六爻皆變，讀變卦卦辭。乾、坤各有專用取辭。"
];

const elements = { 乾: "金", 兌: "金", 離: "火", 震: "木", 巽: "木", 坎: "水", 艮: "土", 坤: "土" };
const generates = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const controls = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };

// 《梅花易數》體用：以體卦為主，用卦為事之始，互卦為中段，變卦為結果。
// 第三欄是〈體用總訣〉原文：「體克用，諸事吉；用克體，諸事凶。體生用，有耗失之患；
// 用生體，有進益之喜。體用比和，則百事順遂。」維基文庫修訂版 1441921，2026-12-22 核對。
const outcomes = {
  same: ["比和", "good", "百事順遂"],
  feeds: ["生體", "good", "有進益之喜"],
  drains: ["體生", "warn", "有耗失之患"],
  attacks: ["克體", "warn", "諸事凶"],
  rules: ["體克", "good", "諸事吉"]
};

export function relationship(body, other, role = "用") {
  const a = elements[body], b = elements[other];
  const kind = a === b ? "same" : generates[b] === a ? "feeds" : generates[a] === b ? "drains"
    : controls[b] === a ? "attacks" : "rules";
  const [term, tone, note] = outcomes[kind];
  const relation = kind === "same" ? term : kind === "drains" || kind === "rules" ? term + role : role + term;
  return { kind, relation, tone, note };
}

// 「用吉變凶者，先吉後凶；用凶變吉者，先凶後吉。」用、變同向時原文沒有另下斷語。
export function tiyongTrend(stages) {
  const first = stages[0].tone, last = stages.at(-1).tone;
  return first === last ? "" : first === "good" ? "先吉後凶" : "先凶後吉";
}

// 體卦盛衰。月份依節氣，擁有者 2026-12-22 決定。規則與出處見 docs/meihua-season.md。
const MONTHS = { 寅: "木", 卯: "木", 巳: "火", 午: "火", 申: "金", 酉: "金", 亥: "水", 子: "水", 辰: "土", 戌: "土", 丑: "土", 未: "土" };
const seasonSource = "https://zh.wikisource.org/zh-hant/梅花易數/卷二#衰旺論";

// others 依序是用、互下、互上、變的五行。月令不旺也不衰時原文沒有列，回傳空的 text。
export function bodySeason(body, monthBranch, others) {
  const month = MONTHS[monthBranch];
  if (!month) return null;
  const strong = month === body, weak = controls[month] === body;
  const helped = others.some(other => generates[other] === body), pressed = others.filter(other => controls[other] === body).length;
  const [meaning, quote] = strong && pressed > 1 ? ["底氣足，但阻力太多，不要硬撐", "氣旺而又逢生則吉，重遇克則凶。"]
    : strong && helped ? ["底氣足，又有助力", "氣旺而又逢生則吉，重遇克則凶。"]
    : strong ? ["底氣足", "體盛則吉，體衰則凶。"]
    : weak && helped ? ["底氣弱，但有人幫", "體衰而有生體之卦，則衰稍解。"]
    : weak && pressed ? ["底氣弱，又受壓，先不要硬碰", "若體衰而逢克，則其凶甚矣。"]
    : weak ? ["底氣弱，先求穩", "體盛則吉，體衰則凶。"] : [];
  const [use, ...rest] = others, all = element => rest.every(other => other === element);
  // 原文的例子是「互變皆金」，所以三個都同類才算黨多。
  const party = all(body) ? "互卦和變卦都和體卦同類，原文稱「體之黨多」，體勢更盛。"
    : all(use) ? "互卦和變卦都和用卦同類，原文稱「用之黨多」，體勢轉衰。" : "";
  return {
    month: `${monthBranch}月（依節氣）${month}旺`, state: strong ? "旺" : weak ? "衰" : "", party, source: seasonSource,
    text: meaning ? `體卦代表你，屬${body}，在${monthBranch}月正${strong ? "旺" : "衰"}：${meaning}。` : "", quote: quote ?? ""
  };
}

function tiyong(result, position) {
  const useSide = position <= 3 ? "lower" : "upper";
  const bodySide = position <= 3 ? "upper" : "lower";
  const body = result.primary[bodySide];
  const stages = [
    ["本卦 · 用", "用", result.primary[useSide]],
    ["互卦 · 下卦", "互", result.mutual.lower],
    ["互卦 · 上卦", "互", result.mutual.upper],
    ["變卦 · 變後之用", "變", result.changed[useSide]]
  ];
  const format = trigram => trigram + elements[trigram];
  return {
    body: (bodySide === "upper" ? "上卦" : "下卦") + " " + format(body),
    // 2026.12.22.14 以前的手記沒有月支，不補算。
    season: bodySeason(elements[body], result.calculation?.calendar?.monthBranch, stages.map(([, , other]) => elements[other])),
    // 互卦只列生剋，不套「諸事吉／凶」：它還會助長或削弱用卦。卷一〈觀梅占〉互巽為體所克，
    // 原書卻斷其「復起離火，則克體之卦氣盛」。
    stages: stages.map(([name, role, other]) => ({
      name, trigram: format(other), ...relationship(body, other, role), ...(role === "互" ? { note: "" } : {})
    }))
  };
}

const specialNotes = {
  1: "群龍各得其位而無一爭先，朱熹用此說明剛能轉柔。",
  2: "在變動之中仍長久持守，爻辭以「永貞」為要。"
};

const stageText = ({ name, trigram, relation, note }) => `${name} ${trigram} · ${relation}${note ? `（${note}）` : ""}`;

export function lineNote(hexagram, position) {
  return lineNotes[hexagram.number - 1][position - 1];
}

function reference(result, side = "primary", kind = "judgment", position) {
  const hexagram = result[side];
  const text = kind === "line" ? hexagram.lines[position - 1] : hexagram[kind];
  const note = kind === "line" ? lineNote(hexagram, position)
    : kind === "special" ? specialNotes[hexagram.number] : hexagramResearch[hexagram.number - 1].theme;
  return { side, hexagram, kind, position, text, note };
}

export function selectIChingReading(result) {
  const moving = result.lines.filter(line => line.moving).map(line => line.position);
  const stationary = result.lines.filter(line => !line.moving).map(line => line.position);
  if (result.calculation) {
    const [position] = moving;
    return {
      profile: meihua,
      guidance: "此法先取數成卦，動爻所在三畫卦為用，另一卦為體。先看用、互、變與體的五行關係，再對照本卦動爻。",
      references: [reference(result, "primary", "line", position)],
      tiyong: tiyong(result, position)
    };
  }
  const n = moving.length;
  let guidance = byCount[n];
  let references;
  switch (n) {
    case 0:
      references = [reference(result)];
      break;
    case 1:
    case 2:
      references = [...moving].reverse().map(position => reference(result, "primary", "line", position));
      break;
    case 3: {
      // The first ten triples in the traditional order all include the first line.
      const firstGroup = moving[0] === 1;
      guidance += firstGroup ? "初爻有變，屬前十組，以本卦為主。" : "初爻靜，屬後十組，以變卦為主。";
      const sides = firstGroup ? ["primary", "changed"] : ["changed", "primary"];
      references = sides.map(side => reference(result, side));
      break;
    }
    case 4:
    case 5:
      references = stationary.map(position => reference(result, "changed", "line", position));
      break;
    case 6:
      if (result.primary.special) {
        const term = result.primary.number === 1 ? "乾用九" : "坤用六";
        guidance = "六爻皆變，本卦取" + term + "。";
        references = [reference(result, "primary", "special")];
      } else {
        references = [reference(result, "changed")];
      }
      break;
  }
  return { profile: qimeng, guidance, references };
}

const sideNames = { primary: "本卦", changed: "變卦" };
const link = (href, label) => `<a href="${esc(href)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a>`;

export function referenceLabel(ref) {
  const name = sideNames[ref.side] + " · " + ref.hexagram.name;
  const term = ref.kind === "judgment" ? "卦辭" : ref.text.split("：")[0].split("，")[0];
  return name + " · " + term;
}

export function readingTextHTML(ref) {
  const verdict = readingVerdict(ref), variant = textVariant(readingKey(ref));
  return `<div class="reading-explanation">
    <p>${verdictBadge(verdict)} <strong>白話解讀</strong></p>
    <p>${esc(verdict.meaning)}</p>
    <p class="hex-text"><span class="meta">原文</span>　${esc(ref.text)}</p>
    ${variant ? `<p class="hint">異文　${esc(variant)}</p>` : ""}
    ${comparisonHTML(readingKey(ref))}
  </div>`;
}

function seasonHTML(season) {
  if (!season) return "<p>這一卦沒有記下月份，沒有推算體卦盛衰。</p>";
  return `<p>月令　${esc(season.month)}。${esc(season.text || "體卦不旺也不衰，原文沒有另下斷語。")}${esc(season.party)}</p>
    ${season.quote ? `<p class="hint">《梅花易數》：「${esc(season.quote)}」　${link(season.source, "原文")}</p>` : ""}`;
}

export function readingFocusHTML(reading) {
  const context = reading.tiyong ? `<div class="reading-body"><h4>體、用與後續變化</h4>
    <p>體卦 ${esc(reading.tiyong.body)}</p>
    <ul>${reading.tiyong.stages.map(stage => `<li>${esc(stageText(stage))}</li>`).join("")}</ul>
    ${tiyongTrend(reading.tiyong.stages) ? `<p>用、變相較：${tiyongTrend(reading.tiyong.stages)}</p>` : ""}
    ${seasonHTML(reading.tiyong.season)}
    <p class="hint">體卦代表問事的人或主體。用卦是所問的事，互卦是中段，變卦是結果。括號內是〈體用總訣〉的傳統判語。互卦可能助長或削弱用卦，所以只列生剋。盛衰看體卦的五行在這個月旺不旺，說的是卦，不是身體狀況。</p></div>` : "";
  return `<section class="yao-focus" aria-labelledby="yao-focus-title">
    <div class="yao-focus-head"><h3 id="yao-focus-title">本次主讀與白話解析</h3>${link(reading.profile.source, reading.profile.name)}</div>
    <p class="hint">${esc(reading.guidance)}</p>
    ${context}
    ${reading.references.map((ref, i) => `<article class="yao-reference">
      <p class="meta">${reading.tiyong ? "動爻參讀" : i === 0 ? "主讀" : "兼讀"} · ${esc(referenceLabel(ref))}</p>
      ${readingTextHTML(ref)}
    </article>`).join("")}
  </section>`;
}

export function lineDetailHTML(hexagram, position, side, isMoving, selected) {
  const zhu = hexagramResearch[hexagram.number - 1].links.zhu;
  const ref = { hexagram, position, kind:"line", text:hexagram.lines[position - 1], note:lineNote(hexagram, position) };
  return `<h2>${esc(hexagram.name)} · ${esc(hexagram.lines[position - 1].split(/[:：，]/)[0])}</h2>
    <p class="meta">${sideNames[side]} · ${isMoving ? "動爻位置" : "靜爻"}${selected ? " · 本次選讀" : ""}</p>
    ${readingTextHTML(ref)}
    <div class="actions">${link(hexagram.source, "《周易》原文")}${link(zhu, "朱熹《周易本義》對照")}</div>`;
}

export function readingFocusText(reading) {
  const context = reading.tiyong
    ? [`體卦 ${reading.tiyong.body}`, ...reading.tiyong.stages.map(stageText),
      tiyongTrend(reading.tiyong.stages) && `用、變相較 ${tiyongTrend(reading.tiyong.stages)}`,
      reading.tiyong.season ? `月令 ${reading.tiyong.season.month}。${reading.tiyong.season.text || "體卦不旺也不衰。"}${reading.tiyong.season.party}` : "沒有記下月份，未推算體卦盛衰"].filter(Boolean) : [];
  return [
    `這次採 ${reading.profile.name}（${reading.profile.version}）。`,
    reading.guidance, ...context,
    ...reading.references.map(ref => {
      const variant = textVariant(readingKey(ref));
      return `${referenceLabel(ref)}　${ref.text}${variant && `（異文：${variant}）`}`;
    }),
    `取辭依據 ${reading.profile.source}`
  ].join("\n");
}
