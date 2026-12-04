// FG 首頁的互動：語言、事業矩陣、作品、聯絡表單；能跑 3D 的裝置才載入 3D 核心（core3d.min.js）。
import { BUSINESSES, STATUS, WORKS, CONTACT, T, getLang, setLangStore } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const qs = new URLSearchParams(location.search);
const MEDIA = '../media-library/';
let lang = qs.get('lang') === 'en' ? 'en' : qs.get('lang') === 'zh' ? 'zh' : getLang();
const tx = (o) => (o && typeof o === 'object' && 'zh' in o ? o[lang] : o);
const pick = (path) => path.split('.').reduce((o, k) => o && o[k], T);

// ---------- 事業矩陣（元素只建一次，換語言只換字，3D 才能一直對準同一批視窗） ----------
const grid = $('#grid');
const cards = BUSINESSES.map((b) => {
  const a = document.createElement('a');
  a.className = `card c-${b.displayOrder}`; a.href = b.route; a.dataset.id = b.id;
  a.innerHTML = `<div class="img" style="background-image:url('${b.coverImage}')"></div>${b.coverVideo ? `<video src="${b.coverVideo}" muted loop playsinline preload="none"></video>` : ''}
    <span class="st ${b.status}"></span><span class="ex" aria-hidden="true">↗</span>
    <div class="meta"><div class="no">${String(b.displayOrder).padStart(2, '0')} — ${b.en}</div><h3>${b.name}</h3><div class="d"></div>${b.tagline ? `<span class="tag">${b.tagline}</span>` : ''}<span class="go"><span class="gt"></span> <i>→</i></span></div>`;
  grid.append(a); return a;
});
const more = document.createElement('div'); more.className = 'card c-more';
more.innerHTML = '<div class="meta" style="position:static"><div class="no">FUTURE VENTURES</div><h3 class="mt"></h3><div class="d md"></div></div>'; grid.append(more);

// 點事業：影像從視窗擴張到整個畫面，再進入事業頁（GVS 的封面就是它網站的第一個畫面）
cards.forEach((a) => {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    const r = a.getBoundingClientRect(), x = document.createElement('div');
    x.className = 'expand'; Object.assign(x.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', backgroundImage: $('.img', a).style.backgroundImage });
    document.body.append(x); requestAnimationFrame(() => requestAnimationFrame(() => x.classList.add('full')));
    setTimeout(() => { location.href = a.href; }, 720);
  });
  const v = $('video', a); if (v) { a.addEventListener('mouseenter', () => v.play().catch(() => {})); a.addEventListener('mouseleave', () => v.pause()); }
});
addEventListener('pageshow', (e) => { if (e.persisted) document.querySelectorAll('.expand').forEach((x) => x.remove()); }); // 從事業頁按上一頁回來

