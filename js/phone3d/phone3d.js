/**
 * phone3d.js  (step 2B — integration test, NOT the live site)
 *
 * Puts the approved Three.js phone (phone-3d-prototype, step 1C) into the existing
 * angies.coding2 page WITHOUT changing the site's own logic.
 *
 * How it works
 *   1. The site keeps running exactly as before: its own rAF loop still animates the CSS
 *      phone (#phone) — spin, stop facing the visitor, buzz — and all chat, language,
 *      theme and Avyra code is untouched.
 *   2. This module reads the CSS phone's pose from its inline transform every frame
 *      (translate, rotateX/Y/Z, scale) and gives the 3D phone exactly the same pose.
 *      The camera copies the CSS perspective of .float (140em), so both phones line up.
 *   3. While the 3D phone is active, the CSS phone's BODY is hidden (html.p3d-active).
 *      Only one phone is ever drawn, and there is only one WebGL renderer.
 *   4. Step 2B — the screen: the site's real interactive HTML screen (lock screen → text
 *      message → chat → Avyra) is shown ALL the time. It already moves with the CSS phone
 *      (same transform, same perspective), so it only has to sit exactly where the 3D
 *      display is:
 *        - depth: the CSS front face (.front) is moved from 0.8em to the 3D display's plane
 *          (--p3d-screen-z, computed below from the 3D model),
 *        - size:  the HTML screen is scaled to the 3D display + a 0.12em overlap into the
 *          black glass border (--p3d-sx / --p3d-sy), so there is never a gap,
 *        - back:  .front keeps backface-visibility:hidden → the screen is never visible
 *          through the back of the phone.
 *      The 3D display itself is switched off (black glass) because the HTML screen covers it.
 *      Result: no mirror texture, no hand-over, no fade — one screen, always the real one.
 *   5. Fallback: if WebGL is missing, Three.js cannot load (e.g. CDN blocked), loading
 *      takes longer than 8 s, rendering throws, or the WebGL context is lost, the module
 *      removes itself and the original CSS phone stays/returns — nothing else changes.
 *
 * URL switches (for testing):  ?phone=css or #phone-css → never start the 3D phone (CSS phone only)
 */

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const LOAD_TIMEOUT_MS = 8000;   // same as the safety timeout in index.html

function fallback(reason, err) {
  root.classList.remove('p3d-active', 'p3d-loading');
  root.dataset.phoneRenderer = 'css';
  root.dataset.phone3dFallback = reason;
  document.querySelector('.p3d-canvas')?.remove();
  if (err) console.warn('[phone3d] fallback to CSS phone:', reason, err);
  else console.info('[phone3d] fallback to CSS phone:', reason);
}

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

/** Parse the site's inline transform: translate(x px, y px) rotateX(a) rotateY(b) rotateZ(c) scale(s) */
function readPose(str) {
  const num = re => { const m = str.match(re); return m ? parseFloat(m[1]) : 0; };
  const t = str.match(/translate\(\s*([-\d.e]+)px\s*,\s*([-\d.e]+)px\s*\)/);
  const s = str.match(/scale\(\s*([-\d.e]+)\s*\)/);
  return {
    tx: t ? parseFloat(t[1]) : 0, ty: t ? parseFloat(t[2]) : 0,
    rx: num(/rotateX\(\s*([-\d.e]+)deg\)/), ry: num(/rotateY\(\s*([-\d.e]+)deg\)/), rz: num(/rotateZ\(\s*([-\d.e]+)deg\)/),
    s: s ? parseFloat(s[1]) : 1,
  };
}

