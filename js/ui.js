// Düello arayüzü: olayları sahne motoruna (dovus.js, sinema.js) ve panellere aktarır; oyun akışını yürütür.
import { ELEMENTS, MONSTERS, CARDS, TURLER, NADIRLIK, RAKIPLER, TEPKIME, elementCarpani, iyelik } from './data.js';
import {
  newDuel, maxHp, canavarGucu, yetenek, playCard, attack, switchTo, pass, canPlay, canAttack, canSwitch, needsReplace, needsTarget, dirilebilir,
  active, alive, cardCost, setField, canSacrifice, sacrifice, tepkimeBul, tepkimeGucu, sersem, NIYET, MAX_KUT, MAX_SLOT, DESTAN,
} from './engine.js';
import { aiNextAction, aiReplacement, uygula } from './ai.js';
import { canavarResmi, kartResmi, rakipResmi, simge, kartYuzu } from './art.js';
import {
  svHtml, $, esc, k, wait, HIZLAR, speed, setSpeed, elChip, cardHtml, monCardHtml, show, screen,
  modal, closeModal, closeOn, toast,
} from './common.js';
import { yukleYerel, bulutaBaglan, defterYaz, biliyor, profil, takimKur, rakipTakimi } from './save.js';
import { initMeta, menu, odul, paketler, deste, harita, defterHtml, tepkimeHtml, puanHtml, seviyeGoster } from './meta.js';
import { S, tw, ekran, ekranDur, nokta, alanAyarla, arenaKoy, durult } from './sahne.js';
import { dokuTuval } from './gl.js';
import * as D from './dovus.js';
import * as SN from './sinema.js';
import { ARENA, RAKIP_ARENA } from './arena.js';
import { sahneBaslat, duelloYukle, gorselVar } from './yukle.js';
import { ses, muzik, sesAcik, muzikAcik, sesAyarla } from './ses.js';
import { T, dil, dilAyarla, DILLER } from './dil.js';

const G = { st: null, view: null, busy: false, log: [], lastEl: null, team: null, deck: null, R: RAKIPLER[0], faz2: false, arena: null, hamle: null, tuzak: null, sifali: false, kesif: [], cekilecek: { p: 0, e: 0 } };
const rAdIn = () => iyelik(G.R.ad);
const karsi = (side) => (side === 'p' ? 'e' : 'p');
const elRenk = (el) => ELEMENTS[el]?.renk || '#efc566';

// ---------- düello çizimi ----------
const P = (side) => G.st.players[side];
const monAt = (side, idx) => P(side).mons[idx];

function syncView() {
  const v = { act: {}, hp: {}, g: {}, niyet: null };
  for (const side of ['p', 'e']) {
    const pl = P(side);
    v.act[side] = pl.act;
    pl.mons.forEach((m, i) => { v.hp[side + i] = m.hp; v.g[side + i] = m.destan; });
  }
  const n = active(P('e')).niyet;
  if (n) v.niyet = { hasar: n.hasar };
  G.view = v;
}

const sersemMi = (side, m, idx) => sersem(m) || (side === G.st.side && P(side).noAttack && idx === P(side).act);
function statusList(side, m, idx) {
  const out = [];
  if (m.koruma) out.push(['koru', T('Korunuyor'), 'zirh']);
  if (m.st.burn) out.push(['burn', T`Yanık ${m.st.burn}`, 'od']);
  if (m.st.poison) out.push(['poison', T`Zehir ${m.st.poison}`, 'zehir']);
  if (sersemMi(side, m, idx)) out.push(['stun', T('Sersem'), 'yildiz']);
  if (m.st.buhar) out.push(['buhar', T`Buhar %${m.st.buhar}`, 'buhar']);
  for (const x of m.mods) out.push([x.mult > 1 ? 'up' : 'down', `${T(x.stat === 'atk' ? 'Güç' : 'Zırh')} ${x.turns}`, x.mult > 1 ? 'yukari' : 'asagi']);
  return out;
}
const stsHtml = (l) => l.map(([c, t, s]) => `<span class="s-${c}">${simge(s)}${t}</span>`).join('');

// Panel bir kez kurulur, sonra yalnızca değerler güncellenir: can çubuğu böylece akarak azalır.
function renderPanel(side) {
  const el = $(side + 'Panel'), idx = G.view.act[side];
  if (idx == null) { el.innerHTML = ''; el.dataset.key = ''; return; }
  const pl = P(side), m = pl.mons[idx], d = MONSTERS[m.id], tam = maxHp(m);
  const key = side + idx + m.id;
  if (el.dataset.key !== key) {
    el.dataset.key = key;
    el.innerHTML = `<div class="pn"><span class="nm">${esc(d.ad)}</span>${svHtml(m.sv)}${elChip(d.el)}</div>
      <div class="hpbar"><b></b><i></i></div>
      <div class="prow"><span class="dots"></span><span class="hpt"></span></div>
      <div class="gauge"><i></i><span></span></div>
      <div class="sts"></div><div class="yedek"></div>`;
    el.classList.add('nt');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('nt')));
  }
  const hp = Math.max(0, G.view.hp[side + idx]), pct = (hp / tam) * 100;
  const bar = el.querySelector('.hpbar i');
  bar.style.setProperty('--w', pct + '%');
  bar.className = pct < 25 ? 'low' : pct < 55 ? 'mid' : '';
  el.querySelector('.hpbar b').style.setProperty('--w', pct + '%');
  el.querySelector('.hpt').textContent = `${hp} / ${tam}`;
  el.querySelector('.dots').innerHTML = pl.mons.map((x, i) => {
    const up = i === idx ? hp > 0 : alive(x);
    return `<i class="${up ? '' : 'x'} ${i === idx ? 'on' : ''}"></i>`;
  }).join('');
  el.querySelector('.sts').innerHTML = stsHtml(statusList(side, m, idx));
  const g = Math.min(DESTAN, G.view.g?.[side + idx] ?? m.destan), gEl = el.querySelector('.gauge');
  gEl.querySelector('i').style.setProperty('--w', (g / DESTAN) * 100 + '%');
  gEl.classList.toggle('full', g >= DESTAN);
  gEl.querySelector('span').textContent = g >= DESTAN ? (side === 'e' ? T('Destan hazır') : T('Destan hazır!')) : T`Destan %${g}`;
  // yedekteki ayakta canavarların pasifleri (görünüm sırasına göre)
  const bench = pl.mons.filter((x, i) => i !== idx && (i === pl.act ? false : alive(x)));
  el.querySelector('.yedek').textContent = (bench.length ? T('Yedek: ') + bench.map((x) => MONSTERS[x.id].yedek.ad).join(' · ') : T('Destek etkileri')) + ' ›';
}

// Boss büyük hamlesini duyurduysa: ne geliyor, nasıl bozulur?
function renderNiyet() {
  const el = $('niyet'), n = G.view.niyet, idx = G.view.act.e;
  el.hidden = !n || idx == null;
  if (el.hidden) return;
  const u = MONSTERS[monAt('e', idx).id].ult, kalan = Math.max(1, NIYET.esik - n.hasar);
  el.innerHTML = `<b>${T`${esc(u.ad)} geliyor!`}</b><span>${T`Durdur: ${kalan} hasar ya da sersemlet`}</span><i style="--w:${Math.min(100, (n.hasar / NIYET.esik) * 100)}%"></i>`;
}

// Canavarın üstünde süren etkiler (yanık, zehir, sersem, buhar, güçlenme, zayıflama, dolu destan, boss niyeti)
function renderAuras(side) {
  const idx = G.view.act[side];
  if (idx == null || !S.aktor[side]) return;
  const m = monAt(side, idx);
  D.aura(side, {
    burn: m.st.burn > 0, poison: m.st.poison > 0, stun: !!sersemMi(side, m, idx),
    koruma: !!m.koruma, buhar: m.st.buhar > 0, niyet: side === 'e' && !!G.view.niyet,
    up: m.mods.some((x) => x.mult > 1), down: m.mods.some((x) => x.mult < 1), destan: (G.view.g?.[side + idx] ?? 0) >= DESTAN,
  });
}

// Sahadaki canavarı ara sahnesiz yerleştirir (yeniden yükleme, düello sonu)
function renderSprite(side) {
  const idx = G.view.act[side], el = $(side + 'Spr'), yok = idx == null || G.view.hp[side + idx] <= 0;
  if (yok) { D.kaldir(side); el.innerHTML = ''; return; }
  const id = monAt(side, idx).id;
  if (gorselVar()) { D.yerlestir(side, id); konumla(side); } else el.innerHTML = canavarResmi(id, 'b');
  renderAuras(side);
}
// Dokunma alanını sahnedeki canavarın üstüne oturtur
function konumla(side) {
  const a = S.aktor[side]; if (!a) return;
  const [ox, oy] = arenaKose(), s = a.yan === 'p' ? [0.08, 0.1] : [0.08, 0.05];
  const p = ekranDur(...nokta(a, s[0], s[1])), q = ekranDur(...nokta(a, 1 - s[0], 0.98)), el = $(side + 'Spr');
  Object.assign(el.style, { left: `${Math.min(p[0], q[0]) - ox}px`, right: 'auto', top: `${p[1] - oy}px`, bottom: 'auto', width: `${Math.abs(q[0] - p[0])}px`, height: `${q[1] - p[1]}px` });
}

