(() => {
  const key = "xuanguan.siteTheme";
  const themes = { playful: "#eaf9f1", traditional: "#163b36", night: "#17221f" };
  let theme = "playful";

  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(themes, saved)) theme = saved;
  } catch {
    // The selector still works when local storage is unavailable.
  }

  function apply(value) {
    document.documentElement.dataset.theme = value;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = themes[value];
  }

  apply(theme);
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("site-theme");
    if (!picker) return;
    picker.value = theme;
    picker.addEventListener("change", () => {
      theme = picker.value;
      apply(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {
        // Keep the selected appearance for the current document.
      }
    });
  });
})();
