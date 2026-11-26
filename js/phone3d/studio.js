/**
 * studio.js  (v1B)
 * Two photo-studio environments (light / dark), the podium and the shadows.
 *
 * The surroundings follow the EXISTING angies.coding2 studio (same background
 * colours and the same white / dark-stone podium). The approved design study
 * is only a reference for the phone's realism, colour, materials and light.
 *
 * Reflections come from procedurally built HDR studios (soft boxes and strip
 * lights rendered into a PMREM environment map). Two RectAreaLights add real,
 * shaped soft-box highlights on the metal. No HDRI file is needed.
 *
 * The phone's material colour never changes between themes — only the
 * surroundings and the light do.
 */
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export const PODIUM = { radius: 6.6, height: 1.35 };

const THEMES = {
  light: {
    cssClass: 'theme-light',
    exposure: 1.0,
    // v1C: more directional — stronger shaped soft boxes, less flat fill, so the frame and
    // back glass get photographic falloff (light side → dark side) instead of even light.
    key: { color: '#FFF1E6', intensity: 1.9 },             // overhead spot (casts the shadow)
    soft: { color: '#FFEEE2', intensity: 5.2 },            // large soft box, front-left (1B: 4.2)
    strip: { color: '#FFE6D8', intensity: 3.8 },           // tall strip, back-right (1B: 3.0)
    rimL: { color: '#FFE7DA', intensity: 0.45 },
    rimR: { color: '#FFDCCB', intensity: 0.35 },
    fill: { color: '#FFF1E8', intensity: 0.16 },           // 1B: 0.3
    hemi: { sky: '#FFF8F3', ground: '#E8DED6', intensity: 0.16 },   // 1B: 0.3
    // same tones as the current site's podium (pd-top #FFFFFF → #E6E3DE)
    podium: { color: '#F2F0EC', roughness: 0.5, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.35 },
    shadowOpacity: 0.3,
    floorShadow: 0.16,
  },
  dark: {
    cssClass: 'theme-dark',
    exposure: 1.0,
    // v1C: key/fill neutral, only the rims stay warm → the phone's colour reads the same
    // as in light mode (measured saturation of the back glass: 0.31 → see CHANGELOG-1C)
    key: { color: '#FFF4EE', intensity: 1.7 },
    soft: { color: '#FFF6F1', intensity: 2.6 },
    strip: { color: '#FFE6D8', intensity: 7.0 },           // warm rim strip
    rimL: { color: '#FFE8DC', intensity: 1.9 },
    rimR: { color: '#FFEDE4', intensity: 1.3 },
    fill: { color: '#FFF6F2', intensity: 0.75 },           // keeps the rose gold readable
    hemi: { sky: '#2E2731', ground: '#0B090C', intensity: 0.12 },
    // same tones as the current site's dark podium (pd-top #4A4450 → #28242C)
    podium: { color: '#3A3440', roughness: 0.48, metalness: 0.0, clearcoat: 0.4, clearcoatRoughness: 0.3 },
    shadowOpacity: 0.5,
    floorShadow: 0.45,
  },
};