// Tengri'nin Gözü alandaysa rakibin kapalı kartları görünür
const reveal = () => P('p').slots.some((sl) => !sl.down && CARDS[sl.id].fx.reveal);

function renderSlots(side, yeni = -1) {
  const pl = P(side);
  let html = '';
  for (let i = 0; i < MAX_SLOT; i++) {
    const sl = pl.slots[i];
    if (!sl) { html += '<div class="slot"></div>'; continue; }
    const c = CARDS[sl.id], hidden = sl.down && side === 'e' && !reveal();
    html += `<div class="slot full t-${c.tur} ${sl.down ? 'down' : ''} ${i === yeni ? 'yeni' : ''}" data-side="${side}" data-i="${i}" role="button" tabindex="0">
      ${sl.down ? '' : kartResmi(sl.id)}<span>${hidden ? T('Kapalı kart') : esc(c.ad)}</span></div>`;
  }
  $(side + 'Slots').innerHTML = html;
}

function renderTop() {
  const e = P('e');
  $('eHand').innerHTML = e.hand.slice(0, Math.max(0, e.hand.length - G.cekilecek.e)).map(() => '<div class="cardback"></div>').join('');
  $('eDeck').innerHTML = `${T('Deste')}<br><b>${e.deck.length}</b>`;
  // Rakibin kutu: kendi turunda anlık, senin turunda bir sonraki turunda alacağı
  const live = G.st.side === 'e', val = live ? e.kut : Math.min(e.turns + 2, MAX_KUT);
  $('eKut').innerHTML = `<div class="g">${Array.from({ length: Math.max(val, live ? Math.min(e.turns + 1, MAX_KUT) : val) }, (_, i) => `<i class="${i < val ? 'on' : ''}"></i>`).join('')}</div>
    <b>${live ? `Kut ${val}` : T`Sonraki tur ${val}`}</b>`;
}

function renderBar() {
  const p = P('p'), s = G.st, mine = s.side === 'p' && s.phase === 'main' && !G.busy;
  const cap = Math.max(p.kut, Math.min(p.turns + 1, MAX_KUT));
  $('kut').innerHTML = `<div class="g">${Array.from({ length: cap }, (_, i) => `<i class="${i < p.kut ? 'on' : ''}"></i>`).join('')}</div><b>Kut ${p.kut}</b>`;
  for (const b of ['bAtk', 'bSw', 'bEnd']) $(b).disabled = !mine;
  if (mine && p.noAttack) $('bAtk').disabled = true;
  $('bAtk').classList.toggle('hazir', mine && !p.noAttack && !canAttack(s, 'p', 'u'));
}

// Dolu alan ya da hedef seçimi gereken kartlarda "oynanabilir mi" sorusu için örnek seçenek
const probe = (hi) => ({
  replace: needsReplace(G.st, 'p', hi) ? 0 : undefined,
  target: needsTarget(G.st, 'p', hi) ? 0 : undefined,
});

// Durum önce, olaylar sonra gelir: henüz oynatılmamış çekişlerin kartı elde görünmez (G.cekilecek).
// Geliş animasyonu el yeniden çizilse de kaldığı yerden sürer (cekilen: sıra -> başlangıç anı).
let cekilen = {};
function renderHand(yeni = false) {
  const p = P('p'), mine = G.st.side === 'p' && G.st.phase === 'main', el = p.hand.slice(0, Math.max(0, p.hand.length - G.cekilecek.p)), an = performance.now();
  if (yeni) cekilen[el.length - 1] = an;
  for (const i in cekilen) if (i >= el.length || an - cekilen[i] > 450 * k()) delete cekilen[i];
  $('hand').innerHTML = el.map((id, i) =>
    `<div class="hc ${i in cekilen ? 'yeni' : ''}"${i in cekilen ? ` style="animation-delay:${Math.round(cekilen[i] - an)}ms"` : ''} data-i="${i}" role="button" tabindex="0" aria-label="${esc(CARDS[id].ad)}">${cardHtml(id, `mini ${mine ? (canPlay(G.st, 'p', i, probe(i)) ? 'off' : 'ok') : ''}`, cardCost(G.st, 'p', id))}</div>`).join('');
}

// Savaş alanı: rakibin kendi arenası, alan kartı oynanınca onun arenası; bossun ikinci aşamasında yeraltı yarılır
function arenaAdi() {
  const f = G.st?.field && CARDS[G.st.field.id].fx.field.bg;
  if (G.faz2 && (!f || f === 'yeralti')) return 'yeralti2';
  return f || RAKIP_ARENA[G.R.id] || 'bozkir';
}
async function renderField(ms = 700) {
  const f = G.st.field, a = arenaAdi();
  $('fieldTag').hidden = !f;
  if (f) $('fieldTag').textContent = T`Alan: ${CARDS[f.id].ad}`;
  if (G.arena === a) return;
  G.arena = a;
  await arenaKoy(ARENA[a], ms);
}

function render() {
  if (!G.st) return;
  renderTop(); renderSlots('e'); renderSlots('p');
  renderPanel('e'); renderPanel('p'); renderAuras('e'); renderAuras('p');
  renderBar(); renderHand(); renderField(); renderNiyet();
  if (gorselVar()) { konumla('e'); konumla('p'); }
}

// ---------- yazı ve pencere efektleri ----------
function arenaKose() {
  const a = $('arena').getBoundingClientRect(), c = $('app').getBoundingClientRect();
  return [a.left - c.left, a.top - c.top];
}
function sprCenter(side) {
  const a = S.aktor[side], [ox, oy] = arenaKose();
  if (gorselVar() && a) { const p = ekran(...nokta(a, 0.5, 0.42)); return [p[0] - ox, p[1] - oy, p[2] * 1.1]; }
  const box = $('arena').getBoundingClientRect(), r = $(side + 'Spr').getBoundingClientRect();
  return [r.left - box.left + r.width / 2, r.top - box.top + r.height * 0.45, r.width];
}
let kayma = 0;
function floatText(side, text, cls = '', dy = 0) {
  const [x, y] = sprCenter(side), w = $('arena').clientWidth, h = $('arena').clientHeight;
  const n = document.createElement('div');
  n.className = 'num ' + cls;
  n.textContent = text;
  kayma = (kayma + 1) % 3;
  n.style.top = `${Math.max(4, Math.min(h - 40, y - 26 + dy))}px`;
  $('fx').append(n);
  const yar = Math.min(w / 2, Math.max(46, n.offsetWidth * 0.56) + 6); // yazı büyürken de kenarda kesilmesin
  n.style.left = `${Math.max(yar, Math.min(w - yar, x + (cls.includes('tag') ? 0 : (kayma - 1) * 20)))}px`;
  setTimeout(() => n.remove(), 1400 * k());
}
function anim(el, cls, ms) {
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  return wait(ms).then(() => el.classList.remove(cls));
}
function msg(text, keep = true) {
  $('msgText').textContent = text;
  if (keep) { G.log.push(text); if (G.log.length > 80) G.log.shift(); }
}

async function stage(html, ms, { banner, color, cls = '' } = {}) {
  const st = $('stage');
  st.className = cls;
  st.innerHTML = html + (banner ? `<div class="banner" style="--n:${Math.max(10, banner.length)};--c:${color || 'var(--red)'}">${esc(banner)}</div>` : '');
  st.hidden = false;
  await wait(ms);
  st.hidden = true; st.innerHTML = '';
}
// Oynanan kart ekranın ortasına gelir, parlar ve efekte dönüşür
async function kartGoster(id, side, { ms = 950, banner, color, gizli = false, cevir = false, yak = false } = {}) {
  const st = $('stage'), c = CARDS[id], r = gizli ? '#c9a24e' : elRenk(c.el);
  if (!yak) ses(cevir ? 'tuzak' : 'kart');
  st.className = 'kart';
  st.innerHTML = `<div class="big ${cevir ? 'flip' : ''}" style="--c:${r};--from:${side === 'p' ? '60vh' : '-60vh'}">${gizli ? '<div class="cardback"></div>' : cardHtml(id)}</div>${banner ? `<div class="banner" style="--c:${color || r}">${esc(banner)}</div>` : ''}`;
  st.hidden = false;
  tw(S, { los: 0.6 }, 200);
  SN.kartIsigi(gizli ? null : c.el, cevir);
  await wait(cevir ? ms + 250 : ms);
  st.querySelector('.big').classList.add(yak ? 'yan' : 'git');
  tw(S, { los: 0 }, 420);
  await wait(yak ? 720 : 300);
  st.hidden = true; st.innerHTML = '';
}

