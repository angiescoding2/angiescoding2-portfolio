/**
 * phone-model.js  (v1B)
 * Procedurally built, iPhone-inspired smartphone (no external 3D model).
 *
 * Units: 1 unit = 1 cm. Proportions follow a 6.1" "Pro"-class phone
 * (71.5 × 146.6 × 8.25 mm). Apple's logo and exact trade dress are
 * intentionally NOT reproduced.
 *
 * Coordinate system of the returned group:
 *   +Y up, +Z out of the screen (front), −Z out of the back.
 *
 * Public API (used by main.js, and later by the website integration):
 *   buildPhone({ screenTexture }) → { group, screenMesh, screenAnchor, materials }
 *   DIM, SCREEN, PALETTE
 *
 * v1B changes (see CHANGELOG-1B.md):
 *   - continuous-curvature ("squircle-like") corners instead of circular arcs
 *   - frame: satin centre band + polished chamfers via a roughness gradient map
 *   - back glass: silk-matte finish with a fine micro-grain bump map
 *   - camera: deeper lens stack, black inner bezel, darker AR-coated glass
 *   - side buttons sit in dark recess gaps; a thin seal separates glass and frame
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const DIM = { width: 7.15, height: 14.66, depth: 0.825, corner: 1.05 };
// The lit display area under the front glass (cm). Aspect ≈ 0.464 (iPhone ≈ 0.462)
export const SCREEN = { width: 6.51, height: 14.02, corner: 0.84 };

/* ---------- Champagne Rose Gold palette (from the approved reference) ---------- */
export const PALETTE = {
  champagne: '#F7E1D9',
  roseGold: '#E8C3B4',
  warmMetal: '#D4A892',
  softShadow: '#8B6F62',
  lensGlass: '#1A1A1A',
};

/* =========================================================
   Geometry helpers
   ========================================================= */

/**
 * Rounded rectangle with continuous-curvature corners.
 * Each corner is a cubic Bézier that starts 1.3·r before the corner and whose
 * control points lie on the straight edges, so the curvature eases in from
 * zero (closer to Apple's corners than a circular arc).
 */
function smoothRectShape(w, h, r, path = new THREE.Shape()) {
  const x = -w / 2, y = -h / 2;
  const e = Math.min(r * 1.3, w / 2, h / 2);   // how far the curve reaches along each edge
  const k = e * 0.4;                            // control-point distance from the corner
  path.moveTo(x + e, y);
  path.lineTo(x + w - e, y);
  path.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + e);
  path.lineTo(x + w, y + h - e);
  path.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - e, y + h);
  path.lineTo(x + e, y + h);
  path.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - e);
  path.lineTo(x, y + e);
  path.bezierCurveTo(x, y + k, x + k, y, x + e, y);
  return path;
}

/** Flat smooth-rect geometry with 0..1 UVs (ShapeGeometry UVs are in shape units). */
function smoothPlane(w, h, r, segments = 32) {
  const g = new THREE.ShapeGeometry(smoothRectShape(w, h, r), segments);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

/** Thin bevelled slab. z range: [-bevel, depth + bevel]. */
function slab(w, h, r, depth, bevel, curveSegments = 48, bevelSegments = 6) {
  return new THREE.ExtrudeGeometry(smoothRectShape(w - bevel * 2, h - bevel * 2, Math.max(0.01, r - bevel)), {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments,
  });
}

/** Flat ring following the phone outline (used as the seal between glass and frame). */
function outlineRing(outerW, outerH, outerR, inset, depth) {
  const shape = smoothRectShape(outerW, outerH, outerR);
  shape.holes.push(smoothRectShape(outerW - inset * 2, outerH - inset * 2, outerR - inset, new THREE.Path()));
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 72 });
}

/* =========================================================
   Procedural textures
   ========================================================= */

/**
 * Roughness profile across the frame's thickness.
 * ExtrudeGeometry side walls get v = 1 − z (WorldUVGenerator), so the texture
 * is stretched over the body's z range: polished chamfers at both edges,
 * satin band in the middle (G channel = roughness, as three.js expects).
 */
