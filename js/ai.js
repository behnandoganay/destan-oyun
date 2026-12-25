// Basit ama kurnaz rakip: her çağrıda tek bir eylem seçer.
import { MONSTERS, CARDS, elementCarpani } from './data.js';
import { active, alive, opp, calcDamage, canPlay, canAttack, needsReplace, cardCost, MAX_SLOT } from './engine.js';

// Destan hamlesine değer mi? İyileştirme hamlesini takım hasar almışken kullan.
function ultWorth(s, side) {
  const P = s.players[side], u = MONSTERS[active(P).id].ult;
  if (u.p > 0) return true;
  const missing = P.mons.filter(alive).reduce((a, m) => a + MONSTERS[m.id].hp - m.hp, 0);
  return missing >= 60 || active(s.players[opp(side)]).hp > 0 && P.mons.filter(alive).length === 1;
}

const elOf = (m) => MONSTERS[m.id].el;
// a'nın b'ye karşı üstünlüğü: pozitif iyi
const matchup = (a, b) => elementCarpani(a, b) - elementCarpani(b, a);

function moveScore(s, side, mv) {
  const P = s.players[side], D = s.players[opp(side)];
  const me = active(P), foe = active(D), fx = mv.fx || {};
  const maxHp = MONSTERS[me.id].hp, missing = maxHp - me.hp;
  let score = 0;
  if (mv.p > 0) {
    const { dmg } = calcDamage(s, side, mv.p, mv.el, { roll: false });
    score += Math.min(dmg, foe.hp);
    if (dmg >= foe.hp) score += 100;
    if (fx.recoil) score -= dmg * fx.recoil;
    if (fx.drain) score += Math.min(missing, dmg * fx.drain) * 0.6;
    if (fx.burn && !foe.st.burn) score += fx.burn * 18;
    if (fx.poison && !foe.st.poison) score += 18;
    if (fx.foe && !foe.mods.some((x) => x.stat === fx.foe.stat && x.mult < 1)) score += 16;
    if (fx.heal) score += Math.min(missing, fx.heal) * 0.6;
    if (D.slots.some((sl) => sl.down)) score -= 6; // tuzak riski
  } else {
    if (fx.self) score += me.mods.some((x) => x.stat === fx.self.stat && x.mult > 1) ? 0 : 30;
    if (fx.healPct) score += Math.min(missing, maxHp * fx.healPct) * 0.9 - 10;
    if (fx.stun) score += fx.stun * 40;
  }
  return score - mv.c * 3;
}

function cardScore(s, side, id, budget) {
  const P = s.players[side], D = s.players[opp(side)];
  const me = active(P), foe = active(D), c = CARDS[id], fx = c.fx;
  const missing = MONSTERS[me.id].hp - me.hp;
  if (cardCost(s, side, id) > budget) return 0;
  const traps = P.slots.filter((sl) => sl.down).length;
  switch (c.tur) {
    // Alan doluysa yalnızca hiç tuzak yokken bir sürekli kartın yerine tuzak koyar
    case 'tuzak': return P.slots.length < MAX_SLOT ? (traps < 2 ? 22 : 0) : (traps === 0 ? 16 : 0);
    case 'surekli': return P.slots.length < MAX_SLOT - 1 ? 24 : 0;
    case 'alan': {
      const f = fx.field;
      const mine = P.mons.filter((m) => alive(m) && f.els.includes(elOf(m))).length;
      if (!mine) return 0;
      if (s.field && CARDS[s.field.id].fx.field.els.some((e) => f.els.includes(e))) return 0;
      return 20 + mine * 4;
    }
  }
  let v = 0;
  if (fx.destroy) return D.slots.length ? 20 + (D.slots.some((sl) => sl.down) ? 8 : 0) : 0;
  if (fx.dmg) {
    const { dmg } = calcDamage(s, side, fx.dmg, c.el, { fixed: true, roll: false });
    v += Math.min(dmg, foe.hp) + (dmg >= foe.hp ? 100 : 0);
  }
  if (fx.poison) v += foe.st.poison ? 0 : 18;
  if (fx.gaugeDrain) v += Math.min(foe.destan, fx.gaugeDrain) * 0.6;
  if (fx.stun) v += fx.stun * 25;
  if (fx.heal) v += missing >= fx.heal * 0.6 ? Math.min(missing, fx.heal) : 0;
  if (fx.cleanse) v += (me.st.burn || me.st.poison) ? 15 : 0;
  if (fx.self) v += me.mods.some((x) => x.stat === fx.self.stat && x.mult > 1) ? 0 : (fx.self.stat === 'atk' ? 20 : (me.hp < MONSTERS[me.id].hp * 0.7 ? 14 : 4));
  if (fx.draw) v += P.hand.length <= 4 ? 14 : 2;
  if (fx.kut) v += P.hand.some((h) => h !== id && CARDS[h].c > 0) ? 12 : 0;
  return v;
}

