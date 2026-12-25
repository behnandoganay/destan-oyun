// Düello kuralları. Arayüzden bağımsız, saf mantık: durum (state) düz bir JSON
// nesnesidir; her eylem durumu değiştirir ve arayüzün oynatacağı olayları (events) döndürür.
import { MONSTERS, CARDS, TEPKIME, UYUM_INDIRIM, SEVIYE, YETENEK, elementCarpani, iyelik } from './data.js';
import { T } from './dil.js';

export const MAX_KUT = 6;
export const MAX_SLOT = 3;
export const MAX_EL = 8;
export const DESTAN = 100; // destan göstergesi dolum değeri
const YANIK = 8, ZEHIR = 10, KAPAN = 15;
// Boss niyeti: büyük hamle bir tur önceden duyurulur. `esik` kadar hasar ya da sersemletme onu bozar.
// guc: duyurulan hamlenin çarpanı, kalan: bozulunca göstergede kalan, dolum: duyuran canavarın göstergesine her tur eklenen.
export const NIYET = { esik: 60, guc: 1.6, kalan: 50, dolum: 14 };

export const opp = (side) => (side === 'p' ? 'e' : 'p');
export const active = (P) => P.mons[P.act];
export const alive = (m) => m.hp > 0;
export const monName = (m) => MONSTERS[m.id].ad;
// Seviyeyle büyüyen değerler (sv: 0-3) ve seçilmiş yetenek (yt: 0/1, yoksa null)
export const canavarCani = (id, sv = 0) => Math.round(MONSTERS[id].hp * (1 + SEVIYE.guc * sv));
export const canavarGucu = (id, sv = 0) => MONSTERS[id].atk * (1 + SEVIYE.guc * sv);
export const maxHp = (m) => canavarCani(m.id, m.sv);
export const yetenek = (m) => (m.yt == null ? null : YETENEK[m.id][m.yt]);
const yfx = (m) => yetenek(m)?.fx || {};

// --- rastgelelik (tohumlu, testlerde tekrarlanabilir) ---
export function rand(s) {
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function mkPlayer(side, name, team, deck, { kutBonus = 0, destan = 0, niyet = null } = {}) {
  return {
    side, name, kutBonus, niyetli: niyet, adadi: false,
    // Takım üyesi yalnız kimlik ya da { id, sv, yt } olabilir
    mons: team.map((x) => (typeof x === 'string' ? { id: x } : x)).map(({ id, sv = 0, yt = null }) => ({ id, sv, yt, hp: canavarCani(id, sv), st: { burn: 0, poison: 0, stun: 0, sarsik: 0, buhar: 0 }, mods: [], destan })),
    act: 0, deck: [...deck], hand: [], slots: [], kut: 0, turns: 0, noAttack: false, lastSwitch: -9,
  };
}

// eOpts: rakibin (boss) avantajları { kutBonus: her tur fazladan kut, destan: başlangıç göstergesi,
// niyet: destan hamlesini bir tur önceden duyuran canavarın kimliği }
export function newDuel({ pName = 'Sen', eName = 'Rakip', pTeam, eTeam, pDeck, eDeck, seed = Date.now(), eOpts = {} }) {
  const s = {
    seed: seed | 0 || 1, side: 'p', phase: 'main', winner: null, field: null,
    queue: [], after: null, round: 0,
    players: { p: mkPlayer('p', pName, pTeam, pDeck), e: mkPlayer('e', eName, eTeam, eDeck, eOpts) },
  };
  const ev = [];
  for (const side of ['p', 'e']) {
    const P = s.players[side];
    shuffle(s, P.deck);
    for (let i = 0; i < 4; i++) drawCard(s, side, ev, true);
  }
  ev.push({ t: 'summon', side: 'e', idx: 0, id: s.players.e.mons[0].id, hp: s.players.e.mons[0].hp });
  ev.push({ t: 'summon', side: 'p', idx: 0, id: s.players.p.mons[0].id, hp: s.players.p.mons[0].hp });
  girdi(s, 'e', ev); girdi(s, 'p', ev);
  startTurn(s, 'p', ev);
  return { state: s, events: ev };
}

// --- yardımcılar ---
export function stat(m, key) {
  let v = key === 'atk' ? canavarGucu(m.id, m.sv) : MONSTERS[m.id][key];
  for (const mod of m.mods) if (mod.stat === key) v *= mod.mult;
  return v;
}
function auras(P, key) {
  return P.slots.filter((sl) => !sl.down && CARDS[sl.id].fx[key] !== undefined).map((sl) => CARDS[sl.id].fx[key]);
}
// Kaynağıyla birlikte (açıklama notları için)
function aurasN(P, key) {
  return P.slots.filter((sl) => !sl.down && CARDS[sl.id].fx[key] !== undefined).map((sl) => ({ v: CARDS[sl.id].fx[key], ad: CARDS[sl.id].ad }));
}
const fieldFx = (s) => (s.field ? CARDS[s.field.id].fx.field : null);

// Kartın bu durumdaki kut bedeli (element uyumu indirimi dahil)
export function cardCost(s, side, id) {
  const c = CARDS[id], P = s.players[side], m = active(P);
  const uyum = m && alive(m) && MONSTERS[m.id].el === c.el;
  return Math.max(0, c.c - (uyum ? UYUM_INDIRIM : 0));
}
export const hasUyum = (s, side, id) => cardCost(s, side, id) < CARDS[id].c;
const ben = (P) => P.side === 'p';
function log(ev, text) { ev.push({ t: 'msg', text }); }
// Yeteneğin işlediğini duyurur
function yetenekYaz(s, side, idx, ev) {
  const m = s.players[side].mons[idx], y = yetenek(m);
  ev.push({ t: 'yetenek', side, idx, ad: y.ad });
  log(ev, `${monName(m)}: ${y.ad}!`);
}
// Canavar sahaya çıktı. Aynı turda çıkıp geri dönen canavarın giriş yetenekleri yenilenmez.
function girdi(s, side, ev) {
  const P = s.players[side], m = active(P), y = yfx(m);
  if (!alive(m) || m.cikis === P.turns) return;
  m.ilkDarbe = !!y.ilkDarbe; m.ilkVurus = !!y.girisVurus;
  if (y.giris && alive(active(s.players[opp(side)]))) { yetenekYaz(s, side, P.act, ev); addMod(s, opp(side), y.giris, ev); }
}
// Yere serilen her canavar, sahadaki ruh toplayıcıların göstergesini doldurur (Ruh Haracı)
function ruhHaraci(s, ev) {
  for (const side of ['p', 'e']) {
    const P = s.players[side], m = active(P), n = yfx(m).olumGosterge;
    if (n && alive(m) && m.destan < DESTAN) { yetenekYaz(s, side, P.act, ev); addGauge(s, side, n, ev); }
  }
}
// Vuran saldırının (hamle ya da destan hamlesi) ardından işleyen yetenekler
function saldiriSonrasi(s, side, foe, dealt, ult, ev) {
  const P = s.players[side], F = opp(side), D = s.players[F], m = active(P), y = yfx(m), d = yfx(foe);
  m.ilkVurus = false; foe.ilkDarbe = false;
  if (y.ikinci && !ult && dealt > 0 && alive(foe) && rand(s) < y.ikinci.sans) { yetenekYaz(s, side, P.act, ev); damage(s, F, Math.max(1, Math.round(dealt * y.ikinci.oran)), ev); }
  if (y.av && !alive(foe) && alive(m)) { yetenekYaz(s, side, P.act, ev); heal(s, side, y.av, ev); }
  if (d.diken && alive(foe) && alive(m) && rand(s) < d.diken.sans) {
    yetenekYaz(s, F, D.act, ev);
    if (d.diken.poison) addStatus(s, side, 'poison', d.diken.poison, ev);
    if (d.diken.foe) addMod(s, side, d.diken.foe, ev);
  }
}

// Yedekteki (sahada olmayan, ayakta) canavarların pasif destek değerleri
export function benchFx(P, key) {
  return P.mons.filter((m, i) => (i !== P.act || yfx(m).kendiYedek) && alive(m) && MONSTERS[m.id].yedek?.fx[key] !== undefined)
    .map((m) => ({ v: MONSTERS[m.id].yedek.fx[key], m }));
}
const sum = (arr) => arr.reduce((a, x) => a + x.v, 0);

function addGauge(s, side, amount, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m) || m.destan >= DESTAN || amount <= 0) return;
  m.destan = Math.min(DESTAN, m.destan + Math.round(amount));
  const full = m.destan >= DESTAN;
  ev.push({ t: 'gauge', side, idx: P.act, val: m.destan, full });
  if (full) log(ev, T`${monName(m)} için destan göstergesi doldu!`);
}

