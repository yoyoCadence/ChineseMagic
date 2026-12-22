// 手記備份的讀取與合併。備份檔可能被改過或選錯檔，每則都先確認畫得出來才收。
import { dataFor } from "./charts.js";
import { systems } from "./forms.js";
import { isReviewDate } from "./note-review.js";

export const maxBackupBytes = 20 * 1024 * 1024;
const textFields = ["hypothesis", "evidence", "outcome"];

function readNote(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { id, kind, created, result, question = "" } = value;
  if (typeof id !== "string" || !/^[\w-]{1,64}$/.test(id)) return null;
  if (!Object.hasOwn(systems, kind)) return null;
  if (typeof created !== "string" || Number.isNaN(Date.parse(created))) return null;
  if (typeof question !== "string") return null;
  if (textFields.some(name => value[name] != null && typeof value[name] !== "string")) return null;
  try {
    if (!Array.isArray(dataFor(kind, result).metrics)) return null;
  } catch { return null; }
  // 舊手記可能缺欄位，畫面需要的文字欄補成空白，其餘照原樣保留。
  const { reviewOn, ...rest } = value;
  return { ...rest, question, ...Object.fromEntries(textFields.map(name => [name, value[name] ?? ""])), ...(isReviewDate(reviewOn) ? { reviewOn } : {}) };
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error("這不是手記備份檔。請選「匯出全部」存下的 .json 檔。"); }
  if (!Array.isArray(data)) throw new Error("這不是手記備份檔。請選「匯出全部」存下的 .json 檔。");
  const notes = data.map(readNote).filter(Boolean);
  if (data.length && !notes.length) throw new Error("檔案裡沒有可以讀取的手記。");
  return { notes, unreadable: data.length - notes.length };
}

// 只新增，不覆寫也不刪除。同一則手記內容不同時，保留目前這份。
export function planImport(current, incoming) {
  const known = new Map(current.map(note => [note.id, note]));
  const plan = { add: [], same: 0, different: 0 };
  for (const note of incoming) {
    const existing = known.get(note.id);
    if (!existing) { plan.add.push(note); known.set(note.id, note); }
    else if (textFields.every(name => (existing[name] ?? "") === note[name])) plan.same += 1;
    else plan.different += 1;
  }
  return plan;
}