export function aiReplacement(s, side) {
  const P = s.players[side], foe = active(s.players[opp(side)]);
  let best = -1, bestV = -Infinity;
  P.mons.forEach((m, i) => {
    if (!alive(m) || i === P.act) return;
    const v = matchup(elOf(m), elOf(foe)) * 2 + m.hp / MONSTERS[m.id].hp;
    if (v > bestV) { bestV = v; best = i; }
  });
  return best;
}

// Zorluk: kolay ve orta rakipler zaman zaman en iyi hamle yerine rastgele geçerli bir hamle yapar.
const HATA = { kolay: 0.35, orta: 0.12, zor: 0 };

export function aiNextAction(s, side, level = 'zor') {
  const best = enIyi(s, side);
  if (!(Math.random() < (HATA[level] ?? 0))) return best;
  const P = s.players[side], secenek = [];
  P.hand.forEach((id, hi) => { if (!canPlay(s, side, hi, optFor(s, side, hi))) secenek.push({ type: 'card', hi, opt: optFor(s, side, hi) }); });
  MONSTERS[active(P).id].moves.forEach((mv, mi) => { if (!canAttack(s, side, mi)) secenek.push({ type: 'attack', mi }); });
  return secenek.length ? secenek[Math.floor(Math.random() * secenek.length)] : best;
}

function optFor(s, side, hi) {
  const P = s.players[side], opt = {};
  if (needsReplace(s, side, hi)) opt.replace = Math.max(0, P.slots.findIndex((sl) => !sl.down));
  if (CARDS[P.hand[hi]].fx.destroy) {
    const D = s.players[opp(side)];
    opt.target = Math.max(0, D.slots.findIndex((sl) => sl.down));
  }
  return opt;
}

function enIyi(s, side) {
  const P = s.players[side], foe = active(s.players[opp(side)]), me = active(P);

  // En iyi hamleyi bul (kut ayrılarak kartlar planlanır)
  let bestMove = null, bestScore = -Infinity;
  if (!P.noAttack) {
    MONSTERS[me.id].moves.forEach((mv, i) => {
      if (canAttack(s, side, i)) return;
      const sc = moveScore(s, side, mv);
      if (sc > bestScore) { bestScore = sc; bestMove = i; }
    });
  }
  if (!canAttack(s, side, 'u') && ultWorth(s, side)) bestMove = 'u';
  const reserve = bestMove !== null && bestMove !== 'u' ? MONSTERS[me.id].moves[bestMove].c : 0;
  const budget = P.kut - reserve;

  // Kart oyna
  let bestCard = -1, bestCardV = 10;
  P.hand.forEach((id, hi) => {
    if (canPlay(s, side, hi, optFor(s, side, hi))) return;
    const v = cardScore(s, side, id, budget);
    if (v > bestCardV) { bestCardV = v; bestCard = hi; }
  });
  if (bestCard >= 0) return { type: 'card', hi: bestCard, opt: optFor(s, side, bestCard) };

  // Kötü eşleşmedeysek değiştirmeyi düşün
  const bad = matchup(elOf(me), elOf(foe)) < 0;
  if ((bad || P.noAttack) && P.lastSwitch < P.turns - 1 && me.hp > MONSTERS[me.id].hp * 0.35) {
    const idx = P.mons.findIndex((m, i) => i !== P.act && alive(m) && matchup(elOf(m), elOf(foe)) > 0);
    if (idx >= 0) return { type: 'switch', idx };
  }
  if (bestMove !== null) return { type: 'attack', mi: bestMove };
  return { type: 'pass' };
}