function frameRoughnessMap(zMin, zMax) {
  const n = 128, data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);                       // 0 = back edge, 1 = front edge
    const edge = Math.min(t, 1 - t);             // distance to nearest edge
    const satin = THREE.MathUtils.smoothstep(edge, 0.17, 0.26);
    const r = THREE.MathUtils.lerp(0.11, 0.3, satin);
    const v = Math.round(r * 255);
    data.set([v, v, v, 255], i * 4);
  }
  const tex = new THREE.DataTexture(data, 1, n, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
  // map v ∈ [1 − zMax, 1 − zMin] onto [0, 1]
  const span = zMax - zMin;
  tex.repeat.set(0, 1 / span);
  tex.offset.set(0, -(1 - zMax) / span);
  tex.needsUpdate = true;
  return tex;
}

/**
 * v1C — large, smooth variations for the back glass.
 * Real frosted glass is never perfectly uniform: the etch is a little finer in
 * some areas than others and the pane is not optically flat. A low-frequency
 * value-noise field (≈ 5 × 9 cells over the whole back, smoothed in two
 * up-scaling passes) drives:
 *   - roughness 0.34 … 0.54  → highlights spread a little differently across the back
 *   - a very gentle clear-coat normal map → long, soft waviness in reflections
 * No grain, glitter or visible pattern at normal viewing distance.
 */
function glassVariationMaps(widthCm, heightCm) {
  const gw = 5, gh = 9;                       // noise cells across the back
  const tiny = document.createElement('canvas'); tiny.width = gw; tiny.height = gh;
  const tg = tiny.getContext('2d');
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cells = tg.createImageData(gw, gh);
  for (let i = 0; i < gw * gh; i++) { const v = Math.round(90 + rnd() * 80); cells.data.set([v, v, v, 255], i * 4); }
  tg.putImageData(cells, 0, 0);
  // two smooth up-scaling passes → soft, organic gradients without blocky edges
  const mid = document.createElement('canvas'); mid.width = 40; mid.height = 72;
  const mg = mid.getContext('2d'); mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high';
  mg.drawImage(tiny, 0, 0, mid.width, mid.height);
  const W = 128, H = 256;
  const big = document.createElement('canvas'); big.width = W; big.height = H;
  const bg = big.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
  bg.drawImage(mid, 0, 0, W, H);
  const hgt = bg.getImageData(0, 0, W, H).data;
  const h = (x, y) => hgt[(((y + H) % H) * W + ((x + W) % W)) * 4] / 255;

  const rough = new Uint8Array(W * H * 4), normal = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, v = h(x, y);
    const r = Math.round(THREE.MathUtils.lerp(0.34, 0.54, v) * 255);
    rough.set([r, r, r, 255], i);
    const dx = (h(x + 1, y) - h(x - 1, y)) * 2.0, dy = (h(x, y + 1) - h(x, y - 1)) * 2.0;
    const len = Math.hypot(dx, dy, 1);
    normal.set([(-dx / len * 0.5 + 0.5) * 255, (-dy / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255, 255], i);
  }
  const make = (data, srgb = false) => {
    const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    // the glass caps use shape coordinates in cm (centred) as UVs → map them onto 0..1
    t.repeat.set(1 / widthCm, 1 / heightCm); t.offset.set(0.5, 0.5);
    t.needsUpdate = true;
    return t;
  };
  return { roughnessMap: make(rough), clearcoatNormalMap: make(normal) };
}

