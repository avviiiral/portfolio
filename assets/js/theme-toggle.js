/*
 * Light/dark theme toggle for the audience pages (profile, projects, services, articles, contact,
 * privacy). Light is the default. The pre-paint restore stays inline in <body> so the saved theme
 * applies before first paint; this module only wires the button.
 */
const toggle = document.getElementById("modeToggle");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

function syncThemeToggle() {
  const dark = document.body.classList.contains("dark");
  toggle.textContent = dark ? "LIGHT" : "DARK";
  toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  toggle.setAttribute("aria-pressed", String(dark));
  if (themeColorMeta) themeColorMeta.setAttribute("content", dark ? "#121714" : "#f5f3ee");
}

if (toggle) {
  toggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    try {
      window.localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
    } catch {
      // Storage can be unavailable (private mode, blocked storage); the toggle still works for this visit.
    }
    syncThemeToggle();
  });
  syncThemeToggle();
}
