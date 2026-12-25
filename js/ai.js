// Basit ama kurnaz rakip: her çağrıda tek bir eylem seçer.
import { MONSTERS, CARDS, elementCarpani } from './data.js';
import {
  active, alive, opp, calcDamage, canPlay, canAttack, needsReplace, cardCost, dirilebilir, sersem, MAX_SLOT, NIYET, tepkimeBul, tepkimeGucu,
  canSacrifice, canDeclare, playCard, attack, switchTo, pass, sacrifice, declare,
} from './engine.js';

// Seçilen eylemi oynatır (arayüz ve testler aynı yolu kullanır)
export const uygula = (s, side, a) => (a.type === 'card' ? playCard(s, side, a.hi, a.opt) : a.type === 'attack' ? attack(s, side, a.mi)
  : a.type === 'switch' ? switchTo(s, side, a.idx) : a.type === 'ada' ? sacrifice(s, side, a.hi) : a.type === 'niyet' ? declare(s, side) : pass(s, side));

// Kolay rakipler tepkimeleri hesaba katmaz (denk gelirse olur), ötekiler bilerek kurar.
let bilir = true;
// `el` elementli vuruşun doğuracağı tepkimenin değeri
function tepkimeDegeri(s, side, el, dmg) {
  const D = s.players[opp(side)], foe = active(D), k = bilir && dmg < foe.hp ? tepkimeBul(foe, el) : null;
  if (!k) return 0;
  const g = tepkimeGucu(s, side, k, dmg), me = active(s.players[side]), t = foe.hp - dmg;
  if (k === 'buhar') return g * 34 - foe.st.burn * 4;
  if (k === 'arinma') return Math.min(MONSTERS[me.id].hp - me.hp, g) * 0.8 - foe.st.poison * 5;
  if (k === 'ezilme') return Math.min(t, g) + (g >= t ? 100 : 0) - (foe.st.stun ? 20 : 0);
  const yedek = k === 'karaalev' ? D.mons.filter((m, i) => i !== D.act && alive(m)).reduce((a, m) => a + Math.min(m.hp, g), 0) * 0.8 : 0;
  return Math.min(t, g) + yedek + (g >= t ? 100 : 0) - (k === 'patlama' ? foe.st.poison * 5 : foe.st.burn * 4);
}
// Rakibe bırakılacak bir durum, takımın hangi hamlesiyle tepkimeye girebilir? (kurulum değeri)
const kurulum = (s, side, els) => (bilir && MONSTERS[active(s.players[side]).id].moves.some((m) => m.p > 0 && els.includes(m.el)) ? 7 : 0);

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
    if (foe.koruma) return -mv.c * 3; // bu tur hasar almaz: vurmaya kut harcama
    const { dmg } = calcDamage(s, side, mv.p, mv.el, { roll: false });
    score += Math.min(dmg, foe.hp);
    if (dmg >= foe.hp) score += 100;
    score += tepkimeDegeri(s, side, mv.el, dmg);
    if (bilir && me.st.buhar) score *= 1 - me.st.buhar / 100;
    if (bilir && foe.niyet && dmg >= NIYET.esik - foe.niyet.hasar) score += 25;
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
    if (fx.stun) score += fx.stun * (40 + kurulum(s, side, ['yer']) + (bilir && foe.niyet ? 60 : 0));
  }
  return score - mv.c * 3;
}

