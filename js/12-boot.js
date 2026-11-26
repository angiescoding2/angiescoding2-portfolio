/* ---------- boot ---------- */
const saved = store.get("ac2-lang");
const guess = (navigator.language || "sv").slice(0,2);
setLang(saved || (["sv","en","es"].includes(guess) ? guess : "sv"));
setView("lock");
setInterval(tickClock, 20000);
