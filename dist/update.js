import { APP_VERSION, pendingReleases, releases } from "./release.js";
import { esc } from "./text.js";

const seenKey = "xuanguan.release-seen.v1";
const recheckAfter = 10 * 60 * 1000;
let registration = null;
let lastCheck = 0;
let reloading = false;
let offered = null;      // 已提示的新版 service worker
let dismissed = false;   // 使用者按了「稍後」

function storage(action) {
  try { return action(localStorage); } catch { return null; }
}

// 只展開最新一則，其餘收合但看得到標題，累積多則時不會把最新的擠出畫面。
export function releaseNotesHTML(list) {
  return list.map((release, index) => `<details class="release-entry"${index ? "" : " open"}>
    <summary><strong>${esc(release.title)}</strong><span class="meta">版本 ${esc(release.version)} · ${esc(release.date)}</span></summary>
    <ul>${release.items.map(item => `<li>${esc(item)}</li>`).join("")}</ul>
  </details>`).join("");
}

// ── 更新公告：回訪使用者在新版第一次開啟時看到一次 ──
function announce() {
  const state = storage(store => ({
    seen: store.getItem(seenKey),
    returning: Object.keys(store).some(key => key.startsWith("xuanguan") && key !== seenKey)
  }));
  if (!state) return;
  const list = pendingReleases(state.seen, state.returning);
  const markSeen = () => storage(store => store.setItem(seenKey, APP_VERSION));
  if (!list.length || typeof HTMLDialogElement !== "function") { markSeen(); return; }
  const show = () => {
    const dialog = document.createElement("dialog");
    dialog.className = "release-notes";
    dialog.setAttribute("aria-labelledby", "release-notes-title");
    dialog.innerHTML = `<h2 id="release-notes-title" tabindex="-1" autofocus>搖個籤更新了</h2>
      ${releaseNotesHTML(list)}
      <p class="hint">完整紀錄在「設定」的版本紀錄。</p>
      <button class="primary full" type="button">知道了</button>`;
    dialog.querySelector("button").addEventListener("click", () => { markSeen(); dialog.close(); });
    dialog.addEventListener("close", () => { markSeen(); dialog.remove(); }, { once:true });
    document.body.append(dialog);
    dialog.showModal();
  };
  // 先讓使用聲明讀完，再顯示更新公告。
  const notice = document.querySelector("dialog.usage-notice[open]");
  if (notice) notice.addEventListener("close", show, { once:true });
  else show();
}

// ── 更新提示：新版 service worker 已下載並等待時顯示 ──
function banner(worker) {
  offered = worker;
  if (dismissed) return;
  let bar = document.querySelector(".update-banner");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "update-banner";
    bar.setAttribute("role", "status");
    bar.innerHTML = `<p><strong>搖個籤有新版本</strong><span>更新會重新載入頁面，剛排的結果會保留。</span></p>
      <button class="primary" type="button" data-update-now>更新</button>
      <button class="linebtn" type="button" data-update-later>稍後</button>`;
    document.body.append(bar);
  }
  bar.querySelector("[data-update-now]").onclick = () => {
    reloading = true;
    bar.querySelector("[data-update-now]").disabled = true;
    // 新版已啟用（例如另一個分頁先更新）就直接重新載入；否則請它接手，
    // 已受控的頁面等 controllerchange，尚未受控的頁面等新版啟用。
    if (worker.state === "activated" || worker.state === "redundant") { location.reload(); return; }
    worker.addEventListener("statechange", () => { if (worker.state === "activated") location.reload(); });
    worker.postMessage({ type: "SKIP_WAITING" });
    setTimeout(() => location.reload(), 4000);
  };
  bar.querySelector("[data-update-later]").onclick = () => {
    dismissed = true;
    bar.remove();
  };
  document.dispatchEvent(new CustomEvent("updateavailable"));
}

function remind() {
  if (!offered || offered.state === "redundant") return false;
  dismissed = false;
  banner(offered);
  return true;
}

// 已有舊版在運作時才提示；第一次安裝直接啟用，頁面本身就是最新版，不提示。
function waitingBehindOldVersion(worker) {
  return worker.state === "installed" && Boolean(registration.active || navigator.serviceWorker.controller);
}

function watch(worker) {
  if (!worker) return;
  if (waitingBehindOldVersion(worker)) { banner(worker); return; }
  worker.addEventListener("statechange", () => {
    if (waitingBehindOldVersion(worker)) banner(worker);
  });
}

export async function checkForUpdate() {
  if (!registration) return "unsupported";
  lastCheck = Date.now();
  await registration.update();
  watch(registration.installing);
  if (registration.waiting) banner(registration.waiting);
  if (remind()) return "available";
  return registration.installing ? "downloading" : "current";
}

async function register() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  try {
    registration = await navigator.serviceWorker.register("sw.js");
  } catch {
    return;
  }
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) location.reload();
  });
  if (registration.waiting) banner(registration.waiting);
  watch(registration.installing);
  registration.addEventListener("updatefound", () => watch(registration.installing));
  // 主畫面 App 常從背景回到前景而不重新載入，回到前景時檢查新版。
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    remind();
    if (Date.now() - lastCheck > recheckAfter) checkForUpdate().catch(() => {});
  });
  setInterval(() => checkForUpdate().catch(() => {}), 60 * 60 * 1000);
}

// ── 設定頁：版本紀錄與手動檢查 ──
function settingsPanel() {
  const panel = document.getElementById("release-history");
  if (!panel) return;
  panel.querySelector("[data-app-version]").textContent = APP_VERSION;
  panel.querySelector("[data-release-list]").innerHTML = releaseNotesHTML(releases);
  const button = panel.querySelector("[data-check-update]");
  const status = panel.querySelector("[data-update-status]");
  button.addEventListener("click", async () => {
    button.disabled = true;
    status.textContent = "正在檢查…";
    try {
      const result = await checkForUpdate();
      status.textContent = {
        available: "有新版本，按頁面底部的「更新」即可載入。",
        downloading: "正在下載新版本，完成後頁面底部會出現「更新」。",
        current: "目前已是最新版本。",
        unsupported: "這個瀏覽器不支援背景更新，重新整理頁面即可取得最新版本。"
      }[result];
    } catch {
      status.textContent = "暫時無法連線檢查，請稍後再試。";
    } finally {
      button.disabled = false;
    }
  });
}

settingsPanel();
announce();
register();
