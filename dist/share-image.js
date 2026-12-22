// 把易經結果畫成一張可以分享的圖。
// 提問預設不放進圖裡；問點一律不放，因為「健康」「感情」本身就透露私事。紫微與八字含生辰，不提供分享。
import { artSource } from "./hexagram-art.js";
import { readingVerdict } from "./iching-interpretations.js";
import { selectIChingReading } from "./iching-reading.js";
import { noteReading } from "./note-review.js";
import { esc, trad } from "./text.js";

const WIDTH = 1080, PAD = 72, INNER = WIDTH - PAD * 2, ART = 420;
const TONES = { good: ["#d9f0dd", "#185232"], warn: ["#fae1da", "#8a3020"], mixed: ["#f8e9c7", "#6c4810"] };

export function shareContent(record, withQuestion = false) {
  const { result } = record, { primary, changed, lines } = result, reading = selectIChingReading(result);
  // 問點固定用整體，圖上只會有卦的意思。
  const [answer, source] = noteReading({ kind: "iching", result, topic: "general" });
  const verdict = reading.tiyong ? { label: reading.tiyong.stages[0].relation, tone: "" } : readingVerdict(reading.references[0]);
  return {
    hexagram: primary, lines,
    name: trad(primary.name) + "卦", number: `第 ${primary.number} 卦`, change: changed ? `變${trad(changed.name)}卦　紅色是動爻` : "無動爻",
    label: verdict.label, tone: verdict.tone, answer, source: source.replace(/\n/g, ""),
    question: withQuestion ? (record.question ?? "").replace(/\s+/g, " ").trim() : ""
  };
}

// 中文逐字斷行。標點不放行首，超過行數就以刪節號結尾。
export function wrapText(measure, text, width, limit = Infinity) {
  const lines = [""];
  for (const char of text) {
    const line = lines.at(-1);
    if (!line || measure(line + char) <= width) { lines[lines.length - 1] += char; continue; }
    if (/[，。、；：！？」』）〉》]/.test(char) && line.length > 1) {
      lines[lines.length - 1] = line.slice(0, -1);
      lines.push(line.slice(-1) + char);
    } else lines.push(char);
  }
  if (lines.length <= limit) return lines;
  const last = [...lines[limit - 1]];
  while (last.length && measure(last.join("") + "…") > width) last.pop();
  return [...lines.slice(0, limit - 1), last.join("") + "…"];
}

function loadArt(hexagram) {
  const { src, row, col } = artSource(hexagram);
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve({ image, row, col });
    image.onerror = () => resolve(null);   // 離線又沒看過這張卦卡時，改畫沒有插畫的版本
    image.src = src;
  });
}

