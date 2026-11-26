/* =========================================================
   2L. ABOUT ME: localisation + word-by-word focus reveal
   (the approved prototype 2, running inside the About Me overlay)
   ========================================================= */
const AB = { dur: 1000, gap: 55, focus: 0.72 };          // 1 s per word, 55 ms apart; a line comes into focus at 72 % of the screen height
const aboutStory = document.getElementById("aboutStory");
const aboutReduce = matchMedia("(prefers-reduced-motion: reduce)");
// one record per paragraph. phase: "plain" (ordinary text, not started), "armed" (split, waiting), "running",
// "pending" (text changed while About Me was closed: measure again at the next opening), "done" (ordinary text again)
const aboutPs = [...aboutStory.children].map((p, i) => ({ p, i, phase: "plain", units: [], ptr: 0, next: 0, left: 0, gen: 0, w: 0, share: 0 }));
let aboutRevealStarted = false, aboutSettleUntil = 0, aboutTick = false;

// back to ordinary text: the paragraph is exactly what it is in the HTML (in the current language)
function aboutPlain(st, phase){
  st.gen++; st.units = []; st.ptr = 0;
  st.p.textContent = T[S.lang].about_p[st.i]; st.p.classList.remove("ab-split"); st.phase = phase;
}
// The focus line: a position inside the About Me page. Everything above it may come into focus.
// Near the end of the page it slides down to the bottom edge, so the last lines are always reached.
function aboutFocusLine(){
  const vh = aboutEl.clientHeight, rest = Math.max(0, aboutEl.scrollHeight - vh - aboutEl.scrollTop);
  return aboutEl.scrollTop + vh * (AB.focus + (1 - AB.focus) * Math.max(0, 1 - rest / (vh * 0.5)));
}
// split one paragraph into its visual lines and words and turn the words into the faint ghost
function aboutArm(st, keepProgress){
  const share = keepProgress ? (st.units.length ? st.ptr / st.units.length : st.share) : 0;   // how much of it was already in focus
  aboutPlain(st, "plain"); st.share = 0;
  if (aboutReduce.matches) return;
  const p = st.p, text = T[S.lang].about_p[st.i];
  st.w = p.clientWidth;                                  // the width these line breaks are valid for
  try {
    const h0 = p.getBoundingClientRect().height;
    // 1. words (a hyphenated word may break after its hyphen, so it is two parts)
    const parts = [];
    text.split(/\s+/).filter(Boolean).forEach(w => { const seg = w.match(/[^-]+-?|-/g) || [w]; seg.forEach((x, k) => parts.push({ t: x, sp: k === seg.length - 1 })); });
    const vis = document.createElement("span"); vis.setAttribute("aria-hidden", "true");
    const words = parts.map(pt => { const el = document.createElement("span"); el.className = "ab-w"; el.textContent = pt.t; vis.appendChild(el); if (pt.sp) vis.appendChild(document.createTextNode(" ")); return el; });
    const sr = document.createElement("span"); sr.className = "ab-sr"; sr.textContent = text;       // screen readers get the paragraph in one piece
    p.textContent = ""; p.append(sr, vis); p.classList.add("ab-split");
    // 2. words at the same height belong to the same line
    const rows = []; let top = null;
    words.forEach((el, k) => { const y = el.getBoundingClientRect().top; if (top === null || Math.abs(y - top) > 3) { rows.push([]); top = y; } rows[rows.length - 1].push(k); });
    // 3. one element per line, holding its words
    vis.textContent = "";
    const lines = rows.map(row => {
      const ln = document.createElement("span"); ln.className = "ab-ln";
      row.forEach((k, j) => { ln.appendChild(words[k]); if (parts[k].sp && j < row.length - 1) ln.appendChild(document.createTextNode(" ")); });
      vis.appendChild(ln); if (parts[row[row.length - 1]].sp) vis.appendChild(document.createTextNode(" "));
      return ln;
    });
    // 4. safety: the split paragraph must be exactly as tall as the plain one and keep the same lines
    const boxes = lines.map(l => l.getBoundingClientRect());
    const h1 = p.getBoundingClientRect().height, tops = new Set(boxes.map(bx => Math.round(bx.top)));
    if (Math.abs(h1 - h0) > 0.5 || tops.size !== lines.length) return aboutPlain(st, "done");
    // 5. the words, in reading order, each with the page position that brings it into focus
    const off = aboutEl.scrollTop - aboutEl.getBoundingClientRect().top, units = [];
    lines.forEach((ln, r) => { const y = boxes[r].top + off, h = boxes[r].height, ws = [...ln.children];
      ws.forEach((w, j) => units.push({ el: w, y: y + h * (j / ws.length), bottom: y + h })); });      // one line of scrolling reads one line of words
    st.units = units; st.left = units.length; st.ptr = 0; st.next = 0; st.phase = "armed";
    if (keepProgress) {                                  // what was in focus stays in focus, without replaying
      const n = Math.ceil(share * units.length); while (st.ptr < n) aboutReveal(st, units[st.ptr++], true);
      aboutSettleUntil = performance.now() + 300; aboutCheck();
    }
  } catch (e) { aboutPlain(st, "done"); }
}
// bring one word into focus: after the previous word of the same paragraph, never before
function aboutReveal(st, u, instant){
  const now = performance.now(); let delay = 0;
  if (instant) u.el.classList.add("ab-now");
  else { const start = Math.max(now, st.next); delay = start - now; st.next = start + AB.gap; }
  u.el.style.transitionDelay = delay + "ms"; u.el.classList.add("ab-in"); st.phase = "running";
  const gen = st.gen;
  setTimeout(() => { if (st.gen === gen && --st.left === 0) aboutPlain(st, "done"); }, instant ? 0 : delay + AB.dur + 80);   // everything in focus → ordinary text again
}
// progress follows the scroll position of the About Me page; it never goes backwards
function aboutCheck(){
  if (!aboutIsOpen()) return;
  const fy = aboutFocusLine(), topY = aboutEl.scrollTop, instantAll = performance.now() < aboutSettleUntil;
  aboutPs.forEach(st => { if (st.phase !== "armed" && st.phase !== "running") return;
    while (st.ptr < st.units.length && st.units[st.ptr].y <= fy) { const u = st.units[st.ptr++]; aboutReveal(st, u, instantAll || u.bottom < topY); } });
}
const aboutOnScroll = () => { if (aboutTick) return; aboutTick = true; requestAnimationFrame(() => { aboutTick = false; aboutCheck(); }); };
aboutEl.addEventListener("scroll", aboutOnScroll, { passive: true });
addEventListener("resize", aboutOnScroll, { passive: true });