async function moveBand(side, who, name, el) {
  const n = document.createElement('div');
  n.className = 'moveband ' + side;
  n.style.setProperty('--c', elRenk(el));
  n.innerHTML = `<span>${esc(who)}</span><b>${esc(name)}</b>`;
  $('fx').append(n);
  setTimeout(() => n.remove(), 1350 * k());
  await wait(420);
}

async function cagir(side, id) {
  const m = MONSTERS[id], el = $(side + 'Spr');
  if (!gorselVar()) { el.innerHTML = canavarResmi(id, 'b'); return anim(el, 'yuva', 500); }
  ses('cagir');
  const d = dokuTuval(await kartYuzu(id));
  const s = D.cagir(side, id, m.el, d);
  setTimeout(() => { const n = document.createElement('div'); n.className = 'num tag gold'; n.style.cssText = `left:50%;top:${side === 'e' ? '62%' : 'calc(100% - 48px)'};font-size:30px;animation-duration:calc(1.05s * var(--k, 1))`; n.textContent = `${m.ad}!`; $('fx').append(n); setTimeout(() => n.remove(), 1050 * k()); }, 1130 * k());
  await izle(true, () => s); d.sil(); konumla(side); renderPanel(side); renderAuras(side);
}

// ---------- hamleler ve tuzaklar ----------
async function hamleOyna() {
  const h = G.hamle; G.hamle = null;
  if (!h) return;
  if (h.ult) return SN.destanVur(h.side, h.id);
  if (gorselVar()) return D.hamle(h.side, h.mi, h.el, h.hits);
  return anim($(h.side + 'Spr'), 'yuva', 500);
}
// Bu saldırı bir tuzağa mı çarpacak? (vuruştan önce açılan tuzak var mı)
function tuzakGeliyor(olaylar, i) {
  for (let j = i + 1; j < olaylar.length; j++) {
    const t = olaylar[j].t;
    if (t === 'trap' || t === 'miss') return true;
    if (['dmg', 'turn', 'move', 'summon'].includes(t)) return false;
  }
  return false;
}
const VURAN_TUZAK = [...D.TUZAK_VURUR, 'ayna'];
const SIFA_KART = ['sifali_ot', 'kimiz', 'bengu_su', 'umay', 'hayat_agaci', 'toy'];
const TEP_RENK = { buhar: '#8fd3e8', patlama: '#8fbf1a', ezilme: '#c98a2a', arinma: '#6fc9a0', karaalev: '#9a3ae0' };

const NEDEN = { burn: ' (yanık)', poison: ' (zehir)', fatigue: ' (yorgunluk)', kabus: ' (kâbus)' };
const SD = { burn: ['Yandı!', 's-burn'], poison: ['Zehirlendi!', 's-poison'], stun: ['Sersemledi!', 's-stun'], buhar: ['Buhar sardı!', 's-buhar'], up: ['Güçlendi!', 's-up'], down: ['Zayıfladı!', 's-down'] };

// Büyük etkilerde arayüz geri çekilir, sahne görünür
async function izle(acik, f) { const c = $('duel').classList; if (acik && gorselVar()) c.add('izle'); try { return await f(); } finally { c.remove('izle'); } }

async function playEvent(e, i, olaylar) {
  switch (e.t) {
    case 'msg': msg(e.text); await wait(520); break;
    case 'turn':
      await kesifGoster();
      msg(e.side === 'p' ? T('— Senin turun —') : T`— ${rAdIn()} turu —`);
      G.hamle = G.tuzak = null;
      render(); ses('tur');
      await stage('', 720, { banner: e.side === 'p' ? T('Senin sıran') : T`${rAdIn()} sırası`, color: e.side === 'p' ? 'var(--tur)' : 'var(--red)', cls: 'light' });
      break;
    case 'draw': if (G.cekilecek[e.side]) G.cekilecek[e.side]--; if (e.side === 'p') ses('cek'); renderHand(e.side === 'p'); renderTop(); await wait(160); break;
    case 'summon':
      if (e.side === 'e') { G.view.niyet = null; renderNiyet(); }
      G.view.act[e.side] = e.idx; G.view.hp[e.side + e.idx] = e.hp; G.view.g[e.side + e.idx] = monAt(e.side, e.idx).destan;
      await cagir(e.side, e.id);
      break;
    case 'recall':
      ses('geri');
      if (gorselVar()) await D.geriAl(e.side); else $(e.side + 'Spr').innerHTML = '';
      break;
    case 'move': {
      const id = monAt(e.side, e.idx).id;
      G.lastEl = e.el;
      if (e.ult) { G.hamle = { ult: true, side: e.side, id, el: e.el }; await hamleOyna(); break; }
      const mi = Math.max(0, MONSTERS[id].moves.findIndex((m) => m.ad === e.name)), mv = MONSTERS[id].moves[mi];
      G.hamle = { side: e.side, mi, el: e.el, hits: e.hits };
      G.sifali = !e.hits && !!(mv.fx?.heal || mv.fx?.healPct);
      await moveBand(e.side, MONSTERS[id].ad, e.name, e.el);
      if (!e.hits || !tuzakGeliyor(olaylar, i)) await hamleOyna();
      break;
    }
    case 'card': {
      const gizli = e.set && e.side === 'e';
      if (!gizli) G.lastEl = CARDS[e.id].el;
      await kartGoster(e.id, e.side, { gizli, ms: gizli ? 620 : 1000, banner: gizli ? T('Kapalı kart') : null });
      if (!CARDS[e.id].fx.yikim) renderSlots(e.side, CARDS[e.id].tur === 'surekli' || e.set ? P(e.side).slots.length - 1 : -1); renderTop(); renderHand(); renderBar();
      G.sifali = SIFA_KART.includes(e.id);
      if (!e.set && CARDS[e.id].tur !== 'alan') await izle(['epik', 'efsanevi'].includes(CARDS[e.id].nadirlik), () => D.kart(e.id, e.side));
      break;
    }
    case 'discard': {
      const sl = $(e.side + 'Slots').children[e.idx];
      if (sl) await anim(sl, 'gone', 430);
      renderSlots(e.side);
      break;
    }
    case 'destroy': {
      if (e.yikim) { // Kalgançı Çak: iki tarafın bütün kartları birlikte yok olur
        if (olaylar[i - 1]?.yikim) break;
        ses('kul'); await Promise.all([...document.querySelectorAll('.slot.full')].map((x) => anim(x, 'gone', 430)));
        renderSlots('e'); renderSlots('p'); break;
      }
      const sl = $(e.side + 'Slots').children[e.idx];
      if (sl) await anim(sl, 'gone', 430);
      await kartGoster(e.id, e.side, { ms: 700, banner: T('Savruldu!'), color: 'var(--ak)', cevir: true });
      renderSlots(e.side);
      break;
    }
    case 'trap':
      await kartGoster(e.id, e.side, { ms: 900, banner: T('Tuzak açıldı!'), color: 'var(--red)', cevir: true });
      renderSlots(e.side);
      // Kendi vuruşu olan tuzaklar, hasarı verdikleri anda oynar
      if (VURAN_TUZAK.includes(e.id)) G.tuzak = { id: e.id, side: e.side };
      else await D.tuzak(e.id, e.side);
      break;
    case 'dmg': await hasar(e); break;
    case 'heal': {
      G.view.hp[e.side + e.idx] = e.hp;
      if (e.idx !== G.view.act[e.side]) { msg(T`Yedekteki ${MONSTERS[monAt(e.side, e.idx).id].ad} ${e.amount} can kazandı.`); await wait(400); break; }
      if (!G.sifali) D.iyiles(e.side);
      G.sifali = false; ses('sifa');
      floatText(e.side, `+${e.amount}`, 'heal');
      msg(T`${MONSTERS[monAt(e.side, e.idx).id].ad} ${e.amount} can kazandı.`);
      renderPanel(e.side);
      await wait(620);
      break;
    }
    case 'status': {
      const [t, c] = SD[e.kind];
      ses(`d_${e.kind}`); D.durum(e.side, e.kind);
      floatText(e.side, T(t), 'tag ' + c, 16);
      renderPanel(e.side); renderAuras(e.side);
      await wait(680);
      break;
    }
    case 'miss':
      G.hamle = null;
      if (gorselVar()) { const s = D.iska(e.side, e.kind); await wait(700); ses('iska'); floatText(e.side, e.kind === 'buhar' ? T('Buharda ıskaladı!') : T('Saldırı boşa gitti!'), `tag ${e.kind === 'buhar' ? 's-buhar' : ''}`, 10); await s; }
      else { floatText(e.side, T('Iska!'), 'tag', 10); await wait(500); }
      break;
    case 'faint':
      if (e.side === 'e') { G.view.niyet = null; renderNiyet(); }
      ses('bayil');
      if (gorselVar()) await D.bayil(S.aktor[e.side]);
      D.kaldir(e.side); $(e.side + 'Spr').innerHTML = ''; renderPanel(e.side);
      break;
    case 'field':
      if (!e.id) { stage('', 1000, { banner: T('Alan yok oldu'), color: 'var(--kara)', cls: 'light' }); await renderField(900); break; }
      G.lastEl = CARDS[e.id].el; ses('alan');
      stage('', 1150, { banner: CARDS[e.id].ad, color: elRenk(CARDS[e.id].el), cls: 'light' });
      await izle(true, async () => { await SN.alanGec(CARDS[e.id].el); await renderField(1000); });
      break;
    case 'yetenek':
      if (e.idx !== G.view.act[e.side]) break;
      ses('d_up', { guc: 0.7 }); D.yetenek(e.side); floatText(e.side, `${e.ad}!`, 'tag gold', 34); await wait(560);
      break;
    case 'kut': renderBar(); renderTop(); break;
    case 'dirilt':
      G.view.act[e.side] = e.idx; G.view.hp[e.side + e.idx] = e.hp; G.view.g[e.side + e.idx] = 0;
      await cagir(e.side, e.id); floatText(e.side, T('Koruma altında'), 'tag gold', 16); await wait(420);
      break;
    case 'koru':
      if (e.idx !== G.view.act[e.side]) break;
      if (G.hamle && e.side !== G.hamle.side) await hamleOyna();
      else if (G.tuzak && e.side !== G.tuzak.side) { const t = G.tuzak; G.tuzak = null; await D.tuzak(t.id, t.side); }
      $('duel').classList.remove('gizli'); if (S.kam.tam) tw(S.kam, { tam: 0 }, 520, 'io');
      floatText(e.side, T('Hasar almadı!'), 'tag gold'); await D.koru(e.side); await wait(260);
      break;
    case 'uyan':
      renderPanel(e.side); renderAuras(e.side); renderBar(); ses('d_up'); floatText(e.side, T('Kendine geldi!'), 'tag gold', 16); await D.uyan(e.side); await wait(260);
      break;
    case 'gauge':
      G.view.g[e.side + e.idx] = e.val;
      if (e.idx === G.view.act[e.side]) { renderPanel(e.side); if (e.full) renderAuras(e.side); }
      if (e.full) { ses('destan'); floatText(e.side, T('Destan hazır!'), 'tag gold', -14); await wait(700); }
      break;
    case 'tepkime': {
      const t = TEPKIME[e.kind], ilk = defterYaz(e.kind);
      if (ilk) G.kesif.push(e.kind);
      G.lastEl = t.el; G.sifali = e.kind === 'arinma';
      tepkimeYazi(e.kind, ilk);
      const gosteri = gorselVar() ? D.tepkime(e.kind, e.side) : wait(600);
      setTimeout(() => renderAuras(e.side === 'p' ? 'e' : 'p'), 420 * k()); // tepkime durumu tüketir
      await gosteri;
      break;
    }
    case 'ada': {
      ses('ada'); renderHand(); renderTop();
      const gosteri = D.ada(e.side);
      await kartGoster(e.id, e.side, { ms: 640, banner: T('Göğe adandı'), color: 'var(--gold)', yak: true });
      await gosteri; floatText(e.side, T('+1 kut'), 'tag gold', 6); await wait(260);
      break;
    }
    case 'takas': await takasGoster(e); renderHand(); renderTop(); break;
    case 'niyet':
      G.view.niyet = { hasar: 0 };
      stage('', 1700, { banner: `${e.name}!`, color: '#ff4a30', cls: 'light' });
      await izle(true, async () => { if (gorselVar()) await D.niyet(e.side); else await wait(900); });
      renderNiyet(); renderAuras(e.side); await wait(500);
      break;
    case 'niyetBoz': {
      G.view.niyet = null; const el = $('niyet');
      if (!el.hidden) anim(el, 'kirildi', 460).then(renderNiyet);
      renderAuras(e.side);
      stage('', 1100, { banner: T('Hazırlık bozuldu!'), color: 'var(--gold)', cls: 'light' });
      if (gorselVar()) await D.niyetBoz(e.side); else await wait(600);
      await wait(420);
      break;
    }
    case 'ult':
      if (e.side === 'e') { G.view.niyet = null; renderNiyet(); }
      G.lastEl = e.el;
      $('duel').classList.add('gizli');
      await SN.destanGiris(e);
      break;
  }
}