async function draw(record, withQuestion) {
  const content = shareContent(record, withQuestion), art = await loadArt(content.hexagram);
  const css = getComputedStyle(document.documentElement), color = name => css.getPropertyValue(name).trim();
  const serif = color("--serif") || "serif", sans = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  const fonts = { brand: `700 44px ${serif}`, small: `400 32px ${sans}`, name: `700 150px ${serif}`, badge: `700 36px ${sans}`, answer: `700 46px ${sans}`, body: `400 36px ${sans}` };
  const wrap = (font, text, limit) => { pen.font = font; return wrapText(value => pen.measureText(value).width, text, INNER, limit); };
  const answer = wrap(fonts.answer, content.answer), source = wrap(fonts.body, content.source), question = content.question ? wrap(fonts.body, "占問　" + content.question, 3) : [];

  const top = 190, body = top + ART + 56 + (question.length ? question.length * 54 + 30 : 0);
  const end = body + 100 + answer.length * 72 + 30 + source.length * 56;
  canvas.width = WIDTH;
  canvas.height = Math.max(WIDTH, end + 170);

  const write = (text, x, y, font, fill, align = "left") => { pen.font = font; pen.fillStyle = fill; pen.textAlign = align; pen.fillText(text, x, y); };
  const box = (x, y, w, h, r, fill) => { pen.fillStyle = fill; pen.beginPath(); pen.roundRect(x, y, w, h, r); pen.fill(); };
  pen.textBaseline = "alphabetic";
  pen.imageSmoothingQuality = "high";
  box(0, 0, WIDTH, canvas.height, 0, color("--paper"));
  box(28, 28, WIDTH - 56, canvas.height - 56, 28, color("--panel"));

  write("搖個籤", PAD, 120, fonts.brand, color("--green"));
  write("易經卜卦", WIDTH - PAD, 120, fonts.small, color("--muted"), "right");
  box(PAD, 146, INNER, 2, 0, color("--line"));

  let x = PAD;
  if (art) {
    const cell = art.image.naturalWidth / 4;
    pen.save();
    pen.beginPath(); pen.roundRect(PAD, top, ART, ART, 20); pen.clip();
    pen.drawImage(art.image, art.col * cell, art.row * cell, cell, cell, PAD, top, ART, ART);
    pen.restore();
    x += ART + 48;
  }
  write(content.number, x, top + 44, fonts.small, color("--muted"));
  write(content.name, x - 6, top + 196, fonts.name, color("--ink"));
  write(content.change, x, top + 258, fonts.small, color("--muted"));
  // 六爻由下往上，動爻用紅色。
  content.lines.forEach((line, index) => {
    const y = top + ART - 14 - index * 22, fill = color(line.moving ? "--red" : "--ink");
    for (const [from, width] of line.yang ? [[0, 210]] : [[0, 92], [118, 92]]) box(x + from, y, width, 12, 3, fill);
  });

  question.forEach((line, index) => write(line, PAD, top + ART + 84 + index * 54, fonts.body, color("--muted")));
  const [fill, ink] = TONES[content.tone] ?? ["#edeee8", "#354334"];
  pen.font = fonts.badge;
  box(PAD, body, pen.measureText(content.label).width + 48, 64, 32, fill);
  write(content.label, PAD + 24, body + 45, fonts.badge, ink);
  answer.forEach((line, index) => write(line, PAD, body + 140 + index * 72, fonts.answer, color("--ink")));
  source.forEach((line, index) => write(line, PAD, body + 158 + answer.length * 72 + index * 56, fonts.body, color("--muted")));

  box(PAD, canvas.height - 128, INNER, 2, 0, color("--line"));
  write("古籍文化參考，不保證結果", PAD, canvas.height - 76, fonts.small, color("--muted"));
  write(location.host, WIDTH - PAD, canvas.height - 76, fonts.small, color("--green"), "right");
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw Error("畫不出圖片");
  // 安全政策只允許 data: 圖片，預覽不能用 blob:。
  return { content, preview: canvas.toDataURL("image/png"), file: new File([blob], `搖個籤-${content.name}.png`, { type: "image/png" }) };
}

export async function openShare(record, { modal, toast }) {
  modal(`<h2>分享這一卦</h2><div class="share-preview"><img id="share-preview" alt="" hidden></div>
    ${record.question ? '<label class="check"><input type="checkbox" id="share-question"> 把我的提問也放進圖裡</label>' : ""}
    <p class="hint">${record.question ? "提問預設不放。" : ""}問點和手記內容不會出現在圖裡。</p>
    <div class="actions"><button class="primary" type="button" id="share-send" disabled>圖片製作中…</button></div>`);
  const $ = id => document.getElementById(id), preview = $("share-preview"), send = $("share-send");
  let file = null, turn = 0;
  // 分享要緊接著點擊才會被允許，所以先把圖做好。
  const prepare = async () => {
    const current = ++turn;
    send.disabled = true;
    try {
      const made = await draw(record, Boolean($("share-question")?.checked));
      if (current !== turn || !preview.isConnected) return;
      file = made.file;
      preview.src = made.preview;
      preview.alt = `${made.content.name}，${made.content.label}。${made.content.answer}`;
      preview.hidden = false;
      send.textContent = navigator.canShare?.({ files: [file] }) ? "分享圖片" : "下載圖片";
      send.disabled = false;
    } catch {
      if (current === turn && send.isConnected) send.textContent = "這個瀏覽器做不出圖片";
    }
  };
  if ($("share-question")) $("share-question").onchange = prepare;
  send.onclick = async () => {
    if (!navigator.canShare?.({ files: [file] })) {
      const link = document.createElement("a"), url = URL.createObjectURL(file);
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    }
    try { await navigator.share({ files: [file] }); } catch (error) {
      if (error.name !== "AbortError") toast("分享沒有成功，可以長按圖片儲存。");
    }
  };
  document.getElementById("dialog").addEventListener("close", () => { turn += 1; }, { once: true });
  await prepare();
}