function drawCard(s, side, ev, silent = false) {
  const P = s.players[side];
  if (!P.deck.length) {
    // Yorgunluk: deste bitince her çekişte artan hasar (sonsuz düelloyu önler)
    P.fatigue = (P.fatigue || 0) + 1;
    log(ev, ben(P) ? T`Desten bitti! Yorgunluk ${P.fatigue * 5} hasar verdi.` : T`${P.name}: deste bitti! Yorgunluk ${P.fatigue * 5} hasar verdi.`);
    damage(s, side, P.fatigue * 5, ev, { dot: 'fatigue' });
    return;
  }
  if (P.hand.length >= MAX_EL) { P.deck.pop(); if (!silent) log(ev, ben(P) ? T('Elin dolu, çektiğin kart yandı.') : T`${P.name}: el dolu, çekilen kart yandı.`); return; }
  P.hand.push(P.deck.pop());
  if (!silent) ev.push({ t: 'draw', side });
}

// Hasar hesabı. fixed: büyü kartı gibi sabit güçlü hasarlar (statlardan etkilenmez).
export function calcDamage(s, atkSide, power, el, { fixed = false, roll = true } = {}) {
  const A = s.players[atkSide], D = s.players[opp(atkSide)];
  const am = active(A), dm = active(D);
  const eff = elementCarpani(el, MONSTERS[dm.id].el);
  let mult = eff;
  const notes = [];
  const f = fieldFx(s);
  if (f) {
    const ad = CARDS[s.field.id].ad;
    if (f.els.includes(el)) { mult *= f.mult; notes.push(`${ad} +%${Math.round((f.mult - 1) * 100)}`); }
    if (f.weak?.includes(el)) { mult *= 0.8; notes.push(`${ad} −%20`); }
  }
  for (const a of aurasN(A, 'aura')) if (a.v.el === el) { mult *= a.v.mult; notes.push(`${a.ad} +%${Math.round((a.v.mult - 1) * 100)}`); }
  let base = fixed ? power : (power * stat(am, 'atk')) / stat(dm, 'def') * 0.5;
  if (!fixed) for (const b of benchFx(A, 'atkMult')) { base *= b.v; notes.push(`${MONSTERS[b.m.id].yedek.ad} (${monName(b.m)}) +%${Math.round((b.v - 1) * 100)}`); }
  if (!fixed) for (const b of benchFx(D, 'incoming')) { base *= b.v; notes.push(`${MONSTERS[b.m.id].yedek.ad} (${monName(b.m)}) −%${Math.round((1 - b.v) * 100)}`); }
  const guclen = (kat, m) => { base *= kat; notes.push(`${yetenek(m).ad} ${kat < 1 ? '−' : '+'}%${Math.round(Math.abs(kat - 1) * 100)}`); };
  const y = yfx(am), yd = yfx(dm);
  if (!fixed) {
    if (y.yalniz && A.mons.filter(alive).length === 1) guclen(y.yalniz, am);
    if (y.dusukCan && am.hp < maxHp(am) / 2) guclen(y.dusukCan, am);
    if (y.girisVurus && am.ilkVurus) guclen(y.girisVurus, am);
    if (y.durumVurus?.burn && dm.st.burn > 0) guclen(y.durumVurus.burn, am);
    if (y.durumVurus?.stun && sersem(dm)) guclen(y.durumVurus.stun, am);
    if (yd.ilkDarbe && dm.ilkDarbe) guclen(yd.ilkDarbe, dm);
  }
  if (yd.alanZirh && s.field?.id === yd.alanZirh.alan) guclen(yd.alanZirh.mult, dm);
  let crit = false;
  if (!fixed && roll) {
    if (rand(s) < 0.1) { crit = true; mult *= 1.3; }
    mult *= 0.9 + rand(s) * 0.1;
  } else if (!fixed) mult *= 0.95;
  let dmg = Math.round(base * mult);
  for (const a of aurasN(D, 'armor')) { dmg -= a.v; notes.push(`${a.ad} −${a.v}`); }
  for (const b of benchFx(D, 'armor')) { dmg -= b.v; notes.push(`${MONSTERS[b.m.id].yedek.ad} (${monName(b.m)}) −${b.v}`); }
  return { dmg: Math.max(1, dmg), eff, crit, notes };
}

