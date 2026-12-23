import { referenceLabel, tiyongTrend } from "./iching-reading.js";
import { readingKey, readingVerdict, verdictBadge } from "./iching-interpretations.js";
import { readingTheme } from "./iching-themes.js";
import { topicCase, topicOutcome } from "./iching-topic-results.js";
import { esc } from "./text.js";

// 《梅花易數》卷二分類占對「用」與體的斷語，逐字引用（維基文庫修訂版 1441921）。
// 健康不引〈疾病占〉：原文直接斷病情與用藥，與使用聲明牴觸，只顯示體用總訣。
const meihuaTopics = {
  wealth: { name: "求財占", section: "求財占第十", same: "財利快意", feeds: "財有進益之喜", drains: "財有損耗之憂", attacks: "無財", rules: "有財" },
  promotion: { name: "求名占", section: "求名占第九", same: "功名稱意", feeds: "名易成，或因名有得", drains: "名不可就，或因名有喪", attacks: "名不可成", rules: "名可成，但成遲" },
  project: { name: "求謀占", section: "求謀占第八", same: "求謀稱意", feeds: "不謀而成", drains: "多謀少遂", attacks: "求謀不成，謀亦有害", rules: "謀雖可成，但成遲" },
  relationship: { name: "婚姻占", section: "婚姻占第五", same: "婚姻吉利", feeds: "婚易成，或因婚有得", drains: "婚難成，或因婚有失", attacks: "不可成，成亦有害", rules: "可成但成之遲" },
  people: { name: "人事占", section: "人事占第二", same: "謀為吉利", feeds: "有進益之喜", drains: "有耗失之患", attacks: "不宜", rules: "吉" }
};
const meihuaVolume = "https://zh.wikisource.org/zh-hant/梅花易數/卷二#";

