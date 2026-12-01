import { artFigure } from "./hexagram-art.js";
import { trad } from "./text.js";

export function revealIChingCard(hexagram) {
  const dialog = document.querySelector("#cast-reveal");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || typeof dialog.showModal !== "function") {
    return Promise.resolve();
  }

  dialog.querySelector(".cast-reveal-art").innerHTML = artFigure(hexagram);
  dialog.querySelector(".cast-reveal-name").textContent = trad(hexagram.name);
  dialog.querySelector(".cast-reveal-number").textContent = "本卦 · 第 " + hexagram.number + " 卦";
  dialog.showModal();

  return new Promise(resolve => {
    const skip = dialog.querySelector("#skip-reveal");
    const close = () => dialog.close();
    const timer = setTimeout(close, 1800);
    skip.onclick = close;
    dialog.addEventListener("close", () => {
      clearTimeout(timer);
      skip.onclick = null;
      resolve();
    }, { once:true });
  });
}