// Ergenekon'dan yeni çıkan canavar, sahibinin sonraki turuna kadar hasar da kötü durum da almaz
function korundu(s, side, idx, ev) {
  ev.push({ t: 'koru', side, idx });
  log(ev, T`${monName(s.players[side].mons[idx])} demir dağın korumasında: hasar almadı.`);
  return 0;
}

// Yedekteki bir canavara doğrudan hasar (Erlik'in Hükmü gibi)
function benchDamage(s, side, idx, amount, ev) {
  const m = s.players[side].mons[idx];
  if (!alive(m)) return;
  if (m.koruma) return korundu(s, side, idx, ev);
  const real = Math.min(m.hp, amount);
  m.hp -= real;
  ev.push({ t: 'dmg', side, idx, amount: real, hp: m.hp, bench: true });
  if (m.hp <= 0) { log(ev, T`Yedekteki ${monName(m)} yere serildi!`); ruhHaraci(s, ev); }
}

function damage(s, side, amount, ev, extra = {}) {
  const P = s.players[side], m = active(P);
  if (!alive(m)) return 0;
  if (m.koruma) return korundu(s, side, P.act, ev);
  if (m.sonKor === 1) return 0; // Son Kor bir kez işledi: sıradaki turun başına kadar korur
  const kor = amount >= m.hp && yfx(m).sonKor && !m.sonKor, real = kor ? m.hp - 1 : Math.min(m.hp, amount);
  m.hp -= real;
  ev.push({ t: 'dmg', side, idx: P.act, amount: real, hp: m.hp, ...extra });
  if (kor) { m.sonKor = 1; yetenekYaz(s, side, P.act, ev); }
  if (m.hp > 0 && extra.dot !== 'fatigue' && !extra.bench) addGauge(s, side, real * 0.35, ev);
  if (m.niyet) {
    m.niyet.hasar += real;
    if (m.hp <= 0) m.niyet = null;
    else if (m.niyet.hasar >= NIYET.esik) niyetBoz(s, side, ev, 'hasar');
  }
  if (m.hp <= 0) {
    ev.push({ t: 'faint', side, idx: P.act });
    log(ev, T`${monName(m)} yere serildi!`);
    ruhHaraci(s, ev);
    // Öç Ateşi gibi "yere serilince" tuzakları
    if (springTrap(s, side, 'faint', ev)) {
      const F = opp(side);
      if (alive(active(s.players[F]))) {
        const r = calcDamage(s, side, 40, 'od', { fixed: true });
        damage(s, F, r.dmg, ev, { eff: r.eff, notes: r.notes });
      }
    }
  }
  return real;
}

// Duyurulmuş büyük hamleyi bozar: gösterge de geri düşer
function niyetBoz(s, side, ev, neden) {
  const P = s.players[side], m = active(P);
  if (!m.niyet) return;
  m.niyet = null;
  m.destan = Math.min(m.destan, NIYET.kalan);
  ev.push({ t: 'niyetBoz', side, idx: P.act, neden });
  ev.push({ t: 'gauge', side, idx: P.act, val: m.destan, full: false });
  log(ev, T`${monName(m)} büyük hamlesini yapamadı!`);
}

// --- element tepkimeleri ---
// `el` elementli bir vuruş `foe` canavarında hangi tepkimeyi doğurur? (yoksa null)
export const sersem = (m) => !!(m.st.stun || m.st.sarsik);
export function tepkimeBul(foe, el) {
  for (const [k, t] of Object.entries(TEPKIME)) if (t.el === el && (t.durum === 'stun' ? sersem(foe) : foe.st[t.durum] > 0)) return k;
  return null;
}
// Tepkimenin bu andaki büyüklüğü. vurulan: tepkimeyi doğuran vuruşun hasarı
export function tepkimeGucu(s, side, kind, vurulan = 0) {
  const t = TEPKIME[kind], P = s.players[side], st = active(s.players[opp(side)]).st;
  const kat = auras(P, 'tepkime').reduce((a, v) => a * v, 1);
  if (kind === 'buhar') return Math.min(0.9, t.sans * kat);
  const temel = kind === 'ezilme' ? vurulan : t.durum === 'burn' ? st.burn * YANIK : st.poison * (ZEHIR + sum(benchFx(P, 'poisonBonus')));
  return Math.max(1, Math.round(temel * t.oran * kat));
}
// side: vuran taraf. Durum her zaman tükenir; rakip bu vuruşla yere serildiyse yalnız Arınma ve Kara Alev işler.
function tepkimeUygula(s, side, kind, vurulan, ev) {
  if (!kind || s.phase === 'over') return;
  const F = opp(side), P = s.players[side], D = s.players[F], m = active(P), foe = active(D);
  const ayakta = alive(foe);
  if (!ayakta && !(kind === 'arinma' && alive(m)) && !(kind === 'karaalev' && D.mons.some(alive))) return;
  const guc = tepkimeGucu(s, side, kind, vurulan), t = TEPKIME[kind];
  if (t.durum === 'stun') foe.st.stun = foe.st.sarsik = 0; else foe.st[t.durum] = 0;
  ev.push({ t: 'tepkime', side, kind });
  log(ev, T`Tepkime: ${t.ad}!`);
  if (kind === 'buhar') { foe.st.buhar = Math.round(guc * 100); ev.push({ t: 'status', side: F, idx: D.act, kind: 'buhar' }); log(ev, T`${monName(foe)} buharın içinde kaldı.`); }
  else if (kind === 'arinma') heal(s, side, guc, ev);
  else if (kind === 'karaalev') {
    D.mons.forEach((x, i) => { if (i !== D.act) benchDamage(s, F, i, guc, ev); });
    if (ayakta) damage(s, F, guc, ev, { tep: kind });
  } else damage(s, F, guc, ev, { tep: kind });
}