// Ağır kartlar hamleye kut ayırmayı bozar: değerinden, vazgeçilen hamlenin farkı düşülür (enIyi)
const AGIR = 5;
function cardScore(s, side, id, budget) {
  const P = s.players[side], D = s.players[opp(side)];
  const me = active(P), foe = active(D), c = CARDS[id], fx = c.fx;
  const missing = MONSTERS[me.id].hp - me.hp;
  const cost = cardCost(s, side, id);
  if (cost > budget && !(c.c >= AGIR && cost <= P.kut)) return 0;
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
  if (foe.koruma && (fx.dmg && !fx.benchDmg || fx.burn || fx.poison)) return 0;
  if (fx.destroy) return D.slots.length ? 20 + (D.slots.some((sl) => sl.down) ? 8 : 0) : 0;
  if (fx.dmg) {
    const { dmg } = calcDamage(s, side, fx.dmg, c.el, { fixed: true, roll: false });
    v += Math.min(dmg, foe.hp) + (dmg >= foe.hp ? 100 : 0) + tepkimeDegeri(s, side, c.el, dmg);
    if (bilir && foe.niyet && dmg >= NIYET.esik - foe.niyet.hasar) v += 20;
  }
  if (fx.benchDmg) for (const [i, m] of D.mons.entries()) if (i !== D.act && alive(m) && !m.koruma) v += Math.min(m.hp, fx.benchDmg) * 0.8 + (m.hp <= fx.benchDmg ? 50 : 0);
  if (fx.yikim) v += (D.slots.length - P.slots.length) * 14 + (s.field ? (s.field.owner === side ? -14 : 14) : 0);
  if (fx.dirilt) v += 70 + (P.mons.filter(alive).length === 1 ? 25 : 0) + (me.hp < MONSTERS[me.id].hp * 0.4 ? 20 : 0) - (me.niyet ? 60 : 0) + (P.hand.some((h) => CARDS[h].fx.heal) ? 10 : -20);
  if (fx.gaugeGain) v += me.destan >= 100 ? 0 : me.destan + fx.gaugeGain >= 100 ? 30 : 15;
  if (fx.teamHeal) { const t = P.mons.filter(alive).reduce((a, m) => a + Math.min(fx.teamHeal, MONSTERS[m.id].hp - m.hp), 0); v += t >= fx.teamHeal ? t * 0.8 : 0; }
  if (fx.takas) return P.hand.some((h, i) => h !== 'takas' && copDegeri(s, side, i) < 9) ? 13 : 0;
  if (fx.gonder) v += (me.st.burn ? 14 : 0) + (me.st.poison ? 20 : 0) + me.mods.filter((x) => x.mult < 1).length * 10;
  if (fx.burn) v += foe.st.burn ? 0 : 16 + kurulum(s, side, ['su', 'kara']);
  if (fx.poison) v += foe.st.poison ? 0 : 18 + kurulum(s, side, ['od', 'ak']);
  if (fx.gaugeDrain) v += Math.min(foe.destan, fx.gaugeDrain) * 0.6 + (foe.niyet ? 60 : 0);
  if (fx.stun) v += fx.stun * 25;
  if (fx.heal) v += me.hp === 1 ? 45 : missing >= fx.heal * 0.6 ? Math.min(missing, fx.heal) : 0;
  if (fx.cleanse) v += (me.st.burn || me.st.poison) ? 15 : 0;
  if (fx.self) v += me.mods.some((x) => x.stat === fx.self.stat && x.mult > 1) ? 0 : (fx.self.stat === 'atk' ? 20 : (me.hp < MONSTERS[me.id].hp * 0.7 ? 14 : 4));
  if (fx.draw) v += P.hand.length <= 4 ? 14 : 2;
  if (fx.kut) {
    // Birikimi bozma: elde ağır bir kart varsa onun oynanacağı turu bekle
    const agir = P.hand.map((h) => CARDS[h].c >= AGIR && cardCost(s, side, h)).filter((x) => x !== false);
    if (agir.some((x) => x > P.kut && x <= P.kut + fx.kut)) v += 55;
    else if (!agir.length || P.hand.length > 5) v += P.hand.some((h) => h !== id && CARDS[h].c > 0) ? 12 : 0;
    if (fx.uyandir && (P.noAttack || sersem(me))) v += 35;
  }
  return v;
}

// Eldeki kartın şu anki işe yararlığı (adama ve Takas için en değersizi aranır)
function copDegeri(s, side, hi) {
  const id = s.players[side].hand[hi];
  if (CARDS[id].fx.takas) return 11;
  return canPlay(s, side, hi, optFor(s, side, hi)) && s.players[side].kut >= cardCost(s, side, id) ? 0 : cardScore(s, side, id, 99);
}
function enDegersiz(s, side, haric = -1) {
  let en = -1, v = Infinity;
  s.players[side].hand.forEach((_, i) => { if (i === haric) return; const d = copDegeri(s, side, i); if (d < v) { v = d; en = i; } });
  return [en, v];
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
  bilir = level !== 'kolay';
  if (canDeclare(s, side)) return { type: 'niyet' };
  const best = enIyi(s, side);
  if (!(Math.random() < (HATA[level] ?? 0))) return best;
  const P = s.players[side], secenek = [];
  P.hand.forEach((id, hi) => { if (!canPlay(s, side, hi, optFor(s, side, hi))) secenek.push({ type: 'card', hi, opt: optFor(s, side, hi) }); });
  MONSTERS[active(P).id].moves.forEach((mv, mi) => { if (!canAttack(s, side, mi)) secenek.push({ type: 'attack', mi }); });
  return secenek.length ? secenek[Math.floor(Math.random() * secenek.length)] : best;
}