// Tepkimenin adı, sahnenin üstüne büyük harflerle düşer
function tepkimeYazi(kind, ilk) {
  const n = document.createElement('div');
  n.className = 'tepyazi'; n.style.setProperty('--c', TEP_RENK[kind]);
  n.innerHTML = `<b>${esc(TEPKIME[kind].ad)}!</b>${ilk ? `<small>${T('Yeni tepkime')}</small>` : ''}`;
  $('fx').append(n); setTimeout(() => n.remove(), 1700 * k());
}
// İlk kez görülen tepkimeler düellonun akışı durunca deftere yazılır
async function kesifGoster() {
  while (G.kesif.length) {
    const kind = G.kesif.shift(); ses('kesif');
    await new Promise((tamam) => {
      modal(`<div class="kesif"><small>${T('Deftere yazıldı')}</small><h3>${T('Yeni tepkime keşfettin!')}</h3></div>${tepkimeHtml(kind)}
        <p class="lore orta">${T('Bundan sonra "Saldır" menüsünde bu tepkimeyi doğuracak hamleler işaretlenir.')}</p>
        <div class="row"><button class="btn main" data-x="close">${T('Devam')}</button></div>`, { locked: true }).onclick = (ev) => { if (ev.target.closest('[data-x]')) { closeModal(); tamam(); } };
    });
  }
}
// Takas: verilen kart yukarı, alınan kart aşağı süzülür (rakip takas ederse tersi)
async function takasGoster(e) {
  const ben = e.side === 'p', gelen = ben ? e.al : e.ver, giden = ben ? e.ver : e.al;
  const st = $('stage'); st.className = 'kart takas'; ses('cevir'); setTimeout(() => ses('nadir', { guc: 0.7 }), 420 * k());
  st.innerHTML = `<div class="tk giden"><small>${T(ben ? 'Verdiğin' : 'Senden aldığı')}</small>${cardHtml(giden)}</div><div class="tk gelen"><small>${T(ben ? 'Aldığın' : 'Sana verdiği')}</small>${cardHtml(gelen)}</div>`;
  st.hidden = false; tw(S, { los: 0.6 }, 200); await wait(2100); st.hidden = true; st.innerHTML = ''; tw(S, { los: 0 }, 400);
}

async function hasar(e) {
  const ad = MONSTERS[monAt(e.side, e.idx).id].ad;
  if (e.bench) {
    G.view.hp[e.side + e.idx] = e.hp; if (e.amount) ses('d_burn', { guc: 0.5 });
    msg(T`Yedekteki ${ad} ${e.amount} hasar aldı.`);
    renderPanel(e.side);
    await wait(450);
    return;
  }
  if (!e.dot) {
    if (G.hamle && e.side !== G.hamle.side) await hamleOyna();
    else if (G.tuzak && e.side !== G.tuzak.side) { const t = G.tuzak; G.tuzak = null; await D.tuzak(t.id, t.side); }
  }
  G.view.hp[e.side + e.idx] = e.hp;
  if (e.side === 'e' && G.view.niyet) { G.view.niyet.hasar += e.amount; renderNiyet(); }
  $('duel').classList.remove('gizli'); if (S.kam.tam) tw(S.kam, { tam: 0 }, 520, 'io');
  const oran = e.amount / maxHp(monAt(e.side, e.idx)), buyuk = e.crit || e.eff > 1 || oran > 0.22;
  const olum = e.hp <= 0 && !e.dot;
  if (olum && gorselVar()) SN.sonVurus();
  ses(e.dot ? `d_${e.dot}` : 'vurus', { guc: 0.6 + oran * 1.6, el: G.lastEl });
  const tepki = gorselVar() ? D.yara(e.side, { guc: Math.min(1.8, 0.55 + oran * 2.6 + (e.crit ? 0.4 : 0)), dot: e.dot, el: G.lastEl }) : anim($(e.side + 'Spr'), 'yuva', 300);
  floatText(e.side, `-${e.amount}`, `dmg ${e.crit ? 'crit' : ''} ${e.eff > 1 ? 'strong' : ''}`);
  anim($(e.side + 'Panel'), 'sars', 400);
  renderPanel(e.side);
  if (e.multi) { msg(T`${ad} ${e.amount} hasar aldı`, false); await wait(230); return; }
  if (e.crit) floatText(e.side, T('Kritik vuruş!'), 'tag good', 48);
  else if (e.eff > 1) floatText(e.side, T('Çok etkili!'), 'tag good', 48);
  else if (e.eff < 1) floatText(e.side, T('Pek etkili değil'), 'tag weak', 48);
  if (e.tep) floatText(e.side, TEPKIME[e.tep].ad, 'tag good', 48);
  const why = (NEDEN[e.dot] ? T(NEDEN[e.dot]) : '') || (e.tep ? ` (${TEPKIME[e.tep].ad})` : '') || (e.eff > 1 ? T(' — çok etkili!') : e.eff < 1 ? T(' — pek etkili değil.') : '');
  msg(`${e.side === 'p' ? T('Senin ') : ''}${T`${ad} ${e.amount} hasar aldı`}${why}${e.notes?.length ? ` [${e.notes.join(', ')}]` : ''}`);
  if (e.notes?.length) floatText(e.side, e.notes[0] + (e.notes.length > 1 ? ` +${e.notes.length - 1}` : ''), 'tag note', 84);
  await tepki;
  await wait(buyuk ? 480 : 360);
}

