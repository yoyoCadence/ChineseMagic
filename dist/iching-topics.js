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
    scope: "以現金流、成本與風險做反思。回報與交易決策需依可查證資料評估。",
    readings: {
      pause: ["列出接下來一個月的必付支出和預計入帳日。", "哪筆收入若延後，會先出現資金缺口？"],
      support: ["把預計收到的款項分成已確認與尚未確認兩欄。", "哪筆未確認的款項最需要核對日期或金額？"],
      change: ["寫下這筆決定的一次性成本，再算每月會多付或少付多少。", "差多少錢會改變我的決定？"],
      limits: ["用現有可動用現金扣除近期必付支出，算出還有多少緩衝。", "若收入比預期少，這筆緩衝能支撐多久？"],
      steady: ["打開最近三個月的帳務，算出每月實際剩下多少現金。", "哪一筆固定支出先前漏算了？"]
    }
  },
  promotion: {
    label: "升遷",
    readings: {
      pause: ["先釐清評估時程，以及你已符合和仍待補足的條件。", "下一次評核的截止日和正式門檻是什麼？"],
      support: ["看哪些有決策權的人已看見你的成果，誰能舉出具體例子。", "提名人、評核人及合作方分別能證明我的哪一項成果？"],
      change: ["把職稱、實際權限與工作範圍分開確認。", "現職與目標職等的差距，哪一項能用接下來的成果補上？"],
      limits: ["檢查責任是否已擴大，以及資源、權限是否跟上。", "如果要承擔這個職責，哪些授權和支援需要先談妥？"],
      steady: ["把具體成果對照下一職等的標準。", "哪一個可量化成果能證明我已在承擔更高職等的責任？"]
    }
  },
  project: {
    label: "工作／專案",
    readings: {
      pause: ["找出卡住進度的前置條件，趁等待時完成可獨立推進的部分。", "哪個依賴未完成？我能先交付哪項可獨立驗收的工作？"],
      support: ["先點名交付、簽核與決策分別由誰負責。", "誰擁有關鍵資源或決策權？雙方對驗收標準的理解一致嗎？"],
      change: ["把變更範圍縮成可驗證的一步。", "這次變更要改善哪個指標，何時能知道改善有沒有發生？"],
      limits: ["找出最可能超出人力、時程或規格的部分。", "交期、品質與範圍若無法兼顧，哪項需先跟責任人確認？"],
      steady: ["看交付物是否真的達到可驗收的狀態。", "下一個里程碑需要誰確認，驗收證據是什麼？"]
    }
  },
  relationship: {
    label: "感情",
    readings: {
      pause: ["先看雙方是否都有足夠時間談清楚。", "我可以在何時把期待說明白，並留空間讓對方回應？"],
      support: ["把注意力放在能觀察到的互動與回應。", "哪個實際行動讓我感到被支持？我的需求是否也說清楚了？"],
      change: ["先釐清雙方都願意改變的相處方式。", "我們能一起試行哪個小調整，何時再談感受？"],
      limits: ["分清願意磨合的事情與需要說明的界線。", "哪件事一直讓我不舒服？我有用明確的方式說過嗎？"],
      steady: ["回看雙方實際如何照顧這段關係。", "雙方對時間、承諾與聯繫頻率的期待是否有說清楚？"]
    }
  },
  people: {
    label: "人際",
    readings: {
      pause: ["先核對你接收到的訊息，給彼此時間釐清。", "哪句話是對方確實說過的？哪部分是我的推測？"],
      support: ["確認有哪些人願意直接協作，以及各自能幫到哪裡。", "我可以向誰提出一件具體、可回覆的請求？"],
      change: ["從一個可改善的互動開始，觀察對方實際回應。", "哪句話、哪個會議安排或哪個分工可以先調整？"],
      limits: ["辨認關係中的負擔，明確說明你能承接的範圍。", "有哪些責任我已承諾，又有哪些需要重新協調？"],
      steady: ["以具體來往建立信任。", "下次碰面我可以確認哪一項彼此都同意的安排？"]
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
    <p class="hint">判向與問點建議是站內依原文整理的現代應用，不是原典斷語。</p>` : ""}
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