// Sahibinin kapalı tuzaklarından tetikleyiciye uyan ilkini açar (Kaf Dağı'nda tuzak açılmaz).
function findTrap(s, owner, trigger) {
  if (fieldFx(s)?.noTraps) return -1;
  return s.players[owner].slots.findIndex((sl) => sl.down && CARDS[sl.id].tur === 'tuzak' && (CARDS[sl.id].fx.trigger || 'attack') === trigger);
}
function springTrap(s, owner, trigger, ev) {
  const i = findTrap(s, owner, trigger);
  if (i < 0) return null;
  const trap = s.players[owner].slots.splice(i, 1)[0];
  ev.push({ t: 'trap', side: owner, id: trap.id });
  log(ev, ben(s.players[owner]) ? T`Tuzağın açıldı: ${CARDS[trap.id].ad}!` : T`${s.players[owner].name} tuzak kartını açtı: ${CARDS[trap.id].ad}!`);
  return trap;
}
function heal(s, side, amount, ev, idx = s.players[side].act) {
  const m = s.players[side].mons[idx];
  if (!alive(m)) return;
  const real = Math.min(maxHp(m) - m.hp, Math.round(amount));
  if (real <= 0) return;
  m.hp += real;
  ev.push({ t: 'heal', side, idx, amount: real, hp: m.hp });
}
function addMod(s, side, mod, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m) || (m.koruma && mod.mult < 1)) return;
  m.mods = m.mods.filter((x) => !(x.stat === mod.stat && (x.mult > 1) === (mod.mult > 1)));
  // Kendi turunda verilen güçlendirme, o turun sonunda bir eksilmesin diye +1 ile başlar.
  m.mods.push({ ...mod, turns: mod.turns + (side === s.side ? 1 : 0) });
  ev.push({ t: 'status', side, idx: P.act, kind: mod.mult > 1 ? 'up' : 'down' });
  log(ev, mod.stat === 'atk' ? (mod.mult > 1 ? T`${monName(m)} saldırısı yükseldi!` : T`${monName(m)} saldırısı düştü!`) : mod.mult > 1 ? T`${monName(m)} savunması yükseldi!` : T`${monName(m)} savunması düştü!`);
}
function addStatus(s, side, kind, turns, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m) || m.koruma) return;
  if (kind === 'burn' && yfx(m).yanmaz) { yetenekYaz(s, side, P.act, ev); return; }
  m.st[kind] = Math.max(m.st[kind], turns);
  ev.push({ t: 'status', side, idx: P.act, kind });
  log(ev, kind === 'burn' ? T`${monName(m)} yanıyor!` : kind === 'poison' ? T`${monName(m)} zehirlendi!` : T`${monName(m)} sersemledi!`);
  if (kind === 'stun') niyetBoz(s, side, ev, 'sersem');
}
function cleanse(m) { m.st.burn = m.st.poison = m.st.stun = m.st.sarsik = m.st.buhar = 0; m.mods = m.mods.filter((x) => x.mult > 1); }

// --- tur akışı ---
function startTurn(s, side, ev) {
  s.side = side;
  const P = s.players[side];
  P.turns++;
  P.adadi = false;
  if (side === 'p') s.round++;
  P.kut = Math.min(P.turns + 1, MAX_KUT) + (P.kutBonus || 0) + auras(P, 'kutBonus').reduce((a, v) => a + v, 0);
  ev.push({ t: 'turn', side, n: P.turns });
  const bos = !P.hand.length;
  drawCard(s, side, ev);
  if (bos && P.deck.length) { log(ev, ben(P) ? T('Elin boştu: fazladan bir kart çektin.') : T`${iyelik(P.name)} eli boştu: fazladan bir kart çekti.`); drawCard(s, side, ev); }
  const m = active(P);
  const O = s.players[opp(side)];
  for (const r of auras(P, 'regen')) heal(s, side, r, ev);
  const f = fieldFx(s);
  if (f?.regen && alive(m)) heal(s, side, f.regen, ev);
  if (f?.tickDmg && alive(m) && MONSTERS[m.id].el !== f.safe) { log(ev, T`${CARDS[s.field.id].ad}: ${monName(m)} yanıyor...`); damage(s, side, f.tickDmg, ev, { dot: 'alan' }); }
  if (yfx(m).regen && alive(m) && m.hp < maxHp(m)) { yetenekYaz(s, side, P.act, ev); heal(s, side, yfx(m).regen, ev); }
  for (const b of benchFx(P, 'regen')) { log(ev, T`${monName(b.m)}: ${MONSTERS[b.m.id].yedek.ad}.`); heal(s, side, b.v, ev); }
  for (const b of benchFx(P, 'gaugeRegen')) addGauge(s, side, b.v, ev);
  if (niyetliMi(s, side)) addGauge(s, side, NIYET.dolum, ev);
  if (alive(m) && m.st.burn > 0) { m.st.burn--; log(ev, T`${monName(m)} yanıyor.`); damage(s, side, YANIK, ev, { dot: 'burn' }); }
  if (alive(m) && m.st.poison > 0) { m.st.poison--; log(ev, T`${monName(m)} zehirden kıvranıyor.`); damage(s, side, ZEHIR + sum(benchFx(O, 'poisonBonus')), ev, { dot: 'poison' }); }
  for (const b of benchFx(O, 'foeDot')) {
    if (!alive(m)) break;
    log(ev, T`${monName(b.m)} yedekten kâbus fısıldıyor...`);
    damage(s, side, b.v, ev, { dot: 'kabus' });
  }
  for (const x of P.mons) if (x.koruma) x.koruma = false;
  P.noAttack = alive(m) && m.st.stun > 0;
  // Tur kaybedildi; canavar rakibin turu boyunca hâlâ sersem sayılır (Ezilme için)
  if (P.noAttack) { m.st.stun = 0; m.st.sarsik = 1; log(ev, T`${monName(m)} sersem, bu tur saldıramaz.`); }
  settle(s, ev, false);
}

function endTurn(s, ev) {
  const P = s.players[s.side];
  for (const m of P.mons) {
    m.mods.forEach((x) => x.turns--);
    m.mods = m.mods.filter((x) => x.turns > 0);
    m.st.buhar = 0;
  }
  for (const m of s.players[opp(s.side)].mons) m.st.sarsik = 0;
  P.noAttack = false;
  startTurn(s, opp(s.side), ev);
}