async function playAll(events) {
  for (const s of ['p', 'e']) G.cekilecek[s] = events.filter((e) => e.t === 'draw' && e.side === s).length;
  for (let i = 0; i < events.length; i++) await playEvent(events[i], i, events);
  G.hamle = G.tuzak = null; G.sifali = false; G.cekilecek = { p: 0, e: 0 };
  $('duel').classList.remove('gizli');
  syncView();
  for (const s of ['p', 'e']) if (G.view.act[s] == null || G.view.hp[s + G.view.act[s]] <= 0) D.kaldir(s);
  render();
  if (G.kesif.length) await kesifGoster();
}

// ---------- akış ----------
async function act(fn) {
  const r = fn();
  if (r.error) { toast(r.error); return false; }
  await playAll(r.events);
  return true;
}

// Boss ikinci aşaması: boss canavarı yarı canın altına inince ara sahne ve alan değişimi
async function faz2Kontrol() {
  const f = G.R.faz2, E = P('e'), boss = E.mons[0];
  if (!f || G.faz2 || !alive(boss) || boss.hp > maxHp(boss) * f.esik) return false;
  G.faz2 = true;
  $('duel').classList.add('gizli');
  await SN.faz2(f.sozler, async () => {
    if (f.alan) { const r = setField(G.st, f.alan, 'e'); for (const e of r) if (e.t === 'msg') G.log.push(e.text); }
    G.arena = null; await renderField(0);
    for (const s of ['p', 'e']) renderSprite(s);
  });
  for (const m of E.mons) if (alive(m)) m.destan = Math.min(DESTAN, m.destan + 30);
  $('duel').classList.remove('gizli');
  muzik('boss2');
  syncView(); render();
  msg(T`${G.R.ad} öfkelendi: takımının destan göstergesi doldu!`);
  return true;
}

// Sıra oyuncuya geçip efektler bitince ekranda bulanıklık, karartma ya da kaymış kamera kalmadığından emin olur
let sakinNo = 0;
async function sakinles() {
  const bu = ++sakinNo; await wait(1300);
  if (bu === sakinNo && !G.busy && G.st && screen.cur === 'duel' && $('sinema').hidden) durult();
}
async function flow() {
  if (G.busy) return;
  G.busy = true;
  try {
    for (;;) {
      const s = G.st;
      if (s.phase === 'over') { G.busy = false; render(); return endDuel(); }
      if (s.phase === 'main' && await faz2Kontrol()) continue;
      if (s.phase === 'replace') {
        const side = s.queue[0];
        if (side === 'e') { await wait(400); await act(() => switchTo(s, 'e', aiReplacement(s, 'e'))); continue; }
        G.busy = false; render(); sakinles(); return askReplace();
      }
      if (s.side === 'e') {
        renderBar();
        await wait(560);
        const a = aiNextAction(s, 'e', G.R.ai);
        const ok = await act(() => uygula(s, 'e', a));
        if (!ok) await act(() => pass(s, 'e'));
        continue;
      }
      break;
    }
  } finally {
    G.busy = false;
  }
  render(); sakinles();
  msg(P('p').noAttack ? T('Canavarın sersem: kart oynayabilir ya da değiştirebilirsin.') : T('Sıra sende: kart oyna ya da saldır.'), false);
}

async function doPlayer(fn) {
  if (G.busy) return;
  closeModal();
  G.busy = true; renderBar();
  const ok = await act(fn);
  G.busy = false;
  if (ok) flow(); else render();
}

// ---------- oyuncu menüleri ----------
function slotButtons(side) {
  return `<div class="bench">${P(side).slots.map((sl, i) => {
    const c = CARDS[sl.id], hidden = sl.down && side === 'e';
    return `<button data-i="${i}">${hidden ? '<div class="cardback kapali"></div>' : kartResmi(sl.id)}
      <span class="info"><b>${hidden ? T('Kapalı kart') : esc(c.ad)}</b><small>${hidden ? T('Ne olduğunu bilmiyorsun') : `${TURLER[c.tur]} · ${esc(c.text)}`}</small></span></button>`;
  }).join('')}</div><div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button></div>`;
}

// Bilinen bir tepkime bu elementle şimdi doğar mı? Oyuncu keşfetmediyse hiçbir şey söylemez.
function tepkimeNotu(el) {
  const kind = tepkimeBul(active(P('e')), el);
  if (!kind || !biliyor(kind)) return '';
  const g = tepkimeGucu(G.st, 'p', kind), t = TEPKIME[kind];
  const ne = { buhar: T`rakip %${Math.round(g * 100)} ıskalar`, patlama: T`+${g} hasar`, ezilme: t.kisa, arinma: T`sana +${g} can`, karaalev: T`${g} hasar, yedeklere de` }[kind];
  return `<span class="tep" style="--c:${TEP_RENK[kind]}">${esc(t.ad)}: ${esc(ne)}</span>`;
}

// Takas: önce elinden vereceğin kart, sonra rakibin kapalı kartlarından biri
function takasSec(hi) {
  const el = P('p').hand, n = Math.min(3, P('e').hand.length);
  modal(`<h3>${T('Hangi kartı vereceksin?')}</h3><p class="lore">${T('İşine yaramayan bir kart seç. Takas yalnız bu düello için geçerli.')}</p>
    <div class="bench">${el.map((id, i) => (i === hi ? '' : `<button data-i="${i}">${kartResmi(id)}<span class="info"><b>${esc(CARDS[id].ad)}</b><small>${TURLER[CARDS[id].tur]} · ${CARDS[id].c} kut · ${esc(CARDS[id].text)}</small></span></button>`)).join('')}</div>
    <div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button></div>`).onclick = (ev) => {
    const b = ev.target.closest('.bench button');
    if (ev.target.closest('[data-x]')) return closeModal();
    if (!b) return;
    const ver = Number(b.dataset.i); ses('sec');
    modal(`<h3>${T`${rAdIn()} elinden birini çek`}</h3><p class="lore">${T`${esc(CARDS[el[ver]].ad)} gidecek. Karşılığında hangisi gelsin?`}</p>
      <div class="cekil">${Array.from({ length: n }, (_, i) => `<button data-i="${i}" aria-label="${T`${i + 1}. kapalı kart`}"><div class="cardback"></div></button>`).join('')}</div>
      <div class="row"><button class="btn" data-x="geri">${T('Geri')}</button></div>`).onclick = (e2) => {
      const c = e2.target.closest('.cekil button');
      if (e2.target.closest('[data-x]')) return takasSec(hi);
      if (c) doPlayer(() => playCard(G.st, 'p', hi, { ver, al: Number(c.dataset.i) }));
    };
  };
}

// Ergenekon'dan Çıkış: yere serilenlerden hangisi dönsün?
function diriltSec(hi) {
  modal(`<h3>${T('Kim geri dönsün?')}</h3><p class="lore">${T('1 canla sahaya çıkar ve sonraki turunun başına kadar hasar almaz.')}</p>
    <div class="bench">${dirilebilir(G.st, 'p').map((i) => { const d = MONSTERS[P('p').mons[i].id]; return `<button data-i="${i}" style="--c:${elRenk(d.el)}">${canavarResmi(P('p').mons[i].id)}<span class="info"><span class="pn"><span class="nm">${esc(d.ad)}</span>${elChip(d.el)}</span><small>${T`${maxHp(P('p').mons[i])} canı vardı · Yedek: ${esc(d.yedek.ad)}`}</small></span></button>`; }).join('')}</div>
    <div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button></div>`).onclick = (ev) => {
    const b = ev.target.closest('.bench button');
    if (b) return doPlayer(() => playCard(G.st, 'p', hi, { dirilt: Number(b.dataset.i) }));
    if (ev.target.closest('[data-x]')) closeModal();
  };
}

