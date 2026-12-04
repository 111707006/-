// FG MUSIC 的錄音室：外面是控制室（控台、監聽喇叭、黑膠唱機），從門繞進去是錄音間（麥克風）。
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const VIEWS = {
  console: { pos: [0.6, 2.2, 5.7], tgt: [-0.4, 1.05, 0] },
  booth: { pos: [1.55, 1.5, -0.75], tgt: [-0.1, 1.3, -2.75] },
  vinyl: { pos: [-1.9, 1.62, 3.2], tgt: [-3.3, 0.96, 3.55] },
};
const DOOR = [new THREE.Vector3(2.55, 1.6, 1.3), new THREE.Vector3(2.55, 1.6, -0.6)];

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function startStudio({ canvas, lite = false, fixedT = null, onView = () => {}, onHover = () => {}, onPick = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: fixedT != null });
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0c0b); scene.fog = new THREE.Fog(0x0d0c0b, 9, 22);
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
  const cam = new THREE.PerspectiveCamera(42, 1, 0.05, 60);
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
  if (!lite) composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.7)); composer.addPass(new OutputPass());

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
  const GLOW = (c, k = 2) => M(c, { emissive: c, emissiveIntensity: k });
  const box = (w, h, d, m, x, y, z, p = scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const cyl = (rt, rb, h, m, x, y, z, p = scene, seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

  // ---------- 材質 ----------
  const wood = canvasTex(1024, 1024, (g, w, h) => { for (let i = 0; i < 16; i++) { const v = 70 + ((i * 37) % 23); g.fillStyle = `rgb(${v + 40},${v + 14},${v - 12})`; g.fillRect(0, (i * h) / 16, w, h / 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, (i * h) / 16, w, 2); for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, (i * h) / 16 + Math.random() * (h / 16), 60 + Math.random() * 200, 1); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(((i * 211) % w), (i * h) / 16, 2, h / 16); } });
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2, 3);
  const mats = {
    floor: M(0xffffff, { map: wood, roughness: 0.45 }), wall: M(0x2a2826, { roughness: 0.95 }), fabric: M(0x3a3633, { roughness: 1 }), accent: M(0x8a4f45, { roughness: 1 }),
    desk: M(0x1c1b1a, { roughness: 0.35, metalness: 0.2 }), wood: M(0x5a3b28, { roughness: 0.45 }), metal: M(0xc9b48f, { metalness: 1, roughness: 0.25 }), steel: M(0x9a9da2, { metalness: 1, roughness: 0.3 }),
    black: M(0x0c0c0d, { roughness: 0.4 }), leather: M(0x2b211c, { roughness: 0.6 }), rug: M(0x5b3f36, { roughness: 1 }),
  };

  // ---------- 房間 ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 12.4), mats.floor); floor.rotation.x = -Math.PI / 2; floor.position.z = 0; floor.receiveShadow = true; scene.add(floor);
  box(0.2, 3.2, 12.4, mats.wall, -4.1, 1.6, 0); box(0.2, 3.2, 12.4, mats.wall, 4.1, 1.6, 0); box(8.4, 3.2, 0.2, mats.wall, 0, 1.6, 6.2); box(8.4, 3.2, 0.2, mats.wall, 0, 1.6, -6.2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 12.4), M(0x161514, { roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; scene.add(ceil);
  // 隔間牆：下牆、玻璃窗、門口
  box(5.8, 1.0, 0.3, mats.wall, -1.1, 0.5, 0); box(5.8, 0.7, 0.3, mats.wall, -1.1, 2.85, 0); box(0.3, 1.5, 0.3, mats.wall, -3.85, 1.75, 0); box(0.25, 1.5, 0.3, mats.wall, 1.72, 1.75, 0);
  box(0.75, 3.2, 0.3, mats.wall, 3.72, 1.6, 0); box(1.5, 0.9, 0.3, mats.wall, 2.6, 2.75, 0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.5), new THREE.MeshPhysicalMaterial({ color: 0x9fb2c2, transparent: true, opacity: 0.1, roughness: 0.02, metalness: 0, envMapIntensity: 2.5, depthWrite: false })); glass.position.set(-1.1, 1.75, 0); scene.add(glass);
  box(5.6, 0.05, 0.36, mats.desk, -1.1, 1.0, 0); // 窗台
  box(0.06, 2.3, 0.06, mats.desk, 1.86, 1.15, 0.16); box(0.06, 2.3, 0.06, mats.desk, 3.33, 1.15, 0.16); box(1.53, 0.06, 0.06, mats.desk, 2.6, 2.3, 0.16);
  const door = box(1.4, 2.25, 0.06, M(0x3b2a20, { roughness: 0.5 }), 3.25, 1.125, 0.75); door.rotation.y = Math.PI / 2 - 0.15; door.position.set(1.92, 1.125, 0.72);
  // 吸音板（兩間的側牆）
  const panel = (x, y, z, ry, c) => { const p = box(0.06, 0.9, 0.6, c, x, y, z); p.rotation.y = ry; return p; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { panel(-3.97, 1.2 + j * 1.0, 1.2 + i * 1.2, 0, (i + j) % 3 === 0 ? mats.accent : mats.fabric); panel(3.97, 1.2 + j * 1.0, 1.2 + i * 1.2, 0, (i + j) % 3 === 1 ? mats.accent : mats.fabric); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { panel(-3.97, 1.2 + j * 1.0, -1.2 - i * 1.2, 0, mats.fabric); panel(3.97, 1.2 + j * 1.0, -1.2 - i * 1.2, 0, (i + j) % 2 ? mats.accent : mats.fabric); }
  // 錄音間後牆的擴散板（高低不一的木塊）
  { const n = 14, geo = new THREE.BoxGeometry(0.16, 0.16, 1), im = new THREE.InstancedMesh(geo, mats.wood, n * n), d = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const dep = 0.05 + (((i * 7 + j * 13) % 9) / 9) * 0.25; d.position.set(-1.1 + i * 0.17, 0.7 + j * 0.17, -6.1 + dep / 2); d.scale.set(1, 1, dep); d.updateMatrix(); im.setMatrixAt(k++, d.matrix); } im.castShadow = im.receiveShadow = true; scene.add(im); }
  // 天花板燈條
  for (const z of [1.5, 3.5, 5.2]) box(3.2, 0.03, 0.05, GLOW(0xffd9b0, 1.6), 0, 3.17, z);
  for (const z of [-2, -4.3]) box(2.6, 0.03, 0.05, GLOW(0xffc58f, 1.4), 0, 3.17, z);

  // ---------- 控制室：控台 ----------
  const consoleG = new THREE.Group(); consoleG.position.set(0, 0, 2.15); scene.add(consoleG);
  box(4.4, 0.8, 1.15, mats.desk, 0, 0.4, 0, consoleG);
  const top = box(4.4, 0.08, 1.2, mats.desk, 0, 0.86, -0.02, consoleG); top.rotation.x = 0.16;
  box(4.4, 0.25, 0.12, mats.wood, 0, 0.86, 0.6, consoleG); // 扶手
  { const ch = 32, fader = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.03, 0.06), mats.steel, ch), knob = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.02, 0.03, 14), mats.black, ch * 4), led = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.012, 0.12), GLOW(0x7be08a, 2.5), ch), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.032, 8), GLOW(0xffb35c, 1.2), ch * 4), d = new THREE.Object3D();
    for (let i = 0; i < ch; i++) { const x = -1.95 + i * 0.126, tilt = 0.16;
      const at = (zz, yy) => { d.position.set(x, 0.9 + yy - zz * Math.tan(tilt), zz); d.rotation.set(tilt, 0, 0); };
      at(0.25 - ((i * 5) % 7) * 0.025, 0.01); d.scale.set(1, 1, 1); d.updateMatrix(); fader.setMatrixAt(i, d.matrix);
      at(0.38, 0.0); d.updateMatrix(); led.setMatrixAt(i, d.matrix);
      for (let k = 0; k < 4; k++) { at(-0.08 - k * 0.11, 0.015); d.updateMatrix(); knob.setMatrixAt(i * 4 + k, d.matrix); at(-0.08 - k * 0.11, 0.03); d.updateMatrix(); cap.setMatrixAt(i * 4 + k, d.matrix); } }
    [fader, knob, led, cap].forEach((m) => { m.castShadow = true; consoleG.add(m); }); consoleG.userData.led = led; }
  // 電腦螢幕（音軌畫面）
  const daw = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#111215'; g.fillRect(0, 0, w, h); const cs = ['#c97b6b', '#d6b26a', '#6fa58a', '#7b8fc2', '#b98ab0', '#6f9fb8'];
    for (let r = 0; r < 9; r++) { g.fillStyle = '#1b1c21'; g.fillRect(0, 40 + r * 50, w, 46); g.fillStyle = '#2a2b31'; g.fillRect(0, 40 + r * 50, 140, 46);
      let x = 150 + ((r * 53) % 120); while (x < w - 40) { const len = 80 + ((x * r) % 260); g.fillStyle = cs[r % 6]; g.globalAlpha = 0.85; g.fillRect(x, 44 + r * 50, Math.min(len, w - x), 38); g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.55)'; g.beginPath();
        for (let k = 0; k < Math.min(len, w - x); k += 3) { const a = Math.sin(k * 0.21 + r) * Math.sin(k * 0.031) * 14; g.moveTo(x + k, 63 + r * 50 - a); g.lineTo(x + k, 63 + r * 50 + a); } g.stroke(); x += len + 30; } }
    g.fillStyle = '#e8e4dc'; g.fillRect(560, 36, 2, h); g.fillStyle = '#26272c'; g.fillRect(0, 0, w, 36); });
  const screen = new THREE.Group(); screen.position.set(1.0, 1.22, 2.5); screen.rotation.set(-0.08, -0.12, 0); screen.scale.setScalar(0.62); scene.add(screen);
  box(1.5, 0.82, 0.05, mats.black, 0, 0, 0, screen); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.76), M(0xffffff, { map: daw, emissive: 0xffffff, emissiveMap: daw, emissiveIntensity: 0.9 })); sc.position.z = 0.03; screen.add(sc);
  box(0.06, 0.6, 0.06, mats.black, 0, -0.6, -0.05, screen);
  // 監聽喇叭
  const speaker = (x) => { const g = new THREE.Group(); g.position.set(x, 0, 2.35); g.rotation.y = -x * 0.22; scene.add(g); cyl(0.04, 0.12, 1.15, mats.black, 0, 0.575, 0, g, 16);
    box(0.36, 0.56, 0.36, mats.black, 0, 1.43, 0, g); const w1 = cyl(0.12, 0.12, 0.02, M(0x1c1c1e, { roughness: 0.3, metalness: 0.4 }), 0, 1.35, 0.185, g); w1.rotation.x = Math.PI / 2; const t1 = cyl(0.045, 0.045, 0.02, mats.metal, 0, 1.58, 0.185, g); t1.rotation.x = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.008, 8, 40), mats.metal); ring.position.set(0, 1.35, 0.195); g.add(ring); return g; };
  speaker(-1.75); speaker(1.75);
  // 椅子與沙發
  { const ch = new THREE.Group(); ch.position.set(0.3, 0, 3.35); ch.rotation.y = 0.25; scene.add(ch); cyl(0.03, 0.03, 0.42, mats.steel, 0, 0.21, 0, ch, 10); cyl(0.28, 0.28, 0.08, mats.leather, 0, 0.48, 0, ch); box(0.52, 0.55, 0.08, mats.leather, 0, 0.8, 0.27, ch); for (let k = 0; k < 5; k++) { const l = box(0.32, 0.03, 0.04, mats.steel, Math.cos(k * 1.256) * 0.16, 0.03, Math.sin(k * 1.256) * 0.16, ch); l.rotation.y = -k * 1.256; } }
  { const so = new THREE.Group(); so.position.set(0.6, 0, 5.6); scene.add(so); box(2.4, 0.42, 0.85, mats.leather, 0, 0.21, 0, so); box(2.4, 0.5, 0.2, mats.leather, 0, 0.62, 0.33, so); box(0.2, 0.3, 0.85, mats.leather, -1.2, 0.5, 0, so); box(0.2, 0.3, 0.85, mats.leather, 1.2, 0.5, 0, so); }
  // 牆上的金唱片
  for (let i = 0; i < 3; i++) { const fr = box(0.5, 0.62, 0.04, mats.black, -1.2 + i * 0.8, 1.9, 6.08); const d = cyl(0.17, 0.17, 0.01, mats.metal, -1.2 + i * 0.8, 1.93, 6.05); d.rotation.x = Math.PI / 2; }

  // ---------- 黑膠唱機 ----------
  const vinylG = new THREE.Group(); vinylG.position.set(-3.35, 0, 3.85); vinylG.rotation.y = Math.PI / 2; scene.add(vinylG);
  box(1.5, 0.78, 0.5, mats.wood, 0, 0.39, 0, vinylG); for (let i = 0; i < 3; i++) box(0.46, 0.66, 0.02, M(0x3a2618), -0.5 + i * 0.5, 0.39, 0.255, vinylG);
  const tt = new THREE.Group(); tt.position.set(-0.2, 0.78, 0); vinylG.add(tt);
  box(0.5, 0.09, 0.38, M(0x1a1716, { roughness: 0.25, metalness: 0.3 }), 0, 0.045, 0, tt);
  cyl(0.165, 0.165, 0.025, mats.steel, -0.05, 0.1, 0, tt, 64);
  const recMat = M(0x0a0a0a, { roughness: 0.25, metalness: 0.2 }); const record = new THREE.Group(); record.position.set(-0.05, 0.117, 0); tt.add(record);
  cyl(0.15, 0.15, 0.006, recMat, 0, 0, 0, record, 64);
  for (const r of [0.08, 0.1, 0.12, 0.14]) { const gr = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0015, 4, 96), M(0x222222, { roughness: 0.2 })); gr.rotation.x = Math.PI / 2; gr.position.y = 0.0035; record.add(gr); }
  const labelMat = M(0xc9b48f, { roughness: 0.6 }); cyl(0.05, 0.05, 0.008, labelMat, 0, 0.001, 0, record, 40);
  box(0.015, 0.003, 0.05, M(0xffffff), 0.025, 0.006, 0, record); // 讓轉動看得出來
  const arm = new THREE.Group(); arm.position.set(0.17, 0.12, -0.12); tt.add(arm); cyl(0.022, 0.022, 0.04, mats.steel, 0, 0, 0, arm, 16);
  const armBar = box(0.008, 0.008, 0.25, mats.steel, 0, 0.03, 0.11, arm); box(0.03, 0.012, 0.04, mats.black, 0, 0.027, 0.24, arm);
  box(0.4, 0.42, 0.34, mats.wood, 0.5, 0.99, 0, vinylG); // 唱片箱
  const sleeves = []; [0xc97b6b, 0xd6c3a0, 0x2f3a4a, 0xe8e2d6, 0x6f8a70, 0x8a4f45].forEach((c, i) => { const s = box(0.33, 0.33, 0.012, M(c, { roughness: 0.8 }), 0.5, 1.2, -0.13 + i * 0.05, vinylG); s.rotation.x = -0.15 + i * 0.02; sleeves.push(s); });
  const lamp = new THREE.PointLight(0xffc890, 2.2, 3.5); lamp.position.set(-3.1, 1.8, 3.85); scene.add(lamp);

  // ---------- 錄音間 ----------
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), mats.rug); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.1, 0.005, -2.9); rug.receiveShadow = true; scene.add(rug);
  const micG = new THREE.Group(); micG.position.set(-0.1, 0, -2.9); scene.add(micG);
  for (let k = 0; k < 3; k++) { const l = box(0.42, 0.02, 0.025, mats.black, Math.cos(k * 2.09) * 0.2, 0.02, Math.sin(k * 2.09) * 0.2, micG); l.rotation.y = -k * 2.09; }
  cyl(0.012, 0.014, 1.45, mats.black, 0, 0.73, 0, micG, 12);
  const boom = box(0.012, 0.012, 0.75, mats.black, 0, 1.45, 0.2, micG); boom.rotation.x = 0.2;
  const mic = new THREE.Group(); mic.position.set(0, 1.47, 0.55); micG.add(mic);
  const mb = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.13, 8, 24), mats.metal); mb.castShadow = true; mic.add(mb);
  const grill = new THREE.Mesh(new THREE.SphereGeometry(0.047, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), M(0x9a9590, { metalness: 1, roughness: 0.45, wireframe: false })); grill.position.y = 0.065; mic.add(grill);
  const shock = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 8, 40), mats.black); shock.rotation.x = Math.PI / 2; mic.add(shock);
  const pop = new THREE.Group(); pop.position.set(0, 0.05, 0.2); mic.add(pop); const pr = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.005, 8, 48), mats.black); pop.add(pr);
  const pf = new THREE.Mesh(new THREE.CircleGeometry(0.088, 40), new THREE.MeshStandardMaterial({ color: 0x111111, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); pop.add(pf);
  // 耳機、譜架、凳子、吉他音箱、立燈
  { const hp = new THREE.Group(); hp.position.set(-0.75, 1.02, -2.55); scene.add(hp); const band = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 32, Math.PI), mats.black); hp.add(band); cyl(0.045, 0.045, 0.04, mats.black, -0.09, 0, 0, hp, 20).rotation.z = Math.PI / 2; cyl(0.045, 0.045, 0.04, mats.black, 0.09, 0, 0, hp, 20).rotation.z = Math.PI / 2; }
  cyl(0.15, 0.15, 0.04, mats.wood, -0.75, 0.7, -2.55, scene, 24); cyl(0.02, 0.02, 0.7, mats.steel, -0.75, 0.35, -2.55, scene, 10);
  { const ms = new THREE.Group(); ms.position.set(0.55, 0, -2.4); ms.rotation.y = -0.6; scene.add(ms); cyl(0.01, 0.012, 1.15, mats.black, 0, 0.58, 0, ms, 8); const desk = box(0.45, 0.32, 0.01, mats.black, 0, 1.2, 0.03, ms); desk.rotation.x = -0.35; const sheet = box(0.34, 0.25, 0.004, M(0xf1ece2), 0, 1.21, 0.045, ms); sheet.rotation.x = -0.35; }
  box(0.6, 0.48, 0.3, M(0x1d1b1a, { roughness: 0.8 }), 1.9, 0.24, -4.6); box(0.52, 0.34, 0.01, M(0x5a4636, { roughness: 1 }), 1.9, 0.22, -4.44); box(0.56, 0.06, 0.02, mats.metal, 1.9, 0.44, -4.44);
  { const fl = new THREE.Group(); fl.position.set(-2.6, 0, -4.4); scene.add(fl); cyl(0.14, 0.14, 0.03, mats.black, 0, 0.015, 0, fl, 24); cyl(0.012, 0.012, 1.6, mats.metal, 0, 0.8, 0, fl, 8); cyl(0.12, 0.2, 0.26, M(0xe8dcc8, { emissive: 0xffc58f, emissiveIntensity: 1.2, side: THREE.DoubleSide }), 0, 1.68, 0, fl, 24); }
  // 吉他（簡化的琴身＋琴頸）
  { const gt = new THREE.Group(); gt.position.set(-2.95, 0, -3.3); gt.rotation.set(0, 0.6, 0.12); scene.add(gt); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 32), M(0x8a5a35, { roughness: 0.35 })); body.rotation.x = Math.PI / 2; body.position.y = 0.42; body.scale.set(1, 1, 1); gt.add(body);
    const b2 = body.clone(); b2.scale.set(0.78, 1, 0.78); b2.position.y = 0.68; gt.add(b2); box(0.05, 0.62, 0.025, mats.wood, 0, 1.05, 0.02, gt); box(0.07, 0.14, 0.03, mats.black, 0, 1.42, 0.02, gt); cyl(0.05, 0.05, 0.095, mats.black, 0, 0.5, 0.0, gt, 20).rotation.x = Math.PI / 2; }

  // ---------- 燈光 ----------
  scene.add(new THREE.HemisphereLight(0x9aa6b8, 0x2a1c12, 0.35));
  const ctrl = new THREE.PointLight(0xffd2a0, 9, 9, 1.6); ctrl.position.set(0, 2.9, 3.2); scene.add(ctrl);
  const back = new THREE.PointLight(0xffb27a, 4, 6, 1.6); back.position.set(2.8, 2.4, 5.2); scene.add(back);
  const spot = new THREE.SpotLight(0xffe2c2, 28, 9, 0.42, 0.6, 1.5); spot.position.set(0.4, 3.05, -1.4); spot.target.position.set(-0.1, 1.2, -2.6); spot.castShadow = !lite; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0005; scene.add(spot, spot.target);
  const booth = new THREE.PointLight(0xff9f66, 4, 7, 1.6); booth.position.set(-2.4, 2.2, -4.3); scene.add(booth);
  const sc2 = new THREE.PointLight(0x9fb4ff, 1.2, 2.5); sc2.position.set(0, 1.4, 2.2); scene.add(sc2);

  // ---------- 鏡頭 ----------
  const pos = new THREE.Vector3(...VIEWS.console.pos), tgt = new THREE.Vector3(...VIEWS.console.tgt);
  let view = 'console', move = null, W = 1, H = 1, px = 0, py = 0, hover = null;
  const resize = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W, H); cam.aspect = W / H; cam.fov = W / H < 1 ? 62 : 42; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const goTo = (name) => { if (!VIEWS[name] || (name === view && !move)) return; const to = VIEWS[name], p1 = new THREE.Vector3(...to.pos);
    const pts = [pos.clone()], fromBooth = pos.z < 0.1, toBooth = p1.z < 0.1;
    if (fromBooth !== toBooth) (toBooth ? DOOR : [...DOOR].reverse()).forEach((p) => pts.push(p.clone()));
    else if (pos.distanceTo(p1) > 0.3) pts.push(pos.clone().lerp(p1, 0.5).setY(Math.max(pos.y, p1.y) + 0.05));
    pts.push(p1); move = { t: 0, dur: fromBooth !== toBooth ? 2.4 : 1.4, curve: new THREE.CatmullRomCurve3(pts, false, 'centripetal'), t0: tgt.clone(), t1: new THREE.Vector3(...to.tgt), via: fromBooth !== toBooth };
    view = name; onView(name); };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // ---------- 互動 ----------
  const hits = [[consoleG, 'console'], [screen, 'console'], [micG, 'booth'], [vinylG, 'vinyl']];
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const h = ray.intersectObjects(hits.map((x) => x[0]), true)[0]; if (!h) return null; let o = h.object; while (o && !hits.find((x) => x[0] === o)) o = o.parent; return o ? hits.find((x) => x[0] === o)[1] : null; };
  canvas.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; if (e.pointerType === 'mouse') { const h = pick(e); if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : ''; onHover(h); } } });
  canvas.addEventListener('click', (e) => { const h = pick(e); if (h) onPick(h); });

  // ---------- 播放狀態：唱盤轉、唱臂放上去 ----------
  let playing = false, spin = 0, armK = 0;
  const setRecord = (color) => { if (color) labelMat.color.set(color); playing = !!color; };

  const anchors = { console: new THREE.Vector3(-0.6, 1.25, 2.3), booth: new THREE.Vector3(-0.1, 1.85, -2.35), vinyl: new THREE.Vector3(-3.35, 1.45, 3.85) };
  const proj = new THREE.Vector3();
  let time = fixedT ?? 0, last = performance.now(), running = true;
  const frame = (now) => {
    const dt = fixedT != null ? 1 / 60 : Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    if (move) { move.t = Math.min(move.t + dt / move.dur, 1); const e = ease(move.t); pos.copy(move.curve.getPoint(e)); tgt.lerpVectors(move.t0, move.t1, move.via ? ease(Math.min(1, Math.max(0, (move.t - 0.25) / 0.75))) : e); if (move.via && move.t < 0.5) { const dir = move.curve.getTangent(Math.min(e + 0.02, 1)); tgt.lerp(pos.clone().add(dir.multiplyScalar(2)).setY(1.4), 0.6 * (1 - move.t * 2)); } if (move.t >= 1) move = null; }
    cam.position.copy(pos); cam.lookAt(tgt); if (!move) { cam.rotateY(-px * 0.16); cam.rotateX(-py * 0.08); }
    spin += dt * (playing ? 3.49 : 0) * (lite ? 1 : 1); record.rotation.y = -spin; armK += ((playing ? 1 : 0) - armK) * (fixedT != null ? 1 : Math.min(1, dt * 3)); arm.rotation.y = -armK * 0.62;
    const led = consoleG.userData.led; if (led && !lite) led.material.emissiveIntensity = 1.6 + Math.sin(time * 9) * 0.5 + (playing ? 1 : 0);
    composer.render();
    if (api.onFrame) api.onFrame(Object.fromEntries(Object.entries(anchors).map(([k, v]) => { proj.copy(v).project(cam); return [k, [(proj.x * 0.5 + 0.5) * W, (-proj.y * 0.5 + 0.5) * H, proj.z < 1]]; })));
    if (running && fixedT == null) requestAnimationFrame(frame);
  };
  const api = { goTo, setRecord, onFrame: null, view: () => view, jump: (name) => { const v = VIEWS[name]; pos.set(...v.pos); tgt.set(...v.tgt); view = name; move = null; onView(name); }, frame: () => frame(performance.now()) };
  requestAnimationFrame(frame);
  return api;
}
