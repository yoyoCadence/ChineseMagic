import { artImage } from "./hexagram-art.js";
import { trad } from "./text.js";

export function revealIChingCard(hexagram) {
  const dialog = document.querySelector("#cast-reveal");
  if (typeof dialog.showModal !== "function") {
    return Promise.resolve();
  }

  dialog.querySelector(".cast-reveal-art").innerHTML = artImage(hexagram);
  dialog.querySelector(".cast-reveal-name").textContent = trad(hexagram.name);
  dialog.querySelector(".cast-reveal-number").textContent = "本卦 · 第 " + hexagram.number + " 卦";
  const card = dialog.querySelector(".cast-reveal-slot");
  const next = dialog.querySelector("#skip-reveal");
  card.setAttribute("aria-pressed", "false");
  card.onclick = () => {
    const enlarged = dialog.classList.toggle("is-enlarged");
    card.setAttribute("aria-pressed", String(enlarged));
    card.setAttribute("aria-label", enlarged ? "縮回卦卡" : "放大卦卡");
  };
  next.onclick = () => dialog.close();
  dialog.showModal();

  return new Promise(resolve => {
    dialog.addEventListener("close", () => {
      dialog.classList.remove("is-enlarged");
      card.setAttribute("aria-label", "放大卦卡");
      resolve();
    }, { once:true });
  });
}