/* ---------- procedural HDR studios for reflections ---------- */
function studioScene(theme) {
  const s = new THREE.Scene();
  const hdr = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  const room = (color) => s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color, side: THREE.BackSide })));
  const panel = (w, h, color, pos, round = false) => {
    const geo = round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0);
    s.add(m);
  };
  // soft-edged strip: a bright core with a dimmer halo, like a diffused light box
  const softStrip = (w, h, color, k, pos) => {
    panel(w * 2.2, h * 1.05, hdr(color, k * 0.18), pos);
    panel(w, h, hdr(color, k), pos.map((v, i) => v * 0.985));
  };
  if (theme === 'light') {
    // Mid-tone walls (not white) so the metal shows contrast instead of a flat glow.
    room(hdr('#F2DFD3', 0.34));                                              // v1C: slightly warmer walls (colour match with dark mode)
    panel(60, 60, hdr('#DCC5B7', 0.22), [0, -19, 0]);                     // warm floor bounce (darker → reflections fall off downwards)
    // v1C: black flags, as in product photography — they put defined dark lines into the
    // metal and give the back glass a light-to-dark gradient.
    panel(10, 28, hdr('#100C0A', 0.04), [16, 2, 10]);                       // flag, front-right
    panel(6, 22, hdr('#100C0A', 0.04), [-14, 1, -12]);                      // flag, back-left
    panel(30, 4, hdr('#1A1310', 0.06), [0, -9, 17]);                        // low front flag (keeps lenses and screen dark)
    panel(60, 8, hdr('#F7EDE6', 0.7), [0, -3, -19.5]);                     // soft horizon band
    softStrip(16, 16, '#FFFFFF', 4.2, [0, 18.5, 3]);                        // overhead soft box
    softStrip(3.2, 24, '#FFF4EC', 7.5, [-16, 3, 7]);                        // key strip, front-left
    softStrip(3.2, 24, '#FFEDE3', 4.5, [16, 2, -4]);                        // fill strip, right
    panel(26, 9, hdr('#F7E1D9', 1.2), [0, 5, -18]);                         // champagne back wall
    panel(12, 3, hdr('#FFF8F3', 0.9), [0, -4, 18]);                         // low front kicker (kept small: lenses stay dark)
  } else {
    room(hdr('#110E12', 0.12));
    panel(60, 60, hdr('#151216', 0.1), [0, -19, 0]);
    panel(9, 9, hdr('#FFF1E6', 3.6), [0, 18, 3], true);                     // top light
    softStrip(2.2, 24, '#FFD6C0', 7.0, [-15, 3, -9]);                       // warm rim strip, left
    softStrip(2.2, 24, '#FFDECB', 5.4, [15, 3, -9]);                        // warm rim strip, right
    softStrip(1.4, 16, '#FFE6D6', 3.2, [-8, 6, 16]);                        // thin front-left accent
    panel(12, 2.5, hdr('#FFDCC6', 1.1), [0, -3, 18]);                       // low front kicker
  }
  return s;
}

function radialTexture(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.45, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}

/*
 * Integration copy (step 2A) — identical to phone-3d-prototype/js/studio.js (1C) except for
 * two options. Lights, environments and all values are unchanged.
 *   props: false      → podium, floor and contact shadow are not drawn (the site keeps its own CSS podium)
 *   cssClasses: false → setTheme() does not touch <html> classes (the site owns its theme)
 */
