/* =========================================================
   2K. MENU (phones + tablets) and About Me paragraph reveal
   ========================================================= */
const menuEl = document.getElementById("menu"), aboutEl = document.getElementById(ABOUT_SECTION_ID);
let menuOpener = null, menuTimer = 0;
function menuIsOpen(){ return !!menuEl && menuEl.classList.contains("is-open"); }
const aboutIsOpen = () => aboutEl.classList.contains("is-open");
function labelMenu(){
  document.querySelectorAll("[data-menu-open]").forEach(b => b.setAttribute("aria-label", t("menu_open")));
  document.getElementById("menuClose").setAttribute("aria-label", t("menu_close"));
  document.getElementById("menuSheet").setAttribute("aria-label", t("menu_title"));
  document.getElementById("menuNav").setAttribute("aria-label", t("menu_title"));
  document.getElementById("menuLangs").setAttribute("aria-label", t("menu_lang"));
}
function setMenuLangs(open){
  document.getElementById("menuLangBtn").setAttribute("aria-expanded", open);
  document.getElementById("menuLangs").hidden = !open;
}
function openMenu(opener){
  if (menuIsOpen()) return;
  menuOpener = opener || null; clearTimeout(menuTimer);
  menuEl.hidden = false; menuEl.setAttribute("aria-hidden", "false"); void menuEl.offsetWidth; menuEl.classList.add("is-open");
  document.querySelectorAll("[data-menu-open]").forEach(b => b.setAttribute("aria-expanded", "true"));
  holdPhone("menu", true);                                   // the phone and the chat wait (2J pause)
  document.querySelector(".site").setAttribute("inert", ""); aboutEl.setAttribute("inert", "");   // nothing behind the menu can be reached
  menuEl.querySelector(".mnu-item").focus({preventScroll:true});
}
function closeMenu(returnFocus = true){
  if (!menuIsOpen()) return;
  menuEl.classList.remove("is-open"); menuEl.setAttribute("aria-hidden", "true"); setMenuLangs(false);
  document.querySelectorAll("[data-menu-open]").forEach(b => b.setAttribute("aria-expanded", "false"));
  document.querySelector(".site").removeAttribute("inert"); if (aboutIsOpen()) aboutEl.removeAttribute("inert");
  holdPhone("menu", false);                                  // resumes unless About Me still holds it
  menuTimer = setTimeout(() => { menuEl.hidden = true; }, reduce ? 0 : 340);
  if (returnFocus && menuOpener) menuOpener.focus({preventScroll:true});
}
function menuAct(what){
  if (what === "lang") return setMenuLangs(document.getElementById("menuLangs").hidden);
  const fromAbout = aboutIsOpen();
  closeMenu(false);
  if (what === "about") {
    if (fromAbout) { aboutEl.scrollTo({top:0, behavior: reduce ? "auto" : "smooth"}); document.getElementById("aboutBack").focus({preventScroll:true}); }
    else openAbout();
    return;
  }
  if (fromAbout) closeAbout();                               // back to the phone first (it resumes), then navigate
  go(what === "projects" ? "app" : "end");                   // the same paths as the desktop menu
  document.getElementById("menuBtn").focus({preventScroll:true});
}
document.addEventListener("click", e => {
  const o = e.target.closest("[data-menu-open]"); if (o) { e.stopPropagation(); return openMenu(o); }
  if (e.target.closest("[data-menu-close]")) return closeMenu();
  const m = e.target.closest("[data-menu]"); if (m) menuAct(m.dataset.menu);
});
matchMedia("(min-width:861px)").addEventListener?.("change", e => { if (e.matches) closeMenu(false); });   // rotated to a wide screen

