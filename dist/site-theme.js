(() => {
  const key = "xuanguan.siteTheme";
  const themes = { playful: "#eaf9f1", traditional: "#163b36" };
  let theme = "playful";

  try {
    const saved = localStorage.getItem(key);
    if (Object.hasOwn(themes, saved)) theme = saved;
  } catch {
    // The selector still works when local storage is unavailable.
  }

  function apply(value) {
    document.documentElement.dataset.theme = value;
    document.querySelector('meta[name="theme-color"]').content = themes[value];
  }

  apply(theme);
  document.addEventListener("DOMContentLoaded", () => {
    const picker = document.getElementById("site-theme");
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
