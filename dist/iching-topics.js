import { referenceLabel } from "./iching-reading.js";
import { readingKey, readingVerdict, verdictBadge } from "./iching-interpretations.js";
import { topicOutcome } from "./iching-topic-results.js";
import { esc } from "./text.js";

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

const themes = [
  ["limits", /過度|過頭|太早|過急|負荷|承重|受傷|界線|收手|逞強|失控|牽連|反噬|耗損|無力|沒頂/],
  ["pause", /時機|等待|等候|等到|停下|暫停|暫勿|先安住|先休|放慢|暫緩|尚未|潛伏|守住節奏/],
  ["support", /合作|信任|同道|支援|援手|求助|結交|幫手|賓客|邀請|同伴|支持|接應/],
  ["change", /改正|調整|變革|改變|轉折|轉機|回頭|出路|脫身|復原|整頓/]
];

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
  const theme = themes.find(([, pattern]) => pattern.test(ref.note))?.[0] ?? (verdict.tone === "warn" ? "limits" : "steady");
  const [interpretation, check] = readings[theme];
  const outcome = reading.tiyong ? null : topicOutcome(topic, verdict.tone, readingKey(ref));
  return { label, scope, basis: referenceLabel(ref), verdict, outcome, interpretation, check };
}

export function topicFocusHTML(reading, value) {
  const ref = reading.references[0];
  const focus = topicFocus(reading, value);
  const verdict = focus?.verdict ?? readingVerdict(ref);
  const profile = reading.tiyong;
  const tiyong = profile ? `用卦 ${profile.stages[0].relation}，變後 ${profile.stages.at(-1).relation}。` : "";
  return `<div class="topic-analysis" data-topic="${readingTopic(value)}">
    <span class="topic-illustration" aria-hidden="true"></span>
    <div class="cast-verdict-line"><span>${profile ? "動爻參讀" : "卦爻取象"}</span>${verdictBadge(verdict)}</div>
    <p class="cast-action">${esc(tiyong || focus?.outcome || verdict.meaning)}</p>
    ${focus && !profile ? `<p class="cast-basis"><strong>判讀依據</strong>　${esc(verdict.meaning)}</p>` : ""}
    ${focus ? `<p class="cast-check"><strong>可以先做</strong>　${esc(focus.interpretation)}</p>
    <p class="hint">${esc(focus.check)}</p>${focus.scope ? `<p class="hint">${esc(focus.scope)}</p>` : ""}`
    : `<p class="hint">${profile ? "先看體用五行，再將動爻白話作參照。" : "可切換財運、健康等問點，查看對應結果。"}</p>`}
  </div>`;
}

export function topicFocusText(reading, value) {
  const focus = topicFocus(reading, value);
  if (!focus) return "";
  return ["問點 " + focus.label, "參照 " + focus.basis, focus.outcome, focus.interpretation, focus.check, focus.scope].filter(Boolean).join("\n");
}
