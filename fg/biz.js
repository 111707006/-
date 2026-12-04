// 事業頁：每個事業資料夾的 index.html 只放 <body data-biz="labs">，內容全部從 data.js 生出來。
import { BUSINESSES, STATUS, CONTACT, T, getLang, setLangStore } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const id = document.body.dataset.biz, b = BUSINESSES.find((x) => x.id === id);
let lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : getLang();
const tx = (o) => (o && typeof o === 'object' && 'zh' in o ? o[lang] : o);
const up = (p) => (p.startsWith('http') || p.startsWith('../') ? p : '../fg/' + p); // data.js 的圖片路徑以 /fg/ 為準，'../' 開頭的是網站根目錄的檔案

document.title = `${b.name} — ${b.en}｜FG`;
document.body.insertAdjacentHTML('afterbegin', `
<header class="nav solid" id="nav">
  <a class="logo" href="../" aria-label="FG"><img src="../assets/fg.png" alt="FG" width="68" height="44"><span>CREATIVE TECHNOLOGY</span></a>
  <ul id="navlinks"><li><a href="../#about" data-k="nav.company"></a></li><li><a href="../#services" data-k="nav.ecosystem"></a></li><li><a href="../gvs/" data-k="nav.work"></a></li><li><a href="../#contact" data-k="nav.contact"></a></li></ul>
  <div class="lang" role="group" aria-label="Language"><button data-l="en">EN</button><span>/</span><button data-l="zh">中文</button></div>
  <button class="menu-btn" id="menuBtn" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
</header>
<main>
  <section class="bhero"><div class="bg" style="background-image:url('${up(b.coverImage)}')"></div>
    <span class="badge ${b.status}" id="badge"></span>
    <h1>${b.name}</h1><p class="en">${b.en}</p></section>
  <section class="sec two">
    <div><div class="k" data-k="bizWhat"></div><p class="lead" id="desc" style="margin-top:18px;font-size:clamp(18px,1.6vw,24px);color:var(--ww)"></p><p class="note" id="note"></p>
      <div class="cta"><a class="pill pri" id="talk"><span data-k="bizTalk"></span> <i>→</i></a><a class="pill" href="../#services"><span data-k="back"></span> <i>←</i></a></div></div>
    <ol class="points" id="points"></ol>
  </section>
  <section class="sec line" id="items" hidden><div class="k" data-k="brandsTitle"></div><div class="ventures" id="itemList"></div></section>
</main>
<footer><p class="copy">© 2026 FG · FOR GOD · <a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p></footer>`);

function apply() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-k]').forEach((el) => { el.textContent = tx(el.dataset.k.split('.').reduce((o, k) => o && o[k], T)); });
  document.querySelectorAll('.lang button').forEach((x) => x.classList.toggle('on', x.dataset.l === lang));
  $('#badge').textContent = STATUS[b.status][lang];
  $('#desc').textContent = b.description[lang];
  const note = b.status === 'dev' ? T.devNote : b.status === 'soon' ? T.soonNote : null;
  $('#note').hidden = !note; if (note) $('#note').textContent = tx(note);
  $('#points').innerHTML = (b.points ? b.points[lang] : []).map((p) => `<li>${p}</li>`).join('');
  $('#talk').href = `../?biz=${b.id}#contact`;
  if (b.items && b.items.length) {
    $('#items').hidden = false;
    $('#itemList').innerHTML = b.items.map((it) => `<a class="venture" href="${it.url}" target="_blank" rel="noopener"><span class="st">${STATUS[it.status][lang]}</span><b>${it.name}</b><span>${it[lang]}</span><span style="margin-top:10px;color:var(--ww)">${tx(T.visit)} ↗</span></a>`).join('');
  }
}
document.querySelectorAll('.lang button').forEach((x) => x.addEventListener('click', () => { lang = x.dataset.l; setLangStore(lang); apply(); }));
$('#menuBtn').addEventListener('click', () => { const on = document.body.classList.toggle('mopen'); $('#menuBtn').setAttribute('aria-expanded', on); });
apply();
