import { referenceLabel } from "./iching-reading.js";
import { esc } from "./text.js";

const topics = {
  general: { label: "整體（不指定）" },
  health: {
    label: "健康",
    scope: "以日常照護與就醫溝通為範圍。症狀、檢查及治療交由醫療專業判斷。",
    readings: {
      pause: ["把這段讀成留意負荷與休息的提醒。", "我能說清楚何時開始不舒服、持續多久，以及哪些活動會加重嗎？"],
      support: ["先整理手上資訊，再請熟悉狀況的人協助。", "就醫時我會帶哪些症狀紀錄、用藥清單和問題？"],
      change: ["先記錄生活變動與身體感受的先後。", "最近睡眠、作息或負荷有哪些改變？哪些感受值得和醫師核對？"],
      limits: ["先分清可恢復的疲勞與持續影響生活的狀況。", "有哪些感受影響睡眠或日常活動，需要專業評估？"],
      steady: ["把重點放在可持續的日常照護。", "近期有什麼健康追蹤是我能持續記錄並在看診時說清楚的？"]
    }
  },
  wealth: {
    label: "財運",
    scope: "以現金流、成本與風險做反思。回報與交易決策需依可查證資料評估。",
    readings: {
      pause: ["先看資金是否被時程綁住，以及等待的成本。", "收入若延後一個月，哪些已承諾的支出仍得照付？"],
      support: ["釐清資金和承諾來自誰，以及能否按時到位。", "哪些款項已確定？哪些仍靠口頭承諾或單一客戶？"],
      change: ["先算一次性成本與後續每月的差額。", "條件變動後，差多少收入或成本才會改變我的決定？"],
      limits: ["先估自己承受的損失和現金缺口。", "遇到較差情境時，現金緩衝能支應多久？"],
      steady: ["從收支紀錄確認目前的財務狀態。", "過去三個月真正留下的現金是多少？有哪些漏算的支出？"]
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
  const { label, readings, scope } = topics[readingTopic(value)];
  if (!readings) return null;
  const theme = themes.find(([, pattern]) => pattern.test(ref.note))?.[0] ?? "steady";
  const [interpretation, check] = readings[theme];
  return { label, scope, basis: referenceLabel(ref), interpretation, check };
}

export function topicFocusHTML(reading, value) {
  const focus = topicFocus(reading, value);
  if (!focus) return "";
  return `<div class="topic-analysis"><p class="meta">問點解析 · ${esc(focus.basis)}</p>
    <p>${esc(focus.interpretation)}</p><p><strong>可以核對</strong>　${esc(focus.check)}</p>
    ${focus.scope ? `<p class="hint">${esc(focus.scope)}</p>` : ""}</div>`;
}

export function topicFocusText(reading, value) {
  const focus = topicFocus(reading, value);
  if (!focus) return "";
  return ["問點 " + focus.label, "參照 " + focus.basis, focus.interpretation, focus.check, focus.scope].filter(Boolean).join("\n");
}