// Eylem sonrası: bayılanları kontrol et, gerekirse yedek seçimi iste, gerekirse turu bitir.
function settle(s, ev, thenEnd) {
  // Son Kor'un koruması, sıradaki turun başındaki yanık ve zehri de kapsar
  if (!thenEnd) for (const P of Object.values(s.players)) for (const m of P.mons) if (m.sonKor === 1) m.sonKor = 2;
  if (s.phase === 'over') return;
  for (const side of [s.side, opp(s.side)]) {
    const P = s.players[side];
    if (alive(active(P)) || s.queue.includes(side)) continue;
    if (!P.mons.some(alive)) {
      s.phase = 'over';
      s.winner = opp(side);
      ev.push({ t: 'win', side: s.winner });
      return;
    }
    s.queue.push(side);
  }
  if (s.queue.length) {
    s.phase = 'replace';
    s.after = s.after === 'end' || thenEnd ? 'end' : 'cont';
    return;
  }
  if (thenEnd) endTurn(s, ev);
}

// --- eylemler (her biri olay listesi döndürür; geçersizse { error }) ---
// Tuzak/sürekli kart için alan doluysa hangi kartın yerine konacağı sorulmalı.
export function needsReplace(s, side, hi) {
  const P = s.players[side], c = CARDS[P.hand[hi]];
  return !!c && (c.tur === 'tuzak' || c.tur === 'surekli') && P.slots.length >= MAX_SLOT;
}
// Diriltme kartının geri getirebileceği yedekler (sıra numaraları)
export const dirilebilir = (s, side) => s.players[side].mons.map((m, i) => (alive(m) ? -1 : i)).filter((i) => i >= 0);
// Yok etme kartının hedef alabileceği rakip kartı var mı?
export const needsTarget = (s, side, hi) => !!CARDS[s.players[side].hand[hi]]?.fx.destroy;

// opt.replace: dolu alanda yerine konacak kendi kartın sırası
// opt.target: yok etme kartında hedef rakip kartın sırası
// opt.dirilt: diriltme kartında geri gelecek canavarın sırası
// opt.ver: Takas'ta elinden vereceğin kartın sırası; opt.al: rakibin kapalı üç kartından hangisi (0-2)
export function canPlay(s, side, hi, opt = {}) {
  const P = s.players[side], D = s.players[opp(side)];
  if (s.phase !== 'main' || s.side !== side) return T('Sıra sende değil.');
  const id = P.hand[hi];
  if (!id) return T('Kart yok.');
  const c = CARDS[id];
  const cost = cardCost(s, side, id);
  if (P.kut < cost) return T`Yeterli kut yok (${cost} gerekli).`;
  if (needsReplace(s, side, hi) && !(opt.replace >= 0 && opt.replace < P.slots.length)) return T('Kart dizme alanın dolu: yerine konacak kartı seç.');
  if (c.tur === 'alan' && s.field?.id === id) return T('Bu alan zaten etkin.');
  if (c.tur === 'surekli' && P.slots.some((sl, i) => sl.id === id && i !== opt.replace)) return T('Bu kart zaten alanında.');
  if (c.fx.destroy) {
    if (!D.slots.length) return T('Rakibin alanında kart yok.');
    if (opt.target != null && !(opt.target >= 0 && opt.target < D.slots.length)) return T('Geçersiz hedef.');
  }
  if (c.fx.takas) {
    if (P.hand.length < 2) return T('Verecek başka kartın yok.');
    if (!D.hand.length) return T('Rakibin elinde kart yok.');
    if (opt.ver != null && (opt.ver === hi || !P.hand[opt.ver])) return T('Vereceğin kartı seç.');
  }
  if (c.fx.dirilt) {
    const L = dirilebilir(s, side);
    if (!L.length) return T('Yere serilmiş canavarın yok.');
    if (opt.dirilt != null && !L.includes(opt.dirilt)) return T('Geçersiz hedef.');
  }
  if (c.fx.gonder && !kotuVar(active(P))) return T('Canavarında rakibe geçecek kötü bir durum yok.');
  return null;
}

// Ters Yel'in taşıyabileceği bir şey var mı? (sersemlik taşınmaz)
export const kotuVar = (m) => !!(m.st.burn || m.st.poison || m.mods.some((x) => x.mult < 1));

