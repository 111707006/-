// FG 首頁的 3D 創意核心：拋光液態金屬環，往下捲時分化成各事業的金屬小核，飛到各自的事業視窗。
// 原始碼在這裡；網頁載入的是打包壓縮過的 ../core3d.min.js（npx esbuild src/core3d.js --bundle --minify --format=esm --outfile=core3d.min.js）。
import { WebGLRenderer, Scene, Color, PerspectiveCamera, Mesh, MeshPhysicalMaterial, MeshBasicMaterial, PlaneGeometry, TorusGeometry, IcosahedronGeometry,
  PMREMGenerator, ACESFilmicToneMapping, Vector3, DoubleSide } from 'three';

// 色調：「Spotlight」—— 黑底、核心後方一圈柔光，金屬明亮
export const LOOK = { envBg: 0x101114, gain: 1.9, exposure: 1.25, metal: 0xeef0f3, rough: 0.05 };

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
uniform float uTime; uniform float uAmp; uniform float uSeed; uniform float uDetail;
float fgD(vec3 p){ return uAmp * (snoise(p * .62 + vec3(uSeed, 0., uTime * .1)) + uDetail * snoise(p * 1.35 - vec3(0., uTime * .13, uSeed))); }
`;
// 液態金屬：頂點噪聲讓表面緩慢呼吸、變形；法線用鄰點重算，反射才自然
export function liquidMetal(amp = 0.1, seed = 0, detail = 0.22) {
    const m = new MeshPhysicalMaterial({ color: LOOK.metal, metalness: 1, roughness: LOOK.rough, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 1.25,
  });
  m.userData.u = { uTime: { value: 0 }, uAmp: { value: amp }, uSeed: { value: seed }, uDetail: { value: detail } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = NOISE + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec3 fgN = normalize(normal);
        vec3 fgT = normalize(cross(fgN, abs(fgN.y) < .99 ? vec3(0.,1.,0.) : vec3(1.,0.,0.)));
        vec3 fgB = cross(fgN, fgT); float fgE = .01;
        vec3 fgP0 = position + fgN * fgD(position);
        vec3 fgP1 = position + fgT * fgE; fgP1 += fgN * fgD(fgP1);
        vec3 fgP2 = position + fgB * fgE; fgP2 += fgN * fgD(fgP2);
        vec3 objectNormal = normalize(cross(fgP1 - fgP0, fgP2 - fgP0)); if (dot(objectNormal, fgN) < 0.) objectNormal = -objectNormal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = fgP0;');

  };
  return m;
}
// 反射環境：黑色攝影棚裡幾道長條柔光（電影感的高光，不用霓虹色）
export function studioEnv(renderer) {
  const s = new Scene(); s.background = new Color(LOOK.envBg); const G = LOOK.gain;
  const strip = (w, h, x, y, z, ry, rx, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(k * G, k * G, k * G * 1.03), side: DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  strip(16, 3, 0, 7, -1, 0, Math.PI / 2, 7); strip(2.2, 12, -8, 1, 1, Math.PI / 2, 0, 4); strip(1.2, 12, 8, 0, -2, -Math.PI / 2, 0, 9);
  strip(14, 1.2, 0, -1, -9, 0, 0, 3); strip(16, 9, 0, 1, 9, Math.PI, 0, 1.1); strip(3, 3, -5, 5, 6, Math.PI * .8, .4, 5);
  const ground = new Mesh(new PlaneGeometry(40, 40), new MeshBasicMaterial({ color: new Color(LOOK.envBg).multiplyScalar(1.3) })); ground.rotation.x = -Math.PI / 2; ground.position.y = -6; s.add(ground);
  const pm = new PMREMGenerator(renderer); const env = pm.fromScene(s, 0.02).texture; pm.dispose(); return env;
}

const clamp = (x) => Math.min(Math.max(x, 0), 1), ease = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;

// 啟動首頁的 3D。stage：捲動舞台；cards：事業視窗（順序與分化出來的小核一一對應）；flat：手機或簡化版（不做分化轉場）
export function startCore({ canvas, stage, head, cards, extra = [], flat = false, onFirstFrame }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, flat ? 1.75 : 2));
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = LOOK.exposure;
  const scene = new Scene(); scene.environment = studioEnv(renderer);
  const camera = new PerspectiveCamera(32, 1, 0.1, 100); camera.position.set(0, 0, 9);
  const coreMat = liquidMetal(0.1, 0);
  const core = new Mesh(new TorusGeometry(1.25, 0.5, flat ? 110 : 200, flat ? 200 : 360), coreMat); scene.add(core);
  // 分化出來的小核：像水銀水滴，用彈簧跟著目標走（有一點慣性與回彈），移動時沿著方向拉長
  const blobs = flat ? [] : cards.map((_, i) => { const m = new Mesh(new IcosahedronGeometry(1, 40), liquidMetal(0.2, i * 7.3, 0.04)); m.scale.setScalar(0); m.userData.v = new Vector3(); m.userData.p = new Vector3(); scene.add(m); return m; });
  const X = new Vector3(1, 0, 0), tmp = new Vector3();

  // 互動的「能量」：滑鼠移動、捲動越快，金屬表面被攪動得越厲害，停下來就慢慢平靜（像液體）
  let mx = 0, my = 0, tx = 0, ty = 0, energy = 0, lastY = scrollY;
  addEventListener('pointermove', (e) => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; energy = Math.min(energy + Math.hypot(nx - tx, ny - ty) * 2.2, 1); tx = nx; ty = ny; }, { passive: true });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const toWorld = (sx, sy) => { const v = new Vector3(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1, .5).unproject(camera); const d = v.sub(camera.position).normalize(); return camera.position.clone().add(d.multiplyScalar(-camera.position.z / d.z)); };

  const T0 = performance.now(); let first = true, fixedT = null, running = true, raf = 0, last = 0, sp = 0, sa = 0, flow = 0;
  function frame(now) {
    raf = 0;
    const time = fixedT ?? (now - T0) / 1000, dt = fixedT != null ? 1 / 60 : Math.min((now - (last || now)) / 1000, 1 / 20); last = now;
    mx += (tx - mx) * .05; my += (ty - my) * .05;
    energy = Math.min(energy + Math.abs(scrollY - lastY) / innerHeight * .9, 1); lastY = scrollY; energy *= Math.exp(-dt * 1.6);
    // 捲動進度加上一點慣性，動作才順，不會一格一格跟著滾輪跳
    const k = fixedT != null ? 1 : 1 - Math.exp(-dt * 5);
    sa += ((flat ? 0 : clamp(scrollY / innerHeight)) - sa) * k;
    sp += ((flat ? 0 : clamp((scrollY - stage.offsetTop) / (stage.offsetHeight - innerHeight))) - sp) * k;
    const a = ease(sa), p = sp;
    // 三段依序發生：分化（0–.3）→ 飛到各自的視窗（.18–.56）→ 水滴融進視窗、視窗從水滴的大小展開（.56–.86）
    const split = ease(clamp(p / .3)), travel = ease(clamp((p - .18) / .38)), reveal = ease(clamp((p - .56) / .3));
    camera.position.set(mx * .25, -my * .18, lerp(9, 11.5, split)); camera.lookAt(0, 0, 0);
    // 核心：表面持續流動（時間走快一點），被攪動時起伏變大，再慢慢收回
    flow += dt * (2.2 + energy * 6); coreMat.userData.u.uTime.value = fixedT != null ? time * 2.2 : flow;
    coreMat.userData.u.uAmp.value = .11 + .05 * Math.sin(time * .8) + .16 * energy + .08 * a + .1 * split;
    const homeX = flat ? 0 : 2.05, homeY = flat ? 1.3 : .2;
    const mfade = flat ? 1 - ease(clamp(scrollY / (innerHeight * .55))) : 1;
    core.position.set(lerp(homeX, 0, a), lerp(homeY, 0, a) + (flat ? scrollY / innerHeight * 3 : 0), 0);
    core.rotation.set(.55 + time * .05 + a * .8, time * .11 + mx * .3, .25 + my * .2);
    core.scale.setScalar((flat ? .42 : .9) * mfade * (1 - split * .999) * (1 + .03 * Math.sin(time * .7)));
    if (!flat) {
      const pxPerUnit = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z);
      cards.forEach((c, i) => {
        const r = c.getBoundingClientRect(), tgt = toWorld(r.left + r.width / 2, r.top + r.height / 2);
        const ang = i / cards.length * Math.PI * 2 + time * .06, burst = new Vector3(Math.cos(ang) * 1.5, Math.sin(ang) * .95, Math.sin(ang * 2) * .4);
        const m = blobs[i], u = m.userData;
        m.material.userData.u.uTime.value = (fixedT != null ? time * 2.2 : flow) * 1.3 + i * 3; // 水滴表面流動得更快
        m.material.userData.u.uAmp.value = .17 + .06 * energy + Math.min(u.v.length() * .03, .1); // 大而慢的晃動（像水滴），動得越快晃得越多
        // 目標位置：從核心散開，再飛到視窗中央；用彈簧追上去（有一點回彈），停下時才像液體
        const want = burst.multiplyScalar(split).lerp(tgt, travel);
        if (fixedT != null) { u.p.copy(want); u.v.set(0, 0, 0); }
        else { const acc = tmp.copy(want).sub(u.p).multiplyScalar(90).addScaledVector(u.v, -13); u.v.addScaledVector(acc, dt); u.p.addScaledVector(u.v, dt); }
        m.position.copy(u.p);
        // 大小：散開時中等，到定位時剛好塞進視窗的短邊；融進視窗時縮小消失
        const size = split * lerp(.5, Math.min(r.width, r.height) * .3 / pxPerUnit, travel) * (1 - ease(clamp(reveal * 1.6)));
        // 移動時沿著速度方向拉長、側面變扁（水滴的感覺）
        const sp2 = u.v.length(), st = Math.min(sp2 * .09, .45);
        if (sp2 > .001) m.quaternion.setFromUnitVectors(X, tmp.copy(u.v).normalize()); 
        m.scale.set(size * (1 + st), size / (1 + st * .6), size / (1 + st * .6));
        // 視窗：從水滴的大小（圓角很大）展開成完整的圓角矩形；影像由模糊變清楚，文字最後才出現
        const r0 = Math.max(size * pxPerUnit, 6), hw = lerp(r0, r.width / 2, reveal), hh = lerp(r0, r.height / 2, reveal);
        c.style.setProperty('--ix', `${Math.max(r.width / 2 - hw, 0)}px`); c.style.setProperty('--iy', `${Math.max(r.height / 2 - hh, 0)}px`);
        c.style.setProperty('--rr', `${lerp(r0, 14, reveal)}px`); c.style.setProperty('--blur', `${(1 - reveal) * 16}px`);
        c.style.setProperty('--mo', clamp((reveal - .72) / .28)); c.style.visibility = reveal > .001 ? 'visible' : 'hidden';
      });
      extra.forEach((c) => { c.style.opacity = clamp((reveal - .6) / .4); });
      head.style.setProperty('--hp', ease(clamp((p - .5) / .3)));
    }
    renderer.render(scene, camera);
    if (first) { first = false; onFirstFrame && onFirstFrame(); }
    if (running && fixedT == null) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  // 捲過舞台、或分頁在背景時停掉，省電
  const vis = () => { const past = scrollY > (flat ? innerHeight * 1.2 : stage.offsetTop + stage.offsetHeight); const want = !document.hidden && !past; if (want && !running) { running = true; if (!raf) raf = requestAnimationFrame(frame); } else if (!want) running = false; };
  addEventListener('scroll', vis, { passive: true }); document.addEventListener('visibilitychange', vis);
  return { at: (t) => new Promise((res) => { fixedT = t; requestAnimationFrame((n) => { frame(n); requestAnimationFrame(res); }); }) };
}
