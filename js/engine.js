// Düello kuralları. Arayüzden bağımsız, saf mantık: durum (state) düz bir JSON
// nesnesidir; her eylem durumu değiştirir ve arayüzün oynatacağı olayları (events) döndürür.
import { MONSTERS, CARDS, UYUM_INDIRIM, elementCarpani, iyelik } from './data.js';

export const MAX_KUT = 6;
export const MAX_SLOT = 3;
export const MAX_EL = 8;
export const DESTAN = 100; // destan göstergesi dolum değeri
const YANIK = 8, ZEHIR = 10, KAPAN = 15;

export const opp = (side) => (side === 'p' ? 'e' : 'p');
export const active = (P) => P.mons[P.act];
export const alive = (m) => m.hp > 0;
export const monName = (m) => MONSTERS[m.id].ad;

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

function mkPlayer(side, name, team, deck, { kutBonus = 0, destan = 0 } = {}) {
  return {
    side, name, kutBonus,
    mons: team.map((id) => ({ id, hp: MONSTERS[id].hp, st: { burn: 0, poison: 0, stun: 0 }, mods: [], destan })),
    act: 0, deck: [...deck], hand: [], slots: [], kut: 0, turns: 0, noAttack: false, lastSwitch: -9,
  };
}

// eOpts: rakibin (boss) avantajları { kutBonus: her tur fazladan kut, destan: başlangıç göstergesi }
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
  startTurn(s, 'p', ev);
  return { state: s, events: ev };
}

// --- yardımcılar ---
export function stat(m, key) {
  let v = MONSTERS[m.id][key];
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
function log(ev, text) { ev.push({ t: 'msg', text }); }

// Yedekteki (sahada olmayan, ayakta) canavarların pasif destek değerleri
export function benchFx(P, key) {
  return P.mons.filter((m, i) => i !== P.act && alive(m) && MONSTERS[m.id].yedek?.fx[key] !== undefined)
    .map((m) => ({ v: MONSTERS[m.id].yedek.fx[key], m }));
}
const sum = (arr) => arr.reduce((a, x) => a + x.v, 0);

function addGauge(s, side, amount, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m) || m.destan >= DESTAN || amount <= 0) return;
  m.destan = Math.min(DESTAN, m.destan + Math.round(amount));
  const full = m.destan >= DESTAN;
  ev.push({ t: 'gauge', side, idx: P.act, val: m.destan, full });
  if (full) log(ev, `${monName(m)} için destan göstergesi doldu!`);
}

function drawCard(s, side, ev, silent = false) {
  const P = s.players[side];
  if (!P.deck.length) {
    // Yorgunluk: deste bitince her çekişte artan hasar (sonsuz düelloyu önler)
    P.fatigue = (P.fatigue || 0) + 1;
    log(ev, `${P.name}: deste bitti! Yorgunluk ${P.fatigue * 5} hasar verdi.`);
    damage(s, side, P.fatigue * 5, ev, { dot: 'fatigue' });
    return;
  }
  if (P.hand.length >= MAX_EL) { P.deck.pop(); if (!silent) log(ev, `${P.name}: el dolu, çekilen kart yandı.`); return; }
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

// Yedekteki bir canavara doğrudan hasar (Erlik'in Hükmü gibi)
function benchDamage(s, side, idx, amount, ev) {
  const m = s.players[side].mons[idx];
  if (!alive(m)) return;
  const real = Math.min(m.hp, amount);
  m.hp -= real;
  ev.push({ t: 'dmg', side, idx, amount: real, hp: m.hp, bench: true });
  if (m.hp <= 0) log(ev, `Yedekteki ${monName(m)} yere serildi!`);
}

function damage(s, side, amount, ev, extra = {}) {
  const P = s.players[side], m = active(P);
  if (!alive(m)) return 0;
  const real = Math.min(m.hp, amount);
  m.hp -= real;
  ev.push({ t: 'dmg', side, idx: P.act, amount: real, hp: m.hp, ...extra });
  if (m.hp > 0 && extra.dot !== 'fatigue' && !extra.bench) addGauge(s, side, real * 0.35, ev);
  if (m.hp <= 0) {
    ev.push({ t: 'faint', side, idx: P.act });
    log(ev, `${monName(m)} yere serildi!`);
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
  log(ev, `${s.players[owner].name} tuzak kartını açtı: ${CARDS[trap.id].ad}!`);
  return trap;
}
function heal(s, side, amount, ev, idx = s.players[side].act) {
  const m = s.players[side].mons[idx];
  if (!alive(m)) return;
  const real = Math.min(MONSTERS[m.id].hp - m.hp, Math.round(amount));
  if (real <= 0) return;
  m.hp += real;
  ev.push({ t: 'heal', side, idx, amount: real, hp: m.hp });
}
function addMod(s, side, mod, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m)) return;
  m.mods = m.mods.filter((x) => !(x.stat === mod.stat && (x.mult > 1) === (mod.mult > 1)));
  // Kendi turunda verilen güçlendirme, o turun sonunda bir eksilmesin diye +1 ile başlar.
  m.mods.push({ ...mod, turns: mod.turns + (side === s.side ? 1 : 0) });
  const ne = mod.stat === 'atk' ? 'saldırısı' : 'savunması';
  ev.push({ t: 'status', side, idx: P.act, kind: mod.mult > 1 ? 'up' : 'down' });
  log(ev, `${monName(m)} ${ne} ${mod.mult > 1 ? 'yükseldi' : 'düştü'}!`);
}
function addStatus(s, side, kind, turns, ev) {
  const P = s.players[side], m = active(P);
  if (!alive(m)) return;
  m.st[kind] = Math.max(m.st[kind], turns);
  ev.push({ t: 'status', side, idx: P.act, kind });
  const ad = { burn: 'yanıyor', poison: 'zehirlendi', stun: 'sersemledi' }[kind];
  log(ev, `${monName(m)} ${ad}!`);
}
function cleanse(m) { m.st.burn = 0; m.st.poison = 0; m.st.stun = 0; m.mods = m.mods.filter((x) => x.mult > 1); }