// called every time About Me opens (it must be visible to be measured)
function aboutRevealOpen(){
  if (aboutReduce.matches) return;
  const go = () => { if (!aboutIsOpen()) return;
    aboutPs.forEach(st => {
      if (st.phase === "plain") aboutArm(st, false);
      else if (st.phase === "pending") aboutArm(st, true);
      else if ((st.phase === "armed" || st.phase === "running") && Math.abs(st.p.clientWidth - st.w) > 0.5) aboutArm(st, true); });
    aboutCheck(); };
  if (aboutRevealStarted) return go();
  aboutRevealStarted = true;                             // first opening: wait for the fonts, because the font decides where the lines break
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([ready, new Promise(r => setTimeout(r, 1500))]).then(go);
}
// a new paragraph width (rotation, window resize) or a late font moves the line breaks: measure again, keep the progress
const aboutRelayout = st => { if (aboutIsOpen() && st.p.clientWidth && (st.phase === "armed" || st.phase === "running")) aboutArm(st, true); };
if ("ResizeObserver" in window) { const ro = new ResizeObserver(() => aboutPs.forEach(st => { if (st.w && st.p.clientWidth && Math.abs(st.p.clientWidth - st.w) > 0.5) aboutRelayout(st); })); aboutPs.forEach(st => ro.observe(st.p)); }
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => aboutPs.forEach(aboutRelayout));
aboutReduce.addEventListener?.("change", () => { if (aboutReduce.matches) aboutPs.forEach(st => aboutPlain(st, "done")); });

// everything on the About Me page that follows the language (called from setLang)
function aboutLocalize(){
  aboutEl.setAttribute("aria-label", t("about_label"));
  document.getElementById("aboutBackLabel").textContent = t("about_back");
  document.getElementById("aboutEyebrow").textContent = t("about_eyebrow");
  document.getElementById("aboutVideo").setAttribute("aria-label", t("about_video"));
  syncAboutVideoControl();
  aboutStory.lang = S.lang;
  aboutPs.forEach(st => {
    if (st.phase === "armed" || st.phase === "running") {
      if (aboutIsOpen()) aboutArm(st, true);                                      // measure the new text, keep the progress
      else { st.share = st.units.length ? st.ptr / st.units.length : 0; aboutPlain(st, "pending"); }   // closed: measure at the next opening
    } else aboutPlain(st, st.phase);                                              // ordinary text: swap in place, nothing replays
  });
}

document.getElementById("aboutBack").addEventListener("click",closeAbout);
document.getElementById("aboutVideoControl").addEventListener("click",()=>{
  const v=document.getElementById("aboutVideo");
  if(v.paused) v.play().catch(()=>{}); else v.pause(); syncAboutVideoControl();
});
document.getElementById("aboutVideo").addEventListener("play",syncAboutVideoControl);
document.getElementById("aboutVideo").addEventListener("pause",syncAboutVideoControl);
