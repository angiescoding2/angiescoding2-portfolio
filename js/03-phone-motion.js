/* =========================================================
   3. THE 3D PHONE — build the body, spin it, stop it.
   ========================================================= */
const phone = $("#phone");
for (let i = 0; i < 9; i++) {           // stacked slices give the phone real thickness
  const s = document.createElement("div");
  s.className = "slice";
  s.style.transform = `translateZ(${-0.72 + i * 0.18}em)`;
  phone.prepend(s);
}
// side buttons: [side, top, height] in phone units — action button + volume on the left, power on the right
[["l",10.5,2.6],["l",15,5],["l",21,5],["r",17,8]].forEach(([side, top, h]) => {
  [-0.4, 0, 0.4].forEach(z => {
    const b = document.createElement("div");
    b.className = `sbtn ${side}`;
    b.style.cssText = `top:${top}em;height:${h}em;transform:translateZ(${z}em)`;
    phone.prepend(b);
  });
});
let ang = reduce ? -28 : -40, tilt = 1, tw = null, last = performance.now(), buzzUntil = 0, frameOn = true;
const SPIN = 0.022;                       // idle spin speed (degrees per millisecond)
const ease = p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2;
function tweenTo(a1, t1, ms){ return new Promise(res => { tw = {a0:ang,a1,t0:tilt,t1,s:vnow(),ms,res}; }); }
function buzz(){                           // the phone vibrates when the text arrives
  if (!reduce) buzzUntil = vnow() + 520;
  try { navigator.vibrate && navigator.vibrate([40, 60, 40]); } catch (e) {}
}
function frame(now){
  if (isPaused) { frameOn = false; return; }      // 2J: on hold → the loop stops completely
  now -= pausedTotal;                              // 2J: the phone's own clock
  const dt = Math.max(0, Math.min(50, now - last)); last = now;   // 2J: never step backwards on the first frame after a hold
  if (tw) {
    const p = Math.min(1, (now - tw.s) / tw.ms), e = ease(p);
    ang = tw.a0 + (tw.a1 - tw.a0) * e; tilt = tw.t0 + (tw.t1 - tw.t0) * e;
    if (p === 1) { const r = tw.res; tw = null; r(); }
  } else if (!S.started && !reduce) ang += dt * SPIN;
  // floating up and down: fades out while the phone turns to the visitor, then it stands completely still
  const bob = reduce ? 0 : Math.sin(now / 950) * 10 * (S.started ? tilt : 1);
  const shake = now < buzzUntil ? Math.sin(now / 16) * 1.4 * ((buzzUntil - now) / 520) : 0;
  phone.style.transform = `translate(${shake * 1.5}px, ${bob}px) rotateX(${9*tilt}deg) rotateY(${ang}deg) rotateZ(${-11*tilt + shake}deg) scale(${0.9 + 0.1*(1-tilt)})`;
  $("#pdShadow").style.transform = `scale(${1 - bob*0.012})`;
  $("#pdShadow").style.opacity = 0.85 - bob*0.02;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// 2J: hold = stop the pose loop, the 3D rendering (three/phone3d.js listens to "ac2:pause"), the chat timers
// and the CSS animations inside the stage. Release = continue from exactly the same pose and the same moment.
function setPhonePaused(on){
  if (on === isPaused) return;
  const now = performance.now();
  if (on) { pausedAt = now; isPaused = true; sleepers.forEach(s => s.hold()); }
  else { pausedTotal += now - pausedAt; isPaused = false; sleepers.forEach(s => s.run());
         last = vnow(); if (!frameOn) { frameOn = true; requestAnimationFrame(frame); } }
  document.documentElement.classList.toggle("phone-paused", on);
  window.dispatchEvent(new CustomEvent("ac2:pause", { detail: { paused: on } }));
}