const topics = {
  general: { label: "整體（不指定）" },
  health: {
    label: "健康",
    scope: "以日常照護與就醫溝通為範圍。症狀、檢查及治療交由醫療專業判斷。",
    readings: {
      pause: ["記下不適開始的時間、持續多久，以及當時在做什麼。", "哪些活動會讓不適加重？"],
      support: ["整理症狀紀錄與用藥清單，寫下就醫時最想問的一件事。", "我有沒有漏記近期更換的藥品或保健品？"],
      change: ["把最近的作息變化與身體感受按日期排在一起。", "哪個變化最值得拿去和醫師核對？"],
      limits: ["記下一件受不適影響的日常活動，方便就醫時說明。", "它影響了睡眠、工作，還是日常活動？"],
      steady: ["選一項可以持續追蹤的健康紀錄，例如睡眠時間。", "下次看診時，我能用這項紀錄說清楚什麼變化？"]
    }
  },
  wealth: {
    label: "財運",
    scope: "只用來想收支和風險，不用來決定買賣什麼。",
    readings: {
      pause: ["列出接下來一個月一定要付的錢，和預計進帳的日子。", "哪一筆晚進來，就會不夠付？"],
      support: ["把會收到的錢分成「確定」和「還不確定」兩欄。", "還不確定的那些，哪一筆最該先去問清楚？"],
      change: ["算出這個決定要先花多少，以後每個月又會多付或少付多少。", "差多少錢，會讓我改變主意？"],
      limits: ["把手上能用的錢，扣掉這個月一定要付的，看看還剩多少。", "如果收入比預期少，剩下的錢能撐多久？"],
      steady: ["打開最近三個月的帳，算出每個月真正剩下多少。", "哪一筆固定支出以前漏算了？"]
    }
  },
  promotion: {
    label: "升遷",
    readings: {
      pause: ["先問清楚什麼時候評、看哪些條件，你已經有哪些。", "離下一次評核還有多久？最低的門檻是什麼？"],
      support: ["想想哪些說得上話的人看過你的成果，誰講得出例子。", "如果要有人替我說話，我會先找誰？"],
      change: ["把頭銜、權限和實際要做的事，分開問清楚。", "現在的我和那個位置，差在哪一件事？"],
      limits: ["看看事情是不是已經變多，人手和權限卻沒有跟上。", "要我接下這個位置，哪些支援得先談好？"],
      steady: ["把你做成的事，對照那個位置的要求寫下來。", "哪一件成果最能說明我已經做得到？"]
    }
  },
  project: {
    label: "工作／專案",
    readings: {
      pause: ["找出現在卡在等什麼，等的時候先做不受影響的部分。", "我在等誰的答覆？這段時間可以先完成什麼？"],
      support: ["先問清楚誰負責做、誰負責決定。", "誰能幫上忙？我們對「做好」的想法一樣嗎？"],
      change: ["把要改的縮成一小步，先試試看。", "這一步是想改善什麼？多久看得出有沒有用？"],
      limits: ["找出最可能時間不夠、錢不夠或人不夠的地方。", "時間、品質和分量沒辦法都顧到時，我願意先放掉哪一個？"],
      steady: ["確認手上這一段真的做好了，再往下走。", "下一步要誰點頭？我拿什麼給對方看？"]
    }
  },
  relationship: {
    label: "感情",
    readings: {
      pause: ["挑兩個人都有空、不趕時間的時候談。", "我想說的是什麼？有沒有留時間讓對方回應？"],
      support: ["看對方實際做了什麼，少猜對方在想什麼。", "最近哪件事讓我覺得被支持？我有沒有說出自己需要什麼？"],
      change: ["先說好兩個人都願意改的是什麼。", "我們可以先試哪個小改變？試多久再聊感受？"],
      limits: ["分清楚哪些可以磨合，哪些你不能接受。", "哪件事一直讓我不舒服？我好好說過嗎？"],
      steady: ["回頭看看這陣子，兩個人各自怎麼照顧這段關係。", "多久見一次、多久聯絡一次，我們想的一樣嗎？"]
    }
  },
  people: {
    label: "人際",
    readings: {
      pause: ["先確認你聽到的是不是對方的意思，別急著反應。", "哪句話是對方真的說過的？哪些是我猜的？"],
      support: ["列出哪些人真的願意幫忙，各自能幫到哪裡。", "我可以請誰幫一件很具體的事？"],
      change: ["從一個小地方改起，看對方怎麼回應。", "哪句話、哪個安排可以先改？"],
      limits: ["說清楚你能做到哪裡，做不到的先講。", "哪些是我答應過的？哪些該重新商量？"],
      steady: ["靠一次次說到做到，慢慢累積信任。", "下次見面，可以先說定哪一件事？"]
    }
  }
};

export function readingTopic(value) {
  return Object.hasOwn(topics, value) ? value : "general";
}

export function topicLabel(value) {
  return topics[readingTopic(value)].label;
}

export function topicOptions(value = "general") {
  return Object.entries(topics).map(([id, topic]) =>
    `<option value="${id}"${id === readingTopic(value) ? " selected" : ""}>${esc(topic.label)}</option>`).join("");
}

export function topicFocus(reading, value) {
  const ref = reading.references[0];
  const topic = readingTopic(value);
  const { label, readings, scope } = topics[topic];
  if (!readings) return null;
  const verdict = readingVerdict(ref);
  const [interpretation, check] = readings[readingTheme(ref)];
  const own = topicCase(topic, readingKey(ref));
  const outcome = reading.tiyong ? null : topicOutcome(topic, verdict.tone, readingKey(ref));
  // 通用建議每個主題只有四句，問幾次就會重複，所以讓這一爻自己的白話當標題。
  // 已為這一爻寫過問點結果的，以及健康，仍以問點結果為先：爻辭常用傷亡作比喻，不能直接當成身體狀況。
  const lead = reading.tiyong ? null : own || topic === "health" ? outcome : verdict.meaning;
  // 梅花以體用為主，不列爻辭結果；爻辭提到疾病、生死或生育時仍要提醒。
  const caution = reading.tiyong && topic === "health" ? own : null;
  const rule = meihuaTopics[topic];
  const use = reading.tiyong?.stages[0];
  const classic = use && rule ? { name: rule.name, relation: use.relation, text: rule[use.kind], source: meihuaVolume + rule.section } : null;
  return { label, scope, basis: referenceLabel(ref), source: ref.text, verdict, lead, outcome, caution, classic, interpretation, check };
}