/** Very fine etch grain for the back glass (kept far below the visible threshold of "glitter"). */
function grainTexture(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // deterministic noise
  for (let i = 0; i < size * size; i++) {
    const v = 118 + rnd() * 20;
    img.data.set([v, v, v, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 28);
  return tex;
}

/** v1C: soft dark ring that peaks just outside a lens ring's foot (ring r 0.745 of plane r 0.875). */
function aoRingTexture(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), mid = size / 2;
  const grd = g.createRadialGradient(mid, mid, 0, mid, mid, mid);
  grd.addColorStop(0.0, 'rgba(0,0,0,0)');
  grd.addColorStop(0.80, 'rgba(0,0,0,0)');
  grd.addColorStop(0.855, 'rgba(0,0,0,0.9)');
  grd.addColorStop(0.92, 'rgba(0,0,0,0.3)');
  grd.addColorStop(0.99, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
/** v1C: blurred rounded-square halo for the camera plateau's foot. */
function aoRoundRectTexture(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  const s = size * (3.3 / 4.2), o = (size - s) / 2, r = s * 0.26;
  // draw the shape far off-canvas and keep only its blurred shadow
  g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = size * 0.07; g.shadowOffsetX = size * 4;
  g.beginPath(); g.roundRect ? g.roundRect(o - size * 4, o, s, s, r) : g.rect(o - size * 4, o, s, s);
  g.fillStyle = '#000'; g.fill();
  return new THREE.CanvasTexture(c);
}

/* =========================================================
   Materials
   ========================================================= */
export function createMaterials({ frameZ }) {
  // Champagne rose-gold metal: one base colour for every metal part.
  const METAL = '#ECC7B6';

  const frame = new THREE.MeshPhysicalMaterial({
    name: 'frame-rose-gold',
    color: new THREE.Color(METAL),
    metalness: 1.0,
    roughness: 1.0,                                  // scaled by the roughness map (0.11 … 0.30)
    roughnessMap: frameRoughnessMap(frameZ[0], frameZ[1]),
    envMapIntensity: 1.0,
  });
  const framePolished = new THREE.MeshPhysicalMaterial({
    name: 'metal-polished', color: new THREE.Color(METAL), metalness: 1.0, roughness: 0.12,
  });
  const frameSatin = new THREE.MeshPhysicalMaterial({
    name: 'metal-satin', color: new THREE.Color(METAL), metalness: 1.0, roughness: 0.26,
  });

  // Silk-matte, frosted back glass (v1C): same colour as 1B, but with soft, large-scale
  // variation in roughness and in the clear coat, so reflections have depth instead of
  // sitting on a perfectly even surface.
  const variation = glassVariationMaps(DIM.width, DIM.height);
  const backGlass = new THREE.MeshPhysicalMaterial({
    name: 'back-glass-silk-matte',
    color: new THREE.Color('#E9C5B5'),                 // unchanged from 1B
    metalness: 0.1,
    roughness: 1.0,                                    // × roughnessMap → 0.34 … 0.54
    roughnessMap: variation.roughnessMap,
    clearcoat: 1.0,
    clearcoatRoughness: 0.18,                          // 1B: 0.30 — soft-box shapes now read in the coat
    clearcoatNormalMap: variation.clearcoatNormalMap,
    clearcoatNormalScale: new THREE.Vector2(0.55, 0.55),
    sheen: 0.3,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(PALETTE.champagne),
    bumpMap: grainTexture(),
    bumpScale: 0.0008,                                 // 1B: 0.0025 — now only a hint of etch
    envMapIntensity: 1.0,
  });

  // The raised camera plateau is polished glass in the same tint.
  const plateau = new THREE.MeshPhysicalMaterial({
    name: 'camera-plateau-glass',
    color: new THREE.Color('#E6C0B0'),
    metalness: 0.12,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.0,
  });

  // Dark front glass (visible as the black border around the display).
  const frontGlass = new THREE.MeshPhysicalMaterial({
    name: 'front-glass', color: new THREE.Color('#030304'),
    metalness: 0.0, roughness: 0.07, clearcoat: 0.6, clearcoatRoughness: 0.04, envMapIntensity: 0.45,
  });
  // Thin dark seal between front glass and frame (separates the two materials).
  const seal = new THREE.MeshStandardMaterial({ name: 'glass-seal', color: new THREE.Color('#0E0B0A'), roughness: 0.55, metalness: 0.0 });

  // Display: emissive image + a light glossy coat so studio reflections slide over it.
  const screen = new THREE.MeshPhysicalMaterial({
    name: 'display', color: new THREE.Color('#000000'),
    emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.0,
    metalness: 0.0, roughness: 0.06, clearcoat: 0.35, clearcoatRoughness: 0.04, envMapIntensity: 0.22,
  });

  /* --- camera: deep, dark glass even in a bright studio --- */
  // v1C: the front element is a thin, slightly see-through dark glass, so the inner
  // element and barrel rings read as depth behind it. Crisp but small reflections.
  const lensCoating = new THREE.MeshPhysicalMaterial({
    name: 'lens-element-ar-coated',
    color: new THREE.Color('#010102'),
    metalness: 0.0, roughness: 0.02,
    clearcoat: 0.3, clearcoatRoughness: 0.015,
    // 1C: no thin-film coating on the front element — at grazing angles it turned the lenses
    // green during rotation. A faint coating remains on the inner element only.
    iridescence: 0.0,
    specularIntensity: 0.5,
    transparent: true, opacity: 0.92, depthWrite: false,
    envMapIntensity: 0.16,
  });
  // inner element: deeper, with a differently tuned coating (gives the faint green/violet inner reflex)
  const lensInner = new THREE.MeshPhysicalMaterial({
    name: 'lens-inner-element',
    color: new THREE.Color('#000000'),
    metalness: 0.0, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.02,
    iridescence: 0.15, iridescenceIOR: 1.6, iridescenceThicknessRange: [300, 420],
    envMapIntensity: 0.06,
  });
  // soft ambient-occlusion decals (contact shadows where parts meet)
  const aoLens = new THREE.MeshBasicMaterial({ name: 'ao-lens', map: aoRingTexture(), color: new THREE.Color('#1a0e09'), transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false });
  const aoPlateau = new THREE.MeshBasicMaterial({ name: 'ao-plateau', map: aoRoundRectTexture(), color: new THREE.Color('#1a0e09'), transparent: true, depthWrite: false, opacity: 0.38, toneMapped: false });
  const lensBezel = new THREE.MeshPhysicalMaterial({ name: 'lens-bezel-black', color: new THREE.Color('#0A0909'), metalness: 0.6, roughness: 0.22, clearcoat: 0.6, envMapIntensity: 0.6 });
  const lensBarrel = new THREE.MeshStandardMaterial({ name: 'lens-barrel', color: new THREE.Color('#1C1B1F'), metalness: 0.85, roughness: 0.32, envMapIntensity: 0.15 });
  const lensWell = new THREE.MeshStandardMaterial({ name: 'lens-well', color: new THREE.Color('#040404'), roughness: 0.92, metalness: 0.0 });
  const lensCover = new THREE.MeshPhysicalMaterial({
    name: 'lens-cover-sapphire', color: new THREE.Color('#ffffff'),
    transparent: true, opacity: 0.035, depthWrite: false,
    roughness: 0.0, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.0, envMapIntensity: 0.6,
  });
  const hole = new THREE.MeshStandardMaterial({ name: 'opening', color: new THREE.Color('#060606'), roughness: 0.9, metalness: 0.0 });
  const blackGloss = new THREE.MeshPhysicalMaterial({ name: 'lidar', color: new THREE.Color('#040404'), roughness: 0.1, clearcoat: 0.8, metalness: 0.0, envMapIntensity: 0.4 });
  const flash = new THREE.MeshPhysicalMaterial({ name: 'flash', color: new THREE.Color('#EFE7DC'), roughness: 0.45, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.12, emissive: new THREE.Color('#3a2f22'), emissiveIntensity: 0.3 });
  const antenna = new THREE.MeshPhysicalMaterial({ name: 'antenna-band', color: new THREE.Color('#D2B0A0'), roughness: 0.5, metalness: 0.15 });

  return { frame, framePolished, frameSatin, backGlass, plateau, frontGlass, seal, screen, lensCoating, lensInner, aoLens, aoPlateau, lensBezel, lensBarrel, lensWell, lensCover, hole, blackGloss, flash, antenna };
}

/* =========================================================
   Camera module
   ========================================================= */
function buildLens(m) {
  const g = new THREE.Group();
  // polished rose-gold ring (axis along +Z), slightly tapered
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.715, 0.745, 0.2, 96, 1, true), m.framePolished);
  ring.rotation.x = Math.PI / 2; ring.position.z = 0.1;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.672, 0.045, 24, 96), m.framePolished);
  lip.position.z = 0.2;
  // black inner bezel inside the ring
  const bezel = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.64, 96), m.lensBezel);
  bezel.position.z = 0.205;
  const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.11, 96, 1, true), m.lensWell);
  innerWall.rotation.x = Math.PI / 2; innerWall.position.z = 0.15;
  // deep well
  const well = new THREE.Mesh(new THREE.CircleGeometry(0.555, 96), m.lensWell);
  well.position.z = 0.095;
  // lens barrel rings at two depths (gives the stack its depth)
  const barrelOuter = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.45, 96), m.lensBarrel);
  barrelOuter.position.z = 0.115;
  const barrelInner = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.205, 64), m.lensBarrel);
  barrelInner.position.z = 0.15;
  // v1C: inner element sitting deeper in the barrel (seen through the front element)
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.7, 64, 8, 0, Math.PI * 2, 0, 0.42), m.lensInner);
  inner.rotation.x = Math.PI / 2;
  inner.position.z = 0.142 - 0.7;
  // shallow AR-coated front dome: sphere radius 2.0, apex at z 0.19
  const element = new THREE.Mesh(new THREE.SphereGeometry(2.0, 96, 10, 0, Math.PI * 2, 0, 0.22), m.lensCoating);
  element.rotation.x = Math.PI / 2;
  element.position.z = 0.19 - 2.0;
  element.renderOrder = 1;
  // sapphire cover glass — barely visible, only catches highlights
  const cover = new THREE.Mesh(new THREE.CircleGeometry(0.56, 96), m.lensCover);
  cover.position.z = 0.212;
  cover.renderOrder = 2;
  // v1C: soft contact shadow where the ring stands on the plateau
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), m.aoLens);
  ao.position.z = 0.003; ao.renderOrder = 1;
  g.add(ring, lip, bezel, innerWall, well, barrelOuter, barrelInner, inner, element, cover, ao);
  [ring, lip].forEach(o => { o.castShadow = true; });
  return g;
}