export function playCard(s, side, hi, opt = {}) {
  const err = canPlay(s, side, hi, opt);
  if (err) return { error: err };
  const P = s.players[side], F = opp(side), D = s.players[F];
  const cost = cardCost(s, side, P.hand[hi]);
  let ver = opt.ver ?? (hi === 0 ? 1 : 0);
  if (ver > hi) ver--; // oynanan kart elden çıkınca sıra kayar
  const id = P.hand.splice(hi, 1)[0], c = CARDS[id], fx = c.fx;
  P.kut -= cost;
  const ev = [];
  if (cost < c.c) log(ev, T`Element uyumu: ${c.ad} ${c.c - cost} kut ucuza geldi.`);
  if ((c.tur === 'tuzak' || c.tur === 'surekli') && P.slots.length >= MAX_SLOT) {
    const old = P.slots.splice(opt.replace, 1)[0];
    ev.push({ t: 'discard', side, idx: opt.replace, id: old.id });
    log(ev, T`${CARDS[old.id].ad} alandan kaldırıldı.`);
  }
  if (c.tur === 'tuzak') {
    P.slots.push({ id, down: true });
    ev.push({ t: 'card', side, id, set: true });
    log(ev, side === 'p' ? T`${c.ad} kapalı olarak dizildi.` : T`${P.name} kapalı bir kart dizdi...`);
  } else if (c.tur === 'surekli') {
    P.slots.push({ id });
    ev.push({ t: 'card', side, id });
    log(ev, T`${c.ad} alana dizildi.`);
  } else if (c.tur === 'alan') {
    s.field = { id, owner: side };
    ev.push({ t: 'card', side, id });
    ev.push({ t: 'field', id });
    log(ev, T`Savaş alanı değişti: ${c.ad}!`);
  } else if (findTrap(s, F, 'spell') >= 0) {
    // Kam'ın Laneti: büyü bozulur
    ev.push({ t: 'card', side, id });
    springTrap(s, F, 'spell', ev);
    log(ev, T`${c.ad} bozuldu, hiçbir etkisi olmadı!`);
  } else if (fx.destroy) {
    ev.push({ t: 'card', side, id });
    const ti = opt.target ?? 0;
    const gone = D.slots.splice(ti, 1)[0];
    ev.push({ t: 'destroy', side: F, idx: ti, id: gone.id });
    log(ev, ben(D) ? T`Kasırga senin ${CARDS[gone.id].ad} kartını savurdu!` : T`Kasırga ${iyelik(D.name)} ${CARDS[gone.id].ad} kartını savurdu!`);
  } else {
    ev.push({ t: 'card', side, id });
    if (fx.dmg) {
      const r = calcDamage(s, side, fx.dmg, c.el, { fixed: true }), tep = tepkimeBul(active(D), c.el);
      const dealt = damage(s, F, r.dmg, ev, { eff: r.eff, notes: r.notes });
      tepkimeUygula(s, side, tep, dealt, ev);
    }
    if (fx.benchDmg) D.mons.forEach((x, i) => i !== D.act && benchDamage(s, F, i, fx.benchDmg, ev));
    if (fx.yikim) yikim(s, ev);
    if (fx.dirilt) dirilt(s, side, opt.dirilt ?? dirilebilir(s, side)[0], ev);
    if (fx.gonder) ruzgarlaGonder(s, side, ev);
    if (fx.takas) {
      // Rakibin elinden rastgele en çok üç kart kapalı gösterilir; oyuncu birini seçer
      const aday = shuffle(s, D.hand.map((_, i) => i)).slice(0, 3), ai = aday[Math.min(aday.length - 1, Math.max(0, opt.al ?? 0))];
      const verilen = P.hand[ver], alinan = D.hand[ai];
      P.hand[ver] = alinan; D.hand[ai] = verilen;
      ev.push({ t: 'takas', side, ver: verilen, al: alinan, adet: aday.length, sira: Math.min(aday.length - 1, Math.max(0, opt.al ?? 0)) });
      log(ev, side === 'p' ? T`${CARDS[verilen].ad} verdin, ${CARDS[alinan].ad} aldın!` : T`${P.name} senden ${CARDS[alinan].ad} aldı, ${CARDS[verilen].ad} verdi!`);
    }
    if (fx.gaugeDrain) {
      const fm = active(D);
      if (alive(fm) && fm.destan > 0) {
        fm.destan = Math.max(0, fm.destan - fx.gaugeDrain);
        ev.push({ t: 'gauge', side: F, idx: D.act, val: fm.destan, full: false });
        log(ev, T`${monName(fm)} için destan göstergesi azaldı (%${fm.destan}).`);
        if (fm.destan < DESTAN) niyetBoz(s, F, ev, 'gosterge');
      }
    }
    if (fx.poison) addStatus(s, F, 'poison', fx.poison, ev);
    if (fx.burn) addStatus(s, F, 'burn', fx.burn, ev);
    if (fx.stun && alive(active(s.players[F])) && rand(s) < fx.stun) addStatus(s, F, 'stun', 1, ev);
    if (fx.heal) heal(s, side, fx.heal, ev);
    if (fx.teamHeal) P.mons.forEach((x, i) => heal(s, side, fx.teamHeal, ev, i));
    if (fx.gaugeGain) addGauge(s, side, fx.gaugeGain, ev);
    if (fx.cleanse) { cleanse(active(P)); log(ev, T`${monName(active(P))} arındı.`); }
    if (fx.self) addMod(s, side, fx.self, ev);
    if (fx.kut) { P.kut += fx.kut; ev.push({ t: 'kut', side }); log(ev, T`${fx.kut} kut kazanıldı.`); }
    if (fx.uyandir && (P.noAttack || sersem(active(P)))) {
      const m = active(P); P.noAttack = false; m.st.stun = m.st.sarsik = 0;
      ev.push({ t: 'uyan', side, idx: P.act }); log(ev, T`${monName(m)} kendine geldi, bu tur saldırabilir!`);
    }
    if (fx.draw) for (let i = 0; i < fx.draw; i++) drawCard(s, side, ev);
  }
  settle(s, ev, false);
  return { events: ev };
}

// Kalgançı Çak: iki tarafın dizili kartları ve savaş alanı yok olur
function yikim(s, ev) {
  let n = 0;
  for (const side of ['e', 'p']) for (const P = s.players[side]; P.slots.length; n++) ev.push({ t: 'destroy', side, idx: 0, id: P.slots.shift().id, yikim: true });
  if (s.field) { s.field = null; n++; ev.push({ t: 'field', id: null }); }
  if (n) log(ev, T('Alanda ne varsa yok oldu!'));
}
// Ergenekon'dan Çıkış: yere serilmiş canavar 1 canla sahaya döner, sahadaki yedeğe geçer
function dirilt(s, side, idx, ev) {
  const P = s.players[side], out = active(P), m = P.mons[idx];
  if (alive(out)) { ev.push({ t: 'recall', side, idx: P.act, id: out.id }); out.mods = []; out.niyet = null; out.cikis = P.turns; }
  Object.assign(m, { hp: 1, st: { burn: 0, poison: 0, stun: 0, sarsik: 0, buhar: 0 }, mods: [], destan: 0, niyet: null, koruma: true });
  P.act = idx; P.noAttack = false;
  ev.push({ t: 'dirilt', side, idx, id: m.id, hp: 1 });
  log(ev, T`${monName(m)} demir dağı delip geri döndü!`);
  girdi(s, side, ev);
}

// Ters Yel: aktif canavardaki yanık, zehir ve zayıflıklar rakibin aktif canavarına geçer
function ruzgarlaGonder(s, side, ev) {
  const F = opp(side), m = active(s.players[side]), { burn, poison } = m.st, zayif = m.mods.filter((x) => x.mult < 1);
  m.st.burn = m.st.poison = 0; m.mods = m.mods.filter((x) => x.mult >= 1);
  log(ev, T`Rüzgâr ${monName(m)} üstündeki kötülükleri karşıya savurdu!`);
  if (burn) addStatus(s, F, 'burn', burn, ev);
  if (poison) addStatus(s, F, 'poison', poison, ev);
  for (const x of zayif) addMod(s, F, { stat: x.stat, mult: x.mult, turns: x.turns }, ev);
}