// --- tur akışı ---
function startTurn(s, side, ev) {
  s.side = side;
  const P = s.players[side];
  P.turns++;
  if (side === 'p') s.round++;
  P.kut = Math.min(P.turns + 1, MAX_KUT) + (P.kutBonus || 0) + auras(P, 'kutBonus').reduce((a, v) => a + v, 0);
  ev.push({ t: 'turn', side, n: P.turns });
  drawCard(s, side, ev);
  const m = active(P);
  const O = s.players[opp(side)];
  for (const r of auras(P, 'regen')) heal(s, side, r, ev);
  const f = fieldFx(s);
  if (f?.regen && alive(m)) heal(s, side, f.regen, ev);
  if (f?.tickDmg && alive(m) && MONSTERS[m.id].el !== f.safe) { log(ev, `${CARDS[s.field.id].ad}: ${monName(m)} yanıyor...`); damage(s, side, f.tickDmg, ev, { dot: 'alan' }); }
  for (const b of benchFx(P, 'regen')) { log(ev, `${monName(b.m)}: ${MONSTERS[b.m.id].yedek.ad}.`); heal(s, side, b.v, ev); }
  for (const b of benchFx(P, 'gaugeRegen')) addGauge(s, side, b.v, ev);
  if (alive(m) && m.st.burn > 0) { m.st.burn--; log(ev, `${monName(m)} yanıyor.`); damage(s, side, YANIK, ev, { dot: 'burn' }); }
  if (alive(m) && m.st.poison > 0) { m.st.poison--; log(ev, `${monName(m)} zehirden kıvranıyor.`); damage(s, side, ZEHIR + sum(benchFx(O, 'poisonBonus')), ev, { dot: 'poison' }); }
  for (const b of benchFx(O, 'foeDot')) {
    if (!alive(m)) break;
    log(ev, `${monName(b.m)} yedekten kâbus fısıldıyor...`);
    damage(s, side, b.v, ev, { dot: 'kabus' });
  }
  P.noAttack = alive(m) && m.st.stun > 0;
  if (P.noAttack) { m.st.stun = 0; log(ev, `${monName(m)} sersem, bu tur saldıramaz.`); }
  settle(s, ev, false);
}

function endTurn(s, ev) {
  const P = s.players[s.side];
  for (const m of P.mons) {
    m.mods.forEach((x) => x.turns--);
    m.mods = m.mods.filter((x) => x.turns > 0);
  }
  P.noAttack = false;
  startTurn(s, opp(s.side), ev);
}

