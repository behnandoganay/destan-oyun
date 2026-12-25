// Ortak arayüz parçaları: kart görünümleri, modal, bildirim, ekran geçişi, animasyon hızı.
import { ELEMENTS, MONSTERS, CARDS, TURLER, TETIK, NADIRLIK } from './data.js';
import { canavarResmi, kartResmi, simge } from './art.js';
import { canavarCani, canavarGucu } from './engine.js';
import { T } from './dil.js';

export const $ = (id) => document.getElementById(id);
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// ---------- animasyon hızı ----------
export const HIZLAR = { yavas: ['Yavaş', 1.4], normal: ['Normal', 1.08], hizli: ['Hızlı', 0.6] };
export const SADE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RM = SADE ? 0.5 : 1;
export const speed = { hiz: 'normal' };
try { speed.hiz = localStorage.getItem('destan.hiz') || 'normal'; } catch {}
if (!HIZLAR[speed.hiz]) speed.hiz = 'normal';
export const k = () => HIZLAR[speed.hiz][1] * RM;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms * k()));
export function setSpeed(h) {
  speed.hiz = h;
  try { localStorage.setItem('destan.hiz', h); } catch {}
  document.documentElement.style.setProperty('--k', k());
}
document.documentElement.style.setProperty('--k', k());

// ---------- kart görünümleri ----------
export const elChip = (el) => `<span class="chip el-${el}">${ELEMENTS[el].ad}</span>`;
export const turAd = (c) => (c.tur === 'tuzak' ? `${TURLER.tuzak} · ${TETIK[c.fx.trigger || 'attack']}` : TURLER[c.tur]);
const parlar = (n) => (n === 'epik' || n === 'efsanevi' ? '<i class="c-folyo"></i>' : '');

// cost: düellodaki gerçek bedel (element uyumu indirimi varsa yeşil gösterilir)
// Uzun adlar kesilmesin: harf boyu ada göre küçülür (birim cqw)
const adBoy = (ad, mini) => (mini ? Math.min(14, 158 / Math.max(...ad.split(' ').map((k) => k.length))) : Math.min(7.4, 128 / ad.length)).toFixed(1);
export function cardHtml(id, cls = '', cost = null) {
  const c = CARDS[id], uyum = cost != null && cost < c.c, mini = /\bmini\b/.test(cls);
  return `<div class="card r-${c.nadirlik} el-${c.el} t-${c.tur} ${cls}">
    <div class="c-art"><span class="c-rune">${c.rune}</span>${kartResmi(id)}</div>${mini ? '' : parlar(c.nadirlik)}
    ${mini ? '' : `<div class="c-alt"><div class="c-type"><span>${turAd(c)}</span><span>${NADIRLIK[c.nadirlik].ad}</span></div><div class="c-text ${c.text.length > 92 ? 'uzun' : ''}">${esc(c.text)}</div></div>`}
    <i class="c-cer"></i><div class="c-name" style="font-size:${adBoy(c.ad, mini)}cqw"><span>${esc(c.ad)}</span></div>
    <span class="c-cost ${uyum ? 'uyum' : ''}">${uyum ? cost : c.c}</span>${uyum && !mini ? `<span class="c-uyum">${T('Uyum indirimi')}</span>` : ''}
  </div>`;
}
// Seviye: üç baklavadan dolu olanlar
export const svHtml = (sv, cls = '') => (sv ? `<span class="sv ${cls}" role="img" aria-label="${T`Seviye ${sv}`}">${[1, 2, 3].map((i) => `<i class="${i <= sv ? 'on' : ''}"></i>`).join('')}</span>` : '');
const degerler = (id, m, sv) => `<div class="c-stats"><span>${simge('can')}${canavarCani(id, sv)}</span><span>${simge('guc')}${Math.round(canavarGucu(id, sv))}</span><span>${simge('zirh')}${m.def}</span></div>`;
// Büyük kartta resmin hangi yüksekliği görünsün (yüz ortada kalsın diye)
const BAS = { albasti: 36, karakoncolos: 30, zumruduanka: 24, sahmeran: 20, tulpar: 22, erlik: 18 };
// sade: seçim ekranındaki küçük görünüm (resim, ad ve değerler)
export function monCardHtml(id, cls = '', sv = 0) {
  const m = MONSTERS[id], sade = /\bsade\b/.test(cls);
  return `<div class="card mk r-${m.nadirlik} el-${m.el} ${cls}" style="--bas:${BAS[id] || 12}%">
    <div class="c-art">${canavarResmi(id, 'k')}</div>${sade ? '' : parlar(m.nadirlik)}
    <div class="c-alt">${sade ? '' : `<div class="c-type"><span>${T('Canavar')} · ${NADIRLIK[m.nadirlik].ad}</span></div>`}${degerler(id, m, sv)}
    ${sade ? '' : `<div class="c-moves">${m.moves.map((mv) => `<div><b>${esc(mv.ad)}</b><span>${mv.p ? T`Güç ${mv.p}` : T('Destek')} · ${mv.c} kut</span></div>`).join('')}
      <div class="c-ult"><b>${esc(m.ult.ad)}</b><span>${T('Destan')}</span></div></div>`}</div>
    <i class="c-cer"></i><div class="c-name"><span>${esc(m.ad)}</span></div><span class="c-el el-${m.el}">${ELEMENTS[m.el].ad}</span>${svHtml(sv, 'c-sv')}
  </div>`;
}

// ---------- ekranlar ----------
export const screen = { cur: 'title', degisti: null };
export function show(scr) {
  for (const el of document.querySelectorAll('.screen')) el.hidden = el.id !== scr;
  const eski = screen.cur;
  screen.cur = scr;
  screen.degisti?.(scr, eski);
}

// ---------- modal ve bildirim ----------
let modalLocked = false;
export function modal(html, { locked = false } = {}) {
  modalLocked = locked;
  $('modal').innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="ic">${html}</div></div>`;
  $('modal').hidden = false;
  return $('modal');
}
export function closeModal() { $('modal').hidden = true; $('modal').innerHTML = ''; modalLocked = false; }
export const closeOn = (el) => { el.onclick = (ev) => { if (ev.target.closest('[data-x=close]')) closeModal(); }; };
$('modal').addEventListener('click', (ev) => { if (ev.target === $('modal') && !modalLocked) closeModal(); });

let toastT;
export function toast(text) {
  const t = $('toast');
  t.textContent = text; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2200);
}

export function cardModal(id, extra = '') {
  closeOn(modal(`<div class="cardview">${cardHtml(id)}</div>${extra}<div class="row"><button class="btn" data-x="close">${T('Kapat')}</button></div>`));
}

// Büyük kart, parmağın altında üç boyutlu eğilir ve folyosu ışığı izler
if (!SADE) {
  let hedef = null;
  const birak = () => { if (hedef) { hedef.classList.remove('egik'); hedef.style.cssText = ''; hedef = null; } };
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest?.('.cardview .card, .op-card.open .card');
    if (c !== hedef) birak();
    if (!c) return;
    hedef = c;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.classList.add('egik');
    c.style.setProperty('--ry', `${(x - 0.5) * 22}deg`); c.style.setProperty('--rx', `${(0.5 - y) * 18}deg`);
    c.style.setProperty('--px', `${x * 100}%`); c.style.setProperty('--py', `${y * 100}%`);
  }, { passive: true });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(t, birak, { passive: true });
}
