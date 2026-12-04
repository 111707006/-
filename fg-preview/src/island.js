// FG 首頁的「小島」：從高處俯瞰一座島，每個事業是島上一個區域的建築。滑過去會浮起、亮起標籤，點下去鏡頭飛進那個區域再進入事業頁。
import * as THREE from 'three';

const MOODS = {
  day: { fog: [0xe4e8ea, 60, 125], sea: 0xb9ccd3, sand: 0xe9e1d1, land: 0xf2f0ea, grass: 0xd9e1cf, build: 0xf7f6f2, dark: 0x45484e, brick: 0x6b625a, pave: 0xe6e3dc, glass: 0xd6e3ea, glow: 0xffefd2, glowI: 0.35, metal: 0x9aa2ab,
    hemi: [0xffffff, 0xa9b4bb, 1.25], sun: [0xfff6ea, 3.1], sunPos: [14, 24, 10], exposure: 1.0, tree: [0xa8bc9f, 0x8fa88a], accent: 0x9a7b55, cloud: 1 },
  dusk: { fog: [0x262832, 58, 120], sea: 0x2c4150, sand: 0x7a6e60, land: 0x5c5852, grass: 0x535c50, build: 0xd9d2c6, dark: 0x2a2c32, brick: 0x4a423c, pave: 0x6e6a64, glass: 0x6f8796, glow: 0xffc27e, glowI: 2.6, metal: 0x8a8f96,
    hemi: [0xb3c2ea, 0x34363e, 1.15], sun: [0xffc29a, 1.5], sunPos: [-16, 10, -4], exposure: 1.12, tree: [0x62735c, 0x56695a], accent: 0xe8b27a, cloud: 0 },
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

export function startIsland({ canvas, items, mood = 'day', fixedT = null, offset = 0, onHover = () => {}, onPick = () => {} }) {
  const P = MOODS[mood] || MOODS.day;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: fixedT != null });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = P.exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(...P.fog);
  const cam = new THREE.PerspectiveCamera(26, 1, 1, 200);

  scene.add(new THREE.HemisphereLight(...P.hemi));
  const sun = new THREE.DirectionalLight(...P.sun); sun.position.set(...P.sunPos); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 70 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, ...o });
  const GLOW = (k = 1, o = {}) => M(P.glow, { emissive: P.glow, emissiveIntensity: P.glowI * k, roughness: 0.4, ...o });
  const mats = { build: M(P.build), dark: M(P.dark, { roughness: 0.5 }), brick: M(P.brick), pave: M(P.pave), glass: M(P.glass, { roughness: 0.15, metalness: 0.3 }), metal: M(P.metal, { metalness: 0.85, roughness: 0.25 }) };
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; };
  const world = new THREE.Group(); scene.add(world);

  // ---------- 島 ----------
  const shape = new THREE.Shape(), N = 120;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = 10.6 + 0.9 * Math.sin(3 * a + 0.5) + 0.5 * Math.sin(5 * a + 1.3) + 0.25 * Math.sin(9 * a); i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const slab = (s, depth, bevel) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 1.4, bevelSegments: 4, curveSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(0, -(depth + bevel), 0); return g; };
  const land = mesh(slab(shape, 1.6, 0.35), [M(P.grass), M(P.land)], 0, 0, 0, world);
  const beach = mesh(slab(shape, 1.2, 0.5), M(P.sand), 0, -0.22, 0, world); beach.scale.set(1.07, 1, 1.07);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(140, 64), M(P.sea, { roughness: 0.32, metalness: 0.15 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.95; sea.receiveShadow = true; world.add(sea);
  // 淺灘的一圈亮色
  const shoal = new THREE.Mesh(new THREE.CircleGeometry(14.5, 64), M(P.sea, { roughness: 0.5, transparent: true, opacity: 0.55, color: new THREE.Color(P.sea).lerp(new THREE.Color(P.sand), 0.45) })); shoal.rotation.x = -Math.PI / 2; shoal.position.y = -0.93; world.add(shoal);

  // 中央廣場與通往各區的步道
  mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 48), mats.pave, 0, 0.04, 0, world);
  const hq = new THREE.Group(); world.add(hq);
  mesh(new THREE.BoxGeometry(0.7, 2.6, 0.7), mats.build, 0, 1.3, 0, hq); mesh(new THREE.BoxGeometry(0.72, 0.12, 0.72), GLOW(1), 0, 2.2, 0, hq);
  for (const [x, z] of Object.values(SPOTS)) { const d = Math.hypot(x, z), a = Math.atan2(x, z); const p = mesh(new THREE.BoxGeometry(0.55, 0.05, d - 3.6), mats.pave, Math.sin(a) * (1.8 + (d - 3.6) / 2), 0.025, Math.cos(a) * (1.8 + (d - 3.6) / 2), world); p.rotation.y = a; }

  // ---------- 建築 ----------
  const B = {};
  B.gvs = (g) => { // 全球影像服務：兩片深色牆中間一座發光的格柵量體（跟 GVS 網站的入口建築同一個意象）
    mesh(new THREE.BoxGeometry(3.4, 0.12, 3.0), mats.pave, 0, 0.06, 0, g);
    mesh(new THREE.BoxGeometry(0.55, 2.3, 2.6), mats.brick, -1.55, 1.15, -0.1, g); mesh(new THREE.BoxGeometry(0.55, 2.3, 2.6), mats.brick, 1.55, 1.15, -0.1, g);
    mesh(new THREE.BoxGeometry(2.5, 1.15, 1.7), GLOW(0.9, { color: 0xf4f1ea }), 0, 1.6, -0.1, g);
    for (let i = 0; i < 18; i++) mesh(new THREE.BoxGeometry(0.035, 1.15, 0.05), mats.build, -1.2 + i * 0.141, 1.6, 0.76, g);
    mesh(new THREE.BoxGeometry(2.1, 0.95, 1.3), mats.dark, 0, 0.55, -0.2, g); mesh(new THREE.BoxGeometry(1.2, 0.6, 0.02), GLOW(1.3), 0, 0.45, 0.46, g);
    for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(1.8 - i * 0.12, 0.03, 0.05), GLOW(1.6), 0, 0.13, 0.75 + i * 0.22, g);
    return 2.6;
  };
  B.music = (g) => { // 音樂製作：圓形錄音棟，屋頂是一圈圈聲波
    mesh(new THREE.CylinderGeometry(1.35, 1.45, 1.1, 64), mats.build, 0, 0.55, 0, g);
    mesh(new THREE.CylinderGeometry(1.37, 1.37, 0.16, 64), GLOW(1), 0, 0.72, 0, g);
    for (const r of [0.35, 0.62, 0.89, 1.16]) { const t = mesh(new THREE.TorusGeometry(r, 0.045, 10, 72), mats.metal, 0, 1.14, 0, g); t.rotation.x = Math.PI / 2; t.userData.wave = r; }
    mesh(new THREE.SphereGeometry(0.16, 24, 16), mats.metal, 0, 1.2, 0, g);
    mesh(new THREE.BoxGeometry(1.3, 0.62, 0.95), mats.build, 1.35, 0.31, 0.75, g); mesh(new THREE.BoxGeometry(0.9, 0.28, 0.02), GLOW(1.2), 1.35, 0.36, 1.23, g);
    return 1.8;
  };
  B.growth = (g) => { // 行銷成長：一排越來越高的大樓
    const H = [0.7, 1.1, 1.55, 2.05, 2.65, 3.35], wt = windowTex(4, 14, 0.55, 7);
    H.forEach((h, i) => { const m = M(P.build, { emissive: P.glow, emissiveMap: wt, emissiveIntensity: P.glowI * 0.9 }); const x = -1.55 + i * 0.62, z = 0.95 - i * 0.38;
      const b = mesh(new THREE.BoxGeometry(0.56, h, 0.56), m, x, h / 2, z, g); b.material.emissiveMap = wt; mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), GLOW(1.4), x, h + 0.03, z, g); });
    return 3.8;
  };
  B.labs = (g) => { // AI 實驗室：網格圓頂，裡面一顆玻璃核心
    mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.16, 64), mats.pave, 0, 0.08, 0, g);
    const ico = new THREE.IcosahedronGeometry(1.55, 1), e = new THREE.EdgesGeometry(ico), pos = e.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < pos.count; i += 2) { a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); if (a.y < -0.05 || b.y < -0.05) continue;
      const c = mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b), 6), mats.metal, 0, 0, 0, g); c.position.copy(a).add(b).multiplyScalar(0.5); c.position.y += 0.16; c.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); }
    const core = mesh(new THREE.SphereGeometry(0.75, 48, 32), M(P.glass, { emissive: P.glow, emissiveIntensity: P.glowI * 0.7, roughness: 0.1, metalness: 0.4 }), 0, 0.95, 0, g); core.userData.core = 1;
    return 2.0;
  };
  B.digital = (g) => { // 數位開發：辦公棟加上浮在空中的螢幕
    const wt = windowTex(10, 6, 0.7, 3), m = M(P.build, { emissive: P.glow, emissiveMap: wt, emissiveIntensity: P.glowI });
    mesh(new THREE.BoxGeometry(2.0, 1.25, 1.4), m, 0, 0.625, -0.2, g); mesh(new THREE.BoxGeometry(2.1, 0.08, 1.5), mats.dark, 0, 1.29, -0.2, g);
    const bt = barsTex();
    [[-0.5, 1.95, 0.5, -0.18], [0.35, 2.45, 0.2, 0.12], [-0.1, 2.95, -0.1, -0.05]].forEach(([x, y, z, r], i) => {
      const s = new THREE.Group(); s.position.set(x, y, z); s.rotation.set(-0.1, r, 0); s.userData.bob = i; g.add(s);
      mesh(new THREE.BoxGeometry(1.2, 0.72, 0.05), mats.dark, 0, 0, 0, s); mesh(new THREE.PlaneGeometry(1.1, 0.62), M(0xffffff, { emissive: P.glow, emissiveMap: bt, emissiveIntensity: Math.max(P.glowI, 0.8), map: bt }), 0, 0, 0.03, s);
    });
    return 3.5;
  };
  B.brands = (g) => { // 自有品牌：市集商店 + 碼頭與貨船（跨國電商）
    const house = (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(0, h + w * 0.38); s.lineTo(-w / 2, h); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); return geo; };
    mesh(house(1.3, 0.7, 1.7), mats.build, 0.4, 0, 0.6, g).rotation.y = Math.PI / 2; mesh(house(1.0, 0.55, 1.2), mats.build, 0.7, 0, -1.0, g).rotation.y = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.02, 0.32, 1.0), GLOW(1.3), -0.26, 0.35, 0.6, g);
    const aw = mesh(new THREE.BoxGeometry(0.5, 0.04, 1.3), M(P.accent), -0.48, 0.66, 0.6, g); aw.rotation.z = 0.35;
    // 碼頭與船
    mesh(new THREE.BoxGeometry(4.6, 0.1, 0.55), mats.pave, -3.2, -0.55, 0.2, g);
    for (let i = 0; i < 5; i++) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), mats.dark, -1.4 - i * 0.9, -0.85, 0.42, g);
    const ship = new THREE.Group(); ship.position.set(-4.4, -0.88, 1.35); ship.userData.ship = 1; g.add(ship);
    mesh(new THREE.BoxGeometry(2.7, 0.34, 0.85), mats.dark, 0, 0.17, 0, ship); mesh(new THREE.BoxGeometry(0.45, 0.55, 0.7), mats.build, 1.05, 0.6, 0, ship);
    const cc = [0xb86f52, 0x7f9a8a, 0xd8c3a0, 0x6f86a0, 0xc99a5b]; for (let i = 0; i < 6; i++) mesh(new THREE.BoxGeometry(0.38, 0.22, 0.3), M(cc[i % 5]), -0.95 + (i % 3) * 0.42, 0.45 + (i > 2 ? 0.22 : 0), i > 2 ? 0.16 : -0.16, ship);
    return 1.8;
  };

  const zones = {}, hits = [];
  const ringMat = () => new THREE.MeshBasicMaterial({ color: P.accent, transparent: true, opacity: 0, depthWrite: false });
  for (const it of items) {
    const [x, z] = SPOTS[it.id], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z) + Math.PI; world.add(g);
    mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.05, 64), mats.pave, 0, 0.025, 0, g).castShadow = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.42, 2.62, 72), ringMat()); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; g.add(ring);
    const body = new THREE.Group(); g.add(body); const top = B[it.id](body);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, top + 0.6, 24), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = (top + 0.6) / 2; hit.userData.id = it.id; g.add(hit); hits.push(hit);
    zones[it.id] = { g, body, ring, top, lift: 0, anchor: new THREE.Vector3(x, top + 0.75, z) };
  }

  // ---------- 樹 ----------
  const segDist = (px, pz, x, z) => { const t = Math.max(0, Math.min(1, (px * x + pz * z) / (x * x + z * z))); return Math.hypot(px - x * t, pz - z * t); };
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const spots = [];
  for (let k = 0; k < 900 && spots.length < 95; k++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 9.4, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.hypot(x, z) < 2.3) continue; if (Object.values(SPOTS).some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 2.8 || segDist(x, z, sx, sz) < 0.7)) continue; spots.push([x, z, 0.6 + rnd() * 0.7, rnd() < 0.55]); }
  const cones = spots.filter((p) => p[3]), balls = spots.filter((p) => !p[3]), dm = new THREE.Object3D();
  const inst = (geo, mat, list, y) => { const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = im.receiveShadow = true; list.forEach(([x, z, k], i) => { dm.position.set(x, y * k, z); dm.scale.setScalar(k); dm.rotation.y = x * 3; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }); world.add(im); };
  inst(new THREE.ConeGeometry(0.34, 1.0, 7), M(P.tree[0]), cones, 0.5); inst(new THREE.IcosahedronGeometry(0.36, 1), M(P.tree[1]), balls, 0.42);

  // ---------- 雲（白天才有） ----------
  const clouds = [];
  if (P.cloud) { const cm = M(0xffffff, { roughness: 1, transparent: true, opacity: 0.92 });
    [[17, 8, -7], [20, 7, 8], [5, 9.5, -19]].forEach(([x, y, z], i) => { const c = new THREE.Group(); [[0, 0, 0, 1.3], [1.2, -0.2, 0.2, 0.95], [-1.1, -0.25, 0, 0.9], [0.4, 0.45, -0.2, 0.85]].forEach(([a, b, d, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), cm); m.position.set(a, b, d); c.add(m); }); c.position.set(x, y, z); c.userData.x = x; c.userData.i = i; scene.add(c); clouds.push(c); }); }

  // ---------- 鏡頭與互動 ----------
  let W = 1, H = 1, hover = null, forced = null, flying = null;
  const view = { az: 0.18, el: 0.74, dist: 50, tx: 0, ty: 0, tz: 0 };
  const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; const off = W > 900 ? -W * offset : 0; cam.setViewOffset(W, H, off, W > 900 ? H * 0.045 : -H * 0.03, W, H); view.dist = W / H < 1 ? 92 : 61; };
  addEventListener('resize', resize); resize();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let px = 0, py = 0;
  const pick = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(hits, false)[0]; return h ? h.object.userData.id : null; };
  const setHover = (id) => { if (id === hover) return; hover = id; canvas.style.cursor = id ? 'pointer' : ''; onHover(id); };
  canvas.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; if (e.pointerType === 'mouse') setHover(pick(e)); });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('click', (e) => { const id = pick(e); if (!id) return; if (e.pointerType !== 'mouse' && hover !== id) { setHover(id); return; } onPick(id); });

  const flyTo = (id, done) => { const z = zones[id]; flying = { t: 0, from: { ...view }, to: { az: Math.atan2(z.g.position.x, z.g.position.z) * 0.6, el: 0.55, dist: 15, tx: z.g.position.x, ty: 0.8, tz: z.g.position.z }, done }; };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const proj = new THREE.Vector3();
  const labels = () => Object.fromEntries(Object.entries(zones).map(([id, z]) => { proj.copy(z.anchor); proj.y += z.lift; proj.project(cam); return [id, [(proj.x * 0.5 + 0.5) * W, (-proj.y * 0.5 + 0.5) * H]]; }));

  let t0 = performance.now(), last = t0, time = fixedT ?? 0, running = true;
  const frame = (now) => {
    const dt = fixedT != null ? 1 / 60 : Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    const k = 1 - Math.exp(-dt * 7);
    let az = view.az + 0.2 * Math.sin(time * 0.07) + px * 0.12, el = view.el - py * 0.05, dist = view.dist, tx = view.tx, ty = view.ty, tz = view.tz;
    if (flying) { flying.t = Math.min(flying.t + dt / 1.15, 1); const e = ease(flying.t), f = flying.from, to = flying.to; az = f.az + (to.az - f.az) * e; el = f.el + (to.el - f.el) * e; dist = f.dist + (to.dist - f.dist) * e; tx = f.tx + (to.tx - f.tx) * e; ty = f.ty + (to.ty - f.ty) * e; tz = f.tz + (to.tz - f.tz) * e; if (flying.t >= 1 && flying.done) { const d = flying.done; flying.done = null; d(); } }
    cam.position.set(tx + Math.sin(az) * Math.cos(el) * dist, ty + Math.sin(el) * dist, tz + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(tx, ty, tz);
    const on = forced || hover;
    for (const [id, z] of Object.entries(zones)) { const want = id === on ? 1 : 0; z.lift += ((want ? 0.35 : 0) - z.lift) * (fixedT != null ? 1 : k); z.body.position.y = z.lift; z.ring.material.opacity += (want * 0.9 - z.ring.material.opacity) * (fixedT != null ? 1 : k); }
    zones.digital && zones.digital.body.traverse((o) => { if (o.userData.bob != null) o.position.y = [1.95, 2.45, 2.95][o.userData.bob] + Math.sin(time * 1.2 + o.userData.bob * 1.7) * 0.07; });
    zones.music && zones.music.body.traverse((o) => { if (o.userData.wave) o.scale.setScalar(1 + 0.05 * Math.sin(time * 3 - o.userData.wave * 4)); });
    zones.brands && zones.brands.body.traverse((o) => { if (o.userData.ship) { o.rotation.z = Math.sin(time * 0.9) * 0.025; o.position.y = -0.88 + Math.sin(time * 1.1) * 0.03; } });
    clouds.forEach((c) => { c.position.x = c.userData.x + Math.sin(time * 0.05 + c.userData.i) * 2; });
    renderer.render(scene, cam);
    api.onFrame && api.onFrame(labels());
    if (running && fixedT == null) requestAnimationFrame(frame);
  };
  const api = { hover: (id) => { forced = id; onHover(id); }, flyTo, onFrame: null, frame: () => frame(performance.now()), stop: () => { running = false; } };
  if (fixedT != null) requestAnimationFrame(() => { frame(performance.now()); api.onFrame && api.onFrame(labels()); }); else requestAnimationFrame(frame);
  return api;
}
