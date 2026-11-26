/* ---------- light / dark mode ---------- */
const sysDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => { const a = document.documentElement.dataset.theme; return a ? a === "dark" : sysDark.matches; };
// 2K: the same theme state drives both toggles (main header + About Me bar)
function labelTheme(){ const l = t(isDark() ? "to_light" : "to_dark"); document.querySelectorAll(".theme").forEach(b => { b.setAttribute("aria-label", l); b.title = l; }); }
function toggleTheme(){
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next; store.set("ac2-theme", next); labelTheme();
}
document.querySelectorAll(".theme").forEach(b => b.addEventListener("click", toggleTheme));
sysDark.addEventListener?.("change", labelTheme);
const savedTheme = store.get("ac2-theme");
if (savedTheme === "light" || savedTheme === "dark") document.documentElement.dataset.theme = savedTheme;