function choosePlay(hi) {
  const id = P('p').hand[hi];
  if (CARDS[id].fx.dirilt && dirilebilir(G.st, 'p').length > 1) return diriltSec(hi);
  if (CARDS[id].fx.takas) return takasSec(hi);
  const sec = (baslik, soz, side, anahtar) => {
    modal(`<h3>${baslik}</h3><p class="lore">${soz}</p>${slotButtons(side)}`).onclick = (ev) => {
      const b = ev.target.closest('.bench button');
      if (b) return doPlayer(() => playCard(G.st, 'p', hi, { [anahtar]: Number(b.dataset.i) }));
      if (ev.target.closest('[data-x]')) closeModal();
    };
  };
  if (needsReplace(G.st, 'p', hi)) return sec(T('Hangi kartın yerine?'), T`Kart dizme alanın dolu. Seçtiğin kart alandan kaldırılacak ve yerine ${esc(CARDS[id].ad)} gelecek.`, 'p', 'replace');
  if (needsTarget(G.st, 'p', hi)) return sec(T('Hangi kartı savuracaksın?'), T('Rakibin alanından bir kart seç.'), 'e', 'target');
  doPlayer(() => playCard(G.st, 'p', hi));
}

function openCard(hi) {
  const id = P('p').hand[hi], err = canPlay(G.st, 'p', hi, probe(hi)), cost = cardCost(G.st, 'p', id);
  const note = !err && needsReplace(G.st, 'p', hi) ? `<p class="lore orta">${T('Alan dolu: oynarsan bir kartının yerine geçer.')}</p>` : '';
  const uy = cost < CARDS[id].c ? `<p class="lore orta">${T`Element uyumu: sahadaki canavarınla aynı element, ${CARDS[id].c - cost} kut indirim.`}</p>` : '';
  const adaErr = canSacrifice(G.st, 'p'), tep = CARDS[id].fx.dmg ? tepkimeNotu(CARDS[id].el) : '';
  ses('sec');
  modal(`<div class="cardview">${cardHtml(id, '', cost)}</div>${uy}${tep ? `<p class="orta">${tep}</p>` : ''}
    ${err ? `<p class="why">${esc(err)}</p>` : note}
    <div class="row uc"><button class="btn" data-x="close">${T('Kapat')}</button>
    <button class="btn ada" data-x="ada" ${adaErr || G.busy ? 'disabled' : ''}>${T(P('p').adadi ? 'Adandı' : 'Ada (+1 kut)')}</button>
    <button class="btn main" data-x="play" ${err || G.busy ? 'disabled' : ''}>${T`Oyna (${cost} kut)`}</button></div>`)
    .onclick = (ev) => {
      const x = ev.target.closest('[data-x]')?.dataset.x;
      if (x === 'close') closeModal();
      if (x === 'play') choosePlay(hi);
      if (x === 'ada') { // geri alınamaz: ikinci dokunuşta adanır
        const b = ev.target.closest('[data-x]');
        if (b.dataset.emin) return doPlayer(() => sacrifice(G.st, 'p', hi));
        b.dataset.emin = 1; b.classList.add('kir'); b.textContent = T('Emin misin?');
      }
    };
}

function openMoves() {
  const me = active(P('p')), foe = active(P('e')), d = MONSTERS[me.id];
  const fel = MONSTERS[foe.id].el;
  const uErr = canAttack(G.st, 'p', 'u'), u = d.ult, um = u.p ? elementCarpani(u.el, fel) : 1;
  const ultBtn = `<button class="mv ult" data-i="u" ${uErr ? 'disabled' : ''} style="--c:${elRenk(u.el)}">
    <b>${esc(u.ad)}</b><span class="meta">${elChip(u.el)}<span class="dtag">${uErr ? `%${me.destan}` : T('Hazır')}</span></span>
    <small>${T('Destan hamlesi')} · ${esc(u.text)}${um > 1 ? ` <span class="eff">· ${T('Çok etkili')}</span>` : ''}${uErr ? ` · ${T`Gösterge %${me.destan}: hasar verdikçe ve aldıkça dolar.`}` : ''}</small>${u.p && !uErr ? tepkimeNotu(u.el) : ''}
    <i class="ubar" style="--w:${me.destan}%"></i></button>`;
  ses('sec');
  modal(`<h3>${T`${esc(d.ad)} ne yapsın?`}</h3><div class="moves">${ultBtn}${d.moves.map((mv, i) => {
    const err = canAttack(G.st, 'p', i), m = mv.p ? elementCarpani(mv.el, fel) : 1;
    return `<button class="mv" data-i="${i}" ${err ? 'disabled' : ''} style="--c:${elRenk(mv.el)}">
      <b>${esc(mv.ad)}</b><span class="meta">${elChip(mv.el)}${mv.p ? T`Güç ${mv.p}` : T('Destek')}<span class="costd">${mv.c}</span></span>
      <small>${esc(mv.text)}${m > 1 ? ` <span class="eff">· ${T('Çok etkili')}</span>` : m < 1 ? ` <span class="weak">· ${T('Pek etkili değil')}</span>` : ''}${err ? ` · ${esc(err)}` : ''}</small>${mv.p ? tepkimeNotu(mv.el) : ''}</button>`;
  }).join('')}</div><div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button></div>`)
    .onclick = (ev) => {
      const b = ev.target.closest('.mv');
      if (b && !b.disabled) return doPlayer(() => attack(G.st, 'p', b.dataset.i === 'u' ? 'u' : Number(b.dataset.i)));
      if (ev.target.closest('[data-x]')) closeModal();
    };
}

function benchHtml(replacing) {
  const pl = P('p');
  return `<div class="bench">${pl.mons.map((m, i) => {
    const d = MONSTERS[m.id], err = canSwitch(G.st, 'p', i), tam = maxHp(m), pct = (m.hp / tam) * 100, y = yetenek(m);
    return `<button data-i="${i}" ${err ? 'disabled' : ''} style="--c:${elRenk(d.el)}">${canavarResmi(m.id)}
      <span class="info"><span class="pn"><span class="nm">${esc(d.ad)}</span>${svHtml(m.sv)}${elChip(d.el)}</span>
      <span class="hpbar" style="display:block"><i class="${pct < 25 ? 'low' : pct < 55 ? 'mid' : ''}" style="--w:${pct}%"></i></span>
      <small>${T`${m.hp}/${tam} can`}${i === pl.act ? T(' · sahada') : !alive(m) ? T(' · yere serildi') : ''} · ${T`Destan %${m.destan}`}</small>
      <small>${T('Yedek: ')}${esc(d.yedek.ad)} — ${esc(d.yedek.text)}</small>${y ? `<small>${T('Yetenek: ')}${esc(y.ad)} — ${esc(y.text)}</small>` : ''}</span></button>`;
  }).join('')}</div>${replacing ? '' : `<p class="lore">${T('Değiştirmek turunu bitirir.')}</p><div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button></div>`}`;
}

function openSwitch() {
  ses('sec');
  modal(`<h3>${T('Kimi çağıracaksın?')}</h3>${benchHtml(false)}`).onclick = (ev) => {
    const b = ev.target.closest('.bench button');
    if (b && !b.disabled) return doPlayer(() => switchTo(G.st, 'p', Number(b.dataset.i)));
    if (ev.target.closest('[data-x]')) closeModal();
  };
}

function askReplace() {
  msg(T('Canavarın yere serildi! Yerine kimi çağıracaksın?'), false);
  modal(`<h3>${T('Yeni canavarını seç')}</h3>${benchHtml(true)}`, { locked: true }).onclick = (ev) => {
    const b = ev.target.closest('.bench button');
    if (b && !b.disabled) doPlayer(() => switchTo(G.st, 'p', Number(b.dataset.i)));
  };
}

function openMonster(side) {
  const idx = G.view.act[side];
  if (idx == null) return;
  const m = monAt(side, idx), d = MONSTERS[m.id], sts = statusList(side, m, idx), y = yetenek(m);
  ses('sec');
  closeOn(modal(`<div class="info-mon">${canavarResmi(m.id)}<div><h3 style="margin:0">${esc(d.ad)} ${svHtml(m.sv)}</h3>
    <div style="margin:7px 0">${elChip(d.el)} <span class="chip">${NADIRLIK[d.nadirlik].ad}</span></div><p class="lore" style="margin:0">${esc(d.soz)}</p></div></div>
    <div class="statgrid"><div><b>${simge('can')} ${m.hp}/${maxHp(m)}</b>${T('Can')}</div><div><b>${simge('guc')} ${Math.round(canavarGucu(m.id, m.sv))}</b>${T('Güç')}</div><div><b>${simge('zirh')} ${d.def}</b>${T('Zırh')}</div></div>
    ${sts.length ? `<div class="sts big">${stsHtml(sts)}</div>` : ''}
    <div class="moves">${y ? `<div class="mv duz yet secili"><b>${esc(y.ad)}</b><span class="meta"><span class="dtag">${T('Yetenek')}</span></span><small>${esc(y.text)}</small></div>` : ''}${d.moves.map((mv) => `<div class="mv duz" style="--c:${elRenk(mv.el)}"><b>${esc(mv.ad)}</b>
      <span class="meta">${elChip(mv.el)}${mv.p ? T`Güç ${mv.p}` : T('Destek')}<span class="costd">${mv.c}</span></span><small>${esc(mv.text)}</small></div>`).join('')}
    <div class="mv ult duz" style="--c:${elRenk(d.ult.el)}"><b>${esc(d.ult.ad)}</b><span class="meta"><span class="dtag">${T`Destan %${m.destan}`}</span></span>
      <small>${T('Destan hamlesi')} · ${esc(d.ult.text)} ${T('Kut harcamaz, tuzakları tetiklemez.')}</small><i class="ubar" style="--w:${m.destan}%"></i></div>
    <div class="mv duz"><b>${esc(d.yedek.ad)}</b><span class="meta">${T('Yedek yeteneği')}</span><small>${esc(d.yedek.text)}</small></div></div>
    <div class="row"><button class="btn" data-x="close">${T('Kapat')}</button></div>`));
}