// ---------- 其他段落 ----------
const works = $('#works');
works.innerHTML = WORKS.map((w, i) => `<button class="work rv" style="--i:${i % 3}" data-id="${w.id}"><img src="${MEDIA}posters/${w.id}.jpg" alt="" loading="lazy" decoding="async"><span><small>${w.biz}</small><b class="wt"></b></span></button>`).join('');
const lb = $('#lb'), lbv = $('video', lb);
works.addEventListener('click', (e) => { const b = e.target.closest('.work'); if (!b) return; lbv.src = `${MEDIA}web/${b.dataset.id}.mp4`; lbv.poster = `${MEDIA}posters/${b.dataset.id}.jpg`; lb.hidden = false; lbv.play().catch(() => {}); });
const closeLb = () => { lb.hidden = true; lbv.pause(); lbv.removeAttribute('src'); lbv.load(); };
lb.addEventListener('click', (e) => { if (e.target === lb || e.target.closest('button')) closeLb(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
$('#lineBtn').href = CONTACT.line;
$('#form').addEventListener('submit', (e) => {
  e.preventDefault(); const f = new FormData(e.target), b = BUSINESSES.find((x) => x.id === f.get('biz'));
  const subject = `FG ${lang === 'en' ? 'Inquiry' : '洽談'}：${b ? b.name : tx(T.f.notSure)}`;
  const body = [`${tx(T.f.name)}：${f.get('name')}`, `Email：${f.get('email')}`, `${tx(T.f.company)}：${f.get('company') || '-'}`, `${tx(T.f.biz)}：${b ? b.name : tx(T.f.notSure)}`, '', f.get('msg')].join('\n');
  location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
if (qs.get('biz')) addEventListener('DOMContentLoaded', () => {});

// ---------- 語言 ----------
function applyLang() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = tx(pick(el.dataset.t)); });
  document.querySelectorAll('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
  cards.forEach((a) => { const b = BUSINESSES.find((x) => x.id === a.dataset.id); $('.st', a).textContent = STATUS[b.status][lang]; $('.d', a).textContent = b.description[lang]; $('.gt', a).textContent = tx(T.exploreBiz); a.setAttribute('aria-label', `${b.name} — ${b.description[lang]}`); });
  $('.mt', more).textContent = tx(STATUS.dev); $('.md', more).textContent = tx(T.futureTitle);
  $('#pillars').innerHTML = T.pillars.map((p) => `<div><b>${p.t}</b><span>${p[lang]}</span></div>`).join('');
  $('#steps').innerHTML = T.steps.map((s, i) => `<div class="rv in" style="--i:${i}"><span class="n">${s.n}</span><b>${s.t}</b><span>${s[lang]}</span></div>`).join('');
  works.querySelectorAll('.work').forEach((b) => { const w = WORKS.find((x) => x.id === b.dataset.id); $('.wt', b).textContent = w[lang]; });
  $('#ventures').innerHTML = BUSINESSES.filter((b) => b.status !== 'active').map((b) => `<a class="venture" href="${b.route}"><span class="st">${STATUS[b.status][lang]}</span><b>${b.name}</b><span>${b.en}</span></a>`).join('')
    + BUSINESSES.flatMap((b) => (b.items || []).map((it) => `<a class="venture" href="${it.url}" target="_blank" rel="noopener"><span class="st">${STATUS[it.status][lang]}</span><b>${it.name} ↗</b><span>${b.name} · ${it[lang]}</span></a>`)).join('')
    + `<div class="venture"><span class="st">${tx(STATUS.dev)}</span><b>Next venture</b><span>${lang === 'en' ? 'More to come' : '更多事業規劃中'}</span></div>`;
  const sel = $('#bizSel'), cur = sel.value || qs.get('biz') || '';
  sel.innerHTML = `<option value="">${tx(T.f.notSure)}</option>` + BUSINESSES.map((b) => `<option value="${b.id}">${b.name} — ${b.en}</option>`).join(''); sel.value = cur;
  $('#fbiz').innerHTML = BUSINESSES.map((b) => `<li><a href="${b.route}">${b.name}</a></li>`).join('');
  $('#fcontact').innerHTML = `<li><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></li><li><a href="${CONTACT.line}" target="_blank" rel="noopener">LINE</a></li><li><a href="${CONTACT.instagram}" target="_blank" rel="noopener">Instagram</a></li>`;
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.l; setLangStore(lang); applyLang(); }));
applyLang();

// ---------- 導覽、進場浮現 ----------
const nav = $('#nav'); addEventListener('scroll', () => nav.classList.toggle('solid', scrollY > innerHeight * .6), { passive: true });
$('#menuBtn').addEventListener('click', () => { const on = document.body.classList.toggle('mopen'); $('#menuBtn').setAttribute('aria-expanded', on); });
$('#navlinks').addEventListener('click', (e) => { if (e.target.closest('a')) document.body.classList.remove('mopen'); });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach((el) => io.observe(el));

// ---------- 3D 核心：能跑的裝置才載入；其他（含減少動態）顯示一張靜態的核心 ----------
function canRun3D() {
  if (qs.has('3d')) return true;
  if (qs.has('flat') || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) return false;
  try { const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return false; const ext = gl.getExtension('WEBGL_debug_renderer_info'); const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext(); if (/swiftshader|llvmpipe|software|basic render/i.test(r)) return false; } catch { return false; }
  return true;
}
const mobile = matchMedia('(max-width: 760px)').matches;
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('reduce');
if (canRun3D()) {
  import('./core3d.min.js').then(({ startCore }) => {
    window.__core = startCore({ canvas: $('#gl'), stage: $('.stage'), head: $('.eco-head'), cards, extra: [more], flat: mobile, onFirstFrame: () => { window.__ready = true; } });
  }).catch(() => { document.body.classList.add('nogl'); window.__ready = true; });
} else { document.body.classList.add('nogl'); window.__ready = true; }
