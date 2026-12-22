// 記住剛排的結果與填到一半的資料，重新整理、開別的頁面或更新後還在。
// 刻意用 sessionStorage：只屬於這個分頁，關掉就清除，不在裝置上長期留下生辰與提問。
import { dataFor } from "./charts.js";
import { selectIChingReading } from "./iching-reading.js";

const key = "xuanguan.session.v1";
export const keepHours = 12;

// 更新後程式可能讀不懂舊資料，畫不出來的就當作沒有。
function readable(kind, record) {
  try {
    if (kind === "iching") selectIChingReading(record.result);
    return record.demo === false && Array.isArray(dataFor(kind, record.result).metrics);
  } catch { return false; }
}

export function parseSession(text, now = Date.now()) {
  let data;
  try { data = JSON.parse(text); } catch { return {}; }
  if (!data || typeof data !== "object" || !(now - data.savedAt < keepHours * 3600e3)) return {};
  const results = Object.fromEntries(Object.entries(data.results ?? {}).filter(([kind, record]) => readable(kind, record)));
  const previous = Array.isArray(data.previous) ? data.previous.filter(record => readable("iching", record)) : [];
  return { ...data, results, previous };
}

export function readSession() {
  try { return parseSession(sessionStorage.getItem(key)); } catch { return {}; }
}

export function writeSession(state) {
  try { sessionStorage.setItem(key, JSON.stringify({ ...state, savedAt: Date.now() })); } catch {
    // 儲存受限時照常使用，只是重新整理後不會保留。
  }
}
