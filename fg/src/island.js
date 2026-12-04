// FG 首頁的「小島」：從高處俯瞰一座島，每個事業是島上一個區域的建築。滑過去會浮起、亮起標籤，點下去鏡頭飛進那個區域再進入事業頁。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const MOODS = {
  day: { fog: [0xd3dcde, 85, 170], sea: 0x6f9298, sand: 0xe2d6c2, land: 0xd9cdb8, grass: 0xb4bea2, build: 0xf6f3ee, dark: 0x2c2f35, brick: 0x6e5a4e, pave: 0xe9e3d8, glass: 0x9fb8c4, glow: 0xffefd2, glowI: 0.35, metal: 0xc9b48f, env: 0.35, bloom: [0.12, 0.35, 1.8],
    hemi: [0xffffff, 0x9aa6ad, 0.85], sun: [0xffeedc, 3.6], sunPos: [22, 14, 6], exposure: 0.82, tree: [0x6f846a, 0x5a7462, 0x7f8f6c, 0x4d6658, 0x9c8668], accent: 0xb8986a, cloud: 0, shoal: 0xc7dcdb, foam: 0xffffff, rock: 0xb9b2a6 },
  dusk: { fog: [0x262832, 76, 160], sea: 0x2f4954, sand: 0x7d7468, land: 0x625c55, grass: 0x56604f, build: 0xd9d2c6, dark: 0x2a2c32, brick: 0x4a423c, pave: 0x6e6a64, glass: 0x6f8796, glow: 0xffc27e, glowI: 2.6, metal: 0xc9b48f, env: 0.3, bloom: [0.75, 0.55, 0.55],
    hemi: [0xb3c2ea, 0x34363e, 1.15], sun: [0xffc29a, 1.5], sunPos: [-16, 10, -4], exposure: 1.12, tree: [0x5b6e54, 0x4b6153, 0x66734f, 0x43594d, 0x7f6a52], accent: 0xe8b27a, cloud: 0, shoal: 0x3f6a72, foam: 0xd8e4e8, rock: 0x6a655f },
};

// 島上的六個區域：位置配合鏡頭（GVS 在最前面）
const SPOTS = { gvs: [-3.4, 4.4], music: [3.9, 4.0], growth: [6.5, -1.3], labs: [2.5, -6.0], digital: [-3.7, -5.5], brands: [-6.9, -0.5] };

