/* =========================================================
   6. LANGUAGE
   ========================================================= */
function setLang(l){
  S.lang = l; store.set("ac2-lang", l); document.documentElement.lang = l;
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === l));
  document.querySelectorAll("[data-i18n]").forEach(n => n.textContent = t(n.dataset.i18n));
  $("#backlink").textContent = t("back");
  $(".hint span").textContent = t(coarse ? "hint_touch" : "hint");
  msgs.querySelectorAll(".b[data-k]").forEach(b => fillBubble(b, t(b.dataset.k)));
  msgs.querySelectorAll(".delivered").forEach(d => d.textContent = t("delivered"));
  drawStamp();
  chips.querySelectorAll(".chip").forEach((b,i) => { const l = b.querySelector(".chip-t"); if (l) l.textContent = t(S.choices[i].k); else b.textContent = t(S.choices[i].k); });
  labelTheme(); setPanel(S.panel, true); renderPath(); tickClock();
  if (S.view === "app") renderAvyra();
  aboutLocalize();                                 // 2L
  labelMenu();                                     // 2K
}