const dirilisDegeri = (s, side, i) => { const m = s.players[side].mons[i]; return matchup(elOf(m), elOf(active(s.players[opp(side)]))) * 100 + MONSTERS[m.id].hp; };
function optFor(s, side, hi) {
  const P = s.players[side], opt = {};
  if (needsReplace(s, side, hi)) opt.replace = Math.max(0, P.slots.findIndex((sl) => !sl.down));
  if (CARDS[P.hand[hi]].fx.destroy) {
    const D = s.players[opp(side)];
    opt.target = Math.max(0, D.slots.findIndex((sl) => sl.down));
  }
  if (CARDS[P.hand[hi]].fx.dirilt) opt.dirilt = dirilebilir(s, side).sort((a, b) => dirilisDegeri(s, side, b) - dirilisDegeri(s, side, a))[0];
  if (CARDS[P.hand[hi]].fx.takas && P.hand.length > 1) { opt.ver = enDegersiz(s, side, hi)[0]; opt.al = Math.floor(Math.random() * 3); }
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

  // Ağır kart oynanırsa kalan kutla yapılabilecek en iyi hamle ne kadar geride kalır?
  const vazgecilen = (id) => {
    const cost = cardCost(s, side, id);
    if (CARDS[id].c < AGIR || cost <= budget || bestMove === null || bestMove === 'u') return 0;
    let kalan = 0;
    MONSTERS[me.id].moves.forEach((mv, i) => { if (mv.c <= P.kut - cost && !canAttack(s, side, i)) kalan = Math.max(kalan, moveScore(s, side, mv)); });
    return Math.max(0, bestScore - kalan);
  };
  // Kart oyna
  let bestCard = -1, bestCardV = 10;
  P.hand.forEach((id, hi) => {
    if (canPlay(s, side, hi, optFor(s, side, hi))) return;
    const v = cardScore(s, side, id, budget) - vazgecilen(id);
    if (v > bestCardV) { bestCardV = v; bestCard = hi; }
  });
  if (bestCard >= 0) return { type: 'card', hi: bestCard, opt: optFor(s, side, bestCard) };

  // Bir kut daha olsa belirgin biçimde iyi bir hamle ya da kart açılıyorsa elin en değersizini ada
  if (!canSacrifice(s, side) && bestMove !== 'u') {
    const [cop, deger] = enDegersiz(s, side);
    if (deger < 14) {
      P.kut++;
      let iyi = -Infinity;
      if (!P.noAttack) MONSTERS[me.id].moves.forEach((mv, i) => { if (!canAttack(s, side, i)) iyi = Math.max(iyi, moveScore(s, side, mv)); });
      const kart = Math.max(0, ...P.hand.map((id, hi) => (hi === cop || canPlay(s, side, hi, optFor(s, side, hi)) ? 0 : cardScore(s, side, id, P.kut - reserve) - vazgecilen(id))));
      P.kut--;
      if (iyi - bestScore > 6 + deger || kart > 14 + deger) return { type: 'ada', hi: cop };
    }
  }

  // Kötü eşleşmedeysek değiştirmeyi düşün
  const bad = matchup(elOf(me), elOf(foe)) < 0;
  if ((bad || P.noAttack) && !me.niyet && P.lastSwitch < P.turns - 1 && me.hp > MONSTERS[me.id].hp * 0.35) {
    const idx = P.mons.findIndex((m, i) => i !== P.act && alive(m) && matchup(elOf(m), elOf(foe)) > 0);
    if (idx >= 0) return { type: 'switch', idx };
  }
  if (bestMove !== null) return { type: 'attack', mi: bestMove };
  return { type: 'pass' };
}