function openSlot(side, i) {
  const sl = P(side).slots[i];
  if (!sl) return;
  const hidden = sl.down && side === 'e' && !reveal();
  closeOn(modal(`${hidden ? `<h3>${T('Kapalı kart')}</h3><div class="cardview"><div class="cardback"></div></div><p class="lore orta">${T('Rakibin kapalı dizdiği bir kart. Muhtemelen bir tuzak... Saldırırsan açılabilir. Kasırga ile savurabilirsin.')}</p>`
    : `<div class="cardview">${cardHtml(sl.id)}</div>${sl.down ? `<p class="lore orta">${T('Kapalı dizildi; koşulu gerçekleşince açılacak.')}</p>` : ''}`}
    <div class="row"><button class="btn" data-x="close">${T('Kapat')}</button></div>`));
}

// Destek etkileri: yedek yetenekleri (kimden geldiği), sürekli kartlar, alan
function openEffects(side) {
  const pl = P(side), idx = G.view.act[side];
  const bench = pl.mons.map((m, i) => ({ m, i })).filter(({ i }) => i !== idx);
  const cards = pl.slots.filter((sl) => !sl.down);
  const f = G.st.field;
  closeOn(modal(`<h3>${side === 'p' ? T('Senin destek etkilerin') : T`${rAdIn()} destek etkileri`}</h3>
    <h4 class="sub">${T('Yedek yetenekleri')}</h4>
    <div class="effs">${bench.map(({ m }) => {
      const d = MONSTERS[m.id], on = alive(m);
      return `<div class="eff ${on ? '' : 'off'}">${canavarResmi(m.id)}<div><b>${esc(d.yedek.ad)}</b> <small>· ${esc(d.ad)}${on ? '' : T(' · yere serildi, etkisiz')}</small><p>${esc(d.yedek.text)}</p></div></div>`;
    }).join('') || `<p class="lore">${T('Yedekte canavar yok.')}</p>`}</div>
    <h4 class="sub">${T('Sürekli kartlar')}</h4>
    <div class="effs">${cards.map((sl) => `<div class="eff">${kartResmi(sl.id)}<div><b>${esc(CARDS[sl.id].ad)}</b><p>${esc(CARDS[sl.id].text)}</p></div></div>`).join('') || `<p class="lore">${T('Alanda açık kart yok.')}</p>`}</div>
    <h4 class="sub">${T('Savaş alanı')}</h4>
    <div class="effs">${f ? `<div class="eff">${kartResmi(f.id)}<div><b>${esc(CARDS[f.id].ad)}</b> <small>· ${f.owner === 'p' ? T('senin kartın, iki tarafı da etkiler') : T`${rAdIn()} kartı, iki tarafı da etkiler`}</small><p>${esc(CARDS[f.id].text)}</p></div></div>` : `<p class="lore">${T`${esc(G.R.bolge)}: özel etki yok.`}</p>`}</div>
    <div class="row"><button class="btn" data-x="close">${T('Kapat')}</button></div>`));
}

function openLog() {
  modal(`<h3>${T('Olay geçmişi')}</h3><ol class="log">${G.log.slice().reverse().map((t) => `<li class="${t.startsWith('—') ? 'turn' : ''}">${esc(t)}</li>`).join('')}</ol>
    <div class="row"><button class="btn" data-x="defter">${T('Defter')}</button><button class="btn" data-x="close">${T('Kapat')}</button></div>`).onclick = (ev) => {
    const x = ev.target.closest('[data-x]')?.dataset.x;
    if (x === 'defter') openDefter();
    if (x === 'close') closeModal();
  };
}

function openDefter() { ses('sec'); closeOn(modal(`${defterHtml()}<div class="row"><button class="btn main" data-x="close">${T('Kapat')}</button></div>`)); }

// Ağız değişince açık ekran yeni sözlerle baştan çizilir; animasyon sürerken yalnız paneller yenilenir
function dilDegis(yeni) {
  dilAyarla(yeni);
  if (G.st && screen.cur === 'duel') {
    G.st.players.e.name = G.R.ad; rakipYaz();
    for (const s of ['p', 'e']) { $(s + 'Panel').dataset.key = ''; if (G.view) renderPanel(s); }
    if (!G.busy) { render(); msg(T(P('p').noAttack ? 'Canavarın sersem: kart oynayabilir ya da değiştirebilirsin.' : 'Sıra sende: kart oyna ya da saldır.'), false); }
  } else ekranYenile();
}

function ayarlar() {
  const ac = (v) => T(v ? 'Açık' : 'Kapalı');
  modal(`<h3>${T('Ayarlar')}</h3><h4 class="sub">${T('Animasyon hızı')}</h4><div class="speeds">${Object.entries(HIZLAR).map(([key, [ad]]) =>
    `<button class="btn ${key === speed.hiz ? 'main' : ''}" data-v="${key}">${T(ad)}</button>`).join('')}</div>
    <h4 class="sub">${T('Oyunun ağzı')}</h4><div class="diller">${Object.entries(DILLER).map(([key, ad]) =>
    `<button class="btn ${key === dil() ? 'main' : ''}" data-dil="${key}" aria-pressed="${key === dil()}">${ad}</button>`).join('')}</div>
    <p class="dil-ornek">“${T('Sıra sende: kart oyna ya da saldır.')}”</p>
    <h4 class="sub">${T('Ses')}</h4>
    <div class="ayar"><span>${T('Efekt sesleri')}</span><button class="btn ${sesAcik() ? 'main' : ''}" data-s="ses">${ac(sesAcik())}</button></div>
    <div class="ayar"><span>${T('Müzik')}</span><button class="btn ${muzikAcik() ? 'main' : ''}" data-s="muzik">${ac(muzikAcik())}</button></div>
    <div class="row"><button class="btn" data-x="close">${T('Tamam')}</button></div>`).onclick = (ev) => {
    const b = ev.target.closest('[data-v]'), s = ev.target.closest('[data-s]'), d = ev.target.closest('[data-dil]');
    if (d) { dilDegis(d.dataset.dil); return ayarlar(); }
    if (b) { setSpeed(b.dataset.v); return ayarlar(); }
    if (s) { sesAyarla(s.dataset.s, s.dataset.s === 'ses' ? !sesAcik() : !muzikAcik()); return ayarlar(); }
    if (ev.target.closest('[data-x]')) closeModal();
  };
}

// ---------- rakiple konuşma ----------
const RAKIP_ISIK = { avci: '#ffb648', aysu: '#4fd6ff', karakam: '#b46bff', ergene: '#ff7a2a', ayaz: '#9fe8ff', erlik: '#ff3b1f' };
const SES_TONU = { avci: 0.95, aysu: 1.55, karakam: 0.8, ergene: 0.68, ayaz: 1.18, erlik: 0.5 }; // konuşma sesinin kalınlığı
// anlatan verilirse büst yerine anlatıcı konuşur, arkadaki sahne açık kalır
function scene(lines, { buttons, R = G.R, hal = '', anlatan = null } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = `scene ${anlatan ? 'anlatan' : R.boss ? 'boss' : ''} ${hal}`; wrap.style.setProperty('--isik', RAKIP_ISIK[R.id]);
    const kim = anlatan || R;
    wrap.innerHTML = `${anlatan ? '' : `<div class="sc-isik"></div><div class="sc-kisi"><img class="kam" src="gorsel/${R.boss ? 'canavar/erlik' : `rakip/${R.id}`}_p.webp" alt=""></div>`}<div class="dlg"><b>${esc(kim.ad)}</b><small>${esc(kim.unvan)}</small><p></p><div class="tap">${T('Devam ▸')}</div></div>`;
    $('app').append(wrap);
    const p = wrap.querySelector('p');
    let i = 0, typing = null;
    const typeLine = (text) => {
      sustur(); let n = 0;
      // Kalan yazı görünmeden yerini tutar; sözcükler yazılırken satır değiştirmez
      const a = document.createElement('span'), b = document.createElement('span');
      b.style.visibility = 'hidden'; b.textContent = text; p.replaceChildren(a, b);
      wrap.classList.add('konusur');
      typing = setInterval(() => {
        a.textContent = text.slice(0, ++n); b.textContent = text.slice(n);
        if (n % 3 === 1 && /\p{L}/u.test(text[n - 1])) ses('konus', { hiz: anlatan ? 0.94 : SES_TONU[R.id] || 1, guc: 0.8 });
        if (n >= text.length) sustur();
      }, 24 * k());
    };
    const sustur = () => { clearInterval(typing); typing = null; wrap.classList.remove('konusur'); };
    const finish = (val) => { sustur(); wrap.classList.add('git'); setTimeout(() => wrap.remove(), 240); resolve(val); };
    const next = () => {
      if (typing) { sustur(); p.textContent = lines[i - 1]; return; }
      if (i < lines.length) { typeLine(lines[i++]); return; }
      if (!buttons) finish();
    };
    wrap.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-v]');
      if (b) return finish(b.dataset.v);
      next();
    });
    if (buttons) wrap.querySelector('.tap').outerHTML = `<div class="row">${buttons.map(([v, t, cls]) => `<button class="btn ${cls || ''}" data-v="${v}">${T(t)}</button>`).join('')}</div>`;
    next();
  });
}

