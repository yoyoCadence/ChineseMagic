// 手記列表的辨識資訊，以及「什麼時候回來對照」。
import { dataFor } from "./charts.js";
import { systems } from "./forms.js";
import { birthAnswer, birthAnswerLines } from "./birth-answers.js";
import { readingVerdict } from "./iching-interpretations.js";
import { referenceLabel, selectIChingReading } from "./iching-reading.js";
import { seasonText, topicFocus, topicLabel } from "./iching-topics.js";
import { qimenAnswer, qimenAnswerLines } from "./qimen-answers.js";
import { trad } from "./text.js";

export const reviewChoices = [[7, "一週後"], [30, "一個月後"], [90, "三個月後"], [0, "不用提醒"]];
export const defaultReviewDays = 30;
export const isReviewDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

// 以裝置所在地的日期計算，回傳 YYYY-MM-DD，可以直接比大小。
export function dateAfter(days, from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join("-");
}

// 事後和當時的判斷比。舊手記沒有這一欄，讀不懂的值當作還沒比對。
export const matchChoices = { same: "大致一樣", partly: "一部分對", opposite: "相反" };
export const isReviewed = note => Boolean(note.outcome || note.match);
const enough = 5;

// 只統計使用者自己的判斷，不統計卦或盤準不準。回傳要顯示的句子，沒有資料就回傳空陣列。
export function judgementSummary(notes, today = dateAfter(0)) {
  const real = notes.filter(note => !note.demo), compared = real.filter(note => note.match && note.hypothesis);
  if (!compared.length) return [];
  const count = value => compared.filter(note => note.match === value).length;
  const overdue = real.filter(note => reviewStatus(note, today).due).length;
  if (compared.length < enough) return [`你比對過 ${compared.length} 則自己的判斷。滿 ${enough} 則之後，這裡會幫你整理。`];
  const [same, partly, opposite] = ["same", "partly", "opposite"].map(count);
  return [
    `你比對過 ${compared.length} 則自己的判斷：${same} 則大致一樣，${partly} 則一部分對，${opposite} 則相反。`,
    overdue ? `還有 ${overdue} 則到期沒有回來對照。只挑順利的來看，會高估自己。`
      : opposite >= compared.length * .4 ? "相反的不少。把那幾則放在一起看，當時漏掉的是不是同一類的事？"
      : same >= compared.length * .8 ? "幾乎都一樣。想想看，是不是只記了本來就有把握的事？" : "",
    "這裡算的是你的判斷，不是卦或盤準不準。"
  ].filter(Boolean);
}

export function reviewStatus(note, today = dateAfter(0)) {
  if (isReviewed(note)) return { due: false, label: "已回顧" };
  if (!isReviewDate(note.reviewOn)) return { due: false, label: "待回顧" };
  return note.reviewOn <= today ? { due: true, label: "該回來對照了" } : { due: false, label: note.reviewOn + " 回來對照" };
}

const birthTime = note => ["ziwei", "bazi"].includes(note.kind) ? note.result.normalized_input?.civil_solar_datetime : "";

// 手記可能來自很舊的版本。認不出內容時仍要列得出來，不能讓整頁打不開。
const safely = (read, fallback) => note => { try { return read(note); } catch { return fallback(note); } };

export const noteTitle = safely(note => {
  if (note.question) return note.question;
  if (note.kind === "iching") {
    const { primary, changed } = note.result;
    return trad(changed ? `${primary.name}卦，變${changed.name}卦` : `${primary.name}卦`);
  }
  const birth = birthTime(note);
  return systems[note.kind].title + (birth ? ` · ${birth} 生` : "");
}, note => systems[note.kind]?.title ?? "手記");

export const noteFacts = safely(note => {
  const facts = dataFor(note.kind, note.result).metrics.slice(0, 2);
  if (note.kind === "iching") {
    const reading = selectIChingReading(note.result);
    facts.push(reading.tiyong ? reading.tiyong.stages[0].relation : readingVerdict(reading.references[0]).label);
    if (note.topic && topicLabel(note.topic) !== topicLabel("general")) facts.push(topicLabel(note.topic));
  } else if (note.kind === "qimen") {
    const answer = qimenAnswer(note.result, note.theme);
    if (answer) return [`${note.theme} ${answer.matter.label}`, answer.hour.label];
  } else if (birthAnswer(note.kind, note.result, note.theme)) {
    const [name, { label }] = birthAnswer(note.kind, note.result, note.theme).lines[0];
    return [`${name} ${label}`, birthTime(note) + " 生"];
  } else if (note.question && birthTime(note)) facts.unshift(birthTime(note) + " 生");
  return facts.map(trad);
}, () => []);

// 手記多了之後的查找。字詞要全部出現才算，全形半形與大小寫不分。
export const noteFilters = { all: "全部", due: "該回來對照", open: "還沒回顧", opposite: "判斷相反", partly: "一部分對", same: "大致一樣" };
const plain = text => text.normalize("NFKC").toLowerCase();
// 卦名與格局要重算盤面才有，每打一個字都重算會卡，所以每則只整理一次。
const texts = new WeakMap();
function searchText(note) {
  if (!texts.has(note)) texts.set(note, plain([systems[note.kind].title, noteTitle(note), note.hypothesis, note.evidence, note.outcome, ...noteFacts(note)].join("\n")));
  return texts.get(note);
}
export function matchesNote(note, query = "", filter = "all", today = dateAfter(0)) {
  if (filter === "due" && !reviewStatus(note, today).due) return false;
  if (filter === "open" && isReviewed(note)) return false;
  if (Object.hasOwn(matchChoices, filter) && note.match !== filter) return false;
  return plain(query).split(/\s+/).every(word => searchText(note).includes(word));
}

// 回來對照時先看得到當時得到什麼，不必翻完整盤面。
export const noteReading = safely(note => {
  if (note.kind !== "iching") return (note.kind === "qimen" ? qimenAnswerLines(note.result, note.theme) : birthAnswerLines(note.kind, note.result, note.theme)) || [trad(dataFor(note.kind, note.result).reading)];
  const reading = selectIChingReading(note.result), ref = reading.references[0], focus = topicFocus(reading, note.topic);
  const answer = reading.tiyong
    ? `所問之事${reading.tiyong.stages[0].relation}（${reading.tiyong.stages[0].note}），結果${reading.tiyong.stages.at(-1).relation}（${reading.tiyong.stages.at(-1).note}）。${seasonText(reading, note.topic)}`
    : focus?.lead ?? readingVerdict(ref).meaning;
  return [answer, focus?.outcome && focus.outcome !== answer && `放到${focus.label}來看：${focus.outcome}`, focus && "可以先做：" + focus.interpretation, trad(referenceLabel(ref)) + "：" + ref.text.replace(/^(?:[初上六九二三四五]{2}|用[六九])：/, "")].filter(Boolean);
}, () => []);