export function createStudio(renderer, scene, { mobile = false, target = new THREE.Vector3(0, 10, 0), props = true, cssClasses = true } = {}) {
  RectAreaLightUniformsLib.init();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = {
    light: pmrem.fromScene(studioScene('light'), 0.03).texture,
    dark: pmrem.fromScene(studioScene('dark'), 0.03).texture,
  };
  pmrem.dispose();

  /* ---------- podium: lathe profile with a soft rounded top edge ---------- */
  const { radius: R, height: Hp } = PODIUM;
  const e = 0.22;
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(R - 0.05, 0), new THREE.Vector2(R, 0.05)];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push(new THREE.Vector2(R - e + Math.cos(a) * e, Hp - e + Math.sin(a) * e));
  }
  pts.push(new THREE.Vector2(0, Hp));
  const podiumMat = new THREE.MeshPhysicalMaterial({ color: '#F2F0EC' });
  const podium = new THREE.Mesh(new THREE.LatheGeometry(pts, 160), podiumMat);
  podium.receiveShadow = true;
  podium.castShadow = false;           // v1B: no hard-edged podium shadow on the floor
  scene.add(podium);

  // soft ground shadow under the podium (like the site's .pd-ground), instead of a shadow map
  const floorMat = new THREE.MeshBasicMaterial({ map: radialTexture(), transparent: true, depthWrite: false, opacity: 0.1, toneMapped: false });
  floorMat.color.set('#2a1d18');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(PODIUM.radius * 2.5, PODIUM.radius * 0.9), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.005;
  scene.add(floor);

  // soft contact shadow under the phone (complements the real shadow map)
  const contactMat = new THREE.MeshBasicMaterial({ map: radialTexture(), transparent: true, depthWrite: false, opacity: 0.3, toneMapped: false });
  contactMat.color.set('#2a1a12');
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = Hp + 0.01;
  contact.renderOrder = 1;
  scene.add(contact);
  if (!props) { podium.visible = false; floor.visible = false; contact.visible = false; }

  /* ---------- lights ---------- */
  // Overhead spot: the only shadow caster (phone → podium).
  const key = new THREE.SpotLight('#ffffff', 2, 0, 0.42, 0.9, 0);
  key.position.set(3, 40, 7);
  key.target.position.set(0, Hp, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  key.shadow.camera.near = 15; key.shadow.camera.far = 60;
  key.shadow.bias = -0.0002; key.shadow.normalBias = 0.02;
  key.shadow.radius = mobile ? 6 : 10; key.shadow.blurSamples = mobile ? 10 : 20;
  scene.add(key, key.target);

  // Shaped soft boxes: real rectangular highlights that glide over the frame as it turns.
  const soft = new THREE.RectAreaLight('#ffffff', 4, 9, 9);
  soft.position.set(-10, 22, 13); soft.lookAt(target);
  const strip = new THREE.RectAreaLight('#ffffff', 3, 2.2, 18);
  strip.position.set(13, 11, -11); strip.lookAt(target);
  scene.add(soft, strip);

  const rimL = new THREE.DirectionalLight('#ffffff', 1); rimL.position.set(-12, 14, -14);
  const rimR = new THREE.DirectionalLight('#ffffff', 1); rimR.position.set(13, 9, -12);
  const fill = new THREE.DirectionalLight('#ffffff', 0.5); fill.position.set(-4, 10, 30);
  const hemi = new THREE.HemisphereLight('#ffffff', '#000000', 0.3);
  scene.add(rimL, rimR, fill, hemi);

  let current = null;
  function setTheme(name) {
    const t = THEMES[name] || THEMES.light;
    current = name;
    scene.environment = env[name];
    renderer.toneMappingExposure = t.exposure;
    for (const [light, cfg] of [[key, t.key], [soft, t.soft], [strip, t.strip], [rimL, t.rimL], [rimR, t.rimR], [fill, t.fill]]) {
      light.color.set(cfg.color); light.intensity = cfg.intensity;
    }
    hemi.color.set(t.hemi.sky); hemi.groundColor.set(t.hemi.ground); hemi.intensity = t.hemi.intensity;
    podiumMat.color.set(t.podium.color);
    Object.assign(podiumMat, { roughness: t.podium.roughness, metalness: t.podium.metalness, clearcoat: t.podium.clearcoat, clearcoatRoughness: t.podium.clearcoatRoughness });
    floorMat.opacity = t.floorShadow;
    contact.userData.baseOpacity = t.shadowOpacity;
    if (cssClasses) {
      document.documentElement.classList.remove('theme-light', 'theme-dark');
      document.documentElement.classList.add(t.cssClass);
    }
  }

  /**
   * Called every frame with the phone's height above the podium (cm) and its
   * rotation around Y, so the soft contact shadow follows the footprint.
   */
  function updateContact(gap, angle = 0) {
    const k = THREE.MathUtils.clamp(1 - (gap - 1.0) / 2.5, 0.35, 1);
    contact.material.opacity = (contact.userData.baseOpacity ?? 0.3) * k;
    const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
    const spread = 1 + (1 - k) * 0.35;
    contact.scale.set((c * 7.15 + s * 0.85) * 0.95 * spread + 1.4, (s * 7.15 + c * 0.85) * 0.95 * spread + 1.4, 1);
  }

  /** Narrow (portrait) screens: shrink the podium so the phone can be framed larger. */
  let podiumScale = 1;
  function setPodiumScale(s) {
    podiumScale = s;
    podium.scale.set(s, 1, s);
    floor.scale.set(s, s, 1);   // plane is rotated, so its local y is world depth
  }

  return { setTheme, updateContact, setPodiumScale, get podiumScale() { return podiumScale; }, get theme() { return current; }, podium, env };
}