// Kart adama: turda bir kez, elden bir kart feda edilir ve 1 kut kazanılır.
export function canSacrifice(s, side) {
  const P = s.players[side];
  if (s.phase !== 'main' || s.side !== side) return T('Sıra sende değil.');
  if (P.adadi) return T('Bu tur zaten bir kart adadın.');
  if (!P.hand.length) return T('Elinde kart yok.');
  return null;
}
export function sacrifice(s, side, hi) {
  const P = s.players[side], err = canSacrifice(s, side) || (P.hand[hi] ? null : T('Kart yok.'));
  if (err) return { error: err };
  const id = P.hand.splice(hi, 1)[0], ev = [{ t: 'ada', side, id }];
  P.adadi = true; P.kut++;
  ev.push({ t: 'kut', side });
  log(ev, ben(P) ? T`${CARDS[id].ad} göğe adandı, 1 kut kazandın.` : T`${P.name}: ${CARDS[id].ad} göğe adandı, 1 kut kazanıldı.`);
  return { events: ev };
}

// Boss, büyük hamlesini duyurur; hamle bir sonraki turunda gelir.
export const niyetliMi = (s, side) => !!s.players[side].niyetli && active(s.players[side]).id === s.players[side].niyetli;
export function canDeclare(s, side) {
  const P = s.players[side], m = active(P);
  return s.phase === 'main' && s.side === side && niyetliMi(s, side) && m.destan >= DESTAN && !m.niyet && !P.noAttack;
}
export function declare(s, side) {
  if (!canDeclare(s, side)) return { error: T('Şu an duyurulamaz.') };
  const P = s.players[side], m = active(P), ev = [];
  m.niyet = { tur: P.turns, hasar: 0 };
  ev.push({ t: 'niyet', side, idx: P.act, name: MONSTERS[m.id].ult.ad });
  log(ev, T`${monName(m)} büyük hamlesine hazırlanıyor: ${MONSTERS[m.id].ult.ad}!`);
  return { events: ev };
}

export function canAttack(s, side, mi) {
  const P = s.players[side];
  if (s.phase !== 'main' || s.side !== side) return T('Sıra sende değil.');
  if (P.noAttack) return T('Canavarın sersem, bu tur saldıramaz.');
  if (mi === 'u' && niyetliMi(s, side) && !(active(P).niyet?.tur < P.turns)) return T('Bu hamle önce duyurulmalı.');
  if (mi === 'u') return active(P).destan >= DESTAN ? null : T`Destan göstergesi dolmadı (%${active(P).destan}).`;
  const mv = MONSTERS[active(P).id].moves[mi];
  if (!mv) return T('Hamle yok.');
  if (P.kut < mv.c) return T`Yeterli kut yok (${mv.c} gerekli).`;
  return null;
}

export function attack(s, side, mi) {
  const err = canAttack(s, side, mi);
  if (err) return { error: err };
  if (mi === 'u') return ultimate(s, side);
  const P = s.players[side], F = opp(side), D = s.players[F];
  const m = active(P), mv = MONSTERS[m.id].moves[mi], fx = mv.fx || {};
  P.kut -= mv.c;
  const ev = [{ t: 'move', side, idx: P.act, name: mv.ad, el: mv.el, hits: mv.p > 0 }];
  log(ev, T`${monName(m)}: ${mv.ad}!`);

  const buhar = mv.p > 0 && m.st.buhar ? m.st.buhar / 100 : 0;
  if (mv.p > 0) m.st.buhar = 0;
  if (buhar && rand(s) < buhar) {
    ev.push({ t: 'miss', side, kind: 'buhar' });
    log(ev, T`${monName(m)} buharın içinde hedefini göremedi, ıskaladı!`);
  } else if (mv.p > 0) {
    const trap = springTrap(s, F, 'attack', ev);
    const kind = trap && CARDS[trap.id].fx.trap;
    if (kind === 'miss') {
      ev.push({ t: 'miss', side });
      log(ev, T('Saldırı bataklığa saplandı ve ıska geçti!'));
    } else {
      const foe = active(D), r = calcDamage(s, side, mv.p, mv.el);
      const tep = tepkimeBul(active(D), mv.el);
      if (kind === 'fog') { r.dmg = Math.max(1, r.dmg - 20); r.notes.push('Sis Perdesi −20'); }
      let dealt;
      if (kind === 'mirror') {
        const half = Math.ceil(r.dmg / 2);
        dealt = damage(s, F, r.dmg - half, ev, { eff: r.eff, crit: r.crit, notes: r.notes });
        log(ev, T('Ayna hasarın yarısını geri yansıttı!'));
        damage(s, side, half, ev);
      } else {
        dealt = damage(s, F, r.dmg, ev, { eff: r.eff, crit: r.crit, notes: r.notes });
      }
      addGauge(s, side, dealt * 0.3, ev);
      tepkimeUygula(s, side, tep, dealt, ev);
      saldiriSonrasi(s, side, foe, dealt, false, ev);
      const burners = [...benchFx(P, 'burnChance').map((b) => ({ v: b.v, ad: `${MONSTERS[b.m.id].yedek.ad} (${monName(b.m)})` })), ...aurasN(P, 'burnAura'), ...(yfx(m).burnChance ? [{ v: yfx(m).burnChance, ad: yetenek(m).ad }] : [])];
      const bb = burners.reduce((a, x) => a + x.v, 0);
      if (bb && alive(active(D)) && !active(D).st.burn && rand(s) < bb) { log(ev, T`${burners.map((x) => x.ad).join(', ')}: kıvılcım sıçradı!`); addStatus(s, F, 'burn', 3, ev); }
      if (fx.drain && alive(m)) heal(s, side, dealt * fx.drain, ev);
      if (fx.recoil && alive(m)) { log(ev, T`${monName(m)} geri tepmeden hasar aldı.`); damage(s, side, Math.max(1, Math.round(dealt * fx.recoil)), ev); }
      if (fx.burn && alive(active(D)) && !active(D).st.burn && rand(s) < fx.burn) addStatus(s, F, 'burn', 3, ev);
      if (fx.poison) addStatus(s, F, 'poison', fx.poison, ev);
      if (fx.foe) addMod(s, F, fx.foe, ev);
      if (fx.heal && alive(m)) heal(s, side, fx.heal, ev);
      if (fx.self && alive(m)) addMod(s, side, fx.self, ev);
      if (kind === 'snare' && alive(m)) {
        log(ev, T('Kurt kapanı kapandı!'));
        damage(s, side, KAPAN, ev);
        if (alive(m)) addStatus(s, side, 'stun', 1, ev);
      }
      if (kind === 'venom' && alive(m)) addStatus(s, side, 'poison', 3, ev);
    }
  } else {
    if (fx.self) addMod(s, side, fx.self, ev);
    if (fx.healPct) heal(s, side, maxHp(m) * fx.healPct, ev);
    if (fx.cleanse) cleanse(m);
    if (fx.field && s.field?.id !== fx.field) ev.push(...setField(s, fx.field, side));
    if (fx.stun) {
      if (rand(s) < fx.stun) addStatus(s, F, 'stun', 1, ev);
      else log(ev, T('Ama etkisiz kaldı...'));
    }
  }
  settle(s, ev, true);
  return { events: ev };
}

