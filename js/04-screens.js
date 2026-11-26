/* =========================================================
   4. SCREENS — lock screen, messages, app
   ========================================================= */
function setView(v){
  S.view = v;
  const lock = $("#vLock"), chat = $("#vChat"), app = $("#vApp"), scr = $("#screen");
  lock.style.transform = v === "lock" ? "none" : "translateX(-30%)"; lock.style.opacity = v === "lock" ? 1 : 0;
  chat.style.transform = v === "chat" ? "none" : v === "lock" ? "translateX(100%)" : "scale(.94)";
  app.style.transform = v === "app" ? "none" : "translateY(100%)";
  lock.setAttribute("aria-hidden", v !== "lock"); chat.setAttribute("aria-hidden", v !== "chat"); app.setAttribute("aria-hidden", v !== "app");
  scr.classList.toggle("on-lock", v === "lock"); scr.classList.toggle("on-app", v === "app");
}
function tickClock(){
  const d = new Date(), hm = d.toLocaleTimeString("sv-SE", {hour:"2-digit", minute:"2-digit"});
  $("#sbClock").textContent = hm; $("#lockTime").textContent = hm;
  const loc = {sv:"sv-SE", en:"en-GB", es:"es-ES"}[S.lang];
  $("#lockDate").textContent = d.toLocaleDateString(loc, {weekday:"long", day:"numeric", month:"long"});
}

/* ---------- messages ---------- */
const msgs = $("#msgs"), chips = $("#chips");
let runId = 0, typingEl = null;
// writes a text into a bubble and turns email addresses and the Instagram handle into tappable links
function fillBubble(b, text){
  b.textContent = "";
  const re = /([\w.+-]+@[\w-]+\.[a-z]{2,})|(@angies\.coding2)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    b.append(text.slice(last, m.index));
    const a = document.createElement("a");
    a.textContent = m[0];
    if (m[1]) a.href = "mailto:" + m[1];
    else { a.href = "https://www.instagram.com/angies.coding2/"; a.target = "_blank"; a.rel = "noopener"; }
    b.append(a); last = m.index + m[0].length;
  }
  b.append(text.slice(last));
  if (b.dataset.time) { const s = document.createElement("small"); s.className = "bt"; s.textContent = b.dataset.time; b.append(s); }   // 2C: time inside the card
}
let stampTime = "";
function resetMsgs(){
  stampTime = new Date().toLocaleTimeString("sv-SE", {hour:"2-digit", minute:"2-digit"});
  msgs.innerHTML = '<div class="spacer"></div><div class="stamp"></div>';
  drawStamp();
}
function drawStamp(){ const s = msgs.querySelector(".stamp"); if (s) s.textContent = `${t("today")} ${stampTime}`; }
function addBubble(who, k, record = true){
  if (record) S.history.push({who, k});
  const prev = msgs.lastElementChild;
  if (prev && prev.classList.contains(who)) prev.classList.remove("tail");
  const b = document.createElement("div");
  b.className = `b ${who} tail`; b.dataset.k = k;
  if (who === "in") {                     // 2C: profile photo beside the first card of each group + time in the card
    if (!(prev && prev.classList.contains("in"))) b.classList.add("lead");
    b.dataset.time = new Date().toLocaleTimeString("sv-SE", {hour:"2-digit", minute:"2-digit"});
  }
  fillBubble(b, t(k));
  msgs.appendChild(b);
  if (who === "out") {                    // "Delivered" under the visitor's latest message
    msgs.querySelector(".delivered")?.remove();
    const d = document.createElement("div");
    d.className = "delivered"; d.textContent = t("delivered");
    msgs.appendChild(d);
  }
  msgs.scrollTop = msgs.scrollHeight;
}
function showTyping(){ const prev = msgs.lastElementChild; typingEl = document.createElement("div"); typingEl.className = "b in tail typing" + (prev && prev.classList.contains("in") ? "" : " lead"); typingEl.innerHTML = "<i></i><i></i><i></i>"; msgs.appendChild(typingEl); msgs.scrollTop = msgs.scrollHeight; }
function hideTyping(){ if (typingEl) { typingEl.remove(); typingEl = null; } }
// 2C: own line icons for the reply buttons (drawn for this site)
const CHIP_ICONS = {
  c_yes:'<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.6h3"/>',
  c_show:'<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.6h3"/>',
  c_who:'<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.5c.9-3.8 3.7-5.8 7.2-5.8s6.3 2 7.2 5.8"/>',
  c_more:'<path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2-5.2-1.8 5.2-1.8z"/>',
  c_how:'<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  c_contact:'<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.8 7.2l8.2 5.8 8.2-5.8"/>',
  c_restart:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v3.7h3.7"/>',
  c_open:'<path d="M7 17L17 7M9 7h8v8"/>',
  /* 2H */ c_aboutme:'<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.5c.9-3.8 3.7-5.8 7.2-5.8s6.3 2 7.2 5.8"/>',
  c_projects:'<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 18.6h3"/>'
};
function renderChips(list){
  chips.innerHTML = ""; S.choices = list;
  list.forEach(c => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (c.open ? " open" : "");
    b.innerHTML = `<svg class="ci" viewBox="0 0 24 24" aria-hidden="true">${CHIP_ICONS[c.k] || CHIP_ICONS.c_more}</svg><span class="chip-t"></span><svg class="cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>`;
    b.querySelector(".chip-t").textContent = t(c.k);
    b.addEventListener("click", e => { e.stopPropagation(); choose(c); });
    chips.appendChild(b);
  });
  msgs.scrollTop = msgs.scrollHeight;   // keep the newest text visible above the reply buttons
}
async function choose(c){
  if (c.open) return openApp();
  if (c.restart) return restart();
  if (c.about) return openAbout();        // 2H
  renderChips([]);
  // the answer is "typed" into the input field, then sent
  const run = ++runId, f = $("#field"), txt = f.querySelector("span"), label = t(c.k);
  f.classList.add("has");
  if (!reduce) {
    const step = Math.max(12, Math.min(35, 420 / label.length));
    for (const ch of [...label].keys()) { txt.textContent = [...label].slice(0, ch + 1).join(""); await wait(step); if (run !== runId) break; }
    await wait(260);
  }
  txt.textContent = t("type_msg"); f.classList.remove("has");
  if (run !== runId) return;
  addBubble("out", c.k); play(c.to);
}
async function play(id){
  const run = ++runId, node = N[id];
  hideTyping(); renderChips([]); S.waitingOpen = false; S.node = id;
  if (node.panel) setPanel(node.panel);
  const repeat = S.seen.has(id); S.seen.add(id); renderPath();
  if (!(node.once && repeat)) {
    for (const k of node.msgs) {
      await wait(reduce ? 100 : 380); if (run !== runId) return;
      showTyping();
      await wait(reduce ? 200 : Math.min(1500, 500 + t(k).length * 14));
      hideTyping(); if (run !== runId) return;
      addBubble("in", k);
    }
  }
  await wait(250); if (run !== runId) return;
  if (node.waitOpen) { S.waitingOpen = true; renderChips([{k:"c_open", open:true}]); }
  else renderChips(node.choices.filter(c => !c.if || c.if()));
}
function restart(){
  runId++; S.history = []; S.seen.clear(); S.phase = null; S.done.clear(); S.heroOn = false;
  resetMsgs(); renderChips([]); play("start");
}