// 「體卦正衰」在健康問點容易被當成身體狀況，只留在完整解析。
export function seasonText(reading, value) {
  return readingTopic(value) === "health" ? "" : reading.tiyong?.season?.text ?? "";
}

export function topicFocusHTML(reading, value) {
  const ref = reading.references[0];
  const focus = topicFocus(reading, value);
  const verdict = focus?.verdict ?? readingVerdict(ref);
  const profile = reading.tiyong;
  const trend = profile ? tiyongTrend(profile.stages) : "";
  const stage = ({ relation, note }) => `${relation}（${note}）`;
  const tiyong = profile ? `體卦${profile.body.split(" ")[1]}。所問之事${stage(profile.stages[0])}，結果${stage(profile.stages.at(-1))}${trend ? "，" + trend : ""}。` : "";
  const classic = focus?.classic;
  return `<div class="topic-analysis" data-topic="${readingTopic(value)}">
    <span class="topic-illustration" aria-hidden="true"></span>
    <div class="cast-verdict-line"><span>${profile ? "動爻參讀" : "卦爻取象"}</span>${verdictBadge(verdict)}</div>
    <p class="cast-action">${esc(tiyong || focus?.lead || verdict.meaning)}</p>
    ${seasonText(reading, value) ? `<p class="cast-check"><strong>這個月</strong>　${esc(seasonText(reading, value))}</p>` : ""}
    ${focus && !profile ? `${focus.lead === focus.outcome ? "" : `<p class="cast-check"><strong>放到${esc(focus.label)}來看</strong>　${esc(focus.outcome)}</p>`}
    <p class="cast-basis"><strong>原文</strong>　${esc(focus.source)}</p>
    ${focus.lead === focus.outcome ? `<p class="cast-basis"><strong>白話</strong>　${esc(verdict.meaning)}</p>` : ""}
    <p class="hint">吉凶標籤和建議是本站依原文寫的現代說法，不是古書原話。</p>` : ""}
    ${focus?.caution ? `<p class="cast-basis"><strong>動爻爻辭</strong>　${esc(focus.source)}</p>
    <p class="hint">${esc(focus.caution)}</p>` : ""}
    ${classic ? `<p class="cast-basis"><strong>${esc(classic.name)}</strong>　${esc(classic.relation)}：「${esc(classic.text)}」　<a href="${esc(classic.source)}" target="_blank" rel="noopener">原文 ↗</a></p>
    <p class="hint">這是古籍斷語，供文化參考，不代表事情一定如此。</p>` : ""}
    ${focus ? `<p class="cast-check"><strong>可以先做</strong>　${esc(focus.interpretation)}</p>
    <p class="hint">${esc(focus.check)}</p>${focus.scope ? `<p class="hint">${esc(focus.scope)}</p>` : ""}`
    : `<p class="hint">${profile ? "先看體用五行，再將動爻白話作參照。" : "這是整體方向。選一個最接近的問點，會多一件可以先做的事。"}</p>`}
  </div>`;
}

export function topicFocusText(reading, value) {
  const focus = topicFocus(reading, value);
  if (!focus) return "";
  return ["問點 " + focus.label, "參照 " + focus.basis, "原文 " + focus.source, "站內判向 " + focus.verdict.label, focus.classic && `《梅花易數》${focus.classic.name} ${focus.classic.relation}：「${focus.classic.text}」`, focus.outcome, focus.caution, focus.interpretation, focus.check, focus.scope].filter(Boolean).join("\n");
}
