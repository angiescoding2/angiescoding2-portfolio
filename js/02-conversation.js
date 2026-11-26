/* =========================================================
   2. THE CONVERSATION — each "node" is one step of the story.
   msgs = Angie's texts, choices = the visitor's reply buttons.
   ========================================================= */
const S = { lang:"sv", started:false, view:"lock", seen:new Set(), history:[], waitingOpen:false, panel:"hello", node:null, phase:null, tab:0, done:new Set(), heroOn:false };
const notSeenApp = () => !S.seen.has("appOpened");
// 2H: prepared link to the coming separate "Om mig" section. The button "Läs mer om mig" stays HIDDEN
// until an element with id="about" exists on the page; then it scrolls there (never to the old chat story).
const ABOUT_SECTION_ID = "about";
const aboutReady = () => !!document.getElementById(ABOUT_SECTION_ID);
// 2K: the phone is on hold while About Me OR the menu is open; it resumes when both are closed.
const phoneHolds = new Set();
function holdPhone(reason, on){ if (on) phoneHolds.add(reason); else phoneHolds.delete(reason); setPhonePaused(phoneHolds.size > 0); }
function openAbout(){
  const el=document.getElementById(ABOUT_SECTION_ID);
  el.classList.add("is-open"); el.removeAttribute("inert"); el.setAttribute("aria-hidden","false");
  holdPhone("about", true);                        // 2J / 2K
  el.scrollTop=0; document.getElementById("aboutBack").focus();
  try { aboutRevealOpen(); } catch (e) {}          // 2L
  const v=document.getElementById("aboutVideo");
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(()=>{});
  syncAboutVideoControl();
}
function closeAbout(){
  const el=document.getElementById(ABOUT_SECTION_ID);
  document.getElementById("aboutVideo").pause(); el.classList.remove("is-open");
  el.setAttribute("aria-hidden","true"); el.setAttribute("inert","");
  holdPhone("about", false);                       // 2J / 2K
  document.querySelector('[data-go="story1"]')?.focus();
}
function syncAboutVideoControl(){
  const v=document.getElementById("aboutVideo"), b=document.getElementById("aboutVideoControl");
  b.textContent=v.paused?'▶ '+t('about_play'):'Ⅱ '+t('about_pause'); b.setAttribute('aria-label',t(v.paused?'about_play_label':'about_pause_label'));   // 2L: follows the language
}

const N = {
  start:{panel:"hello", msgs:["m_hi"], choices:[{k:"c_yes",to:"app"},{k:"c_who",to:"story1"}]},
  app:{panel:"app", msgs:["m_app"], waitOpen:true},
  afterApp:{panel:"app", once:true, msgs:["m_after1","m_after2"], choices:[{k:"c_how",to:"story1",if:()=>!S.seen.has("story1")},{k:"c_contact",to:"end"}]},
  story1:{panel:"story1", msgs:["m_s1a","m_s1b"], choices:[{k:"c_more",to:"story2"},{k:"c_show",to:"app",if:notSeenApp}]},
  story2:{panel:"story2", msgs:["m_s2a","m_s2b"], choices:[{k:"c_more",to:"story3"},{k:"c_show",to:"app",if:notSeenApp}]},
  story3:{panel:"story3", msgs:["m_s3a","m_s3b"], choices:[{k:"c_more",to:"story4"},{k:"c_show",to:"app",if:notSeenApp}]},
  story4:{panel:"story4", msgs:["m_s4a","m_s4b"], choices:[{k:"c_show",to:"app",if:notSeenApp},{k:"c_contact",to:"end"}]},
  end:{panel:"end", msgs:["m_end1","m_end_mail","m_end2","m_aboutme"], choices:[{k:"c_aboutme",about:true,if:aboutReady},{k:"c_projects",to:"app"},{k:"c_restart",restart:true}]}   // 2H: new SMS + 2 new buttons last
};
const PATH = [["story1","k_story",1],["story2","k_story",2],["story3","k_story",3],["story4","k_story",4],["app","k_app",1],["end","k_end",""]];

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const t = k => T[S.lang][k] ?? k;
// 2J: everything that moves the phone can be put on hold while About Me covers it.
// "pausedTotal" is how long the phone has been on hold in total; vnow() is the phone's own clock, which stands still during a hold.
let isPaused = false, pausedAt = 0, pausedTotal = 0;
const sleepers = new Set();
const vnow = () => (isPaused ? pausedAt : performance.now()) - pausedTotal;
const wait = ms => new Promise(res => {          // like setTimeout, but the countdown stops during a hold
  const s = { left: ms, t0: 0, id: 0,
    run(){ s.t0 = performance.now(); s.id = setTimeout(() => { sleepers.delete(s); res(); }, s.left); },
    hold(){ clearTimeout(s.id); s.left = Math.max(0, s.left - (performance.now() - s.t0)); } };
  sleepers.add(s); if (!isPaused) s.run();
});
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;   // touch screen?
let notifTap = null;
const store = { get(k){try{return localStorage.getItem(k)}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,v)}catch(e){}} };