// Eylem sonrası: bayılanları kontrol et, gerekirse yedek seçimi iste, gerekirse turu bitir.
function settle(s, ev, thenEnd) {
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
// Yok etme kartının hedef alabileceği rakip kartı var mı?
export const needsTarget = (s, side, hi) => !!CARDS[s.players[side].hand[hi]]?.fx.destroy;

// opt.replace: dolu alanda yerine konacak kendi kartın sırası
// opt.target: yok etme kartında hedef rakip kartın sırası
export function canPlay(s, side, hi, opt = {}) {
  const P = s.players[side], D = s.players[opp(side)];
  if (s.phase !== 'main' || s.side !== side) return 'Sıra sende değil.';
  const id = P.hand[hi];
  if (!id) return 'Kart yok.';
  const c = CARDS[id];
  const cost = cardCost(s, side, id);
  if (P.kut < cost) return `Yeterli kut yok (${cost} gerekli).`;
  if (needsReplace(s, side, hi) && !(opt.replace >= 0 && opt.replace < P.slots.length)) return 'Kart dizme alanın dolu: yerine konacak kartı seç.';
  if (c.tur === 'alan' && s.field?.id === id) return 'Bu alan zaten etkin.';
  if (c.tur === 'surekli' && P.slots.some((sl, i) => sl.id === id && i !== opt.replace)) return 'Bu kart zaten alanında.';
  if (c.fx.destroy) {
    if (!D.slots.length) return 'Rakibin alanında kart yok.';
    if (opt.target != null && !(opt.target >= 0 && opt.target < D.slots.length)) return 'Geçersiz hedef.';
  }
  return null;
}

export function playCard(s, side, hi, opt = {}) {
  const err = canPlay(s, side, hi, opt);
  if (err) return { error: err };
  const P = s.players[side], F = opp(side), D = s.players[F];
  const cost = cardCost(s, side, P.hand[hi]);
  const id = P.hand.splice(hi, 1)[0], c = CARDS[id], fx = c.fx;
  P.kut -= cost;
  const ev = [];
  if (cost < c.c) log(ev, `Element uyumu: ${c.ad} ${c.c - cost} kut ucuza geldi.`);
  if ((c.tur === 'tuzak' || c.tur === 'surekli') && P.slots.length >= MAX_SLOT) {
    const old = P.slots.splice(opt.replace, 1)[0];
    ev.push({ t: 'discard', side, idx: opt.replace, id: old.id });
    log(ev, `${CARDS[old.id].ad} alandan kaldırıldı.`);
  }
  if (c.tur === 'tuzak') {
    P.slots.push({ id, down: true });
    ev.push({ t: 'card', side, id, set: true });
    log(ev, side === 'p' ? `${c.ad} kapalı olarak dizildi.` : `${P.name} kapalı bir kart dizdi...`);
  } else if (c.tur === 'surekli') {
    P.slots.push({ id });
    ev.push({ t: 'card', side, id });
    log(ev, `${c.ad} alana dizildi.`);
  } else if (c.tur === 'alan') {
    s.field = { id, owner: side };
    ev.push({ t: 'card', side, id });
    ev.push({ t: 'field', id });
    log(ev, `Savaş alanı değişti: ${c.ad}!`);
  } else if (findTrap(s, F, 'spell') >= 0) {
    // Kam'ın Laneti: büyü bozulur
    ev.push({ t: 'card', side, id });
    springTrap(s, F, 'spell', ev);
    log(ev, `${c.ad} bozuldu, hiçbir etkisi olmadı!`);
  } else if (fx.destroy) {
    ev.push({ t: 'card', side, id });
    const ti = opt.target ?? 0;
    const gone = D.slots.splice(ti, 1)[0];
    ev.push({ t: 'destroy', side: F, idx: ti, id: gone.id });
    log(ev, `Kasırga ${D.name === 'Sen' ? 'senin' : iyelik(D.name)} ${CARDS[gone.id].ad} kartını savurdu!`);
  } else {
    ev.push({ t: 'card', side, id });
    if (fx.dmg) {
      const r = calcDamage(s, side, fx.dmg, c.el, { fixed: true });
      damage(s, F, r.dmg, ev, { eff: r.eff, notes: r.notes });
    }
    if (fx.gaugeDrain) {
      const fm = active(D);
      if (alive(fm) && fm.destan > 0) {
        fm.destan = Math.max(0, fm.destan - fx.gaugeDrain);
        ev.push({ t: 'gauge', side: F, idx: D.act, val: fm.destan, full: false });
        log(ev, `${monName(fm)} için destan göstergesi azaldı (%${fm.destan}).`);
      }
    }
    if (fx.poison) addStatus(s, F, 'poison', fx.poison, ev);
    if (fx.stun && alive(active(s.players[F])) && rand(s) < fx.stun) addStatus(s, F, 'stun', 1, ev);
    if (fx.heal) heal(s, side, fx.heal, ev);
    if (fx.cleanse) { cleanse(active(P)); log(ev, `${monName(active(P))} arındı.`); }
    if (fx.self) addMod(s, side, fx.self, ev);
    if (fx.kut) { P.kut += fx.kut; ev.push({ t: 'kut', side }); log(ev, `${fx.kut} kut kazanıldı.`); }
    if (fx.draw) for (let i = 0; i < fx.draw; i++) drawCard(s, side, ev);
  }
  settle(s, ev, false);
  return { events: ev };
}

export function canAttack(s, side, mi) {
  const P = s.players[side];
  if (s.phase !== 'main' || s.side !== side) return 'Sıra sende değil.';
  if (P.noAttack) return 'Canavarın sersem, bu tur saldıramaz.';
  if (mi === 'u') return active(P).destan >= DESTAN ? null : `Destan göstergesi dolmadı (%${active(P).destan}).`;
  const mv = MONSTERS[active(P).id].moves[mi];
  if (!mv) return 'Hamle yok.';
  if (P.kut < mv.c) return `Yeterli kut yok (${mv.c} gerekli).`;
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
  log(ev, `${monName(m)}: ${mv.ad}!`);

  if (mv.p > 0) {
    const trap = springTrap(s, F, 'attack', ev);
    const kind = trap && CARDS[trap.id].fx.trap;
    if (kind === 'miss') {
      ev.push({ t: 'miss', side });
      log(ev, 'Saldırı bataklığa saplandı ve ıska geçti!');
    } else {
      const r = calcDamage(s, side, mv.p, mv.el);
      if (kind === 'fog') { r.dmg = Math.max(1, r.dmg - 20); r.notes.push('Sis Perdesi −20'); }
      let dealt;
      if (kind === 'mirror') {
        const half = Math.ceil(r.dmg / 2);
        dealt = damage(s, F, r.dmg - half, ev, { eff: r.eff, crit: r.crit, notes: r.notes });
        log(ev, 'Ayna hasarın yarısını geri yansıttı!');
        damage(s, side, half, ev);
      } else {
        dealt = damage(s, F, r.dmg, ev, { eff: r.eff, crit: r.crit, notes: r.notes });
      }
      addGauge(s, side, dealt * 0.3, ev);
      const burners = [...benchFx(P, 'burnChance').map((b) => ({ v: b.v, ad: `${MONSTERS[b.m.id].yedek.ad} (${monName(b.m)})` })), ...aurasN(P, 'burnAura')];
      const bb = burners.reduce((a, x) => a + x.v, 0);
      if (bb && alive(active(D)) && !active(D).st.burn && rand(s) < bb) { log(ev, `${burners.map((x) => x.ad).join(', ')}: kıvılcım sıçradı!`); addStatus(s, F, 'burn', 3, ev); }
      if (fx.drain && alive(m)) heal(s, side, dealt * fx.drain, ev);
      if (fx.recoil && alive(m)) { log(ev, `${monName(m)} geri tepmeden hasar aldı.`); damage(s, side, Math.max(1, Math.round(dealt * fx.recoil)), ev); }
      if (fx.burn && alive(active(D)) && !active(D).st.burn && rand(s) < fx.burn) addStatus(s, F, 'burn', 3, ev);
      if (fx.poison) addStatus(s, F, 'poison', fx.poison, ev);
      if (fx.foe) addMod(s, F, fx.foe, ev);
      if (fx.heal && alive(m)) heal(s, side, fx.heal, ev);
      if (fx.self && alive(m)) addMod(s, side, fx.self, ev);
      if (kind === 'snare' && alive(m)) {
        log(ev, 'Kurt kapanı kapandı!');
        damage(s, side, KAPAN, ev);
        if (alive(m)) addStatus(s, side, 'stun', 1, ev);
      }
    }
  } else {
    if (fx.self) addMod(s, side, fx.self, ev);
    if (fx.healPct) heal(s, side, MONSTERS[m.id].hp * fx.healPct, ev);
    if (fx.cleanse) cleanse(m);
    if (fx.field && s.field?.id !== fx.field) ev.push(...setField(s, fx.field, side));
    if (fx.stun) {
      if (rand(s) < fx.stun) addStatus(s, F, 'stun', 1, ev);
      else log(ev, 'Ama etkisiz kaldı...');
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
  const ev = [{ t: 'ult', side, idx: P.act, id: m.id, name: u.ad, el: u.el }];
  ev.push({ t: 'gauge', side, idx: P.act, val: 0, full: false });
  log(ev, `${monName(m)} destan hamlesi: ${u.ad}!`);
  ev.push({ t: 'move', side, idx: P.act, name: u.ad, el: u.el, hits: u.p > 0, ult: true });
  let dealt = 0;
  if (u.p > 0) {
    const hits = u.hits || 1;
    for (let h = 0; h < hits && alive(active(D)); h++) {
      const r = calcDamage(s, side, u.p, u.el);
      dealt += damage(s, F, r.dmg, ev, { eff: r.eff, crit: r.crit, multi: hits > 1, notes: r.notes });
      if (fx.burnEach && alive(active(D)) && !active(D).st.burn && rand(s) < fx.burnEach) addStatus(s, F, 'burn', 3, ev);
    }
  }
  const foeUp = alive(active(D));
  if (fx.burn && foeUp) addStatus(s, F, 'burn', 3, ev);
  if (fx.stun && foeUp) addStatus(s, F, 'stun', 1, ev);
  if (fx.poison && foeUp) addStatus(s, F, 'poison', fx.poison, ev);
  if (fx.foe && foeUp) addMod(s, F, fx.foe, ev);
  if (fx.foe2 && foeUp) addMod(s, F, fx.foe2, ev);
  if (fx.drain && alive(m)) heal(s, side, dealt * fx.drain, ev);
  if (fx.teamHeal) P.mons.forEach((x, i) => heal(s, side, fx.teamHeal, ev, i));
  if (fx.benchDmg) { log(ev, 'Yedektekiler de payını aldı!'); D.mons.forEach((x, i) => i !== D.act && benchDamage(s, F, i, fx.benchDmg, ev)); }
  if (fx.cleanse) { P.mons.forEach((x) => alive(x) && cleanse(x)); log(ev, 'Takımın arındı.'); }
  if (fx.self && alive(m)) addMod(s, side, fx.self, ev);
  settle(s, ev, true);
  return { events: ev };
}

export function canSwitch(s, side, idx) {
  const P = s.players[side];
  const want = s.phase === 'replace' ? s.queue[0] === side : s.phase === 'main' && s.side === side;
  if (!want) return 'Şu an değiştiremezsin.';
  const m = P.mons[idx];
  if (!m || !alive(m)) return 'Bu canavar savaşamaz.';
  if (idx === P.act) return 'Zaten sahada.';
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
    out.mods = [];
    log(ev, `${monName(out)}, geri dön!`);
    P.lastSwitch = P.turns;
  }
  P.act = idx;
  const m = active(P);
  ev.push({ t: 'summon', side, idx, id: m.id, hp: m.hp });
  log(ev, `${P.name} sahneye ${monName(m)} çağırdı!`);
  if (!replacing && springTrap(s, opp(side), 'switch', ev)) {
    log(ev, `Pusu! ${monName(m)} sahaya çıkarken saldırıya uğradı.`);
    damage(s, side, 30, ev);
  }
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
  if (free) log(ev, `${fieldFx(s)?.freeSwitch ? CARDS[s.field.id].ad : 'Rüzgâr Ayak (Tulpar)'}: değiştirmek turunu bitirmedi.`);
  settle(s, ev, !free);
  return { events: ev };
}

// Savaş alanını kart oynamadan değiştirir (Erlik'in hamlesi, boss aşaması). Olay listesi döndürür.
export function setField(s, id, owner) {
  const ev = [];
  s.field = { id, owner };
  ev.push({ t: 'field', id });
  log(ev, `Savaş alanı değişti: ${CARDS[id].ad}!`);
  return ev;
}

export function pass(s, side) {
  if (s.phase !== 'main' || s.side !== side) return { error: 'Sıra sende değil.' };
  const ev = [];
  log(ev, `${s.players[side].name} turu bitirdi.`);
  endTurn(s, ev);
  return { events: ev };
}
