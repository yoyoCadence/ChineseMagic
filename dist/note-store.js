// 手記在 localStorage 的讀取。其他模組要看手記時從這裡拿，不要各自解析。
export const notePrefix = "xuanguan.note.v1.";

export function listNotes() {
  return Object.keys(localStorage).filter(key => key.startsWith(notePrefix))
    .map(key => JSON.parse(localStorage.getItem(key)))
    .sort((a, b) => b.created.localeCompare(a.created));
}