function windowTex(cols, rows, lit = 0.6, seed = 1) {
  const c = document.createElement('canvas'); c.width = cols * 8; c.height = rows * 8; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (rnd() < lit) { g.fillStyle = `rgba(255,255,255,${0.55 + rnd() * 0.45})`; g.fillRect(x * 8 + 2, y * 8 + 2, 4, 5); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function barsTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; const g = c.getContext('2d');
  g.fillStyle = '#222'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#fff';
  [[10, 12, 70], [10, 26, 40], [10, 36, 56], [10, 46, 30], [10, 60, 90]].forEach(([x, y, w]) => g.fillRect(x, y, w, 5));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function startIsland({ canvas, items, mood = 'day', fixedT = null, still = false, offset = 0, onHover = () => {}, onPick = () => {} }) {
  const P = MOODS[mood] || MOODS.day;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: fixedT != null });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = P.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(...P.fog); scene.background = new THREE.Color(P.fog[0]);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = P.env;
  const cam = new THREE.PerspectiveCamera(19, 1, 1, 260);
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), ...P.bloom); composer.addPass(bloom); composer.addPass(new OutputPass());

  scene.add(new THREE.HemisphereLight(...P.hemi));
  const sun = new THREE.DirectionalLight(...P.sun); sun.position.set(...P.sunPos); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, ...o });
  const GLOW = (k = 1, o = {}) => M(P.glow, { emissive: P.glow, emissiveIntensity: P.glowI * k, roughness: 0.4, ...o });
  const mats = { build: M(P.build), dark: M(P.dark, { roughness: 0.5 }), brick: M(P.brick), pave: M(P.pave), glass: new THREE.MeshPhysicalMaterial({ color: P.glass, roughness: 0.06, metalness: 0.6, clearcoat: 1 }), metal: M(P.metal, { metalness: 1, roughness: 0.22 }) };
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; };
  const world = new THREE.Group(); scene.add(world);

  // ---------- 島 ----------
  const shape = new THREE.Shape(), N = 120;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = 10.6 + 0.9 * Math.sin(3 * a + 0.5) + 0.5 * Math.sin(5 * a + 1.3) + 0.25 * Math.sin(9 * a); i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const slab = (s, depth, bevel) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 1.4, bevelSegments: 4, curveSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, -(depth + bevel), 0); return g; };
  const land = mesh(slab(shape, 1.6, 0.35), [M(P.grass), M(P.land)], 0, 0, 0, world);
  const beach = mesh(slab(shape, 1.2, 0.5), M(P.sand), 0, -0.22, 0, world); beach.scale.set(1.07, 1, 1.07);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(140, 64), new THREE.MeshPhysicalMaterial({ color: P.sea, roughness: 0.14, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.95; sea.receiveShadow = true; world.add(sea);
  // 淺灘的一圈亮色
  const flat = (sc, col, y, op) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 2), M(col, { roughness: 0.4, transparent: op < 1, opacity: op })); m.rotation.x = -Math.PI / 2; m.scale.set(sc, sc, 1); m.position.y = y; m.receiveShadow = true; world.add(m); return m; };
  flat(1.32, P.shoal, -0.94, 0.7); flat(1.2, P.shoal, -0.935, 0.8); const foam = flat(1.115, P.foam, -0.93, 0.55);

  // 中央廣場與通往各區的步道
  mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 48), mats.pave, 0, 0.04, 0, world);
  mesh(new THREE.CylinderGeometry(1.0, 1.05, 0.22, 48), mats.build, 0, 0.11, 0, world);
  const water = mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.05, 48), M(0x7cc6d6, { roughness: 0.15, metalness: 0.2, emissive: 0x3a8fa3, emissiveIntensity: mood === 'dusk' ? 0.6 : 0.1 }), 0, 0.2, 0, world);
  mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.7, 16), mats.build, 0, 0.45, 0, world); const spray = mesh(new THREE.SphereGeometry(0.2, 16, 12), M(0xdff3f7, { transparent: true, opacity: 0.75, roughness: 0.2 }), 0, 0.85, 0, world);
  for (const [x, z] of Object.values(SPOTS)) { const d = Math.hypot(x, z), a = Math.atan2(x, z); const p = mesh(new THREE.BoxGeometry(0.55, 0.05, d - 3.6), mats.pave, Math.sin(a) * (1.8 + (d - 3.6) / 2), 0.025, Math.cos(a) * (1.8 + (d - 3.6) / 2), world); p.rotation.y = a; }

  // ---------- 建築 ----------
  const C = Object.fromEntries(items.map((it) => [it.id, new THREE.Color(it.c)])); const AC = (id, o = {}) => M(C[id], { roughness: 0.6, ...o });
  const B = {};
  B.gvs = (g) => { // 全球影像服務：兩片深色牆中間一座發光的格柵量體（跟 GVS 網站的入口建築同一個意象）
    mesh(new THREE.BoxGeometry(3.4, 0.12, 3.0), mats.pave, 0, 0.06, 0, g);
    mesh(new THREE.BoxGeometry(0.55, 2.3, 2.6), mats.brick, -1.55, 1.15, -0.1, g); mesh(new THREE.BoxGeometry(0.55, 2.3, 2.6), mats.brick, 1.55, 1.15, -0.1, g);
    mesh(new THREE.BoxGeometry(2.5, 1.15, 1.7), GLOW(0.9, { color: 0xf4f1ea }), 0, 1.6, -0.1, g);
    for (let i = 0; i < 18; i++) mesh(new THREE.BoxGeometry(0.035, 1.15, 0.05), mats.build, -1.2 + i * 0.141, 1.6, 0.76, g);
    mesh(new THREE.BoxGeometry(2.1, 0.95, 1.3), mats.dark, 0, 0.55, -0.2, g); mesh(new THREE.BoxGeometry(1.2, 0.6, 0.02), GLOW(1.3), 0, 0.45, 0.46, g);
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(1.8 - i * 0.12, 0.03, 0.05), GLOW(1.6), 0, 0.13, 0.75 + i * 0.22, g);
    for (const x of [-1.25, -0.95, 0.95, 1.25]) { mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), mats.dark, x, 0.65, 1.45, g); const f = mesh(new THREE.BoxGeometry(0.02, 0.32, 0.22), AC('gvs'), x, 1.12, 1.56, g); f.userData.flag = x; }
    mesh(new THREE.BoxGeometry(0.4, 0.18, 0.3), mats.build, -1.55, 2.39, -0.6, g); mesh(new THREE.BoxGeometry(0.4, 0.18, 0.3), mats.build, 1.55, 2.39, 0.3, g);
    mesh(new THREE.BoxGeometry(2.52, 0.06, 1.72), AC('gvs'), 0, 2.2, -0.1, g);
    return 2.6;
  };
  B.music = (g) => { // 音樂製作：圓形錄音棟，屋頂是一圈圈聲波
    mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.1, 64), mats.build, 0, 0.55, 0, g);
    mesh(new THREE.CylinderGeometry(1.37, 1.37, 0.16, 64), GLOW(1), 0, 0.72, 0, g);
    for (const r of [0.35, 0.62, 0.89, 1.16]) { const t = mesh(new THREE.TorusGeometry(r, 0.045, 10, 72), mats.metal, 0, 1.14, 0, g); t.rotation.x = Math.PI / 2; t.userData.wave = r; }
    mesh(new THREE.SphereGeometry(0.16, 24, 16), mats.metal, 0, 1.2, 0, g);
    mesh(new THREE.BoxGeometry(1.3, 0.62, 0.95), mats.build, 1.35, 0.31, 0.75, g); mesh(new THREE.BoxGeometry(0.9, 0.28, 0.02), GLOW(1.2), 1.35, 0.36, 1.23, g);
    mesh(new THREE.CylinderGeometry(1.46, 1.46, 0.12, 64), AC('music'), 0, 1.04, 0, g); mesh(new THREE.BoxGeometry(1.34, 0.06, 0.99), AC('music'), 1.35, 0.65, 0.75, g);
    // 戶外小舞台與喇叭
    mesh(new THREE.BoxGeometry(1.3, 0.14, 0.8), mats.dark, -1.15, 0.07, 1.35, g); const cv = mesh(new THREE.BoxGeometry(1.4, 0.05, 0.9), AC('music'), -1.15, 0.85, 1.35, g); cv.rotation.x = -0.12;
    for (const x of [-1.8, -0.5]) { mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), mats.dark, x, 0.45, 1.0, g); mesh(new THREE.BoxGeometry(0.2, 0.3, 0.18), mats.dark, x, 0.29, 1.72, g); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), mats.metal, x, 0.33, 1.82, g).rotation.x = Math.PI / 2; }
    return 1.8;
  };
  B.growth = (g) => { // 行銷成長：一排越來越高的大樓
    const H = [0.7, 1.1, 1.55, 2.05, 2.65, 3.35], wt = windowTex(4, 14, 0.55, 7);
    H.forEach((h, i) => { const m = M(P.build, { emissive: P.glow, emissiveMap: wt, emissiveIntensity: P.glowI * 0.9 }); const x = -1.55 + i * 0.62, z = 0.95 - i * 0.38;
      const b = mesh(new THREE.BoxGeometry(0.56, h, 0.56), m, x, h / 2, z, g); b.material.emissiveMap = wt; mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), AC('growth', { emissive: C.growth, emissiveIntensity: mood === 'dusk' ? 0.8 : 0.1 }), x, h + 0.04, z, g); if (i % 2) mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), mats.metal, x + 0.12, h + 0.14, z, g); });
    const bt = barsTex(); mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), mats.dark, 0.9, 0.55, 1.3, g); const bb = mesh(new THREE.PlaneGeometry(1.0, 0.6), M(0xffffff, { map: bt, emissive: C.growth, emissiveMap: bt, emissiveIntensity: mood === 'dusk' ? 1.4 : 0.3 }), 0.9, 1.3, 1.32, g);
    mesh(new THREE.BoxGeometry(1.06, 0.66, 0.04), AC('growth'), 0.9, 1.3, 1.29, g);
    return 3.8;
  };
  B.labs = (g) => { // AI 實驗室：網格圓頂，裡面一顆玻璃核心
    mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.16, 64), mats.pave, 0, 0.08, 0, g);
    const ico = new THREE.IcosahedronGeometry(1.55, 1), e = new THREE.EdgesGeometry(ico), pos = e.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < pos.count; i += 2) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); if (a.y < -0.05 || b.y < -0.05) continue;
      const c = mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b), 6), mats.metal, 0, 0, 0, g); c.position.copy(a).add(b).multiplyScalar(0.5); c.position.y += 0.16; c.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); }
    const core = mesh(new THREE.SphereGeometry(0.75, 48, 32), M(C.labs.clone().lerp(new THREE.Color(0xffffff), 0.35), { emissive: C.labs, emissiveIntensity: mood === 'dusk' ? 1.6 : 0.35, roughness: 0.1, metalness: 0.3 }), 0, 0.95, 0, g); core.userData.core = 1;
    mesh(new THREE.TorusGeometry(1.78, 0.06, 8, 72), AC('labs'), 0, 0.17, 0, g).rotation.x = Math.PI / 2;
    const dish = new THREE.Group(); dish.position.set(1.55, 0, 1.2); dish.userData.dish = 1; g.add(dish); mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 8), mats.dark, 0, 0.35, 0, dish);
    const d = mesh(new THREE.SphereGeometry(0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3), mats.build, 0, 0.8, 0, dish); d.rotation.x = -0.9; mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), mats.dark, 0, 0.95, 0.12, dish).rotation.x = -0.9;
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6), mats.metal, -1.4, 0.7, -1.0, g); mesh(new THREE.SphereGeometry(0.06, 12, 8), AC('labs', { emissive: C.labs, emissiveIntensity: 1.5 }), -1.4, 1.42, -1.0, g);
    return 2.0;
  };
  B.digital = (g) => { // 數位開發：辦公棟加上浮在空中的螢幕
    const wt = windowTex(10, 6, 0.7, 3), m = M(P.build, { emissive: P.glow, emissiveMap: wt, emissiveIntensity: P.glowI }); mesh(new THREE.BoxGeometry(2.04, 0.12, 1.44), AC('digital'), 0, 0.06, -0.2, g);
    mesh(new THREE.BoxGeometry(2.0, 1.25, 1.4), m, 0, 0.625, -0.2, g); mesh(new THREE.BoxGeometry(2.1, 0.08, 1.5), mats.dark, 0, 1.29, -0.2, g);
    const bt = barsTex();
    [[-0.5, 1.95, 0.5, -0.18], [0.35, 2.45, 0.2, 0.12], [-0.1, 2.95, -0.1, -0.05]].forEach(([x, y, z, r], i) => {
      const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(-0.1, r, 0); s.userData.bob = i; g.add(s);
      mesh(new THREE.BoxGeometry(1.2, 0.72, 0.05), mats.dark, 0, 0, 0, s); mesh(new THREE.PlaneGeometry(1.1, 0.62), M(C.digital.clone().lerp(new THREE.Color(0xffffff), 0.6), { emissive: C.digital, emissiveMap: bt, emissiveIntensity: mood === 'dusk' ? 2 : 0.6, map: bt }), 0, 0, 0.03, s);
    });
    for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.BoxGeometry(0.5, 0.03, 0.35), M(0x2f4a78, { roughness: 0.3, metalness: 0.5 }), -0.6 + i * 0.6, 1.42, -0.5, g); sp.rotation.x = -0.35; }
    return 3.5;
  };
  B.brands = (g) => { // 自有品牌：市集商店 + 碼頭與貨船（跨國電商）
    const house = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + w * 0.38); s.lineTo(-w / 2, h); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); return geo; };
    mesh(house(1.3, 0.7, 1.7), mats.build, 0.4, 0, 0.6, g).rotation.y = Math.PI / 2; mesh(house(1.0, 0.55, 1.2), mats.build, 0.7, 0, -1.0, g).rotation.y = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.02, 0.32, 1.0), GLOW(1.3), -0.26, 0.35, 0.6, g);
    const aw = mesh(new THREE.BoxGeometry(0.5, 0.04, 1.3), AC('brands'), -0.48, 0.66, 0.6, g); aw.rotation.z = 0.35;
    const UC = [0xb87a6c, 0xd6c3a0, 0x7f98a8, 0x8a9a7c, 0xc49068];
    [[-0.6, -0.5], [-0.2, -1.2], [-1.0, -1.3], [-0.9, 0.1], [0.2, 1.9]].forEach(([x, z], i) => { mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), mats.dark, x, 0.25, z, g); mesh(new THREE.ConeGeometry(0.32, 0.16, 10), M(UC[i]), x, 0.56, z, g); mesh(new THREE.BoxGeometry(0.3, 0.2, 0.22), mats.build, x + 0.05, 0.1, z + 0.05, g); });
    for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(0.4, 0.22, 0.24), M(UC[(i * 3) % 5]), -1.7 + (i % 3) * 0.02, 0.11 + Math.floor(i / 3) * 0.23 - (i > 5 ? 0 : 0), 1.25 - (i % 3) * 0.27, g);
    const cr = new THREE.Group(); cr.position.set(-2.3, -0.5, -0.35); g.add(cr); mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), AC('brands'), 0, 0.95, 0, cr); const arm = mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), AC('brands'), -0.55, 1.85, 0, cr); arm.rotation.y = -0.5;
    // 碼頭與船
    mesh(new THREE.BoxGeometry(4.6, 0.1, 0.55), mats.pave, -3.2, -0.55, 0.2, g);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), mats.dark, -1.4 - i * 0.9, -0.85, 0.42, g);
    const ship = new THREE.Group(); ship.position.set(-4.4, -0.88, 1.35); ship.userData.ship = 1; g.add(ship);
    mesh(new THREE.BoxGeometry(2.7, 0.34, 0.85), mats.dark, 0, 0.17, 0, ship); mesh(new THREE.BoxGeometry(0.45, 0.55, 0.7), mats.build, 1.05, 0.6, 0, ship);
    const cc = [0xb86f52, 0x7f9a8a, 0xd8c3a0, 0x6f86a0, 0xc99a5b]; for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.38, 0.22, 0.3), M(cc[i % 5]), -0.95 + (i % 3) * 0.42, 0.45 + (i > 2 ? 0.22 : 0), i > 2 ? 0.16 : -0.16, ship);
    return 1.8;
  };

  const zones = {}, hits = [];
  const ringMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false });
  for (const it of items) {
    const [x, z] = SPOTS[it.id], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z) + Math.PI; world.add(g);
    mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.05, 64), M(new THREE.Color(P.pave).lerp(C[it.id], 0.14)), 0, 0.025, 0, g).castShadow = false;
    mesh(new THREE.TorusGeometry(2.35, 0.04, 6, 96), AC(it.id), 0, 0.05, 0, g).rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.45, 2.7, 72), ringMat(C[it.id])); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; g.add(ring);
    const body = new THREE.Group(); g.add(body); const top = B[it.id](body);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, top + 0.6, 24), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = (top + 0.6) / 2; hit.userData.id = it.id; g.add(hit); hits.push(hit);
    zones[it.id] = { g, body, ring, top, lift: 0, anchor: new THREE.Vector3(x, top + 0.75, z) };
  }

  // ---------- 樹 ----------
  const segDist = (px, pz, x, z) => { const t = Math.max(0, Math.min(1, (px * x + pz * z) / (x * x + z * z))); return Math.hypot(px - x * t, pz - z * t); };
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const spots = [];
  for (let k = 0; k < 900 && spots.length < 62; k++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 9.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x, z) < 2.3) continue; if (Object.values(SPOTS).some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 2.8 || segDist(x, z, sx, sz) < 0.7)) continue; spots.push([x, z, 0.7 + rnd() * 0.6, rnd() < 0.72]); }
  const cones = spots.filter((p) => p[3]), balls = spots.filter((p) => !p[3]), dm = new THREE.Object3D(), col = new THREE.Color();
  const inst = (geo, mat, list, y, colors, shadow = true) => { const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = shadow; im.receiveShadow = true;
    list.forEach(([x, z, k, , yy], i) => { dm.position.set(x, (yy ?? 0) + y * k, z); dm.scale.setScalar(k); dm.rotation.set(0, x * 3 + z, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); if (colors) im.setColorAt(i, col.set(colors[Math.floor(rnd() * colors.length)])); }); world.add(im); return im; };
  const leaf = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  inst(new THREE.ConeGeometry(0.2, 1.4, 10), leaf, cones, 0.74, P.tree.slice(0, 4)); inst(new THREE.IcosahedronGeometry(0.34, 2), leaf.clone(), balls, 0.6, P.tree);
  inst(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 6), M(0x7a5a43), spots, 0.12, null);
  // 花叢
  const fl = []; for (let k = 0; k < 3000 && fl.length < 0; k++) { const a = rnd() * Math.PI * 2, r = 2 + rnd() * 7.6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Object.values(SPOTS).some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 2.5 || segDist(x, z, sx, sz) < 0.45)) continue; fl.push([x, z, 0.6 + rnd() * 0.6]); }
  inst(new THREE.IcosahedronGeometry(0.055, 0), M(0xffffff), fl, 0.05, [0xd9b3b8, 0xe3d3a0, 0xf4f1ea, 0xbdb3cf], false);
  // 岸邊石頭
  const rk = []; for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI * 2, r = 10.6 + 0.9 * Math.sin(3 * a + 0.5) + 0.5 * Math.sin(5 * a + 1.3) + 0.25 * Math.sin(9 * a); rk.push([Math.cos(a) * r * 1.09, Math.sin(a) * r * 1.09, 0.5 + rnd() * 0.9, 0, -0.75]); }
  inst(new THREE.DodecahedronGeometry(0.3, 0), M(P.rock), rk, 0.1, null);
  // 步道路燈
  const lamps = []; for (const [x, z] of Object.values(SPOTS)) { const d = Math.hypot(x, z), ux = x / d, uz = z / d; for (let t = 2.4; t < d - 2.6; t += 1.25) for (const sd of [-1, 1]) lamps.push([ux * t + uz * 0.45 * sd, uz * t - ux * 0.45 * sd, 1]); }
  inst(new THREE.CylinderGeometry(0.02, 0.025, 0.5, 6), mats.dark, lamps, 0.25, null); inst(new THREE.SphereGeometry(0.06, 10, 8), GLOW(2), lamps, 0.52, null, false);
  // 島上逛街的人：有的走步道、有的繞著噴水池、有的在建築前停下來看（裝置跑不動時就站著不動）
  const people = []; const PC = [0x5a5f68, 0x8a7a68, 0xd8d2c8, 0x3f434a, 0x6f7f8c, 0xb9a48a, 0xe9e4da, 0x7a6a5c];
  const person = (c, u) => { const p = new THREE.Group(); mesh(new THREE.CapsuleGeometry(0.05, 0.15, 4, 8), M(PC[c % PC.length]), 0, 0.16, 0, p); mesh(new THREE.SphereGeometry(0.045, 10, 8), M(0xd9bfa3), 0, 0.31, 0, p); p.userData = u; p.scale.setScalar(1.3); world.add(p); people.push(p); return p; };
  let pc = 0;
  Object.values(SPOTS).forEach(([x, z]) => { for (let n = 0; n < 3; n++) person(pc++, { kind: 'path', x, z, ph: rnd(), sp: 0.035 + rnd() * 0.035, sd: (n - 1) * 0.13 }); });
  for (let n = 0; n < 8; n++) person(pc++, { kind: 'ring', r: 1.25 + rnd() * 0.55, ph: rnd(), sp: (rnd() < 0.5 ? -1 : 1) * (0.12 + rnd() * 0.1) });
  Object.values(SPOTS).forEach(([x, z]) => { const d = Math.hypot(x, z); for (let n = 0; n < 2; n++) { const a = rnd() * 6.28, r = 2.0 + rnd() * 0.3; person(pc++, { kind: 'stand', x: x + Math.cos(a) * r - (x / d) * 0.2, z: z + Math.sin(a) * r - (z / d) * 0.2, ph: rnd() }); } });
  // 小船
  const boats = []; [[13.5, 2, 0.4], [-4, 14, 2.1], [9, -12, 4]].forEach(([x, z, r], i) => { const b = new THREE.Group(); b.position.set(x, -0.95, z); b.rotation.y = r; b.userData = { x, z, i }; world.add(b);
    mesh(new THREE.BoxGeometry(1.0, 0.18, 0.34), mats.build, 0, 0.09, 0, b); mesh(new THREE.BoxGeometry(1.02, 0.05, 0.36), M([0xa8726a, 0x6f8a9a, 0xc9b48a][i]), 0, 0.02, 0, b);
    mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), mats.dark, 0.05, 0.6, 0, b); const sl = new THREE.Shape(); sl.moveTo(0, 0); sl.lineTo(0.42, 0); sl.lineTo(0, 0.75); sl.closePath();
    const sail = mesh(new THREE.ShapeGeometry(sl), M(0xffffff, { side: THREE.DoubleSide }), 0.08, 0.22, 0, b); boats.push(b); });
  // 燈塔
  const lh = new THREE.Group(); lh.position.set(7.4, 0, 5.9); world.add(lh);
  for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.3 - i * 0.03, 0.33 - i * 0.03, 0.45, 20), i % 2 ? mats.metal : mats.build, 0, 0.225 + i * 0.45, 0, lh);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 16), GLOW(2.5), 0, 1.93, 0, lh); mesh(new THREE.ConeGeometry(0.26, 0.28, 16), mats.metal, 0, 2.2, 0, lh);

  // ---------- 雲（白天才有） ----------
  const clouds = [];
  if (P.cloud) { const cm = M(0xffffff, { roughness: 1, transparent: true, opacity: 0.92 });
    [[17, 8, -7], [20, 7, 8], [5, 9.5, -19]].forEach(([x, y, z], i) => { const c = new THREE.Group(); [[0, 0, 0, 1.3], [1.2, -0.2, 0.2, 0.95], [-1.1, -0.25, 0, 0.9], [0.4, 0.45, -0.2, 0.85]].forEach(([a, b, d, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), cm); m.position.set(a, b, d); c.add(m); }); c.position.set(x, y, z); c.userData.x = x; c.userData.i = i; scene.add(c); clouds.push(c); }); }

  // ---------- 鏡頭與互動 ----------
  let W = 1, H = 1, hover = null, forced = null, flying = null; const foc = { x: 0, z: 0, d: 1 };
  const view = { az: 0.18, el: 0.74, dist: 50, tx: 0, ty: 0, tz: 0 };
  const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W, H); cam.aspect = W / H; const a = W / H, wide = a > 1.15, big = wide && W > 900, ox = big ? -W * offset : wide ? -W * 0.21 : 0, oy = big ? -H * (H < 820 ? 0.06 : 0.085) : wide ? H * 0.02 : -H * 0.035;
    cam.setViewOffset(W, H, ox, oy, W, H); view.dist = a < 1 ? 118 + (1 - a) * 40 : big ? 90 + Math.max(0, 900 - H) * 0.06 : 104; scene.fog.near = view.dist * 0.9; scene.fog.far = view.dist * 1.85; };
  addEventListener('resize', resize); resize();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let px = 0, py = 0;
  const pick = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.id : null; };
  const setHover = (id) => { if (id === hover) return; hover = id; canvas.style.cursor = id ? 'pointer' : ''; onHover(id); };
  // 拖曳旋轉小島（手指左右滑、滑鼠按住拖）；沒有拖動就當成點選
  let drag = null, userAz = 0, velAz = 0, touched = false, sel = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, last: e.clientX, t: performance.now(), moved: false, id: e.pointerId }; velAz = 0; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }
    if (drag && drag.id === e.pointerId) { const dx = e.clientX - drag.last, now = performance.now();
      if (!drag.moved && Math.abs(e.clientX - drag.x) > 6 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag.moved = true; touched = true; try { canvas.setPointerCapture(e.pointerId); } catch {} canvas.style.cursor = 'grabbing'; api.onDrag && api.onDrag(); }
      if (drag.moved) { const d = -dx / Math.max(W, 320) * 4.2; userAz += d; velAz = d / Math.max((now - drag.t) / 1000, 0.008); drag.t = now; }
      drag.last = e.clientX; return; }
    if (e.pointerType === 'mouse') setHover(pick(e)); });
  const end = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; canvas.style.cursor = '';
    if (!d.moved && e.type === 'pointerup') onPick(pick(e)); };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(null); });

  const flyTo = (id, done) => { const z = zones[id]; flying = { t: 0, from: { ...view, az: view.az + userAz, dist: view.dist * foc.d, tx: view.tx + foc.x, tz: view.tz + foc.z }, to: { az: Math.atan2(z.g.position.x, z.g.position.z) * 0.6, el: 0.55, dist: 15, tx: z.g.position.x, ty: 0.8, tz: z.g.position.z }, done }; };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const proj = new THREE.Vector3();
  const labels = () => Object.fromEntries(Object.entries(zones).map(([id, z]) => { proj.copy(z.anchor); proj.y += z.lift; proj.project(cam); return [id, [(proj.x * 0.5 + 0.5) * W, (-proj.y * 0.5 + 0.5) * H]]; }));

  let t0 = performance.now(), last = t0, time = fixedT ?? 0, running = true;
  const frame = (now) => {
    const dt = fixedT != null ? 1 / 60 : Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    const k = 1 - Math.exp(-dt * 7);
    if (!drag) { userAz += velAz * dt; velAz *= Math.exp(-dt * 3.2); }
    const fz = sel && zones[sel] ? zones[sel].g.position : null, fk = fixedT != null ? 1 : 1 - Math.exp(-dt * 3);
    foc.x += ((fz ? fz.x * 0.55 : 0) - foc.x) * fk; foc.z += ((fz ? fz.z * 0.55 : 0) - foc.z) * fk; foc.d += ((fz ? 0.74 : 1) - foc.d) * fk;
    let az = view.az + userAz + (touched ? 0 : 0.2 * Math.sin(time * 0.07)) + px * 0.12, el = view.el - py * 0.05, dist = view.dist * foc.d, tx = view.tx + foc.x, ty = view.ty, tz = view.tz + foc.z;
    if (flying) { flying.t = Math.min(flying.t + dt / 1.15, 1); const e = ease(flying.t), f = flying.from, to = flying.to; az = f.az + (to.az - f.az) * e; el = f.el + (to.el - f.el) * e; dist = f.dist + (to.dist - f.dist) * e; tx = f.tx + (to.tx - f.tx) * e; ty = f.ty + (to.ty - f.ty) * e; tz = f.tz + (to.tz - f.tz) * e; if (flying.t >= 1 && flying.done) { const d = flying.done; flying.done = null; d(); } }
    cam.position.set(tx + Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(tx, ty, tz);
    const on = forced || hover;
    for (const [id, z] of Object.entries(zones)) { const want = id === on ? 1 : 0; z.lift += ((want ? 0.35 : 0) - z.lift) * (fixedT != null ? 1 : k); z.body.position.y = z.lift; z.ring.material.opacity += (want * 0.9 - z.ring.material.opacity) * (fixedT != null ? 1 : k); }
    zones.digital && zones.digital.body.traverse((o) => { if (o.userData.bob != null) o.position.y = [1.95, 2.45, 2.95][o.userData.bob] + Math.sin(time * 1.2 + o.userData.bob * 1.7) * 0.07; });
    zones.music && zones.music.body.traverse((o) => { if (o.userData.wave) o.scale.setScalar(1 + 0.05 * Math.sin(time * 3 - o.userData.wave * 4)); });
    zones.brands && zones.brands.body.traverse((o) => { if (o.userData.ship) { o.rotation.z = Math.sin(time * 0.9) * 0.025; o.position.y = -0.88 + Math.sin(time * 1.1) * 0.03; } });
    clouds.forEach((c) => { c.position.x = c.userData.x + Math.sin(time * 0.05 + c.userData.i) * 2; });
    const pt = still ? 0 : time;
    people.forEach((p) => { const u = p.userData, px0 = p.position.x, pz0 = p.position.z;
      if (u.kind === 'path') { const d = Math.hypot(u.x, u.z), t = 2.2 + (d - 4.6) * (0.5 + 0.5 * Math.sin(pt * u.sp * 6 + u.ph * 6.28)); p.position.set(u.x / d * t + u.z / d * u.sd, 0.01, u.z / d * t - u.x / d * u.sd); }
      else if (u.kind === 'ring') { const a = u.ph * 6.28 + pt * u.sp; p.position.set(Math.cos(a) * u.r, 0.01, Math.sin(a) * u.r); }
      else { p.position.set(u.x, 0.01, u.z); p.rotation.y = u.ph * 6.28 + (still ? 0 : Math.sin(time * 0.3 + u.ph * 9) * 0.6); return; }
      const dx = p.position.x - px0, dz = p.position.z - pz0; if (!still && dx * dx + dz * dz > 1e-8) p.rotation.y = Math.atan2(dx, dz); });
    boats.forEach((b) => { const u = b.userData; b.position.y = -0.95 + Math.sin(time * 1.2 + u.i) * 0.04; b.rotation.z = Math.sin(time * 0.9 + u.i) * 0.06; b.position.x = u.x + Math.sin(time * 0.05 + u.i * 2) * 1.2; });
    spray.scale.setScalar(1 + 0.12 * Math.sin(time * 4)); foam.material.opacity = 0.45 + 0.15 * Math.sin(time * 0.8);
    zones.gvs && zones.gvs.body.traverse((o) => { if (o.userData.flag != null) o.rotation.y = Math.sin(time * 2.2 + o.userData.flag * 3) * 0.25; });
    zones.labs && zones.labs.body.traverse((o) => { if (o.userData.dish) o.rotation.y = time * 0.3; });
    composer.render();
    api.onFrame && api.onFrame(labels());
    if (running && fixedT == null) requestAnimationFrame(frame);
  };
  const api = { hover: (id) => { forced = sel || id; onHover(sel || id); }, select: (id) => { sel = id; forced = id; onHover(id); }, onDrag: null, flyTo, onFrame: null, frame: () => frame(performance.now()), stop: () => { running = false; } };
  if (fixedT != null) requestAnimationFrame(() => { frame(performance.now()); api.onFrame && api.onFrame(labels()); }); else requestAnimationFrame(frame);
  return api;
}