const rakipYaz = () => { $('eWho').innerHTML = `<span class="madalyon od">${rakipResmi(G.R.id)}</span><span>${esc(G.R.ad)}</span>`; };
// WebGL yoksa düellonun arkasına harita resmi konur
const manzaraKoy = (R) => { if (!gorselVar()) $('duel').style.background = `linear-gradient(#04090b99, #04090b22 18% 44%, #04090b 57%), url(gorsel/harita/${RAKIP_ARENA[R.id]}.webp) center top / auto 58% no-repeat #04090b`; };
async function startDuel(team, deck, R) {
  G.busy = true; G.team = team; G.deck = deck; G.R = R; G.faz2 = false; G.arena = null;
  await duelloYukle(R, team, deck); manzaraKoy(R);
  const { state, events } = newDuel({
    pName: 'Sen', eName: R.ad, pTeam: takimKur(profil(), team), eTeam: rakipTakimi(profil(), R),
    pDeck: deck, eDeck: R.deste, seed: Date.now(), eOpts: R.eOpts || {},
  });
  G.st = state; G.log = [];
  G.view = { act: { p: null, e: null }, hp: {}, g: {}, niyet: null }; G.kesif = [];
  show('duel');
  $('duel').classList.add('gizli');
  rakipYaz();
  msg('', false);
  for (const side of ['p', 'e']) { renderSprite(side); $(side + 'Panel').dataset.key = ''; }
  render();
  alanAyarla($('arena'));
  muzik(R.boss ? 'boss' : 'savas');
  await SN.duelloGiris(R, arenaAdi(), team[0]);
  await scene(R.giris);
  $('duel').classList.remove('gizli');
  ses('duello');
  await stage('<div class="rays"></div>', 1050, { banner: T('Düello!'), color: 'var(--gold)', cls: 'light' });
  await playAll(events);
  G.busy = false;
  flow();
}

async function endDuel() {
  const won = G.st.winner === 'p', R = G.R;
  const o = odul(won, R, G.team);
  $('duel').classList.add('gizli');
  muzik(won && !R.boss ? 'zafer' : null); ses(won ? (R.boss ? 'gurultu' : 'zafer') : 'yenilgi');
  const destan = won && R.boss;
  if (destan) { await scene([R.zafer], { hal: 'yenik' }); await SN.final(G.team); muzik('zafer'); } // müzik, finalde gün doğarken girer
  else await SN.sonuc(won);
  await stage(`<div class="rays"></div><div class="reward">${T`+${o.akce} akçe`}${o.ilk ? T(' · ilk zafer ödülü') : ''}</div>${puanHtml(o.gelisim)}`, 2900, { banner: T(destan ? 'Büyük zafer!' : won ? 'Zafer!' : 'Yenilgi...'), color: won ? 'var(--gold)' : 'var(--red)' });
  if (o.kart) { ses('odul'); await stage(`<div class="rays"></div><div class="big flip">${cardHtml(o.kart)}</div>`, 2300, { banner: T('Ödül kartı!'), color: 'var(--gold)' }); }
  if (o.canavar) { ses('odul'); await stage(`<div class="rays"></div><div class="big flip">${monCardHtml(o.canavar)}</div>`, 2700, { banner: T('Yeni canavar!'), color: elRenk(MONSTERS[o.canavar].el) }); }
  await seviyeGoster(o.gelisim);
  const ek = [o.kart ? T`${CARDS[o.kart].ad} koleksiyonuna eklendi.` : '', o.canavar ? T`${MONSTERS[o.canavar].ad} artık takımına katılabilir.` : ''].filter(Boolean).join(' ');
  if (destan) tw(S.kam, { oy: -78 }, 900, 'io'); // takım, yazı kutusunun üstünde kalsın
  const soz = destan ? T('Yedi boy bu destanı söyleyecek: yeraltına inen, Erlik Han\'ı dize getiren kamın destanını.') : won ? R.zafer : R.yenilgi;
  const v = await scene([soz + (ek ? ` (${ek})` : '')],
    { hal: won ? 'yenik' : 'galip', anlatan: destan ? { ad: 'Ozan', unvan: T('Bozkırın hafızası') } : null, buttons: [['again', 'Tekrar', 'main'], ['map', 'Yolculuk'], ['deck', 'Deste'], ['pack', 'Paketler']] });
  G.st = null; $('duel').classList.remove('gizli');
  if (v === 'again') startDuel(G.team, G.deck, R);
  else if (v === 'pack') paketler();
  else if (v === 'deck') deste();
  else harita();
}

// ---------- olaylar ----------
$('bHelp').onclick = () => {
  closeOn(modal(`${$(dil() === 'destan' ? 'helpTplD' : 'helpTpl').innerHTML}<div class="row"><button class="btn main" data-x="close">${T('Anladım')}</button></div>`));
};
$('bDefter').onclick = openDefter;
$('hand').onclick = (ev) => { const c = ev.target.closest('.hc'); if (c && !G.busy) openCard(Number(c.dataset.i)); };
$('bAtk').onclick = () => !G.busy && openMoves();
$('bSw').onclick = () => !G.busy && openSwitch();
$('bEnd').onclick = () => doPlayer(() => pass(G.st, 'p'));
$('msg').onclick = openLog;
$('bSpeed').onclick = $('bSpeed0').onclick = ayarlar;
$('bOpen').onclick = async () => { await SN.acilis(); menu(); };
for (const side of ['p', 'e']) {
  $(side + 'Spr').onclick = () => openMonster(side);
  $(side + 'Panel').onclick = (ev) => (ev.target.closest('.yedek') ? openEffects(side) : openMonster(side));
  $(side + 'Slots').onclick = (ev) => { const sl = ev.target.closest('.slot.full'); if (sl) openSlot(side, Number(sl.dataset.i)); };
}
for (const id of ['hand', 'pSlots', 'eSlots']) {
  $(id).addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role=button]')) { ev.preventDefault(); ev.target.click(); } });
}
addEventListener('resize', () => { if (screen.cur === 'duel') { alanAyarla($('arena')); if (G.st && gorselVar()) { konumla('e'); konumla('p'); } } });

// ---------- başlangıç ve yeniden yüklemede kaldığı yerden devam ----------
S.k = k;
screen.degisti = (scr) => SN.sahneEkran(scr);
function ekranYenile() { if (['title', 'deste', 'paket', 'harita'].includes(screen.cur)) ({ title: menu, deste, paket: paketler, harita })[screen.cur](); }
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ scr: screen.cur, st: G.st, team: G.team, deck: G.deck, log: G.log, rid: G.R.id, faz2: G.faz2 }));
yukleYerel();
initMeta({ startDuel });
bulutaBaglan(ekranYenile);
const start = async (d = {}) => {
  await sahneBaslat($('sahne'));
  if (d.st && d.scr === 'duel') {
    G.st = d.st; G.team = d.team; G.deck = d.deck; G.log = d.log || [];
    for (const y of ['p', 'e']) for (const m of G.st.players[y].mons) m.hp = Math.min(m.hp, maxHp(m)); // eski sürümden kalan düello
    G.R = RAKIPLER.find((r) => r.id === d.rid) || RAKIPLER[0]; G.faz2 = !!d.faz2;
    await duelloYukle(G.R, G.team, G.deck); manzaraKoy(G.R);
    syncView(); show('duel'); alanAyarla($('arena'));
    rakipYaz();
    renderSprite('p'); renderSprite('e'); render();
    flow();
  } else if (d.scr === 'deste' || d.scr === 'pick') deste();
  else if (d.scr === 'paket') paketler();
  else if (d.scr === 'harita') harita();
  else if (d.scr || SN.acilisIzlendi()) menu();
  else { await SN.acilis(); menu(); }
};
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});

// Test ve hata ayıklama için
window.__destan = { G, render, S, SN, D, muzik };