function buildCameraModule(m) {
  const size = 3.3, r = 0.86, d = 0.05, bevel = 0.05;
  const g = new THREE.Group();
  // plateau extrudes along +Z in this local frame (the caller turns it to face −Z)
  const plateau = new THREE.Mesh(slab(size, size, r, d, bevel, 72, 10), m.plateau);
  plateau.castShadow = true;
  g.add(plateau);
  const top = d + bevel;
  // v1C: soft contact shadow around the plateau's foot on the back glass.
  // In this local frame the back-glass surface lies at z = 0.02 (see buildPhone).
  const aoBase = new THREE.Mesh(new THREE.PlaneGeometry(size + 0.9, size + 0.9), m.aoPlateau);
  aoBase.position.z = 0.024; aoBase.renderOrder = 1;
  g.add(aoBase);
  [[-0.8, 0.8], [-0.8, -0.8], [0.8, 0.0]].forEach(([x, y]) => {
    const lens = buildLens(m);
    lens.position.set(x, y, top);
    g.add(lens);
  });
  // flash (top right) with a thin metal rim, LiDAR (bottom right), microphone
  const flashRim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 12, 48), m.framePolished);
  flashRim.position.set(0.95, 1.12, top + 0.02);
  const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.03, 48), m.flash);
  flash.rotation.x = Math.PI / 2; flash.position.set(0.95, 1.12, top + 0.012);
  const lidar = new THREE.Mesh(new THREE.CircleGeometry(0.19, 48), m.blackGloss);
  lidar.position.set(0.95, -1.12, top + 0.002);
  const mic = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), m.hole);
  mic.position.set(0.12, 1.42, top + 0.002);
  g.add(flashRim, flash, lidar, mic);
  return g;
}

