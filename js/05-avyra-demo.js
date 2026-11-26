/* ---------- Avyra demo app ---------- */
const icons = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 8v8M3.5 10v4M18 8v8M20.5 10v4M6 12h12"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-1 1-1 1-2M12 7c0-1 1-1 1-2M16 7c0-1 1-1 1-2"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>'
];
function renderAvyra(){
  const A = T[S.lang].av, el = $("#vApp");
  if (!S.phase) {
    el.innerHTML = `<div class="av-body"><div class="av-logo">Avyra</div><p class="av-tag">${A.tag}</p>
      <h3 class="av-q">${A.q}</h3><div class="av-phases">${Object.keys(A.phases).map(p => `<button type="button" class="av-phase" data-phase="${p}">${A.phases[p]}</button>`).join("")}</div>
      <p class="av-demo">${A.demo}</p></div>`;
    return;
  }
  const w = A.w[S.phase], m = MINUTES[S.phase];
  let body;
  if (S.tab === 0) {
    body = `<h3 class="av-h">${A.title}</h3>
      <div class="av-hero"><small>${A.today}</small><strong>${w[0]}</strong><span>${m[0]} ${A.min}</span>
        <button type="button" class="av-play${S.heroOn ? " on" : ""}" data-hero>${S.heroOn ? A.started : A.start}</button></div>
      <p class="av-sub">${A.more}</p>
      <div class="av-list">${[1,2].map(i => `<button type="button" class="av-row${S.done.has(S.phase+i) ? " done" : ""}" data-done="${S.phase+i}"><span class="av-thumb"></span><span><b>${w[i]}</b><small>${m[i]} ${A.min}</small></span><span class="av-check">✓</span></button>`).join("")}</div>`;
  } else {
    const names = S.tab === 1 ? A.r : A.v, mins = S.tab === 1 ? R_MIN : V_MIN;
    body = `<h3 class="av-h">${S.tab === 1 ? A.recipes : A.videos}</h3>
      <div class="av-cards">${names.map((n,i) => `<div class="av-card"><div class="av-img">${S.tab === 2 ? "<i></i>" : ""}</div><p>${n}<small>${mins[i]} ${A.min}</small></p></div>`).join("")}</div>`;
  }
  el.innerHTML = `<div class="av-body"><div class="av-top"><span class="av-hi">${A.hi}</span>
      <button type="button" class="av-pill" data-change>${A.phase}: <b>${A.phases[S.phase]}</b> · ${A.change}</button></div>${body}
      <p class="av-demo">${A.demo}</p></div>
    <div class="av-tabs" role="tablist">${A.tabs.map((n,i) => `<button type="button" class="av-tab" role="tab" aria-selected="${S.tab === i}" data-tab="${i}">${icons[i]}${n}</button>`).join("")}</div>`;
}
$("#vApp").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.phase) { S.phase = b.dataset.phase; S.tab = 0; S.heroOn = false; }
  else if (b.dataset.tab) S.tab = +b.dataset.tab;
  else if ("change" in b.dataset) S.phase = null;
  else if ("hero" in b.dataset) S.heroOn = !S.heroOn;
  else if (b.dataset.done) S.done.has(b.dataset.done) ? S.done.delete(b.dataset.done) : S.done.add(b.dataset.done);
  renderAvyra();
});
function openApp(){
  runId++; hideTyping(); S.waitingOpen = false; renderChips([]);
  S.seen.add("appOpened"); renderAvyra(); setView("app"); setPanel("app"); renderPath("app");
}
// ways back to the conversation: the pill in the phone, the status-bar link, the home bar, the link beside the phone, or Esc
function closeApp(){
  if (S.view !== "app") return;
  setView("chat"); play("afterApp");
}
["#backlink", "#appBack", ".home-ind"].forEach(sel => $(sel).addEventListener("click", e => { e.stopPropagation(); closeApp(); }));
document.addEventListener("click", e => { if (e.target.closest("[data-back]")) closeApp(); });

