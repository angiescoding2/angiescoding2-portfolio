/* =========================================================
   7. INTERACTION — the first scroll/click stops the phone
   ========================================================= */
async function begin(then = "start"){
  if (S.started) return;
  S.started = true; $("#stage").classList.add("live"); $("main").classList.add("live");
  setPanel("hello", true);
  // turn to face the visitor: the further it has to turn, the longer it takes
  let target = Math.ceil(ang / 360) * 360;
  if (target - ang < 40) target += 360;
  await tweenTo(target, 0, reduce ? 1 : 1100 + (target - ang) * 2.4);
  await wait(reduce ? 0 : 350);
  $("#notif").classList.add("show"); buzz();
  // open the chat when the visitor taps the text, or by itself after a moment
  await Promise.race([wait(reduce ? 400 : 2600), new Promise(r => { notifTap = r; })]);
  notifTap = null;
  resetMsgs(); setView("chat"); $("#notif").classList.remove("show");
  await wait(350);
  play(then);
}
function go(id){
  if (!S.started) return begin(id === "start" ? "start" : id);
  if (id === "app" && S.view === "app") return;
  if (S.view === "app") setView("chat");
  play(id);
}
function advance(){
  if (!S.started) return begin();
  if (S.waitingOpen) return openApp();
  if (chips.children.length) { chips.classList.remove("nudge"); void chips.offsetWidth; chips.classList.add("nudge"); }
}
let wheelLock = 0;
// 2F: while the visitor scrolls the conversation, a scroll/swipe gesture scrolls the messages — it does not
// trigger the next step (e.g. open the app). Only at the bottom of the conversation does the gesture advance.
const msgsAtBottom = () => msgs.scrollHeight - msgs.clientHeight - msgs.scrollTop < 4;
let msgsScrolledAt = 0;
msgs.addEventListener("scroll", () => { msgsScrolledAt = performance.now(); }, {passive:true});
addEventListener("wheel", e => {
  if (menuIsOpen()) return;                        // 2K
  if (e.target.closest("#about")) return;
  if (e.target.closest(".msgs") && (!msgsAtBottom() || performance.now() - msgsScrolledAt < 900)) return;
  if (e.target.closest(".panel, .msgs, .av-body")) { if (S.started && !S.waitingOpen) return; }
  if (Math.abs(e.deltaY) < 12 || performance.now() < wheelLock) return;
  wheelLock = performance.now() + 900;
  if (e.deltaY > 0) advance();
}, {passive:true});
let ty = null;
let tMsgs = false, tScroll = 0, tBottom = true;
$("#stage").addEventListener("touchstart", e => { ty = e.touches[0].clientY; tMsgs = !!e.target.closest(".msgs"); tScroll = msgs.scrollTop; tBottom = msgsAtBottom(); }, {passive:true});
$("#stage").addEventListener("touchend", e => {
  const scrolledMsgs = tMsgs && (!tBottom || Math.abs(msgs.scrollTop - tScroll) > 2);   // 2F: the finger scrolled the conversation
  if (ty !== null && !scrolledMsgs && ty - e.changedTouches[0].clientY > 40) advance(); ty = null; });
$("#stage").addEventListener("click", () => { if (!S.started) begin(); });
addEventListener("keydown", e => {
  if (menuIsOpen()) { if (e.key === "Escape") closeMenu(); return; }   // 2K: nothing behind the menu reacts to keys
  if (e.key === "Escape" && document.getElementById("about").classList.contains("is-open")) return closeAbout();
  if (document.getElementById("about").classList.contains("is-open")) return;
  if (e.key === "Escape") return closeApp();
  if (["ArrowDown","PageDown"].includes(e.key) || (e.key === " " && e.target === document.body)) { e.preventDefault(); advance(); }
});
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { e.stopPropagation(); if(g.dataset.go === "story1") openAbout(); else go(g.dataset.go); }
  const l = e.target.closest("[data-lang]"); if (l) setLang(l.dataset.lang);
});
$("#notif").addEventListener("click", e => { e.stopPropagation(); notifTap && notifTap(); });
$("#home").addEventListener("click", e => { e.preventDefault(); if (S.started) restart(); else begin(); });