/* =========================================================
   The phone
   ========================================================= */
export function buildPhone({ screenTexture } = {}) {
  const { width: W, height: H, depth: D, corner: R } = DIM;
  const bevelT = 0.2, bevelS = 0.16;
  // z range of the body before it is centred (needed for the frame roughness map)
  const m = createMaterials({ frameZ: [-bevelT, D - bevelT] });
  if (screenTexture) m.screen.emissiveMap = screenTexture;
  // A display emits its own light: keep its image out of the studio tone mapping so
  // colours stay true (AgX would otherwise wash the wallpaper towards grey).
  m.screen.toneMapped = false;

  const group = new THREE.Group();
  group.name = 'phone';

  // 1. Frame / body: one continuous extrusion with rounded edges.
  const bodyGeo = new THREE.ExtrudeGeometry(smoothRectShape(W - bevelS * 2, H - bevelS * 2, R - bevelS), {
    depth: D - bevelT * 2, bevelEnabled: true, bevelThickness: bevelT, bevelSize: bevelS,
    bevelSegments: 14, curveSegments: 96,
  });
  bodyGeo.translate(0, 0, -(D - bevelT * 2) / 2);
  const body = new THREE.Mesh(bodyGeo, m.frame);
  body.castShadow = true;
  body.name = 'frame';
  group.add(body);

  // 2. Front glass, resting just above the frame (no coplanar faces → no flicker)
  const glassInset = 0.08, gBevel = 0.014;
  const glassGeo = slab(W - glassInset * 2, H - glassInset * 2, R - glassInset, 0.008, gBevel, 96, 6);
  const frontGlass = new THREE.Mesh(glassGeo, m.frontGlass);
  frontGlass.position.z = D / 2 + 0.002 + gBevel;
  frontGlass.name = 'front-glass';
  group.add(frontGlass);
  const frontTop = frontGlass.position.z + 0.008 + gBevel;

  // 2b. Seals: thin dark line where glass meets metal, front and back
  const sealGeo = outlineRing(W - glassInset * 2 + 0.03, H - glassInset * 2 + 0.03, R - glassInset + 0.015, 0.035, 0.012);
  const sealFront = new THREE.Mesh(sealGeo, m.seal);
  sealFront.position.z = D / 2 - 0.006;
  const sealBack = new THREE.Mesh(sealGeo, m.seal);
  sealBack.rotation.y = Math.PI; sealBack.position.z = -D / 2 + 0.006;
  group.add(sealFront, sealBack);

  // 3. Display surface
  const screenMesh = new THREE.Mesh(smoothPlane(SCREEN.width, SCREEN.height, SCREEN.corner, 64), m.screen);
  screenMesh.position.z = frontTop + 0.0015;
  screenMesh.name = 'display';
  group.add(screenMesh);

  // Anchor for the future interactive HTML screen (CSS3D / DOM overlay).
  const screenAnchor = new THREE.Object3D();
  screenAnchor.name = 'screen-anchor';
  screenAnchor.position.z = screenMesh.position.z + 0.0005;
  screenAnchor.userData = { widthCm: SCREEN.width, heightCm: SCREEN.height, cornerCm: SCREEN.corner };
  group.add(screenAnchor);

  // 4. Back glass (silk matte)
  const backGlass = new THREE.Mesh(glassGeo, m.backGlass);
  backGlass.rotation.y = Math.PI;
  backGlass.position.z = -D / 2 - 0.002 - gBevel;
  backGlass.name = 'back-glass';
  group.add(backGlass);
  const backSurface = backGlass.position.z - (0.008 + gBevel);

  // 5. Camera module — top-left when looking at the back (+X in model space)
  const cam = buildCameraModule(m);
  cam.rotation.y = Math.PI;
  cam.position.set(W / 2 - 0.34 - 1.65, H / 2 - 0.34 - 1.65, backSurface + 0.02);
  cam.name = 'camera-module';
  group.add(cam);

  // 6. Side buttons, each sitting in a dark recess gap
  const sideL = -W / 2 - 0.03, sideR = W / 2 + 0.03;
  const button = (name, h, x, y) => {
    const dir = Math.sign(x);
    // recess: sits inside the frame, only a thin dark seam shows around the button
    const gap = new THREE.Mesh(new RoundedBoxGeometry(0.12, h + 0.045, 0.335, 4, 0.05), m.hole);
    gap.position.set(dir * (DIM.width / 2 - 0.045), y, 0);
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.14, h, 0.3, 6, 0.065), m.frameSatin);
    b.position.set(x, y, 0);
    b.castShadow = true;
    b.name = name;
    group.add(gap, b);
  };
  button('action-button', 0.78, sideL, 4.15);
  button('volume-up', 1.3, sideL, 2.75);
  button('volume-down', 1.3, sideL, 1.2);
  button('power-button', 2.0, sideR, 2.6);
  button('camera-control', 1.15, sideR, -2.2);

  // 7. Bottom: USB-C port, speaker and microphone holes
  const port = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.06, 0.29, 4, 0.028), m.hole);
  port.position.set(0, -H / 2 + 0.018, 0);
  port.name = 'usb-c';
  group.add(port);
  const holeGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.03, 20);
  const addHoles = (count, startX, dir) => {
    for (let i = 0; i < count; i++) {
      const hh = new THREE.Mesh(holeGeo, m.hole);
      hh.position.set(startX + dir * i * 0.27, -H / 2 + 0.008, 0);
      group.add(hh);
    }
  };
  addHoles(4, -1.15, -1);
  addHoles(6, 1.15, 1);

  // 8. Antenna bands across the frame
  const bandV = new THREE.BoxGeometry(0.06, 0.07, 0.44);
  const bandH = new THREE.BoxGeometry(0.07, 0.06, 0.44);
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => {
    const a = new THREE.Mesh(bandV, m.antenna); a.position.set(sx * (W / 2 - 0.015), sy * 6.1, 0); group.add(a);
  });
  [[-1, 1], [1, -1]].forEach(([sx, sy]) => {
    const a = new THREE.Mesh(bandH, m.antenna); a.position.set(sx * 2.55, sy * (H / 2 - 0.015), 0); group.add(a);
  });

  // The phone never receives shadow maps (avoids self-shadow acne on curved metal).
  group.traverse(o => { if (o.isMesh) o.receiveShadow = false; });

  return { group, screenMesh, screenAnchor, materials: m };
}