// Destan hamlesi: gösterge dolunca kullanılır, kut harcamaz ve tuzakları tetiklemez.
function ultimate(s, side) {
  const P = s.players[side], F = opp(side), D = s.players[F];
  const m = active(P), u = MONSTERS[m.id].ult, fx = u.fx || {};
  m.destan = 0;
  const guc = m.niyet ? NIYET.guc : 1;
  m.niyet = null;
  const ev = [{ t: 'ult', side, idx: P.act, id: m.id, name: u.ad, el: u.el }];
  ev.push({ t: 'gauge', side, idx: P.act, val: 0, full: false });
  log(ev, T`${monName(m)} destan hamlesi: ${u.ad}!`);
  ev.push({ t: 'move', side, idx: P.act, name: u.ad, el: u.el, hits: u.p > 0, ult: true });
  let dealt = 0;
  if (u.p > 0) {
    const hits = u.hits || 1, foe = active(D);
    for (let h = 0; h < hits && alive(active(D)) && !(h && active(D).koruma); h++) {
      const r = calcDamage(s, side, u.p * guc, u.el), tep = tepkimeBul(active(D), u.el);
      const d = damage(s, F, r.dmg, ev, { eff: r.eff, crit: r.crit, multi: hits > 1, notes: r.notes });
      dealt += d;
      tepkimeUygula(s, side, tep, d, ev);
      if (fx.burnEach && alive(active(D)) && !active(D).st.burn && rand(s) < fx.burnEach) addStatus(s, F, 'burn', 3, ev);
      foe.ilkDarbe = false;
    }
    saldiriSonrasi(s, side, foe, dealt, true, ev);
  }
  const foeUp = alive(active(D));
  if (fx.burn && foeUp) addStatus(s, F, 'burn', 3, ev);
  if (fx.stun && foeUp) addStatus(s, F, 'stun', 1, ev);
  if (fx.poison && foeUp) addStatus(s, F, 'poison', fx.poison, ev);
  if (fx.foe && foeUp) addMod(s, F, fx.foe, ev);
  if (fx.foe2 && foeUp) addMod(s, F, fx.foe2, ev);
  if (fx.drain && alive(m)) heal(s, side, dealt * fx.drain, ev);
  if (fx.teamHeal) P.mons.forEach((x, i) => heal(s, side, fx.teamHeal, ev, i));
  if (fx.benchDmg) { log(ev, T('Yedektekiler de payını aldı!')); D.mons.forEach((x, i) => i !== D.act && benchDamage(s, F, i, fx.benchDmg, ev)); }
  if (fx.cleanse) { P.mons.forEach((x) => alive(x) && cleanse(x)); log(ev, ben(P) ? T('Takımın arındı.') : T`${iyelik(P.name)} takımı arındı.`); }
  if (fx.self && alive(m)) addMod(s, side, fx.self, ev);
  settle(s, ev, true);
  return { events: ev };
}

export function canSwitch(s, side, idx) {
  const P = s.players[side];
  const want = s.phase === 'replace' ? s.queue[0] === side : s.phase === 'main' && s.side === side;
  if (!want) return T('Şu an değiştiremezsin.');
  const m = P.mons[idx];
  if (!m || !alive(m)) return T('Bu canavar savaşamaz.');
  if (idx === P.act) return T('Zaten sahada.');
  return null;
}

// Normal turda değiştirme turu bitirir; bayılan canavarın yerine seçim ücretsizdir.
export function switchTo(s, side, idx) {
  const err = canSwitch(s, side, idx);
  if (err) return { error: err };
  const P = s.players[side], ev = [];
  const replacing = s.phase === 'replace';
  const freeBench = !replacing && benchFx(P, 'freeSwitch').length > 0;
  if (!replacing) {
    const out = active(P);
    ev.push({ t: 'recall', side, idx: P.act, id: out.id });
    out.mods = []; out.niyet = null; out.cikis = P.turns;
    log(ev, T`${monName(out)}, geri dön!`);
    P.lastSwitch = P.turns;
  }
  P.act = idx;
  const m = active(P);
  ev.push({ t: 'summon', side, idx, id: m.id, hp: m.hp });
  log(ev, ben(P) ? T`Sahaya ${monName(m)} çıktı!` : T`${P.name} sahaya ${monName(m)} çağırdı!`);
  if (!replacing && springTrap(s, opp(side), 'switch', ev)) {
    log(ev, T`Pusu! ${monName(m)} sahaya çıkarken saldırıya uğradı.`);
    damage(s, side, 30, ev);
  }
  girdi(s, side, ev);
  if (replacing) {
    s.queue.shift();
    if (s.queue.length) return { events: ev };
    s.phase = 'main';
    const after = s.after;
    s.after = null;
    if (after === 'end') endTurn(s, ev);
    return { events: ev };
  }
  const free = fieldFx(s)?.freeSwitch || freeBench;
  if (free) log(ev, T`${fieldFx(s)?.freeSwitch ? CARDS[s.field.id].ad : 'Rüzgâr Ayak (Tulpar)'}: değiştirmek turunu bitirmedi.`);
  settle(s, ev, !free);
  return { events: ev };
}

// Savaş alanını kart oynamadan değiştirir (Erlik'in hamlesi, boss aşaması). Olay listesi döndürür.
export function setField(s, id, owner) {
  const ev = [];
  s.field = { id, owner };
  ev.push({ t: 'field', id });
  log(ev, T`Savaş alanı değişti: ${CARDS[id].ad}!`);
  return ev;
}

export function pass(s, side) {
  if (s.phase !== 'main' || s.side !== side) return { error: T('Sıra sende değil.') };
  const ev = [];
  log(ev, ben(s.players[side]) ? T('Turu bitirdin.') : T`${s.players[side].name} turu bitirdi.`);
  endTurn(s, ev);
  return { events: ev };
}
