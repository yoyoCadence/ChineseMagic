const noticeKey = "xuanguan.usage-notice.v1";

function hasReadNotice() {
  try {
    return localStorage.getItem(noticeKey) === "read";
  } catch {
    return false;
  }
}

if (!hasReadNotice() && typeof HTMLDialogElement.prototype.showModal === "function") {
  const notice = document.createElement("dialog");
  notice.className = "usage-notice";
  notice.setAttribute("aria-labelledby", "usage-notice-title");
  notice.innerHTML = `<h2 id="usage-notice-title">使用前請先閱讀</h2>
    <p>搖個籤提供傳統術數的文化參考與自我反思。卦爻的吉凶屬於傳統解讀，實際發展仍取決於現實條件。</p>
    <p>內容不構成投資、醫療或法律建議。請依可查證的資訊作決定，必要時諮詢合格專業人員。</p>
    <p><a href="settings.html#usage-statement">閱讀完整使用聲明</a></p>
    <button class="primary full" type="button">知道了，開始使用</button>`;
  notice.querySelector("button").addEventListener("click", () => {
    try {
      localStorage.setItem(noticeKey, "read");
    } catch {
      // Reading acknowledgement is optional when local storage is blocked.
    }
    notice.close();
  });
  notice.addEventListener("close", () => notice.remove(), { once:true });
  document.body.append(notice);
  notice.showModal();
}
