// 手記在 localStorage 的讀取。其他模組要看手記時從這裡拿，不要各自解析。
import { dataFor } from "./charts.js";
import { systems } from "./forms.js";
import { isReviewDate, matchChoices } from "./note-review.js";

export const notePrefix = "xuanguan.note.v1.";
export const textFields = ["hypothesis", "evidence", "outcome"];

// 確認這則手記畫得出來。讀不懂就回傳 null。
export function readNote(value) {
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
  const { reviewOn, match, ...rest } = value;
  return { ...rest, question, ...Object.fromEntries(textFields.map(name => [name, value[name] ?? ""])), ...(isReviewDate(reviewOn) ? { reviewOn } : {}), ...(typeof match === "string" && Object.hasOwn(matchChoices, match) ? { match } : {}) };
}

// 一則壞掉不能讓其他手記跟著看不到，所以逐則讀，壞的只計數，資料留在原處。
export function readNotes() {
  const notes = [];
  let unreadable = 0;
  for (const key of Object.keys(localStorage).filter(key => key.startsWith(notePrefix))) {
    let note = null;
    try { note = readNote(JSON.parse(localStorage.getItem(key))); } catch { /* 內容不是完整的 JSON */ }
    if (note) notes.push(note); else unreadable += 1;
  }
  return { notes: notes.sort((a, b) => b.created.localeCompare(a.created)), unreadable };
}
export const listNotes = () => readNotes().notes;