async function start() {
  const float = document.querySelector('.float');
  const cssPhone = document.getElementById('phone');
  const stage = document.getElementById('stage');
  if (!float || !cssPhone || !stage) return fallback('site-structure-missing');

  // 1. Is WebGL available at all?
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return fallback('no-webgl');

  // 2. Load Three.js and the approved phone (import map → jsDelivr, pinned to three@0.160.0)
  let THREE, model, studioMod;
  try {
    [THREE, model, studioMod] = await withTimeout(Promise.all([
      import('three'), import('./phone-model.js'), import('./studio.js'),
    ]), LOAD_TIMEOUT_MS);
  } catch (e) { return fallback('load-failed', e); }

  const { buildPhone, DIM, SCREEN } = model;
  const { createStudio, PODIUM } = studioMod;
  const mobile = matchMedia('(max-width: 860px), (pointer: coarse)').matches;

  // 3. Canvas lives inside .float, under the CSS phone: same centre, same perspective origin.
  const canvas = document.createElement('canvas');
  canvas.className = 'p3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  float.prepend(canvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return fallback('renderer-failed', e); }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;      // as approved in 1C
  renderer.shadowMap.enabled = false;               // the site's CSS podium draws its own shadow

  // Same world placement as the approved prototype, so the 1C lights hit the phone identically.
  const BASE_Y = PODIUM.height + 1.45 + DIM.height / 2;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 500);
  const studio = createStudio(renderer, scene, { mobile, target: new THREE.Vector3(0, BASE_Y, 0), props: false, cssClasses: false });

  const phone = buildPhone();          // approved geometry & materials, unchanged
  // The HTML screen covers the display → display off (it stays dark glass with its reflections).
  phone.materials.screen.emissiveIntensity = 0;
  const rig = new THREE.Group();
  rig.position.y = BASE_Y;
  rig.add(phone.group);
  scene.add(rig);

  // 2B: place the HTML screen on the 3D display plane (values taken from the model itself).
  const EM_PER_CM = 56 / DIM.height;                   // the CSS phone is 56em tall
  const OVERLAP_EM = 0.12;                             // reach slightly under the black glass border
  const HTML_SCREEN_EM = { w: 25.5, h: 54.3 };         // #screen box: 27.2 × 56em minus frame (.3em) and bezel (.55em)
  const zEm = phone.screenAnchor.position.z * EM_PER_CM;
  root.style.setProperty('--p3d-screen-z', zEm.toFixed(4) + 'em');
  root.style.setProperty('--p3d-sx', ((SCREEN.width * EM_PER_CM + 2 * OVERLAP_EM) / HTML_SCREEN_EM.w).toFixed(4));
  root.style.setProperty('--p3d-sy', ((SCREEN.height * EM_PER_CM + 2 * OVERLAP_EM) / HTML_SCREEN_EM.h).toFixed(4));

  let dirty = true;

  // 4. Theme: follow the site's own light/dark state (data-theme on <html>, else the OS setting)
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : sysDark.matches);
  function applyTheme() {
    const name = isDark() ? 'dark' : 'light';
    studio.setTheme(name);
    phone.materials.screen.envMapIntensity = name === 'dark' ? 0.22 : 0.12;
    dirty = true;
  }
  new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  sysDark.addEventListener?.('change', applyTheme);
  applyTheme();

  // 5. Size & camera: copy the CSS geometry of .float exactly.
  let ppu = 1;                                   // CSS pixels per cm
  function layout() {
    const fh = float.offsetHeight;               // untransformed layout height of the CSS phone
    if (!fh) return;
    ppu = fh / DIM.height;
    const persp = parseFloat(getComputedStyle(float).perspective) || fh * 2.5;
    const dist = persp / ppu;                    // same viewing distance as the CSS perspective
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2, Math.sqrt(6e6 / Math.max(1, cw * ch)));
    renderer.setPixelRatio(Math.max(1, dpr));
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((ch / 2 / ppu) / dist));
    camera.position.set(0, BASE_Y, dist);
    camera.lookAt(0, BASE_Y, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  }
  new ResizeObserver(layout).observe(float);
  layout();

  // 6. WebGL context loss → hand back to the CSS phone.
  let alive = true;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; fallback('context-lost'); });

  // 7. Render loop: mirror the CSS pose; render only when something changed.
  const D2R = Math.PI / 180;
  let lastPose = '';
  let shown = false;
  // 2J: the page puts the phone on hold while About Me covers it → no 3D frames are drawn at all.
  let paused = false, ticking = true;
  window.addEventListener('ac2:pause', e => {
    paused = !!(e.detail && e.detail.paused);
    if (!paused && alive && !ticking) { ticking = true; requestAnimationFrame(tick); }
  });
  function tick() {
    if (!alive) return;
    if (paused) { ticking = false; return; }
    try {
      const str = cssPhone.style.transform || '';
      if (str !== lastPose) {
        lastPose = str;
        const p = readPose(str);
        rig.position.set(p.tx / ppu, BASE_Y - p.ty / ppu, 0);
        phone.group.rotation.set(-p.rx * D2R, p.ry * D2R, -p.rz * D2R, 'XYZ');   // CSS y-down → three y-up
        phone.group.scale.setScalar(p.s);
        dirty = true;
      }
      if (dirty) {
        renderer.render(scene, camera);
        dirty = false;
        if (!shown) { shown = true; root.classList.add('p3d-active'); root.classList.remove('p3d-loading'); root.dataset.phoneRenderer = 'webgl'; }
      }
    } catch (e) { alive = false; return fallback('render-error', e); }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Handle for step 2B and for debugging in the console.
  window.angiesPhone3D = { THREE, renderer, scene, camera, phone, screenAnchor: phone.screenAnchor, studio, get ppu() { return ppu; }, readPose };
}

// (?phone=css works on normal hosting; inside Claude's artifact viewer only #phone-css reaches the page)
if (params.get('phone') === 'css' || location.hash === '#phone-css') fallback('forced-by-url');
else start().catch(e => fallback('start-failed', e));
