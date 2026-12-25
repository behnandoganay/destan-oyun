// Dövüş koreografisi: çağırma, 27 hamle, vuruş tepkileri, durumlar, tepkimeler, boss niyeti, 42 kartın efekti.
// Her hamle işlevi darbenin indiği anda çözülür; hasar tepkisini vurul() oynar, geri dönüş arkada sürer.
import {
  S, tw, bekle, her, kareBasi, parca, kaynak, serit, dekal, levha, isik, sars, dalga, flas, dur, nokta, yerY, rst, H8,
  aktorKoy, odak, kamSifirla, sonSifirla, arenaKoy, atlas, YER, sigdir,
} from './sahne.js';
import { doku } from './gl.js';
import {
  X, EL, lerp, gogus, agiz, goz, asa, ayak, govde, kare, yokEt, parla, halka, yerHalkasi, cember, tamgaKalkan, catla, duman, kivilcim, korlar,
  kayalar, carp, pence, hilal, isir, mermi, atesIzi, isin, puskur, bosal, yildirim, sutun, yagmur, topla, auraPatla, sifa, kalkan, tamgalar, bogulma, dikenler, suDuvari, hortum,
} from './efekt.js';
import { kuklaHazirla, kuklaYukle } from './kukla.js';
import { ses } from './ses.js';

export const oteki = (a) => S.aktor[a.yan === 'p' ? 'e' : 'p'];
const G = 'gorsel/';

// ---------- temel oyunculuk ----------
// Rakibin önüne atılış: geri yaylan, fırla
export async function atil(a, b, { ms = 210, hazirlik = 200, yak = 0.8, yuk = 0.35, z = null, yaklas = 1.16 } = {}) {
  const g = (govde(a) + govde(b)) * 0.5 * yak, hx = b.x + b.dx - a.x - a.cevir * g, hz = b.z - a.z + (z ?? (a.yan === 'p' ? 0.3 : -0.25));
  odak(gogus(b), { zoom: yaklas, q: 0.3, ms: ms + hazirlik });
  await tw(a, { dx: -a.cevir * 0.24, ex: 1.06, ey: 0.93, ger: -0.26 }, hazirlik, 'o2');
  a.iz = 1; a.canli = 1.7; { const f = ayak(a); duman([f[0] - a.cevir * 0.25, f[1] + 0.06, f[2]], { n: 5, boy: 0.24, yay: 0.4, v: [-a.cevir * 0.7, 0.18, 0], omur: [0.35, 0.7], alfa: 0.4 }); }
  tw(a, { mix: 1, ger: 0 }, ms * 0.45, 'dz'); tw(a, { ex: 1.05, ey: 0.97 }, ms, 'i2');
  tw(a, { dy: yuk }, ms * 0.5, 'o2').then(() => tw(a, { dy: 0 }, ms * 0.5, 'i2'));
  await tw(a, { dx: hx, dz: hz }, ms, 'i2');
}
export async function yerine(a, ms = 380) {
  a.iz = 0; a.canli = 1; tw(a, { mix: 0 }, ms * 0.7, 'dz');
  tw(a, { dy: 0.22 }, ms * 0.5, 'o2').then(() => tw(a, { dy: 0 }, ms * 0.5, 'i2'));
  kamSifirla(ms + 60);
  await tw(a, { dx: 0, dz: 0, ex: 1, ey: 1, don: 0, olc: 1 }, ms, 'io');
}
export const birazdan = (a, ms = 160) => { bekle(ms).then(() => yerine(a)); };
// Yerinde büyü yapma duruşu
export async function durus(a, renk, { ms = 420, n = 34, poz = true } = {}) {
  odak(gogus(a), { zoom: 1.12, q: 0.18, ms: 300 });
  const s = topla(a, renk, { ms, n }); if (poz) tw(a, { mix: 1 }, 200, 'dz'); tw(a, { ey: 1.03, ex: 0.98 }, ms, 'o2'); await s;
}
export const bitir = (a, ms = 260) => { bekle(ms).then(() => { tw(a, { mix: 0, ex: 1, ey: 1 }, 320); kamSifirla(420); }); };

// ---------- vuruş tepkisi ----------
export async function vurul(a, { guc = 1, renk = [1, 1, 1], sert = true } = {}) {
  if (!a) return;
  a.flas[0] = renk[0]; a.flas[1] = renk[1]; a.flas[2] = renk[2]; a.flas[3] = 0.85; tw(a, { flas: [...renk, 0] }, 240, 'o2');
  if (sert) dur(45 + 45 * guc);
  const y = -a.cevir;
  await tw(a, { dx: y * 0.26 * guc, don: -y * 0.1 * guc, ex: 0.93, ey: 1.05, ger: -0.34 * guc }, 85, 'o');
  let f = 1; const kapat = her((t) => { f = Math.max(0, 1 - t / 0.28); a.dy = Math.sin(t * 95) * 0.03 * f * guc; return f > 0; });
  await tw(a, { dx: 0, don: 0, ex: 1, ey: 1, ger: 0 }, 330, 'geri'); kapat(); a.dy = 0;
}
export async function bayil(a) {
  if (!a) return;
  const r = a.bilgi.renk || [1, 0.6, 0.3], f = ayak(a), g = gogus(a);
  auraKapat(a); S.hiz = 0.45; odak(g, { zoom: 1.22, q: 0.45, ms: 500 });
  a.flas = [1, 1, 1, 0.8]; tw(a, { flas: [1, 1, 1, 0] }, 400);
  await tw(a, { don: a.cevir * 0.16, dx: -a.cevir * 0.2, ey: 0.95, ger: -0.4 }, 260, 'o2');
  S.hiz = 1; a.koz = [...r, 0]; tw(a, { gol: 0 }, 900); isik(...g, r, 2, 1.4, 1.3);
  kaynak({ hiz: 90, p: g, yay: [govde(a) * 0.45, govde(a) * 0.4, 0.05], v: [0, 0.7, 0], vr: [0.3, 0.4, 0], omur: [0.8, 1.8], boy: [0.09, 0.02], renk: [[1, 0.95, 0.8], r], hucre: H8.kor, girdap: 1.8 }, 0.85);
  bekle(420).then(() => { yerHalkasi(f[0], f[2], r, { boy: 3, ms: 700 }); parca({ n: 5, p: g, yay: [0.3, 0.2, 0.05], v: [0, 0.8, 0], omur: [1.2, 2], boy: [0.4, 0.6], renk: [[0.85, 1, 1], r], hucre: H8.ruh, girdap: 1, alfa: 0.7 }); });
  await tw(a, { koz: [...r, 1.02], ey: 0.9 }, 950, 'dz'); a.alfa = 0; kamSifirla(400);
}

// ---------- çağırma ve geri alma ----------
const kuklaKur = (yan, id) => { const b = kuklaHazirla(id); return yan === 'p' && b ? sigdir(b) : b; };
// Kart ortada çevrilir, yere çakılır, tamga çemberi açılır, canavar ışıktan doğar
export async function cagir(yan, id, el, kartTuvali) {
  const c = EL[el] || EL.ak, y = YER[yan], b = kuklaKur(yan, id); kuklaYukle(id);
  S.aktor[yan] = null;
  tw(S, { los: 0.72 }, 220);
  const k = levha({ doku: kartTuvali, x: yan === 'p' ? -0.2 : 0.25, y: yan === 'p' ? 0.2 : 2.6, z: 0.9, w: 0.2, h: 0.3, ay: 0.5, zSira: 5 }), arka = levha({ doku: X('halka'), x: 0, y: 1.42, z: 0.8, w: 0.2, h: 0.2, ek: 1, renk: c.r, zSira: 4.9, alfa: 0.9 });
  let cev = 1; const don = her((t) => { const q = Math.min(1, t / 0.42); cev = Math.cos((1 - (1 - (1 - q) ** 3)) * Math.PI * 3); k.cevir = Math.abs(cev) < 0.04 ? 0.04 : Math.abs(cev); return q < 1; });
  parca({ n: 26, p: [0, 1.42, 0.85], yay: [0.5, 0.6, 0.02], sac: [0.2, 1], omur: [0.6, 1.2], boy: [0.11, 0.02], renk: [c.a, c.r], hucre: H8.yildiz, sur: 1.5, gec: [0.1, 0.3] });
  tw(k, { w: 0.98, h: 1.4, x: 0, y: 1.42 }, 420, 'geri'); tw(arka, { w: 3, h: 3 }, 700, 'o'); bekle(420).then(() => yokEt(arka, 350)); parla([0, 1.42, 0.8], c.r, 3.2, 700);
  await bekle(620); don(); k.cevir = 1;
  // yere çakılma
  const hx = y.x, hz = y.z;
  k.zSira = undefined; tw(k, { w: 0.42, h: 0.6, don: yan === 'p' ? -0.5 : 0.5 }, 190, 'i2'); await tw(k, { x: hx, y: yerY(hz) + 0.25, z: hz }, 190, 'i2');
  k.sil(); tw(S, { los: 0 }, 700);
  const cem = cember(hx, hz, c.r, { boy: 2.9, vdon: 1.4, ac: 260 }); flas(c.a, 0.35, 240); sars(0.6); dalga(hx, yerY(hz) + 0.3, hz, { guc: 0.045, boy: 0.7 });
  duman([hx, yerY(hz) + 0.05, hz], { n: 5, boy: 0.7, sac: [0.8, 1.8], alfa: 0.6 }); kivilcim([hx, yerY(hz) + 0.1, hz + 0.05], c, { n: 22, aci: [0.3, 2.85] });
  sutun(hx, hz, c, { ms: 950, en: 0.62, cem: 0 });
  await bekle(170);
  const a = aktorKoy(yan, id, b); a.flas = [...c.a, 1]; a.olc = 0.25; a.alfa = 0.9; a.dy = 0.2; a.canli = 1.5;
  tw(a, { olc: 1, alfa: 1 }, 420, 'geri'); tw(a, { dy: 0 }, 420, 'i2'); odak(gogus(a), { zoom: 1.12, q: 0.2, ms: 420 });
  await bekle(330); tw(a, { flas: [...c.a, 0] }, 520, 'o2');
  // kükreme
  tw(a, { mix: 1 }, 160); const q = agiz(a); for (const g of [0, 130, 260]) bekle(g).then(() => halka(agiz(a), c.r, { boy: 1.9, ms: 480, alfa: 0.7 })); sars(0.4); auraPatla(a, c, { boy: 2.1 }); isik(...q, c.r, 1.4, 1, 0.6);
  await bekle(480); cem.kapat(600); tw(a, { mix: 0, canli: 1 }, 380); kamSifirla(450);
  return a;
}
// Ara sahnesiz yerleştirme (kayıttan dönüş, hareket azaltma)
export function yerlestir(yan, id) { if (!S.var) return null; const v = S.aktor[yan]; if (v && v.id === id && v.alfa > 0) return v; if (v) auraKapat(v); kuklaYukle(id); return aktorKoy(yan, id, kuklaKur(yan, id)); }
export function kaldir(yan) { if (S.aktor[yan]) auraKapat(S.aktor[yan]); S.aktor[yan] = null; }
export async function geriAl(yan) {
  const a = S.aktor[yan]; if (!a) return;
  const r = a.bilgi.renk || [1, 1, 1], p = gogus(a); auraKapat(a);
  tw(a, { flas: [...r, 1] }, 200); topla(a, { r, a: [1, 1, 1], k: r }, { ms: 300, n: 30 }); await bekle(230);
  tw(a, { gol: 0 }, 200); tw(a, { dy: 0.6 }, 280, 'i2'); await tw(a, { olc: 0.05 }, 280, 'i2'); parla(p, r, 1.4, 260); halka(p, r, { boy: 1.6, ms: 320 });
  parca({ n: 18, p, sac: [0.4, 1.6], omur: [0.3, 0.7], boy: [0.1, 0.02], renk: [[1, 1, 1], r], hucre: H8.yildiz, sur: 1.5 }); S.aktor[yan] = null;
}

// ---------- hamleler ----------
// Pençe/ısırık gibi yakın dövüş ortak kalıbı
async function yakin(a, b, vur, o = {}) { await atil(a, b, o); await vur(); birazdan(a, o.kal ?? 170); }

const HAMLE = {
  gokboru: [
    (a, b) => yakin(a, b, async () => { const p = gogus(b); isir(p, [0.9, 0.98, 1], 1); await bekle(180); carp(b, 'ak', 0.8); }),
    async (a) => { // Gök Uluması
      odak(gogus(a), { zoom: 1.16, q: 0.3, ms: 400 }); tw(S, { los: 0.45 }, 300); tw(a, { don: a.cevir * 0.16, ey: 1.05 }, 380, 'o2'); sutun(ayak(a)[0], ayak(a)[2], EL.ak, { ms: 1300, en: 0.75 });
      for (let i = 0; i < 4; i++) bekle(260 + i * 190).then(() => { const p = agiz(a); halka(p, EL.ak.r, { boy: 2.6, ms: 620, alfa: 0.75 }); sars(0.28); dalga(...p, { guc: 0.018, boy: 0.55 }); });
      tamgalar(a, EL.ak, 12); await bekle(1050); auraPatla(a, EL.ak); tw(S, { los: 0 }, 500); tw(a, { don: 0, ey: 1 }, 350); kamSifirla(500);
    },
    async (a, b) => { // Ay Pençesi
      tw(S, { los: 0.35 }, 250); topla(a, EL.ak, { ms: 260, n: 30 }); await bekle(260); await atil(a, b, { ms: 300, yuk: 1.1, hazirlik: 160, yak: 0.7, yaklas: 1.24 });
      const p = gogus(b); hilal(p, [0.65, 0.92, 1], { boy: 2.1, en: 0.3 }); pence(p, [0.5, 0.85, 1], { n: 4, boy: 1.6, aci: -0.95 }); const h = kare(40, { x: p[0], y: p[1], z: p[2] + 0.04, w: 0.4, h: 0.4, renk: [0.8, 0.95, 1], alfa: 0.9 }); tw(h, { w: 2.4, h: 2.4 }, 420, 'o'); bekle(120).then(() => yokEt(h, 380));
      await bekle(110); carp(b, 'ak', 1.3); tw(S, { los: 0 }, 500); birazdan(a, 230);
    },
  ],
  zumruduanka: [
    async (a, b) => { // Kor Kanat: alevli tüyler
      odak(gogus(a), { zoom: 1.08, q: 0.12, ms: 250 }); tw(a, { dy: 0.35, mix: 1 }, 260, 'o2'); a.canli = 1.8; await bekle(260); const L = [];
      for (let i = 0; i < 5; i++) { const q = gogus(b), t = kare(H8.tuy, { x: a.x, y: 1, z: a.z, w: 0.4, h: 0.4, ek: 0.55, renk: [1, 0.72, 0.25] }); t.alfa = 0; L.push(bekle(i * 75).then(() => { t.alfa = 1; return mermi(nokta(a, 0.35 + i * 0.08, 0.5), [q[0] + rst(-0.2, 0.2), q[1] + rst(-0.25, 0.25), q[2]], { ms: 330, kavis: rst(-0.1, 0.5), bas: t, yonel: -Math.PI / 2, iz: atesIzi(0.3), isikRenk: EL.od.r }); }).then(() => { if (i < 4) carp(b, 'od', 0.4, { p: [q[0] + rst(-0.25, 0.25), q[1] + rst(-0.25, 0.25), q[2]] }); })); }
      await Promise.all(L); carp(b, 'od', 0.85); a.canli = 1; tw(a, { dy: 0, mix: 0 }, 420); kamSifirla(400);
    },
    async (a) => { // Küllerden Doğuş
      odak(gogus(a), { zoom: 1.2, q: 0.4, ms: 400 }); tw(S, { los: 0.55 }, 300); const f = ayak(a), g = govde(a); a.koz = [1, 0.5, 0.1, 0];
      kaynak({ hiz: 34, p: [f[0], f[1] + 0.35, f[2] + 0.05], yay: [g * 0.4, 0.2, 0.05], omur: [0.6, 0.9], boy: [0.9, 1.2], renk: [[1, 1, 1], [1, 0.8, 0.7]], kare: 64, ek: 0.8 }, 1.1); isik(f[0], f[1] + 0.8, f[2] + 0.5, EL.od.r, 2.4, 1.6, 1.6).titre = 0.3;
      await tw(a, { koz: [1, 0.5, 0.1, 1] }, 620, 'dz'); a.alfa = 0; parca({ n: 40, p: gogus(a), yay: [g * 0.4, g * 0.35, 0.05], v: [0, -0.3, 0], omur: [0.7, 1.4], boy: [0.08, 0.05], renk: [[0.4, 0.38, 0.36], [0.2, 0.18, 0.17]], hucre: H8.kor, ek: 0, girdap: 1, cek: 0.6, zemin: 0.1 });
      await bekle(260); sutun(f[0], f[2], EL.od, { ms: 1000, en: 0.8, cem: 2.6 }); flas([1, 0.8, 0.45], 0.45, 320); sars(0.6); dalga(...gogus(a), { guc: 0.05 }); a.koz = [1, 0.7, 0.2, 1]; a.alfa = 1; a.dy = 0.55; a.canli = 1.8; a.mix = 1;
      parca({ n: 8, p: gogus(a), sac: [0.6, 1.8], omur: [1, 1.8], boy: [0.3, 0.2], renk: [[1, 0.85, 0.4], [1, 0.4, 0.1]], hucre: H8.tuy, ek: 0.5, girdap: 1.4, sur: 1.2, don: [0, 6], vdon: [-3, 3] }); await tw(a, { koz: [1, 0.7, 0.2, 0] }, 480, 'o2');
      sifa(a, { renk: EL.altin, ms: 700 }); tw(a, { dy: 0, mix: 0, canli: 1 }, 520); tw(S, { los: 0 }, 500); kamSifirla(500);
    },
    async (a, b) => { // Güneş Dalışı
      tw(S, { los: 0.4 }, 300); a.canli = 1.8; a.iz = 1; tw(a, { mix: 1, ey: 1.1 }, 200); await tw(a, { dy: 4.6, dx: -a.cevir * 0.3 }, 430, 'i2'); a.iz = 0; a.alfa = 0;
      const p = gogus(b), ust = [p[0] - a.cevir * 1.5, p[1] + 4.2, p[2] - 0.6]; parla([ust[0], ust[1] - 0.7, ust[2]], [1, 0.8, 0.35], 5, 520); odak(p, { zoom: 1.2, q: 0.4, ms: 380 }); await bekle(230);
      const m = levha({ doku: a.bilgi.saldir.d, x: ust[0], y: ust[1], z: ust[2], w: 1.5, h: 1.5, renk: [1.6, 1.2, 0.8], cevir: a.cevir, ek: 0.3 }); m.don = -a.cevir * 0.85;
      await mermi(ust, p, { ms: 330, kavis: -0.12, bas: m, e: 'i', iz: (q) => { atesIzi(1.1)(q); atesIzi(0.8)([q[0] - a.cevir * 0.25, q[1] + 0.3, q[2]]); }, isikRenk: EL.od.r });
      carp(b, 'od', 1.6); parca({ n: 5, p, yay: [0.5, 0.3, 0.1], omur: [0.7, 1.1], gec: [0.03, 0.25], boy: [1.2, 2], renk: [[1, 1, 1], [1, 0.9, 0.8]], kare: 128, ek: 0.4, don: [0, 6] }); catla(b.x, b.z, { boy: 3, renk: [1, 0.45, 0.1] }); flas([1, 0.75, 0.4], 0.5, 300); tw(S, { los: 0 }, 500);
      bekle(260).then(async () => { a.dy = 2.6; a.dx = 0; a.alfa = 1; await tw(a, { dy: 0, ey: 1 }, 520, 'o2'); tw(a, { mix: 0, canli: 1 }, 260); }); bekle(420).then(() => kamSifirla(480));
    },
  ],
  sahmeran: [
    (a, b) => yakin(a, b, async () => { const p = gogus(b); hilal(p, [0.3, 1, 0.75], { boy: 2, a0: -2.7, a1: 0.5, en: 0.3, ez: 0.55 }); hilal([p[0], p[1] - 0.15, p[2]], [0.2, 0.75, 1], { boy: 1.6, a0: -2.9, a1: 0.3, en: 0.18, ez: 0.5 }); await bekle(110); carp(b, 'su', 0.85); kayalar([p[0], yerY(b.z) + 0.05, b.z], { n: 6, boy: 0.1 }); }, { yak: 0.95 }),
    async (a, b) => { // Zehirli Bakış
      await durus(a, EL.zehir, { ms: 380 }); const g0 = () => goz(a), g1 = () => gogus(b); parla(goz(a), EL.zehir.a, 1.3, 400, H8.parilti); isin(g0, g1, EL.zehir, { ms: 620, en: 0.09 });
      for (let i = 0; i < 4; i++) bekle(i * 130).then(() => { const p = goz(a), q = gogus(b); const h = levha({ doku: X('halka'), x: p[0], y: p[1], z: p[2], w: 0.1, h: 0.1, ek: 1, renk: EL.zehir.r }); tw(h, { x: q[0], y: q[1], z: q[2], w: 1.1, h: 1.1 }, 380, 'dz').then(() => yokEt(h, 180)); });
      await bekle(420); carp(b, 'su', 0.5); bogulma(b, EL.zehir, { ms: 600 }); await bekle(80); bitir(a);
    },
    async (a, b) => { // Bilgelik Dalgası
      await durus(a, EL.su, { ms: 420 }); cember(ayak(a)[0], a.z, EL.su.r, { boy: 2.4, ms: 700 }); await suDuvari(ayak(a), [ayak(b)[0], 0, b.z + 0.1], { ms: 640, boy: 1.5 }); carp(b, 'su', 1.25);
      parca({ n: 4, p: gogus(b), omur: [0.4, 0.6], boy: [1.3, 2.2], renk: [[0.8, 1, 1], [0.3, 0.8, 1]], hucre: H8.sicrama, ek: 0.6, kon: 0.01 }); bitir(a);
    },
  ],
  tepegoz: [
    async (a, b) => { // Kaya Fırlat
      const p0 = nokta(a, 0.7, 0.1), f = ayak(a); odak(gogus(a), { zoom: 1.08, q: 0.15, ms: 300 }); kayalar([f[0] + a.cevir * 0.3, f[1], f[2]], { n: 6, boy: 0.09 }); sars(0.3);
      const k = levha({ doku: `${G}arena/n_tas_bozkir.webp`, uv: [0, 0, 1 / 3, 1], x: f[0] + a.cevir * 0.4, y: f[1] - 0.2, z: f[2] + 0.1, w: 0.95, h: 0.95, ay: 0.62, isikli: 1 }); tw(a, { mix: 1 }, 260); await tw(k, { x: p0[0], y: p0[1], don: 1.2 }, 330, 'o2');
      await tw(a, { dx: -a.cevir * 0.12, don: a.cevir * 0.08 }, 110, 'o2'); tw(a, { dx: a.cevir * 0.18, don: -a.cevir * 0.1 }, 130, 'i2'); const q = gogus(b);
      await mermi([k.x, k.y, k.z], q, { ms: 400, kavis: 0.45, bas: k, don: 14, iz: (p) => parca({ n: 1, p, yay: [0.1, 0.1, 0.02], omur: [0.3, 0.6], boy: [0.16, 0.05], renk: [[0.75, 0.66, 0.52], [0.5, 0.42, 0.34]], hucre: H8.toz, ek: 0, alfa: 0.8 }) });
      carp(b, 'yer', 0.95); kayalar(q, { n: 12, boy: 0.2 }); tw(a, { dx: 0, don: 0, mix: 0 }, 420); kamSifirla(420);
    },
    async (a, b) => { // Tek Göz Bakışı
      tw(S, { los: 0.5 }, 250); await durus(a, EL.altin, { ms: 430, poz: false }); parla(goz(a), [1, 0.9, 0.4], 2.2, 500, H8.parilti); isin(() => goz(a), () => gogus(b), EL.altin, { ms: 760, en: 0.2 });
      for (let i = 0; i < 3; i++) bekle(150 + i * 170).then(() => { halka(gogus(b), EL.altin.a, { boy: 1.7, ms: 380 }); sars(0.3); }); await bekle(640); tw(S, { los: 0 }, 450); bitir(a, 120);
    },
    async (a, b) => { // Dağ Ezişi
      odak(gogus(a), { zoom: 1.1, q: 0.2, ms: 260 }); await tw(a, { ey: 0.84, ex: 1.1 }, 260, 'o2'); duman(ayak(a), { n: 5, boy: 0.8 }); tw(a, { mix: 1, ey: 1.08, ex: 0.96 }, 140); a.iz = 1;
      const g = (govde(a) + govde(b)) * 0.42; tw(a, { dx: b.x - a.x - a.cevir * g, dz: b.z - a.z + (a.yan === 'p' ? 0.3 : -0.25) }, 520, 'dz'); odak(gogus(b), { zoom: 1.2, q: 0.35, ms: 520 }); await tw(a, { dy: 2.1 }, 300, 'o2'); await tw(a, { dy: 0 }, 200, 'i');
      a.ey = 0.86; tw(a, { ey: 1 }, 260, 'geri'); const f = ayak(b); carp(b, 'yer', 1.6); catla(f[0], f[2], { boy: 4.4, renk: [1, 0.55, 0.12] }); yerHalkasi(f[0], f[2], [1, 0.8, 0.5], { boy: 5, ms: 700 }); sars(1.2);
      kayalar([f[0], f[1] + 0.05, f[2]], { n: 26, boy: 0.22, hiz: [2, 5.2] }); duman([f[0], f[1] + 0.1, f[2]], { n: 9, boy: 1, renk: [0.78, 0.66, 0.5], sac: [0.8, 2.2] }); birazdan(a, 320);
    },
  ],
  albasti: [
    async (a, b) => { // Gölge Tırnağı: gölgeye karışıp rakibin dibinde belirir
      const e = a.koz; a.koz = [0.6, 0.15, 1, 0]; duman(gogus(a), { n: 6, boy: 0.8, renk: [0.2, 0.07, 0.3] }); odak(gogus(b), { zoom: 1.18, q: 0.35, ms: 420 }); await tw(a, { koz: [0.6, 0.15, 1, 1] }, 260, 'dz');
      const g = (govde(a) + govde(b)) * 0.36; a.dx = b.x - a.x - a.cevir * g; a.dz = b.z - a.z + (a.yan === 'p' ? 0.3 : -0.25); a.mix = 1; duman(gogus(a), { n: 6, boy: 0.9, renk: [0.2, 0.07, 0.3] }); await tw(a, { koz: [0.6, 0.15, 1, 0] }, 170, 'dz'); a.koz = e;
      pence(gogus(b), [0.8, 0.3, 1], { n: 5, boy: 1.35, aci: -0.7, aralik: 0.15 }); await bekle(100); carp(b, 'kara', 0.85); birazdan(a, 200);
    },
    async (a, b) => { // Kâbus
      tw(S, { los: 0.75 }, 300); await durus(a, EL.kara, { ms: 420 }); const p = gogus(b), L = []; bogulma(b, EL.kara, { ms: 950, n: 34 });
      for (let i = 0; i < 7; i++) { const x = p[0] + rst(-1, 1), y = p[1] + rst(-0.3, 0.9); for (const d of [-0.07, 0.07]) { const g = kare(0, { x: x + d, y, z: p[2] - 0.1, w: 0.02, h: 0.02, renk: [1, 0.15, 0.2] }); L.push(g); bekle(i * 70).then(() => tw(g, { w: 0.2, h: 0.13 }, 140, 'geri')); } }
      await bekle(520); const m = kare(33, { x: p[0], y: p[1] + 0.25, z: p[2] + 0.2, w: 0.3, h: 0.3, ek: 0.8, renk: [0.85, 0.4, 1], alfa: 0 }); tw(m, { alfa: 0.9, w: 1.7, h: 1.7 }, 300, 'o'); await bekle(260); yokEt(m, 260, { w: 2.6, h: 2.6 }); L.forEach((g) => yokEt(g, 200)); carp(b, 'kara', 0.8); tw(S, { los: 0 }, 500); bitir(a);
    },
    async (a, b) => { await durus(a, EL.kara, { ms: 360 }); const kan = { r: [1, 0.18, 0.4], a: [1, 0.7, 0.8], k: [0.5, 0.02, 0.2] }; bosal(b, a, kan, { n: 50, ms: 850 }); bogulma(b, kan, { ms: 600, n: 14 }); tw(b, { ton: [1, 0.2, 0.35, 0.35] }, 400).then(() => tw(b, { ton: [1, 0.2, 0.35, 0] }, 600)); await bekle(560); carp(b, 'kara', 0.9); bitir(a, 420); },
  ],
  yelbegen: [
    (a, b) => yakin(a, b, async () => { const p = gogus(b); for (let i = 0; i < 3; i++) { isir([p[0] + (i - 1) * 0.28, p[1] + [0.1, -0.12, 0.16][i], p[2]], [1, 0.85, 0.7], 0.8); await bekle(120); sars(0.35); kivilcim(p, EL.od, { n: 8 }); } await bekle(70); carp(b, 'od', 0.85); }, { kal: 200 }),
    async (a, b) => { await durus(a, EL.od, { ms: 420 }); odak(gogus(b), { zoom: 1.12, q: 0.2, ms: 400 }); const s = puskur(() => agiz(a), () => gogus(b), 'alev', { ms: 860, guc: 1.55 }); tw(S.son, { isi: 1 }, 300); await bekle(560); carp(b, 'od', 1.1); s.then(() => tw(S.son, { isi: 0 }, 500)); bitir(a, 420); },
    async (a, b) => { // Yedi Başlı Öfke
      tw(S, { los: 0.4 }, 300); await durus(a, EL.od, { ms: 520, n: 60 }); const L = [];
      for (let i = 0; i < 7; i++) L.push(bekle(i * 85).then(async () => { const q = gogus(b), p1 = [q[0] + rst(-0.45, 0.45), q[1] + rst(-0.35, 0.35), q[2]], p0 = nokta(a, 0.55 + (i % 4) * 0.11, 0.14 + ((i * 3) % 5) * 0.07); parla(p0, EL.od.a, 0.7, 160); await mermi(p0, p1, { ms: 330, kavis: rst(-0.2, 0.6), iz: atesIzi(0.5), isikRenk: EL.od.r }); carp(b, 'od', 0.55, { p: p1 }); }));
      await Promise.all(L); carp(b, 'od', 1.7); parca({ n: 4, p: gogus(b), yay: [0.4, 0.3, 0.1], omur: [0.7, 1.1], gec: [0, 0.2], boy: [1.3, 2.2], renk: [[1, 1, 1], [1, 0.9, 0.8]], kare: 128, ek: 0.4, don: [0, 6] }); flas([1, 0.7, 0.35], 0.5, 300); tw(S, { los: 0 }, 500); bitir(a, 350);
    },
  ],
  tulpar: [
    (a, b) => yakin(a, b, async () => { for (let i = 0; i < 2; i++) { const p = gogus(b), h = kare(34, { x: p[0] + (i ? 0.18 : -0.16), y: p[1] + (i ? -0.1 : 0.14), z: p[2] + 0.1, w: 0.9, h: 0.9, renk: [0.8, 0.97, 1] }); tw(h, { w: 0.5, h: 0.5 }, 90, 'i2').then(() => yokEt(h, 380)); await bekle(95); carp(b, 'ak', i ? 0.9 : 0.5); } }),
    async (a) => { // Göğe Yükseliş
      odak(gogus(a), { zoom: 1.1, q: 0.25, ms: 400 }); a.canli = 1.8; tw(a, { mix: 1 }, 220); hortum(ayak(a)[0], a.z, { ms: 1000, boy: 2 }); await tw(a, { dy: 1.15 }, 520, 'o2'); kalkan(a, EL.ak, { ms: 850 }); parca({ n: 16, p: gogus(a), sac: [0.4, 1.6], omur: [1, 2], boy: [0.2, 0.18], renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.tuy, ek: 0.15, girdap: 1, cek: 0.4, sur: 1.4, don: [0, 6], vdon: [-3, 3] }); auraPatla(a, EL.ak); await bekle(480);
      tw(a, { dy: 0 }, 620, 'io').then(() => tw(a, { mix: 0, canli: 1 }, 250)); kamSifirla(600);
    },
    async (a, b) => { // Gök Dalışı
      a.canli = 1.9; a.iz = 1; tw(a, { mix: 1 }, 160); await tw(a, { dy: 3, dx: -a.cevir * 0.4 }, 420, 'o2'); parla(gogus(a), EL.ak.a, 1.8, 300, H8.yildiz); const g = (govde(a) + govde(b)) * 0.3; odak(gogus(b), { zoom: 1.2, q: 0.35, ms: 420 }); await bekle(110);
      tw(a, { don: -a.cevir * 0.6 }, 120); const ser = serit({ omur: 0.7, tip: 1, sik: 1.6, renk: EL.ak.r, en: (v) => 0.26 * v, yol: () => a.izL.slice(0, 8).reverse().map((q) => [q[0], q[1] + yerY(a.z + a.dz) + 0.7, a.z + a.dz - 0.05, 1]) }); await tw(a, { dy: 0.1, dx: b.x - a.x - a.cevir * g, dz: b.z - a.z + (a.yan === 'p' ? 0.3 : -0.25) }, 230, 'i2'); bekle(150).then(ser.sil);
      carp(b, 'ak', 1.35); yerHalkasi(b.x, b.z, EL.ak.r, { boy: 4 }); duman(ayak(b), { n: 6, boy: 0.8, renk: [0.85, 0.92, 1], sac: [0.8, 2] }); tw(a, { don: 0 }, 200); birazdan(a, 260);
    },
  ],
  karakoncolos: [
    (a, b) => yakin(a, b, async () => { pence(gogus(b), [0.6, 0.92, 1], { n: 4, boy: 1.45, aci: -0.85, en: 0.09 }); await bekle(100); carp(b, 'buz', 0.85); }),
    async (a, b) => { await durus(a, EL.buz, { ms: 400 }); const s = puskur(() => agiz(a), () => gogus(b), 'buz', { ms: 850 }); await bekle(420); tw(b, { don2: 0.65 }, 400).then(() => bekle(500)).then(() => tw(b, { don2: 0 }, 700)); dekalDon(b, 2.2, 1900); await bekle(180); carp(b, 'buz', 0.6); s.then(() => 0); bitir(a, 260); },
    async (a, b) => { // Kar Fırtınası
      tw(S.son, { kal: [0.02, 0.05, 0.1], doy: 0.75 }, 400); await durus(a, EL.buz, { ms: 420 }); const r = S.ruzgar; S.ruzgar = 1.6;
      kaynak({ hiz: 230, p: [-a.cevir * 0.6, 1.5, -1.2], yay: [3, 1.5, 2.2], v: [a.cevir * 6.5, -1.3, 0], vr: [1.6, 0.8, 0], omur: [0.45, 0.8], boy: [0.05, 0.05], boyR: 0.7, renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.isik, ek: 0.5, ger: 0.42, girdap: 1.8 }, 1.05); kaynak({ hiz: 30, p: [-a.cevir * 0.6, 1.2, -1.4], yay: [2.8, 1.1, 1.8], v: [a.cevir * 4.5, -0.6, 0], vr: [1, 0.6, 0], omur: [0.6, 1], boy: [0.16, 0.14], renk: [[1, 1, 1], [0.75, 0.93, 1]], hucre: H8.kar, ek: 0.5, girdap: 1.6, vdon: [-5, 5] }, 1); kaynak({ hiz: 14, p: [-a.cevir * 1.4, 0.9, -1.8], yay: [1.8, 0.7, 1.4], v: [a.cevir * 3.6, 0.1, 0], omur: [0.7, 1.1], boy: [1.3, 2.4], renk: [[0.85, 0.95, 1], [0.7, 0.88, 1]], hucre: H8.duman, ek: 0.4, alfa: 0.34, don: [0, 6] }, 0.95);
      await bekle(330); await dikenler(ayak(a), ayak(b), { n: 7, ms: 360, boy: 1 }); carp(b, 'buz', 1.3); tw(b, { don2: 0.8 }, 120).then(() => bekle(420)).then(() => tw(b, { don2: 0 }, 600)); S.ruzgar = r; bekle(500).then(() => sonSifirla(600)); bitir(a, 300);
    },
  ],
  erlik: [
    async (a, b) => { // Kara Asa
      odak(gogus(a), { zoom: 1.08, q: 0.15, ms: 260 }); tw(a, { mix: 1 }, 220); topla(a, EL.kara, { ms: 320, n: 26 }); await bekle(320); const p0 = asa(a), k = kare(0, { x: p0[0], y: p0[1], z: p0[2], w: 0.8, h: 0.8, renk: [0.85, 0.35, 1] }); parla(p0, EL.kara.a, 1.2, 220);
      await mermi(p0, gogus(b), { ms: 340, kavis: 0.1, bas: k, isikRenk: EL.kara.r, iz: (p) => { parca({ n: 2, p, yay: [0.08, 0.08, 0.02], omur: [0.3, 0.6], boy: [0.4, 0.12], renk: [[0.75, 0.3, 1], [0.2, 0.02, 0.4]], kare: 192, ek: 0.4, don: [0, 6] }); parca({ n: 1, p, sac: [0.2, 0.8], omur: [0.3, 0.6], boy: [0.09, 0.02], renk: [EL.kara.a, EL.kara.r], hucre: H8.isik }); } }); carp(b, 'kara', 1); bitir(a, 200);
    },
    async (a, b) => { // Ruh Toplama
      tw(S, { los: 0.55 }, 300); await durus(a, EL.kara, { ms: 380 }); const ruh = { r: [0.45, 1, 0.75], a: [0.9, 1, 0.95], k: [0.1, 0.5, 0.4] }, h = { x: 0, y: 0, z: 0, guc: 9, yut: 0.2 }; her(() => { const q = gogus(a); [h.x, h.y, h.z] = q; return true; }, 2);
      kaynak({ hiz: 14, p: gogus(b), yay: [0.3, 0.3, 0.05], sac: [0.6, 1.6], omur: [1, 1.4], boy: [0.42, 0.25], renk: [ruh.a, ruh.r], hucre: H8.ruh, hedef: h, girdap: 1.6, sur: 1.1 }, 0.8); bosal(b, a, ruh, { n: 26, ms: 800 }); await bekle(520); carp(b, 'kara', 1); tw(S, { los: 0 }, 500); bitir(a, 420);
    },
    async (a) => { // Yeraltı Kapısı
      odak(gogus(a), { zoom: 1.14, q: 0.3, ms: 400 }); tw(S, { los: 0.6 }, 400); tw(a, { mix: 1 }, 300); const f = ayak(a); cember(f[0], f[2], [1, 0.25, 0.15], { boy: 3.2, ms: 1200, vdon: 2 }); catla(f[0], f[2], { boy: 4.5, renk: [1, 0.35, 0.08], ms: 3000 }); sars(0.9);
      kaynak({ hiz: 80, p: [f[0], f[1], f[2]], yay: [1.6, 0.05, 0.5], v: [0, 1.6, 0], vr: [0.3, 0.8, 0], omur: [0.6, 1.4], boy: [0.1, 0.03], renk: [[1, 0.8, 0.4], [1, 0.2, 0.05]], hucre: H8.kor, girdap: 1 }, 1); kaynak({ hiz: 9, p: [f[0], f[1], f[2]], yay: [1.4, 0.05, 0.4], v: [0, 0.9, 0], omur: [1, 1.7], boy: [0.45, 0.6], renk: [[1, 0.6, 0.5], [0.7, 0.15, 0.3]], hucre: H8.ruh, girdap: 1, alfa: 0.7 }, 1);
      await bekle(950); auraPatla(a, EL.kara); tw(S, { los: 0 }, 600); bitir(a, 200);
    },
  ],
};
export function dekalDon(a, boy = 2, ms = 1600) { const d = dekal({ doku: doku(X('don')), x: a.x, z: a.z, boy, ek: 0.4, renk: [0.85, 0.97, 1], alfa: 0.95, ac: 0.05, don: rst(0, 6) }); tw(d, { ac: 1 }, 500, 'o'); bekle(ms).then(() => tw(d, { alfa: 0 }, 600)).then(d.sil); return d; }

// iska: saldırı boşa gidecekse çarpma gösterilmez, saldıran bataklığa saplanır
export async function hamle(yan, sira, el, vuruyor) {
  const a = S.aktor[yan], b = a && oteki(a); if (!a) return bekle(400);
  const f = HAMLE[a.id]?.[sira]; if (f && (b || !vuruyor)) return f(a, b);
  if (!b) return bekle(300);
  if (vuruyor) return yakin(a, b, async () => { carp(b, el, 1); });
  await durus(a, EL[el]); bitir(a);
}
// Buharın içinde hedefini kaybeden saldırı: canavar bulutun içine dalar, boşluğu tırmalar
async function buhardaIska(a, b) {
  const p = b ? gogus(b) : [a.x + a.cevir * 1.6, 1.1, a.z - 0.6]; odak(p, { zoom: 1.12, q: 0.3, ms: 380 });
  buharBulut(p, { n: 12, boy: 1.05, sn: 1.4 }); if (b) tw(b, { dx: b.cevir * -0.42, alfa: 0.45 }, 260, 'o2');
  tw(a, { dx: -a.cevir * 0.2, ex: 1.05, ey: 0.94 }, 200, 'o2'); await bekle(210); a.iz = 0.6;
  await tw(a, { dx: b ? (b.x - a.x) * 0.7 : a.cevir, dz: b ? (b.z - a.z) * 0.72 : 0, mix: 1, alfa: 0.55, ex: 1, ey: 1 }, 230, 'i2');
  for (let i = 0; i < 2; i++) { const q = [p[0] + (i ? 0.45 : -0.5), p[1] + (i ? 0.2 : -0.05), p[2] + 0.3]; pence(q, [0.85, 0.95, 1], { n: 3, aci: i ? -2.4 : -0.7, boy: 1.05 }); duman(q, { n: 4, boy: 0.8, renk: [0.93, 0.97, 1], alfa: 0.7, sac: [0.4, 1.1] }); tw(a, { don: i ? -0.08 : 0.08 }, 90); await bekle(210); }
  if (b) tw(b, { dx: 0, alfa: 1 }, 380, 'io'); tw(a, { alfa: 1, don: 0 }, 300); await yerine(a, 420);
}
export async function iska(yan, tur) { // batağa saplanan saldırı
  const a = S.aktor[yan]; if (!a) return;
  if (tur === 'buhar') return buhardaIska(a, oteki(a));
  const b = oteki(a), c = { r: [0.5, 0.62, 0.25], a: [0.8, 0.9, 0.5], k: [0.2, 0.25, 0.1] };
  odak(gogus(a), { zoom: 1.1, q: 0.2, ms: 300 }); tw(a, { mix: 1, dx: b ? (b.x - a.x) * 0.38 : a.cevir * 0.5, dz: b ? (b.z - a.z) * 0.38 : 0 }, 240, 'i2'); await bekle(240); const f = ayak(a);
  dekalLeke(f, [0.16, 0.15, 0.07], 2.2); parca({ n: 26, p: [f[0], f[1] + 0.05, f[2] + 0.1], yay: [0.4, 0.03, 0.1], sac: [0.8, 2.4], sacAci: [0.4, 2.7], omur: [0.5, 0.9], boy: [0.13, 0.08], renk: [[0.42, 0.38, 0.18], [0.2, 0.18, 0.08]], hucre: H8.damla, ek: 0, ger: 0.2, cek: 6 }); parca({ n: 14, p: [f[0], f[1] + 0.05, f[2] + 0.12], yay: [0.7, 0.03, 0.15], v: [0, 0.3, 0], omur: [0.6, 1.4], gec: [0, 0.6], boy: [0.14, 0.2], renk: [c.a, c.r], hucre: H8.kabarcik });
  await tw(a, { dy: -0.24, ey: 0.95 }, 420, 'o2'); for (let i = 0; i < 4; i++) await tw(a, { don: (i % 2 ? 1 : -1) * 0.05 }, 80); await tw(a, { don: 0 }, 60); a.dy = 0; yerine(a, 420);
}
function dekalLeke(f, renk, boy) { const d = dekal({ doku: doku(X('halka')), x: f[0], z: f[2], boy: boy * 0.3, ek: 0, renk, alfa: 0.95 }); tw(d, { boy }, 300, 'o'); const L = [0, 1, 2, 3, 4].map((i) => { const q = dekal({ doku: atlas.parca, uv: [(4 + (i % 4)) / 8, 0, 0.125, 0.125], x: f[0] + rst(-0.3, 0.3), z: f[2] + rst(-0.25, 0.25), boy: boy * 0.4, ek: 0, renk, alfa: 1, don: rst(0, 6) }); tw(q, { boy: boy * 0.95 }, 340, 'o'); return q; }); bekle(1400).then(() => [d, ...L].forEach((q) => tw(q, { alfa: 0 }, 500).then(q.sil))); }

// ---------- durumlar ----------
export function durum(yan, tur) {
  const a = S.aktor[yan]; if (!a) return;
  const p = gogus(a), f = ayak(a), g = govde(a);
  if (tur === 'burn') { parca({ n: 7, p: [f[0], f[1] + 0.35, f[2] + 0.06], yay: [g * 0.4, 0.2, 0.05], omur: [0.6, 1], boy: [0.7, 1], renk: [[1, 1, 1], [1, 0.8, 0.7]], kare: 64, ek: 0.8 }); korlar(p, { n: 20 }); isik(...p, EL.od.r, 2, 1.2, 0.8); sars(0.25); }
  if (tur === 'poison') { duman(p, { n: 8, boy: 0.8, renk: [0.4, 0.75, 0.2], alfa: 0.75 }); parca({ n: 16, p, yay: [g * 0.4, 0.3, 0.1], v: [0, 0.5, 0], omur: [0.7, 1.5], boy: [0.14, 0.18], renk: [EL.zehir.a, EL.zehir.r], hucre: H8.kabarcik }); isik(...p, EL.zehir.r, 1.4, 1.2, 0.8); }
  if (tur === 'stun') { halka(goz(a), EL.altin.a, { boy: 1.4, ms: 350 }); parca({ n: 12, p: goz(a), sac: [0.8, 2], omur: [0.4, 0.8], boy: [0.3, 0.06], renk: [EL.altin.a, EL.altin.r], hucre: H8.yildiz, sur: 2 }); sars(0.3); }
  if (tur === 'buhar') { buharBulut(p, { n: 8, boy: 0.9, sn: 1 }); halka(p, [0.9, 0.97, 1], { boy: 1.7, ms: 500 }); }
  if (tur === 'up') { auraPatla(a, { r: [1, 0.55, 0.18], a: [1, 0.92, 0.6], k: [0.8, 0.2, 0.05] }); tamgalar(a, EL.altin, 8); }
  if (tur === 'down') { const c = [0.45, 0.35, 0.75]; parca({ n: 26, p: [f[0], f[1] + 1.4, f[2] + 0.1], yay: [g * 0.5, 0.2, 0.1], v: [0, -1.5, 0], vr: [0.1, 0.4, 0], omur: [0.5, 0.9], boy: [0.1, 0.03], renk: [[0.8, 0.7, 1], c], hucre: H8.kivilcim, ger: 0.6 }); yerHalkasi(f[0], f[2], c, { boy: 2.4 }); tw(a, { ton: [...c, 0.4], ey: 0.96 }, 200).then(() => tw(a, { ton: [...c, 0], ey: 1 }, 700)); }
}
// Sürekli auralar: durum sürdükçe canavarın üstünde kalır
export function aura(yan, d) {
  const a = S.aktor[yan]; if (!a) return;
  a.aur ||= {}; const g = govde(a), var_ = () => S.aktor[yan] === a && a.alfa > 0.5, tepe = () => { const p = goz(a); return [p[0], p[1] + 0.34, p[2] + 0.05]; };
  const ac = {
    burn: () => { const l = isik(...gogus(a), EL.od.r, 0.7, 0.9); l.titre = 0.35; return [l.sil, kaynak({ hiz: 6, yay: [g * 0.38, 0.25, 0.04], p: gogus(a), omur: [0.6, 1], boy: [0.42, 0.5], renk: [[1, 1, 1], [1, 0.85, 0.7]], kare: 64, ek: 0.85, alfa: 0.75, once: (t, o) => { if (!var_()) { o.hiz = 0; return true; } o.hiz = 6; const p = gogus(a); o.p = [p[0], p[1] - 0.05, p[2] + 0.06]; [l.x, l.y] = p; l.z = p[2] + 0.4; } }), kaynak({ hiz: 9, yay: [g * 0.4, 0.3, 0.05], p: gogus(a), v: [0, 0.6, 0], vr: [0.2, 0.3, 0], omur: [0.7, 1.4], boy: [0.05, 0.02], renk: [EL.od.a, EL.od.k], hucre: H8.kor, girdap: 1.4, once: (t, o) => { o.p = gogus(a); } })]; },
    poison: () => [kaynak({ hiz: 5, yay: [g * 0.4, 0.3, 0.05], p: gogus(a), v: [0, 0.35, 0], omur: [0.9, 1.7], boy: [0.1, 0.16], renk: [EL.zehir.a, EL.zehir.r], hucre: H8.kabarcik, girdap: 0.6, once: (t, o) => { o.p = gogus(a); } }), kaynak({ hiz: 1.6, yay: [g * 0.4, 0.15, 0.05], p: gogus(a), v: [0, 0.2, 0], omur: [1, 1.7], boy: [0.6, 0.9], renk: [[0.4, 0.8, 0.2], [0.25, 0.5, 0.12]], kare: 192, ek: 0.15, alfa: 0.35, don: [0, 6], once: (t, o) => { o.p = gogus(a); } })],
    stun: () => {
      const L = [0, 1, 2, 3].map(() => kare(H8.yildiz5, { w: 0.2, h: 0.2, ek: 0.35, renk: [1, 0.84, 0.3] }));
      const iz = serit({ omur: 1e4, tip: 1, sik: 1.2, renk: [1, 0.8, 0.28], en: () => 0.045, alfa: () => 0.55 * var_(), zSira: a.z + 0.2, yol: (t) => { const p = tepe(), P = []; for (let k = 0; k <= 30; k++) { const q = t * 3.4 + (k / 30) * 6.283; P.push([p[0] + Math.cos(q) * g * 0.34, p[1] + Math.sin(q) * 0.1, p[2], 0.35 + 0.65 * Math.max(0, -Math.sin(q))]); } return P; } });
      const k = her((t) => { const p = tepe(), v = var_(); L.forEach((l, i) => { const q = t * 3.4 + i * 1.571, on = -Math.sin(q); l.x = p[0] + Math.cos(q) * g * 0.34; l.y = p[1] + Math.sin(q) * 0.1; l.z = p[2] + on * 0.12; l.w = l.h = 0.23 * (0.85 + 0.25 * on); l.alfa = v ? 0.8 + 0.2 * on : 0; l.don = Math.sin(t * 5 + i) * 0.35; }); return true; }); return [k, () => iz.sil?.(), ...L.map((l) => l.sil)];
    },
    koruma: () => { // çevresinde dönen demir tamgalar
      const d1 = cember(a.x, a.z, EL.altin.r, { boy: g * 2.3, vdon: 0.8, alfa: 0.8 }), L = [0, 1, 2, 3, 4].map((i) => kare(24 + i, { w: 0.26, h: 0.26, ek: 0.8, renk: [1, 0.8, 0.4] })), l = isik(...gogus(a), EL.altin.r, 0.8, 1.2);
      const k = her((t) => { const p = gogus(a), v = var_() ? 1 : 0; d1.alfa = 0.8 * v; l.guc = 0.8 * v; [l.x, l.y] = p; l.z = p[2] + 0.4; L.forEach((q, i) => { const b = t * 1.5 + i * 1.2566, on = -Math.sin(b); q.x = p[0] + Math.cos(b) * g * 0.62; q.y = p[1] + 0.05 * Math.sin(t * 2 + i); q.z = p[2] + on * 0.3; q.alfa = v * (0.6 + 0.35 * on); q.w = q.h = 0.24 + 0.05 * on; }); return true; });
      return [k, l.sil, () => d1.kapat(), ...L.map((q) => q.sil)];
    },
    up: () => [kaynak({ hiz: 8, yay: [g * 0.45, 0.05, 0.1], p: ayak(a), v: [0, 0.9, 0], vr: [0.05, 0.4, 0], omur: [0.7, 1.3], boy: [0.08, 0.02], renk: [[1, 0.9, 0.55], [1, 0.45, 0.12]], hucre: H8.kivilcim, ger: 0.8, once: (t, o) => { o.p = ayak(a); } }), kaynak({ hiz: 2.6, yay: [g * 0.42, 0.1, 0.02], p: gogus(a), v: [0, 0.75, 0], omur: [0.9, 1.25], boy: [0.24, 0.2], renk: [[1, 0.9, 0.5], [1, 0.5, 0.15]], hucre: H8.yukari, ek: 0.45, once: (t, o) => { const p = ayak(a); o.p = [p[0], p[1] + 0.35, p[2] + 0.1]; o.hiz = var_() ? 2.6 : 0; return true; } })],
    down: () => [kaynak({ hiz: 6, yay: [g * 0.4, 0.2, 0.05], p: gogus(a), v: [0, -0.5, 0], omur: [0.7, 1.2], boy: [0.07, 0.02], renk: [[0.75, 0.65, 1], [0.4, 0.3, 0.7]], hucre: H8.kivilcim, ger: 0.7, once: (t, o) => { o.p = gogus(a); } }), kaynak({ hiz: 2.6, yay: [g * 0.42, 0.1, 0.02], p: gogus(a), v: [0, -0.7, 0], omur: [0.9, 1.25], boy: [0.24, 0.2], renk: [[0.85, 0.7, 1], [0.55, 0.3, 0.95]], hucre: H8.asagi, ek: 0.4, once: (t, o) => { const p = gogus(a); o.p = [p[0], p[1] + 0.45, p[2] + 0.1]; o.hiz = var_() ? 2.6 : 0; return true; } })],
    buhar: () => [kaynak({ hiz: 5, yay: [g * 0.5, 0.35, 0.08], p: gogus(a), v: [0, 0.16, 0], vr: [0.18, 0.06, 0], omur: [1.2, 2.1], boy: [0.7, 1.25], renk: [[0.95, 0.98, 1], [0.8, 0.9, 0.96]], kare: 192, ek: 0.18, alfa: 0.42, don: [0, 6], vdon: [-0.4, 0.4], once: (t, o) => { const p = gogus(a); o.p = [p[0], p[1] - 0.1, p[2] + 0.18]; o.hiz = var_() ? 5 : 0; return true; } }), kaynak({ hiz: 3, yay: [g * 0.55, 0.06, 0.15], p: ayak(a), v: [0, 0.35, 0], omur: [1, 1.8], boy: [0.6, 1.1], renk: [[1, 1, 1], [0.8, 0.92, 1]], hucre: H8.duman, ek: 0.3, alfa: 0.3, don: [0, 6], once: (t, o) => { const p = ayak(a); o.p = [p[0], p[1] + 0.12, p[2] + 0.2]; o.hiz = var_() ? 3 : 0; return true; } })],
    // Boss büyük hamlesine hazırlanıyor: ayağının altında kızıl çember döner, güç gövdesine çekilir
    niyet: () => {
      const c = NIYET_RENK, h = { x: 0, y: 0, z: 0, guc: 5, yut: 0.15 }, d1 = cember(a.x, a.z, c.r, { boy: g * 3, vdon: -0.9, alfa: 0.95 }), d2 = cember(a.x, a.z, [1, 0.5, 0.15], { boy: g * 1.9, vdon: 1.5, alfa: 0.75 }), l = isik(...gogus(a), c.r, 1.1, 1.5); l.titre = 0.4; let kn = 0; // kenarı yalnız başka bir efekt (vuruş, sarj) kullanmıyorken boyar
      const nabiz = her((t) => { const v = var_() ? 1 : 0, q = gogus(a), n = 0.5 + 0.5 * Math.sin(t * 5.2); [h.x, h.y, h.z] = q; d1.alfa = v * (0.65 + 0.35 * n); if (a.kenar[3] === kn || a.kenar[3] < 0.05) { kn = v * (0.35 + 0.45 * n); a.kenar = [...c.r, kn]; } l.guc = v * (0.8 + 0.8 * n); l.x = q[0]; l.y = q[1]; l.z = q[2] + 0.5; return true; });
      return [nabiz, () => { if (a.kenar[3] === kn) tw(a, { kenar: [...c.r, 0] }, 260); }, l.sil, () => d1.kapat(), () => d2.kapat(),
        kaynak({ hiz: 26, p: gogus(a), omur: [0.7, 1.2], boy: [0.05, 0.12], renk: [c.r, c.a], hucre: H8.isik, hedef: h, sur: 1.2, kon: 0.3, once: (t, o) => { const b = rst(0, 6.283), q = gogus(a), R = rst(1.2, 1.9); o.p = [q[0] + Math.cos(b) * R, q[1] + Math.sin(b) * R * 0.8, q[2] + 0.1]; o.hiz = var_() ? 26 : 0; return true; } }),
        kaynak({ hiz: 7, yay: [g * 0.9, 0.05, 0.3], p: ayak(a), v: [0, 0.95, 0], vr: [0.1, 0.4, 0], omur: [0.8, 1.5], boy: [0.4, 0.3], renk: [[1, 0.75, 0.55], [1, 0.15, 0.08]], hucre: H8.ruh, girdap: 0.9, alfa: 0.55, once: (t, o) => { o.p = ayak(a); o.hiz = var_() ? 7 : 0; return true; } })];
    },
    destan: () => [kaynak({ hiz: 10, yay: [g * 0.5, 0.05, 0.12], p: ayak(a), v: [0, 0.7, 0], vr: [0.1, 0.3, 0], omur: [0.9, 1.6], boy: [0.1, 0.03], renk: [EL.altin.a, a.bilgi.renk || EL.altin.r], hucre: H8.yildiz, girdap: 0.9, once: (t, o) => { o.p = ayak(a); } }), ...((c) => [c.sil])(cember(a.x, a.z, a.bilgi.renk || EL.altin.r, { boy: g * 1.9, alfa: 0.55, vdon: 0.7 }))],
  };
  for (const t of Object.keys(ac)) {
    if (d[t] && !a.aur[t]) a.aur[t] = ac[t]();
    else if (!d[t] && a.aur[t]) { a.aur[t].forEach((f) => f()); delete a.aur[t]; }
  }
}
export function auraKapat(a) { if (a?.aur) { Object.values(a.aur).flat().forEach((f) => f()); a.aur = {}; } }

// ---------- kartlar ----------
// k: oynayanın canavarı, r: rakip canavar. Hasar veren kartlar darbe anında çözülür.
const YELLI = { r: [0.75, 0.92, 1], a: [1, 1, 1], k: [0.4, 0.65, 0.9] };
const KART = {
  koz_avucu: async (k, r) => { // bir kürek köz havaya savrulur, rakibin üstüne yağar
    const p0 = gogus(k), b = [p0[0] + k.cevir * 0.35, p0[1] + 0.25, p0[2] + 0.2]; tw(S, { los: 0.4 }, 220); parla(b, EL.od.a, 1.3, 320); korlar(b, { n: 24 }); tw(k, { ey: 1.05 }, 120).then(() => tw(k, { ey: 1 }, 200)); await bekle(160); ses('atis_od');
    const L = Array.from({ length: 11 }, (_, i) => bekle(i * 38).then(async () => { const q = gogus(r), g = govde(r) * 0.4, u = [q[0] + rst(-g, g), q[1] + rst(-0.45, 0.4), q[2] + 0.1], t = kare(H8.tas, { x: b[0], y: b[1], z: b[2], w: 0.17, h: 0.17, ek: 0.75, renk: [1, rst(0.45, 0.75), 0.2] });
      await mermi(b, u, { ms: 430, kavis: rst(0.45, 0.8), bas: t, don: 9, iz: atesIzi(0.24) }); parla(u, EL.od.a, 0.55, 160); kivilcim(u, EL.od, { n: 8, hiz: [0.6, 2.2] }); sars(0.14); }));
    await Promise.all(L); tw(S, { los: 0 }, 400);
  },
  sel_baskini: async (k, r) => { // dev dalga rakibin üstüne kapanır
    const y = ayak(r), a0 = [k.x - k.cevir * 0.4, yerY(k.z - 0.3), k.z - 0.3], a1 = [y[0], y[1], y[2] + 0.15]; ses('su', { guc: 1.2, hiz: 0.85 }); ses('gurultu', { guc: 0.5 }); odak(gogus(r), { zoom: 1.12, q: 0.25, ms: 600 }); sars(0.3);
    suDuvari([a0[0], a0[1], a0[2] - 0.25], [a1[0], a1[1], a1[2] - 0.2], { ms: 760, boy: 1.5 }); await bekle(110); await suDuvari(a0, a1, { ms: 640, boy: 2.1 });
    carp(r, 'su', 1.45); const q = gogus(r); parca({ n: 34, p: [y[0], y[1] + 0.1, y[2] + 0.2], yay: [0.8, 0.05, 0.2], sac: [1.4, 4], sacAci: [0.6, 2.5], omur: [0.7, 1.3], boy: [0.14, 0.07], renk: [[0.95, 1, 1], [0.4, 0.82, 1]], hucre: H8.damla, ek: 0.5, ger: 0.3, cek: 5, zemin: 0.1 }); duman(q, { n: 8, boy: 1.1, renk: [0.8, 0.95, 1], alfa: 0.6 }); yerHalkasi(y[0], y[2], EL.su.a, { boy: 4, ms: 800 }); kamSifirla(700);
  },
  ters_yel: async (k, r) => { // rüzgâr, canavarın üstündeki kötülükleri sıyırıp karşıya taşır
    ses('ruzgar'); hortum(k.x, k.z + 0.1, { ms: 900, boy: 2.2, renk: YELLI.r }); const h = { x: 0, y: 0, z: 0, guc: 8, yut: 0.25 }; her(() => { [h.x, h.y, h.z] = r ? gogus(r) : [0.9, 1.4, -2.8]; return true; }, 2); await bekle(420);
    for (const [c, hc] of [[EL.od, H8.kor], [EL.zehir, H8.kabarcik], [{ a: [0.85, 0.7, 1], r: [0.55, 0.3, 0.95] }, H8.asagi]]) kaynak({ hiz: 34, p: gogus(k), yay: [0.35, 0.5, 0.1], v: [k.cevir * 0.6, 1.6, 0], vr: [0.8, 0.6, 0.2], omur: [0.9, 1.4], boy: [0.17, 0.1], renk: [c.a, c.r], hucre: hc, hedef: h, girdap: 1.6, sur: 0.8 }, 0.5);
    for (let i = 0; i < 5; i++) { const f0 = gogus(k), f1 = r ? gogus(r) : [0.9, 1.4, -2.8], ka = rst(-0.5, 0.7); serit({ omur: 0.8, t0: S.t + i * 0.07, tip: 2, sik: 1.6, renk: YELLI.r, en: (v) => 0.09 * Math.sin(Math.PI * v), alfa: (u) => Math.sin(Math.PI * Math.min(1, u)) * 0.8, yol: (t) => { const q = Math.min(1, t / 0.45), P = []; for (let j = 0; j <= 16; j++) { const v = q * (j / 16); P.push([lerp(f0[0], f1[0], v), lerp(f0[1], f1[1], v) + ka * 4 * v * (1 - v) * 0.5 + 0.06 * Math.sin(v * 14 + i), lerp(f0[2], f1[2], v) + 0.2, 1]); } return P; } }); }
    await bekle(640); if (r) { parla(gogus(r), YELLI.a, 1.6, 240); halka(gogus(r), YELLI.r, { boy: 1.9 }); tw(r, { dx: -r.cevir * 0.14 }, 100).then(() => tw(r, { dx: 0 }, 300, 'geri')); }
  },
  kam_kazani: async (k) => { // kazan yerden yükselir, beş elementin buğusu tüter
    const f = ayak(k), x = f[0] - k.cevir * 0.1, z = f[2] + 0.55, y = yerY(z); ses('sarmal'); tw(S, { los: 0.55 }, 260); cember(x, z, [1, 0.6, 0.25], { boy: 3, ms: 1300, vdon: 1 });
    const R = [EL.od, EL.su, EL.yer, EL.ak, EL.kara], m = [x, y + 0.75, z]; for (let i = 0; i < 5; i++) { const c = R[i], b = kare(0, { x, y: y + 0.2, z, w: 0.05, h: 0.05, renk: c.r }), g = isik(x, y, z, c.r, 0.8, 0.7, 1.7); bekle(i * 70).then(() => { tw(b, { w: 0.6, h: 0.6 }, 300, 'geri'); her((t) => { const q = Math.min(1, t / 1.05), a = i * 1.2566 + t * 5.4, u = 0.85 * (1 - q * q * q) * Math.min(1, t * 4); b.x = g.x = m[0] + Math.cos(a) * u; b.y = g.y = m[1] + 0.35 * Math.sin(a) * u + q * 0.35; b.z = g.z = z + Math.sin(a) * 0.2; kareBasi(() => parca({ n: 1.4, p: [b.x, b.y, b.z], yay: [0.04, 0.04, 0.02], omur: [0.3, 0.6], boy: [0.14, 0.02], renk: [c.a, c.r], hucre: H8.isik })); if (q >= 1) b.sil(); return q < 1; }, 1.4); }); }
    kaynak({ hiz: 16, p: [x, y + 0.2, z], yay: [0.5, 0.05, 0.1], v: [0, 0.8, 0], omur: [0.8, 1.4], boy: [0.5, 1], renk: [[0.95, 0.85, 1], [0.6, 0.5, 0.75]], kare: 192, ek: 0.3, alfa: 0.4, don: [0, 6] }, 1);
    await bekle(1180); const q = [m[0], m[1] + 0.35, z]; ses('isik'); parla(q, [1, 1, 1], 2, 260); R.forEach((c, i) => bekle(i * 45).then(() => halka(q, c.r, { boy: 1.5 + i * 0.35, ms: 480 }))); sars(0.4); tamgalar(k, EL.altin, 10); tw(S, { los: 0 }, 500);
  },
  takas: async (k, r) => { // iki tarafın kut ışıkları havada yer değiştirir
    const a = gogus(k), b = r ? gogus(r) : [0.9, 1.4, -2.8]; ses('fisilti', { guc: 0.6 }); tw(S, { los: 0.5 }, 220); halka(a, EL.altin.r, { boy: 1.4 }); halka(b, EL.kara.r, { boy: 1.4 });
    const l1 = kare(0, { x: a[0], y: a[1], z: a[2], w: 0.7, h: 0.7, renk: EL.altin.r }), l2 = kare(0, { x: b[0], y: b[1], z: b[2], w: 0.7, h: 0.7, renk: EL.kara.r }), iz = (c) => (p) => parca({ n: 3, p, yay: [0.06, 0.06, 0.02], omur: [0.4, 0.8], boy: [0.16, 0.02], renk: [c.a, c.r], hucre: H8.isik });
    await Promise.all([mermi(a, b, { ms: 620, kavis: 0.6, bas: l1, iz: iz(EL.altin), isikRenk: EL.altin.r }), mermi(b, a, { ms: 620, kavis: -0.35, bas: l2, iz: iz(EL.kara), isikRenk: EL.kara.r })]); parla(b, EL.altin.a, 1.2, 240); parla(a, EL.kara.a, 1.2, 240); tw(S, { los: 0 }, 400);
  },
  sifali_ot: (k) => sifa(k), kimiz: (k) => { parca({ n: 18, p: [k.x, yerY(k.z) + 2.1, k.z + 0.1], yay: [0.5, 0.1, 0.1], v: [0, -1.6, 0], omur: [0.6, 0.9], boy: [0.1, 0.07], renk: [[1, 1, 0.92], [1, 0.95, 0.8]], hucre: H8.damla, ek: 0.4, ger: 0.3, cek: 2 }); return sifa(k, { renk: EL.altin, ms: 750 }); },
  bengu_su: async (k) => { const f = ayak(k); parca({ n: 40, p: [f[0], f[1] + 2.6, f[2] + 0.1], yay: [0.7, 0.3, 0.15], v: [0, -2.4, 0], omur: [0.6, 1], gec: [0, 0.6], boy: [0.1, 0.06], renk: [[0.8, 1, 1], [0.3, 0.85, 1]], hucre: H8.damla, ek: 0.7, ger: 0.3, zemin: 0.1 }); yerHalkasi(f[0], f[2], EL.su.a, { boy: 3 }); await sifa(k, { renk: { r: [0.25, 0.85, 1], a: [0.9, 1, 1], k: [0, 0.4, 0.8] }, ms: 1000, n: 40 }); },
  umay: async (k) => { // altın kanatlar canavarı sarar
    const f = ayak(k), g = govde(k), y = f[1] + 1; tw(S, { los: 0.5 }, 300); sutun(f[0], f[2], EL.altin, { ms: 1500, en: 0.8, cem: 2.8, guc: 0.5 }); const L = [];
    for (const z of [-1, 1]) for (let i = 0; i < 7; i++) { const a = z * (0.35 + i * 0.24), l = kare(H8.tuy, { x: f[0] + z * 0.1, y: y + 0.2, z: f[2] - 0.15 - i * 0.01, w: 0.01, h: 0.01, ek: 0.75, renk: [1, 0.85, 0.45], don: -a }); L.push(l); tw(l, { w: g * 0.85, h: g * 0.95, x: f[0] + Math.sin(a) * g * 0.62, y: y + 0.1 + Math.cos(a) * g * 0.42 }, 420 + i * 40, 'geri'); }
    parca({ n: 26, p: [f[0], f[1] + 2.6, f[2] + 0.2], yay: [1.1, 0.5, 0.2], v: [0, -0.5, 0], omur: [1.4, 2.4], gec: [0, 0.6], boy: [0.2, 0.2], renk: [[1, 0.95, 0.75], [1, 0.8, 0.4]], hucre: H8.tuy, ek: 0.4, girdap: 1, don: [0, 6], vdon: [-2, 2] }); await bekle(520); await sifa(k, { renk: EL.altin, ms: 900, n: 44 }); L.forEach((l, i) => bekle(i * 20).then(() => yokEt(l, 420, { y: l.y + 0.3 }))); tw(S, { los: 0 }, 500);
  },
  hayat_agaci: async (k) => { const f = ayak(k), l = levha({ doku: `${G}arena/e_agac.webp`, x: f[0] - k.cevir * 0.35, y: f[1], z: f[2] - 0.35, w: 0.5, h: 0.05, ay: 0.98, ek: 0.35, alfa: 0.95, sal: 0.05 }); cember(l.x, l.z, EL.sifa.r, { boy: 3, ms: 1400 }); tw(l, { w: 2.5, h: 2.5 }, 700, 'geri'); await bekle(500); sifa(k, { ms: 900 }); await bekle(700); yokEt(l, 700, { h: 2.8 }); },
  demir_kalkan: (k) => { kivilcim(gogus(k), EL.altin, { n: 30 }); return kalkan(k, { r: [0.75, 0.85, 1], a: [1, 1, 1], k: [0.4, 0.5, 0.7] }); },
  tamga: async (k) => { const f = ayak(k), l = levha({ doku: `${G}arena/n_balbal.webp`, x: f[0] - k.cevir * 0.75, y: f[1] - 1.2, z: f[2] - 0.2, w: 1.5, h: 1.5, ay: 0.95, ek: 0.35, renk: [1.3, 1.1, 0.75], cevir: k.cevir }); sars(0.45); duman([l.x, f[1], l.z], { n: 5, boy: 0.7 }); cember(f[0], f[2], EL.yer.r, { boy: 3, ms: 1100 }); await tw(l, { y: f[1] }, 420, 'geri'); tamgalar(k, EL.yer, 12); kalkan(k, EL.yer, { ms: 800 }); await bekle(700); yokEt(l, 500); },
  cevik_at: async (k) => ruhKosu('tulpar', k.cevir, [0.75, 0.95, 1], 1),
  kut_bereketi: async (k) => { const f = ayak(k); sutun(f[0], f[2], EL.altin, { ms: 900, guc: 0.65 }); const h = [0, 1].map((i) => ({ x: f[0] + (i ? 0.35 : -0.35), y: f[1] + 0.9, z: f[2] + 0.2 })); h.forEach((q, i) => { const l = kare(0, { ...q, w: 0.02, h: 0.02, renk: [1, 0.85, 0.4] }); bekle(150 + i * 140).then(async () => { await tw(l, { w: 0.9, h: 0.9 }, 260, 'geri'); parla([q.x, q.y, q.z], EL.altin.a, 1.1, 260, H8.yildiz); await bekle(260); await tw(l, { y: q.y - 2.4 * (k.yan === 'p' ? 1 : -1), w: 0.4, h: 0.4 }, 300, 'i2'); l.sil(); }); }); await bekle(850); },
  kam_davulu: async (k) => { odak(gogus(k), { zoom: 1.12, q: 0.25, ms: 300 }); const r = { r: [1, 0.35, 0.55], a: [1, 0.8, 0.85], k: [0.5, 0.05, 0.3] }; for (let i = 0; i < 4; i++) { const p = gogus(k), f = ayak(k); sars(0.35 + i * 0.1); halka(p, r.r, { boy: 1.6 + i * 0.4, ms: 420 }); yerHalkasi(f[0], f[2], r.r, { boy: 2.4 + i * 0.6, ms: 460 }); isik(...p, r.r, 1.6, 1.3, 0.25); tw(k, { ey: 1.07, ex: 1.03 }, 70).then(() => tw(k, { ey: 1, ex: 1 }, 130)); dalga(...p, { guc: 0.02 + i * 0.006, boy: 0.5 }); await bekle(i === 2 ? 130 : 230); } tamgalar(k, r, 10); auraPatla(k, r); kamSifirla(400); },
  kopuz: async (k) => { // tellerden altın dalgalar yayılır, destan göstergeye akar
    const p = gogus(k); ses('d_up', { guc: 1.2 }); tw(S, { los: 0.45 }, 260); odak(p, { zoom: 1.1, q: 0.2, ms: 350 });
    for (let i = 0; i < 4; i++) {
      const c = i % 2 ? EL.altin.a : EL.altin.r, yon = i % 2 ? 1 : -1; halka(p, c, { boy: 1.5 + i * 0.45, ms: 620 }); dalga(...p, { guc: 0.014, boy: 0.5 }); tw(k, { ey: 1.035 }, 80).then(() => tw(k, { ey: 1 }, 150));
      serit({ omur: 1.15, tip: 0, renk: c, en: (v) => 0.05 * Math.sin(Math.PI * v), alfa: (u) => Math.sin(Math.PI * Math.min(1, u * 1.05)) * 0.9, zSira: p[2] + 0.25, yol: (t) => { const P = []; for (let j = 0; j <= 30; j++) { const v = j / 30, a = v * 5.6 + t * 4.6 * yon + i * 1.57, R = govde(k) * (0.35 + 0.5 * v); P.push([p[0] + Math.cos(a) * R, p[1] - 0.6 + v * 1.4 + 0.09 * Math.sin(v * 22 - t * 16), p[2] + 0.2 + Math.sin(a) * 0.15, 1]); } return P; } });
      parca({ n: 9, p, yay: [0.45, 0.5, 0.1], v: [0, 0.7, 0], vr: [0.5, 0.3, 0], omur: [0.8, 1.4], boy: [0.2, 0.12], renk: [EL.altin.a, EL.altin.r], hucre: H8.tamga, girdap: 0.9 }); await bekle(210);
    } auraPatla(k, EL.altin); tw(S, { los: 0 }, 500); kamSifirla(500);
  },
  surek_avi: async (k, r) => { // ateş çemberi kapanır, bozkurt ruhları içinden geçer
    const f = ayak(r), g = Math.max(1, govde(r)); ses('uluma', { guc: 0.55, hiz: 1.15 }); tw(S, { los: 0.55 }, 280); odak(gogus(r), { zoom: 1.08, q: 0.2, ms: 500 }); const L = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, o = { hiz: 7, p: [0, 0, 0], omur: [0.4, 0.7], boy: [0.5, 0.6], renk: [[1, 1, 1], [1, 0.8, 0.6]], kare: 64, ek: 0.8 }; let R = 1.75; const yer = () => { const z = f[2] + Math.sin(a) * R * 0.42; return [f[0] + Math.cos(a) * R * g * 0.62, yerY(z) + 0.2, z]; }; o.p = yer(); L.push(kaynak({ ...o, once: (t, q) => { R = 1.75 - Math.min(1, t / 0.9) * 0.75; q.p = yer(); return true; } }, 1.3)); }
    isik(f[0], f[1] + 0.5, f[2] + 0.5, EL.od.r, 1.3, 1.6, 1.4); cember(f[0], f[2], [1, 0.55, 0.2], { boy: 3.4, ms: 1200, vdon: 1.2 }); await bekle(320); ses('kosu'); ruhKosu('gokboru', k.cevir, [1, 0.72, 0.4], 3, { z: f[2] + 0.35, ms: 820 }); await bekle(360);
    for (const a of [-0.8, -2.2]) { pence(gogus(r), [1, 0.75, 0.35], { n: 3, aci: a, boy: 1.4 }); ses('pence', { guc: 0.8 }); await bekle(110); } carp(r, 'yer', 1.15); kivilcim(gogus(r), EL.od, { n: 22 }); tw(S, { los: 0 }, 500); kamSifirla(600);
  },
  toy: async (k) => { // büyük ateş yanar, kımız saçılır, bolluk takıma dağılır
    const f = ayak(k), x = f[0] + k.cevir * (govde(k) * 0.5 + 0.55), z = f[2] - 0.2, y = yerY(z); ses('davul'); ses('alev', { guc: 0.7 }); tw(S, { los: 0.4 }, 260); cember(x, z, [1, 0.7, 0.3], { boy: 3.2, ms: 1300, vdon: 0.8 });
    kaynak({ hiz: 16, p: [x, y + 0.3, z], yay: [0.16, 0.05, 0.05], v: [0, 0.35, 0], omur: [0.5, 0.8], boy: [0.8, 1], renk: [[1, 1, 1], [1, 0.85, 0.65]], kare: 64, ek: 0.8 }, 1.15); korlar([x, y + 0.4, z], { n: 26 }); isik(x, y + 0.6, z + 0.4, EL.od.r, 1.8, 2.2, 1.5);
    for (let i = 0; i < 3; i++) bekle(180 + i * 190).then(() => { sars(0.25); yerHalkasi(x, z, EL.altin.r, { boy: 2.6 + i * 0.8, ms: 560 }); parca({ n: 12, p: [x + rst(-0.4, 0.4), y + 0.8, z], sac: [1.2, 2.4], sacAci: [0.7, 2.4], omur: [0.7, 1.1], boy: [0.11, 0.07], renk: [[1, 1, 0.94], [1, 0.93, 0.75]], hucre: H8.damla, ek: 0.4, ger: 0.3, cek: 4, zemin: 0.1 }); });
    await bekle(620); await sifa(k, { renk: EL.altin, ms: 800, n: 40 }); tw(S, { los: 0 }, 500);
  },
  gok_girsin: async (k, r) => { // ant içilir: gökten inen mavi, yerden fışkıran kızıl kılıç
    const p = gogus(r), f = ayak(r), q = gogus(k), GOK = { r: [0.3, 0.62, 1], a: [0.9, 0.97, 1], k: [0.05, 0.2, 0.7] }, KIZ = { r: [1, 0.16, 0.06], a: [1, 0.85, 0.7], k: [0.6, 0.02, 0] };
    ses('sarj'); tw(S, { los: 0.75 }, 320); tw(S.son, { vin: 0.85 }, 320); topla(k, GOK, { ms: 420, n: 30 }); const bic = (x, y0, y1, z, c, en, omur) => serit({ omur, tip: 0, renk: c, zSira: z, en: (v) => en * Math.min(1, (1 - v) * 7) * (v < 0.12 ? 2.4 - v * 11 : 1), alfa: (u) => Math.min(1, u * 9) * Math.min(1, (1 - u) * 3.5), yol: (t) => { const b = Math.min(1, t / 0.16), P = []; for (let j = 0; j <= 16; j++) P.push([x, lerp(y0, lerp(y0, y1, b), j / 16), z, 1]); return P; } });
    bic(q[0], q[1] - 0.4, q[1] + 1.8, q[2] + 0.2, GOK.r, 0.15, 0.7); bic(q[0], q[1] - 0.4, q[1] + 1.8, q[2] + 0.22, [1, 1, 1], 0.05, 0.7); halka(q, GOK.r, { boy: 2 }); await bekle(460); odak(p, { zoom: 1.2, q: 0.35, ms: 260 }); ses('atis_ak'); ses('pence', { hiz: 0.8 });
    hilal(p, GOK.r, { boy: 2.5, a0: 2.6, a1: -0.8, ms: 210, en: 0.34 }); hilal(p, [1, 1, 1], { boy: 2.5, a0: 2.6, a1: -0.8, ms: 210, en: 0.1 }); flas(GOK.a, 0.3, 160); carp(r, 'buz', 0.7); await bekle(210);
    ses('pence', { hiz: 0.7 }); hilal(p, KIZ.r, { boy: 2.7, a0: 0.5, a1: 3.9, ms: 210, en: 0.38 }); hilal(p, [1, 0.9, 0.7], { boy: 2.7, a0: 0.5, a1: 3.9, ms: 210, en: 0.11 }); sars(0.6); await bekle(230);
    bic(p[0], f[1], p[1] + 2.6, p[2] + 0.2, KIZ.r, 0.3, 0.85); bic(p[0], f[1], p[1] + 2.6, p[2] + 0.22, [1, 0.95, 0.8], 0.1, 0.85); sutun(f[0], f[2], KIZ, { ms: 800, en: 0.6, guc: 0.9 }); catla(f[0], f[2], { boy: 4, renk: [1, 0.2, 0.05], ms: 3000 }); carp(r, 'od', 1.9); sars(1.1); korlar(p, { n: 40 }); kivilcim(p, EL.od, { n: 40, hiz: [2, 5.5] });
    tw(S, { los: 0 }, 900); tw(S.son, { vin: 0.55 }, 900); kamSifirla(800);
  },
  ergenekon_cikis: async (k) => { // demir dağ çatlar, bozkurt yol gösterir
    const f = ayak(k), x = f[0] + k.cevir * 0.2, z = f[2] + 0.1; ses('yarilma'); ses('gurultu', { guc: 0.7 }); tw(S, { los: 0.78 }, 320); tw(S.son, { vin: 0.85 }, 300); odak(gogus(k), { zoom: 1.1, q: 0.2, ms: 500 });
    for (let i = 0; i < 4; i++) { sars(0.5 + i * 0.15); catla(x, z, { boy: 1.8 + i * 1.1, renk: [1, 0.55, 0.12], ms: 3200 }); kayalar([x + rst(-0.8, 0.8), f[1] + 0.2, z], { n: 8, boy: 0.17, hiz: [1.4, 3.6] }); kivilcim([x, f[1] + 0.15, z + 0.1], EL.od, { n: 26, hiz: [1.8, 5], aci: [0.3, 2.85] }); await bekle(190); }
    ses('uluma', { guc: 0.9 }); sutun(x, z, EL.altin, { ms: 1500, en: 1, guc: 0.9, cem: 3 }); flas([1, 0.9, 0.65], 0.35, 420); ruhKosu('gokboru', k.cevir, [1, 0.85, 0.5], 1, { z: z + 0.5, ms: 1000 }); korlar([x, f[1] + 0.3, z], { n: 40, v: [0, 1.4, 0] }); await bekle(760); tw(S, { los: 0 }, 900); tw(S.son, { vin: 0.55 }, 900); kamSifirla(500);
  },
  kalganci_cak: async (k, r) => { // güneş kararır, gök taşları iner, yer yarılır
    const p = gogus(r), f = ayak(r); ses('sarj', { hiz: 0.8 }); ses('koro', { guc: 0.8, hiz: 0.8 }); tw(S, { los: 0.9 }, 500); tw(S.son, { vin: 1 }, 400);
    const gx = 0.15, gy = 2.75, isi = levha({ doku: X('gunes'), x: gx, y: gy, z: -4.7, w: 0.6, h: 0.6, ay: 0.5, ek: 1, renk: [1, 0.4, 0.2], alfa: 0 }), kara = kare(H8.isik, { x: gx, y: gy, z: -4.5, w: 0.5, h: 0.5, ek: 0, renk: [0, 0, 0], alfa: 0 }), tac = levha({ doku: X('halka'), x: gx, y: gy, z: -4.4, w: 0.5, h: 0.5, ay: 0.5, ek: 1, renk: [1, 0.55, 0.25], alfa: 0 });
    tw(isi, { w: 3.6, h: 3.6, alfa: 1 }, 520, 'geri'); await bekle(430); tw(kara, { w: 4.4, h: 4.4, alfa: 1 }, 420, 'o2'); tw(tac, { w: 3.1, h: 3.1, alfa: 1 }, 420, 'geri'); her((t, dt) => { isi.don += dt * 0.25; tac.don -= dt * 0.4; return true; }, 3.4); flas([1, 0.35, 0.15], 0.3, 500); sars(0.6); ses('gurultu');
    kaynak({ hiz: 40, p: [0, 3.6, -2.4], yay: [3, 0.4, 1.4], v: [-0.7, -3.2, 0], omur: [0.6, 1.2], boy: [0.1, 0.05], renk: [[1, 0.9, 0.6], [1, 0.3, 0.08]], hucre: H8.kor, sur: 0.6 }, 1.7); await bekle(360);
    const dus = async (x, z, boy, guc) => { const y = yerY(z), l = levha({ doku: X('kaya'), x: x + 1.5, y: y + 5.4, z, w: boy, h: boy, ek: 0.2, don: rst(0, 6), renk: [1.25, 0.8, 0.65] }); her(() => { kareBasi(() => parca({ n: 1.6, p: [l.x, l.y + boy * 0.4, l.z], yay: [boy * 0.2, boy * 0.2, 0.04], omur: [0.3, 0.6], boy: [boy * 0.5, boy * 0.7], renk: [[1, 0.9, 0.7], [1, 0.4, 0.2]], kare: 64, ek: 0.8 })); return l.y > y + 0.35; }, 0.7);
      await tw(l, { x, y: y + boy * 0.1, don: l.don + 2 }, 400, 'i2'); l.sil(); ses('patla', { guc: guc * 0.7 }); sars(guc); catla(x, z, { boy: boy * 1.7, renk: [1, 0.3, 0.08], ms: 2600 }); yerHalkasi(x, z, EL.od.r, { boy: boy * 2.4, ms: 560 }); kayalar([x, y + 0.2, z], { n: 9, boy: 0.16 }); korlar([x, y + 0.2, z], { n: 12 }); parla([x, y + 0.4, z], [1, 0.7, 0.4], boy * 1.7, 260); };
    dus(f[0] - 1.1, f[2] - 0.5, 0.8, 0.5); await bekle(170); dus(f[0] + 1.05, f[2] - 0.2, 0.9, 0.55); await bekle(150); dus(f[0] - 0.7, f[2] + 0.5, 0.7, 0.5); await bekle(120); odak(p, { zoom: 1.14, q: 0.3, ms: 380 }); await dus(f[0], f[2] + 0.1, 1.9, 1.3);
    flas([1, 0.8, 0.6], 0.6, 420); carp(r, 'kara', 2); sutun(f[0], f[2], { r: [1, 0.25, 0.1], a: [1, 0.8, 0.6], k: [0.5, 0, 0.1] }, { ms: 900, en: 1.1 }); duman([f[0], f[1] + 0.3, f[2] + 0.3], { n: 12, boy: 1.4, renk: [0.35, 0.2, 0.22], sac: [0.6, 2] }); dalga(...p, { guc: 0.09, boy: 1.3, ms: 700 });
    bekle(700).then(() => { yokEt(isi, 600); yokEt(kara, 500); yokEt(tac, 600); tw(S, { los: 0 }, 900); tw(S.son, { vin: 0.55 }, 900); }); kamSifirla(900);
  },
  od_yagmuru: async (k, r) => { tw(S, { los: 0.45 }, 250); odak(gogus(r), { zoom: 1.12, q: 0.25, ms: 400 }); await yagmur(r, 'od', { n: 9, ms: 850, guc: 0.5 }); carp(r, 'od', 1.1); tw(S, { los: 0 }, 500); kamSifirla(600); },
  ok_yagmuru: async (k, r) => { odak(gogus(r), { zoom: 1.1, q: 0.2, ms: 350 }); await yagmur(r, 'ok', { n: 14, ms: 700 }); carp(r, 'yer', 0.6); kamSifirla(600); },
  kara_buyu: async (k, r) => { tw(S, { los: 0.6 }, 300); cember(r.x, r.z, EL.kara.r, { boy: 2.8, ms: 900, vdon: -2 }); bogulma(r, EL.kara, { ms: 700, n: 30 }); await bekle(480); const p = gogus(r), m = kare(33, { x: p[0], y: p[1] + 0.2, z: p[2] + 0.2, w: 2.6, h: 2.6, ek: 0.8, renk: [0.7, 0.3, 1], alfa: 0 }); tw(m, { alfa: 0.95 }, 120); await tw(m, { w: 0.5, h: 0.5 }, 230, 'i2'); m.sil(); carp(r, 'kara', 0.95); tw(S, { los: 0 }, 500); },
  yel_ana: async (k, r) => { const p = gogus(r); odak(p, { zoom: 1.08, q: 0.15, ms: 350 }); puskur([k.x, gogus(k)[1], k.z], () => gogus(r), 'buz', { ms: 600, guc: 0.7 }); hortum(r.x, r.z, { ms: 1000, boy: 2.1 }); await bekle(520); parca({ n: 16, p, sac: [0.8, 2], v: [-r.cevir * 1.2, 0.8, 0], omur: [0.7, 1.3], boy: [0.2, 0.04], renk: [EL.altin.a, EL.altin.r], hucre: H8.isik, sur: 0.6 }); carp(r, 'ak', 0.6); kamSifirla(600); },
  ulgen: async (k, r) => { // gök karartılır, üç büyük yıldırım
    tw(S, { los: 0.82 }, 380); tw(S.son, { vin: 0.9 }, 300); odak(gogus(r), { zoom: 1.12, q: 0.25, ms: 500 }); await bekle(420); yildirim(r.x - 0.7, r.z - 0.6, { guc: 0.8 }); await bekle(230); yildirim(r.x + 0.75, r.z + 0.1, { guc: 0.9 }); await bekle(300); topla(r, EL.ak, { ms: 260, n: 30 }); await bekle(240);
    yildirim(r.x, r.z, { guc: 1.7, n: 5, dal: 5 }); carp(r, 'ak', 1.7); sars(1.1); tw(S, { los: 0 }, 900); tw(S.son, { vin: 0.55 }, 900); kamSifirla(800);
  },
  ocak: async (k) => { const f = ayak(k), g = govde(k); cember(f[0], f[2], EL.od.r, { boy: 2.8, ms: 1100 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, p = [f[0] + Math.cos(a) * g * 0.75, 0, f[2] + Math.sin(a) * 0.55]; p[1] = yerY(p[2]) + 0.24; bekle(i * 45).then(() => { kaynak({ hiz: 6, p, omur: [0.6, 0.9], boy: [0.6, 0.65], renk: [[1, 1, 1], [1, 0.85, 0.7]], kare: 64, ek: 0.8 }, 0.9); isik(p[0], p[1] + 0.3, p[2], EL.od.r, 0.9, 0.8, 1); }); } await bekle(850); auraPatla(k, EL.od); },
  ergenekon: async (k) => { const f = ayak(k); odak(gogus(k), { zoom: 1.1, q: 0.2, ms: 300 }); for (let i = 0; i < 3; i++) { sars(0.6); catla(f[0], f[2], { boy: 1.8 + i * 1.1, renk: [1, 0.5, 0.1], ms: 2200 }); kivilcim([f[0], f[1] + 0.15, f[2] + 0.1], EL.od, { n: 34, hiz: [1.8, 5], aci: [0.3, 2.85] }); korlar([f[0], f[1] + 0.1, f[2]], { n: 14 }); isik(f[0], f[1] + 0.4, f[2] + 0.4, EL.od.r, 2.2, 1.5, 0.35); await bekle(270); } auraPatla(k, EL.od); kamSifirla(500); },
  tengri_gozu: async () => { // gökte dev bir göz açılır
    tw(S, { los: 0.6 }, 400); const y = 2.55, l = levha({ doku: X('goz'), x: 0, y, z: -4.6, w: 3.4, h: 0.02, ek: 0.55 }), h = levha({ doku: X('cember'), x: 0, y, z: -4.8, w: 0.5, h: 0.5, ek: 1, renk: [1, 0.85, 0.45], alfa: 0.7 }); tw(h, { w: 5.4, h: 5.4 }, 900, 'o'); her((t, dt) => { h.don += dt * 0.4; }, 2.6);
    await tw(l, { h: 3.4 }, 520, 'geri'); flas([1, 0.92, 0.7], 0.35, 400); isik(0, 2, -2, EL.altin.r, 2, 3, 1.6); for (let i = 0; i < 7; i++) serit({ omur: 1.1, tip: 0, renk: [1, 0.85, 0.5], en: (v) => 0.05 + 0.3 * v, alfa: (u) => 0.3 * Math.sin(Math.PI * u), yol: [[0, y, -4.5, 1], [(i - 3) * 0.9, yerY(-1.5), -1.5, 0.4]] }); await bekle(900); yokEt(h, 500); await tw(l, { h: 0.02 }, 260, 'i2'); l.sil(); tw(S, { los: 0 }, 500);
  },
  kasirga: async (k, r) => { hortum(r.x - 0.2, r.z - 0.3, { ms: 1300, boy: 3 }); await bekle(800); },
};
// Destan atı gibi ruh koşusu: yarı saydam canavar ekranı boydan boya geçer
export async function ruhKosu(id, yon, renk, n = 1, { z = -1.2, ms = 950 } = {}) {
  const b = kuklaHazirla(id); await b.saldir.d.soz;
  for (let i = 0; i < n; i++) bekle(i * 130).then(() => {
    const zz = z - i * 0.35, l = levha({ doku: b.saldir.d, x: -yon * 3.1, y: yerY(zz) + rst(0, 0.15), z: zz, w: 1.9, h: 1.9, ay: 0.88, ek: 0.8, renk, alfa: 0.85, cevir: yon }), t0 = ms / 1000;
    tw(l, { x: yon * 3.3 }, ms, 'dz').then(l.sil); her((t) => { l.y = yerY(zz) + Math.abs(Math.sin(t * 9)) * 0.28; kareBasi(() => parca({ n: 2, p: [l.x - yon * 0.5, l.y + 0.6, zz], yay: [0.3, 0.4, 0.05], v: [-yon * 0.6, 0.1, 0], omur: [0.4, 0.9], boy: [0.14, 0.03], renk: [[1, 1, 1], renk], hucre: Math.random() < 0.2 ? H8.tuy : H8.isik, sur: 1 })); return true; }, t0);
    isik(0, 1, zz + 0.6, renk, 1, 2.4, t0);
  });
  await bekle(ms * 0.8);
}
const TUZAK = {
  engerek: async (k, r) => { // yuvadan fırlayan üç yılan saldıranı ısırır
    const f = ayak(r), p = gogus(r); ses('tisla', { guc: 1.2 }); odak(p, { zoom: 1.12, q: 0.25, ms: 300 }); dekalLeke(f, [0.1, 0.17, 0.05], 1.9); duman([f[0], f[1] + 0.1, f[2] + 0.1], { n: 6, boy: 0.7, renk: [0.4, 0.7, 0.2], alfa: 0.6 });
    const Y = [[-0.75, 0.35, 0.1], [0.8, 0.3, 0.25], [-0.15, 0.6, 0.45]].map(([dx, dy, dz], i) => { const b = [f[0] + dx, f[1], f[2] + dz + 0.1], u = [p[0] + dx * 0.16, p[1] - 0.15 + i * 0.14, p[2] + 0.2 + dz * 0.2]; let bas = b;
      serit({ omur: 1.15, t0: S.t + i * 0.09, tip: 1, sik: 5, renk: [0.35, 0.75, 0.18], zSira: u[2] + 0.1, en: (v) => 0.075 * Math.min(1, v * 5 + 0.25) * (v > 0.9 ? 1.25 : 1), alfa: (q) => Math.min(1, (1 - q) * 4), yol: (t) => { const q = t < 0.3 ? 0.42 * (1 - (1 - t / 0.3) ** 2) : Math.min(1, 0.42 + ((t - 0.3) / 0.11) * 0.58), g = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.4) : 1, P = []; for (let j = 0; j <= 20; j++) { const v = (j / 20) * q * g; P.push([lerp(b[0], u[0], v) + Math.sin(v * 9 - t * 12 + i) * 0.13 * (1 - q * 0.6) * (1 - v), lerp(b[1], u[1], v) + dy * Math.sin(Math.PI * v), lerp(b[2], u[2], v), 1]); } bas = P[20]; return P; } });
      const g = kare(61, { x: b[0], y: b[1], z: u[2] + 0.12, w: 0.2, h: 0.16, ek: 1, renk: [0.95, 1, 0.3], alfa: 0 }); tw(g, { alfa: 1 }, 200); her(() => { g.x = bas[0]; g.y = bas[1] + 0.02; return true; }, 1.1); bekle(1000).then(() => yokEt(g, 160)); return u; });
    await bekle(430); for (const u of Y) { isir([u[0], u[1], u[2] + 0.1], [0.85, 1, 0.6], 0.5); bekle(170).then(() => { ses('isir'); carp(r, 'yer', 0.35, { p: u }); parca({ n: 10, p: u, sac: [0.5, 1.8], omur: [0.5, 0.9], boy: [0.1, 0.05], renk: [EL.zehir.a, EL.zehir.r], hucre: H8.damla, ek: 0.5, cek: 4 }); }); await bekle(95); } await bekle(220); kamSifirla(400);
  },
  kurt_kapani: async (k, r) => { // demir çeneler saldıranın ayaklarında kapanır
    const f = ayak(r), g = govde(r) * 0.55, L = []; odak(gogus(r), { zoom: 1.12, q: 0.25, ms: 300 });
    for (const yon of [-1, 1]) for (let i = 0; i < 6; i++) { const v = (i + 0.5) / 6, l = kare(41, { x: f[0] + yon * g * 1.5, y: f[1] + 0.05 + v * 0.1, z: f[2] + lerp(-0.25, 0.35, v), w: 0.3, h: -0.44, ek: 0, renk: [0.72, 0.76, 0.82], don: yon * 1.1, alfa: 0 }); L.push([l, yon, v]); }
    L.forEach(([l]) => tw(l, { alfa: 1 }, 120)); await bekle(200); L.forEach(([l, yon, v]) => tw(l, { x: f[0] + yon * 0.14, y: f[1] + 0.34 + Math.sin(v * 3.1) * 0.16, don: yon * -0.35 }, 120, 'i2')); await bekle(120); carp(r, 'yer', 0.9, { p: [f[0], f[1] + 0.35, f[2] + 0.2] }); kivilcim([f[0], f[1] + 0.35, f[2] + 0.25], EL.altin, { n: 30 }); bekle(900).then(() => { L.forEach(([l]) => yokEt(l, 300)); kamSifirla(400); });
  },
  bataklik: async (k, r) => { const f = ayak(r); dekalLeke(f, [0.16, 0.15, 0.07], 2.4); await bekle(300); },
  ayna: async (k, r) => { const p = gogus(k); tamgaKalkan([p[0] + k.cevir * 0.5, p[1], p[2] + 0.15], EL.buz.r, { boy: 2, ms: 700, vdon: 1.6 }); parca({ n: 18, p: [p[0] + k.cevir * 0.5, p[1], p[2] + 0.2], yay: [0.3, 0.5, 0.05], sac: [0.4, 1.8], omur: [0.5, 1], boy: [0.18, 0.1], renk: [[1, 1, 1], [0.6, 0.9, 1]], hucre: 44, ek: 0.5, don: [0, 6], vdon: [-6, 6], gec: [0.25, 0.35] }); await bekle(320); if (r) isin([p[0] + k.cevir * 0.5, p[1], p[2] + 0.2], () => gogus(r), EL.buz, { ms: 420, en: 0.1 }); await bekle(180); },
  sis_perdesi: async (k) => { const f = ayak(k); duman([f[0] + k.cevir * 0.3, f[1] + 0.5, f[2] + 0.2], { n: 16, boy: 1.2, renk: [0.86, 0.93, 0.95], alfa: 0.75, omur: [1.2, 2.2], yay: 0.6, sac: [0.1, 0.7] }); await bekle(380); },
  pusu: async (k, r) => { const p = gogus(r); tw(S, { los: 0.6 }, 200); const L = [-1, 1].flatMap((z) => [-0.07, 0.07].map((d) => kare(0, { x: p[0] + z * 1 + d, y: p[1] + 0.1, z: p[2] + 0.1, w: 0.02, h: 0.02, renk: [1, 0.85, 0.2] }))); L.forEach((l) => tw(l, { w: 0.2, h: 0.16 }, 140, 'geri')); await bekle(320); pence(p, [1, 0.8, 0.35], { n: 4, aci: -0.8, boy: 1.5 }); await bekle(110); pence(p, [1, 0.7, 0.3], { n: 4, aci: -2.3, boy: 1.5 }); await bekle(90); carp(r, 'yer', 1); L.forEach((l) => yokEt(l, 200)); tw(S, { los: 0 }, 400); },
  kamin_laneti: async (k, r) => { const p = r ? gogus(r) : [0, 1.4, -1]; tw(S, { los: 0.7 }, 250); const m = kare(33, { x: p[0], y: p[1] + 0.35, z: p[2] + 0.25, w: 0.4, h: 0.4, ek: 0.75, renk: [0.8, 0.35, 1], alfa: 0 }); cember(p[0], r?.z ?? -1, EL.kara.r, { boy: 3, ms: 900, vdon: -2.4 }); tw(m, { w: 2.2, h: 2.2, alfa: 1 }, 380, 'geri'); await bekle(480); flas([0.7, 0.3, 1], 0.4, 260); parca({ n: 26, p, yay: [0.4, 0.4, 0.05], sac: [0.8, 2.8], omur: [0.6, 1.2], boy: [0.22, 0.08], renk: [[1, 0.9, 1], [0.6, 0.2, 1]], hucre: 44, ek: 0.4, don: [0, 6], vdon: [-7, 7], cek: 2 }); sars(0.6); yokEt(m, 300, { w: 3, h: 3 }); tw(S, { los: 0 }, 500); await bekle(150); },
  oc_atesi: async (k, r) => { const y = YER[r.yan === 'p' ? 'e' : 'p'], p0 = [y.x, yerY(y.z) + 0.6, y.z]; tw(S, { los: 0.5 }, 200); parca({ n: 10, p: p0, yay: [0.3, 0.2, 0.05], omur: [0.6, 0.9], boy: [0.9, 1.2], renk: [[1, 1, 1], [1, 0.7, 0.6]], kare: 64, ek: 0.8 }); await bekle(380); const k_ = kare(H8.ruh, { x: p0[0], y: p0[1], z: p0[2], w: 0.9, h: 0.9, renk: [1, 0.6, 0.2] }); await mermi(p0, gogus(r), { ms: 420, kavis: 0.9, bas: k_, iz: atesIzi(0.8), isikRenk: EL.od.r }); carp(r, 'od', 1.3); tw(S, { los: 0 }, 400); },
};
export async function kart(id, yan) {
  const k = S.aktor[yan], r = S.aktor[yan === 'p' ? 'e' : 'p']; if (!S.var || !k || !KART[id]) return;
  if (!r && ['od_yagmuru', 'ok_yagmuru', 'kara_buyu', 'yel_ana', 'ulgen', 'kasirga', 'koz_avucu', 'sel_baskini', 'surek_avi', 'gok_girsin', 'kalganci_cak'].includes(id)) return;
  await KART[id](k, r);
}
// Tuzağı kuran `yan`; karşı taraftaki canavar yakalanır
export async function tuzak(id, yan) {
  const k = S.aktor[yan], r = S.aktor[yan === 'p' ? 'e' : 'p']; if (!S.var || !TUZAK[id]) return;
  if ((id !== 'oc_atesi' && id !== 'kamin_laneti' && !k) || (['kurt_kapani', 'pusu', 'oc_atesi', 'bataklik', 'engerek'].includes(id) && !r)) return;
  await TUZAK[id](k, r);
}
export const TUZAK_VURUR = ['kurt_kapani', 'pusu', 'oc_atesi']; // bu tuzakların kendi çarpması var

// ---------- element tepkimeleri ----------
// Beyaz, yumuşak buhar bulutu: gövdeyi sarar, yavaşça yükselir
function buharBulut(p, { n = 16, boy = 1.1, sn = 1.6 } = {}) {
  parca({ n, p, yay: [0.45, 0.3, 0.12], v: [0, 0.35, 0], sac: [0.1, 0.8], sacY: 0.5, omur: [sn * 0.7, sn * 1.3], boy: [boy * 0.7, boy * 1.9], renk: [[1, 1, 1], [0.82, 0.92, 0.98]], kare: 192, ek: 0.34, alfa: 0.8, don: [0, 6], vdon: [-0.5, 0.5], sur: 1.3, kon: 0.05 });
  parca({ n: n * 0.7, p, yay: [0.6, 0.25, 0.12], v: [0, 0.3, 0], sac: [0.2, 1], sacY: 0.4, omur: [sn * 0.8, sn * 1.5], boy: [boy, boy * 2.5], renk: [[1, 1, 1], [0.75, 0.88, 0.96]], hucre: H8.duman, ek: 0.4, alfa: 0.5, don: [0, 6], sur: 1.1, kon: 0.08 });
}
// Vuran `yan`; rakip o vuruşla yere serildiyse onun durduğu yerde oynar. Darbe anında çözülür.
const TEPKIME = {
  buhar: async (k, r, p, f) => { // kor söner, bembeyaz buhar patlar
    ses('d_buhar'); parca({ n: 8, p: [f[0], f[1] + 0.4, f[2] + 0.1], yay: [0.4, 0.3, 0.05], omur: [0.25, 0.45], boy: [0.9, 0.15], renk: [[1, 1, 1], [1, 0.7, 0.5]], kare: 64, ek: 0.8 }); isik(...p, EL.od.r, 2, 1.2, 0.3); await bekle(150);
    dalga(...p, { guc: 0.05, boy: 0.9 }); halka(p, [0.9, 0.98, 1], { boy: 2.6, ms: 520 }); yerHalkasi(f[0], f[2], [0.8, 0.95, 1], { boy: 3.8, ms: 800 }); flas([0.85, 0.95, 1], 0.3, 260); sars(0.55); isik(p[0], p[1], p[2] + 0.6, [0.85, 0.95, 1], 2, 1.7, 0.9); buharBulut(p, { n: 20, boy: 1.25, sn: 1.7 });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + rst(0, 0.5); parca({ n: 3, p: [f[0], f[1] + 0.15, f[2] + 0.1], v: [Math.cos(a) * 1.9, 0.5 + Math.abs(Math.sin(a)) * 1.6, 0], vr: [0.3, 0.4, 0], omur: [0.7, 1.3], boy: [0.35, 1.2], renk: [[1, 1, 1], [0.85, 0.94, 1]], kare: 192, ek: 0.25, alfa: 0.55, don: [0, 6], sur: 1.9 }); }
    await bekle(430);
  },
  patlama: async (k, r, p, f) => { // ağu tutuşur: yeşil sis içe çekilir, sonra zehir yeşili bir ateş topu
    const c = { r: [0.62, 1, 0.12], a: [1, 1, 0.55], k: [0.3, 0.5, 0] }; ses('sarj', { hiz: 1.9, guc: 0.8 }); tw(S, { los: 0.55 }, 140); if (r) topla(r, c, { ms: 300, n: 34, boy: 1.6 }); else parla(p, c.r, 2, 300);
    parca({ n: 10, p, yay: [0.5, 0.4, 0.1], sac: [0.5, 1.2], omur: [0.35, 0.5], boy: [1, 0.3], renk: [[0.6, 0.95, 0.3], [0.8, 1, 0.3]], kare: 192, ek: 0.4, alfa: 0.7, don: [0, 6] }); await bekle(300);
    ses('patla', { guc: 1.25 }); flas([0.9, 1, 0.5], 0.5, 240); parca({ n: 5, p: [p[0], p[1], p[2] + 0.15], yay: [0.35, 0.3, 0.05], v: [0, 0.4, 0], omur: [0.6, 0.95], boy: [1.8, 2.9], renk: [[0.85, 1, 0.55], [0.75, 1, 0.35]], kare: 128, ek: 0.45, don: [0, 6], kon: 0.01 }); carp(r, 'od', 1.6, { p, yz: f[2] });
    halka(p, c.r, { boy: 3.6, ms: 520 }); yerHalkasi(f[0], f[2], c.r, { boy: 5, ms: 720 }); catla(f[0], f[2], { boy: 3, renk: c.r }); parca({ n: 26, p, sac: [1.4, 4.2], omur: [0.7, 1.3], boy: [0.17, 0.08], renk: [c.a, EL.zehir.r], hucre: H8.damla, ek: 0.6, cek: 4.5, ger: 0.25 }); duman([p[0], p[1] + 0.3, p[2] - 0.05], { n: 9, boy: 1.2, renk: [0.35, 0.5, 0.18], alfa: 0.7, omur: [1, 1.8] }); sars(1.1); dalga(...p, { guc: 0.08, boy: 1.1, ms: 700 }); tw(S, { los: 0 }, 500);
  },
  ezilme: async (k, r, p, f) => { // gökten inen kaya, sersemi toprağa gömer
    const g = dekal({ doku: doku(X('halka')), x: f[0], z: f[2], boy: 0.5, ek: 0, renk: [0, 0, 0], alfa: 0.8 }); tw(g, { boy: 2.6 }, 420, 'i2').then(g.sil); ses('dusus', { hiz: 1.7, guc: 0.8 }); odak(p, { zoom: 1.12, q: 0.25, ms: 300 });
    const l = levha({ doku: X('kaya'), x: f[0] + 0.9, y: f[1] + 6.4, z: f[2] + 0.35, w: 2.3, h: 2.3, ek: 0.05, don: 0.9 }); await bekle(60); her(() => { kareBasi(() => parca({ n: 1.5, p: [l.x, l.y + 0.7, l.z], yay: [0.5, 0.4, 0.05], omur: [0.3, 0.6], boy: [0.9, 1.3], renk: [[1, 0.8, 0.55], [0.7, 0.5, 0.4]], kare: 128, ek: 0.5, alfa: 0.7, don: [0, 6] })); return l.y > f[1] + 1; }, 0.6);
    const ust = r ? 1.15 : 0.7; await tw(l, { y: f[1] + ust, x: f[0], don: -0.5 }, 330, 'i2'); ses('yarilma', { guc: 1.1 }); carp(r, 'yer', 1.6, { p: [p[0], p[1] + 0.2, p[2] + 0.2], yz: f[2] }); if (r) tw(r, { ey: 0.62, ex: 1.18 }, 60).then(() => bekle(260)).then(() => tw(r, { ey: 1, ex: 1 }, 380, 'geri')); catla(f[0], f[2], { boy: 4.2, renk: [1, 0.55, 0.12], ms: 3000 }); dikenler([f[0] - 0.9, yerY(f[2] + 0.2), f[2] + 0.2], [f[0] + 0.9, yerY(f[2] + 0.2), f[2] + 0.2], { doku: X('kaya'), n: 5, ms: 160, boy: 0.5, renk: EL.yer, or: 1 });
    kayalar([f[0], f[1] + 0.3, f[2] + 0.3], { n: 26, boy: 0.24, hiz: [1.6, 4.6] }); duman([f[0], f[1] + 0.2, f[2] + 0.3], { n: 12, boy: 1.2, renk: [0.78, 0.66, 0.5], sac: [0.6, 1.8] }); yerHalkasi(f[0], f[2], EL.yer.r, { boy: 5, ms: 700 }); sars(1.2); bekle(260).then(() => { kayalar([l.x, l.y + 0.6, l.z], { n: 12, boy: 0.2 }); yokEt(l, 240, { w: 1.7, h: 1.7, y: l.y - 0.3 }); }); kamSifirla(700);
  },
  arinma: async (k, r, p, f) => { // ağu ışığa döner, vurana can olarak akar
    ses('isik', { guc: 1.2 }); tw(S, { los: 0.45 }, 200); sutun(f[0], f[2], EL.ak, { ms: 1100, en: 0.75, cem: 2.8 }); parca({ n: 22, p, yay: [0.5, 0.45, 0.1], v: [0, 0.9, 0], omur: [0.7, 1.2], boy: [0.17, 0.12], renk: [EL.zehir.r, [1, 1, 0.9]], hucre: H8.kabarcik, girdap: 1 }); await bekle(260); flas([1, 1, 0.9], 0.25, 300); parla(p, [1, 1, 0.9], 1.7, 260);
    if (k) { const h = { x: 0, y: 0, z: 0, guc: 9, yut: 0.2 }; her(() => { [h.x, h.y, h.z] = gogus(k); return true; }, 2.2); for (const [c, hc] of [[EL.zehir, H8.isik], [EL.sifa, H8.yildiz], [EL.ak, H8.tuy]]) kaynak({ hiz: 44, p, yay: [0.4, 0.45, 0.1], v: [0, 1.4, 0], vr: [0.9, 0.7, 0.2], omur: [0.9, 1.4], boy: [0.14, 0.12], renk: [c.r, [1, 1, 0.8]], hucre: hc, hedef: h, girdap: 1.4, sur: 0.9 }, 0.55); await bekle(620); sifa(k, { renk: { r: [0.6, 1, 0.75], a: [1, 1, 0.92], k: [0.2, 0.6, 0.4] }, ms: 800, n: 36 }); }
    tw(S, { los: 0 }, 600); await bekle(120);
  },
  karaalev: async (k, r, p, f) => { // alev kararır, gövdeden kopup yedeklerin durduğu karanlığa sıçrar
    const c = { r: [0.7, 0.15, 1], a: [1, 0.7, 1], k: [0.22, 0, 0.4] }, yon = f[0] > 0 ? 1 : -1; ses('fisilti', { guc: 0.9, hiz: 1.25 }); tw(S, { los: 0.7, losRenk: [0.05, 0, 0.09] }, 220); const kara = (q, n, b) => { parca({ n, p: q, yay: [0.3 * b, 0.22 * b, 0.06], v: [0, 0.25, 0], omur: [0.55, 0.95], boy: [0.95 * b, 1.25 * b], renk: [[0.75, 0.35, 1], [0.55, 0.15, 1]], kare: 64, ek: 0.65 }); parca({ n, p: q, yay: [0.3 * b, 0.2 * b, 0.05], v: [0, 0.5, 0], omur: [0.6, 1.1], boy: [0.6 * b, 1.1 * b], renk: [[0.12, 0.02, 0.2], [0.04, 0, 0.08]], kare: 192, ek: 0, alfa: 0.6, don: [0, 6] }); };
    kara([f[0], f[1] + 0.5, f[2] + 0.1], 9, 1.15); isik(...p, c.r, 2.4, 1.6, 1); if (r) topla(r, c, { ms: 260, n: 24 }); await bekle(320); ses('alev', { hiz: 0.8 }); carp(r, 'kara', 1.25, { p, yz: f[2] });
    [[-1.15 * yon, -0.75], [0.62 * yon, -0.95]].forEach(([dx, dz], i) => { const u = [f[0] + dx, yerY(f[2] + dz) + 0.55, f[2] + dz], t = kare(H8.ruh, { x: p[0], y: p[1], z: p[2], w: 0.8, h: 0.8, renk: c.r }); bekle(i * 70).then(async () => { await mermi(p, u, { ms: 330, kavis: 0.65, bas: t, isikRenk: c.r, iz: (q) => { parca({ n: 2, p: q, yay: [0.06, 0.06, 0.02], omur: [0.3, 0.55], boy: [0.6, 0.15], renk: [[0.8, 0.4, 1], [0.4, 0.05, 0.8]], kare: 128, ek: 0.8, don: [0, 6] }); } }); kara(u, 6, 0.85); parla(u, c.a, 1.3, 220); yerHalkasi(u[0], u[2], c.r, { boy: 2, ms: 480 }); kivilcim(u, c, { n: 16 }); isik(u[0], u[1], u[2] + 0.5, c.r, 1.8, 1.2, 0.8); sars(0.35); }); });
    await bekle(430); tw(S, { los: 0, losRenk: [0.02, 0.02, 0.05] }, 600);
  },
};
export async function tepkime(kind, yan) {
  if (!S.var || !TEPKIME[kind]) return bekle(500);
  const k = S.aktor[yan], r = S.aktor[yan === 'p' ? 'e' : 'p'], y = YER[yan === 'p' ? 'e' : 'p'], f = r ? ayak(r) : [y.x, yerY(y.z), y.z], p = r ? gogus(r) : [y.x, yerY(y.z) + 0.95, y.z];
  await TEPKIME[kind](k, r, p, f);
}

// ---------- kart adama ----------
// Feda edilen kart ışığa karışır, kut olarak döner (kartın kendisini arayüz yakar)
export async function ada(yan) {
  if (!S.var) return bekle(300);
  const y = YER[yan], x = y.x, z = y.z, c = EL.altin, f = yerY(z); tw(S, { los: 0.4 }, 250); sutun(x, z, c, { ms: 1000, en: 0.55, cem: 2.4, guc: 0.6 });
  parca({ n: 30, p: [x, f + 0.4, z + 0.2], yay: [0.7, 0.3, 0.15], v: [0, 1.3, 0], vr: [0.3, 0.6, 0], omur: [0.9, 1.7], boy: [0.12, 0.03], renk: [c.a, EL.od.r], hucre: H8.kor, girdap: 1.5 }); parca({ n: 7, p: [x, f + 0.6, z + 0.2], yay: [0.6, 0.3, 0.1], v: [0, 0.9, 0], omur: [1.2, 1.9], boy: [0.2, 0.18], renk: [[1, 0.95, 0.75], c.r], hucre: H8.tuy, ek: 0.4, girdap: 1.2, don: [0, 6], vdon: [-3, 3] });
  await bekle(620); tw(S, { los: 0 }, 450);
}

// ---------- boss niyeti ----------
const NIYET_RENK = { r: [1, 0.12, 0.06], a: [1, 0.72, 0.4], k: [0.45, 0, 0.02] };
export async function niyet(yan) {
  const a = S.aktor[yan]; if (!a) return;
  const c = NIYET_RENK, f = ayak(a); ses('gurultu', { guc: 1.1 }); odak(gogus(a), { zoom: 1.24, q: 0.45, ms: 520 }); tw(S, { los: 0.78, losRenk: [0.1, 0, 0] }, 420); tw(a, { mix: 1 }, 320); a.canli = 1.6; sars(0.5);
  cember(f[0], f[2], c.r, { boy: 4.4, ms: 1500, vdon: -1.8 }); catla(f[0], f[2], { boy: 3.6, renk: c.r, ms: 3200 }); topla(a, c, { ms: 900, n: 80, boy: 2.2 }); await bekle(420); ses(`kukreme_${a.id}`, { guc: 0.8 }); parla(goz(a), c.a, 1.5, 420, H8.parilti);
  kaynak({ hiz: 60, p: [f[0], f[1], f[2]], yay: [1.3, 0.05, 0.4], v: [0, 1.7, 0], vr: [0.2, 0.8, 0], omur: [0.6, 1.3], boy: [0.1, 0.03], renk: [c.a, c.r], hucre: H8.kor, girdap: 1 }, 0.9);
  for (let i = 0; i < 3; i++) { const p = gogus(a); halka(p, c.r, { boy: 2 + i * 0.7, ms: 560 }); dalga(...p, { guc: 0.03 + i * 0.01, boy: 0.7 }); isik(p[0], p[1], p[2] + 0.6, c.r, 2.4, 1.8, 0.4); sars(0.45 + i * 0.12); await bekle(210); }
  auraPatla(a, c); await bekle(260); a.canli = 1; tw(a, { mix: 0 }, 420); tw(S, { los: 0, losRenk: [0.02, 0.02, 0.05] }, 700); kamSifirla(600);
}
// Hazırlık bozuldu: çember paramparça olur, toplanan güç dağılır
export async function niyetBoz(yan) {
  const a = S.aktor[yan], y = YER[yan], p = a ? gogus(a) : [y.x, 1.4, y.z], z = a?.z ?? y.z, x = a?.x ?? y.x, c = NIYET_RENK; if (!S.var) return bekle(300);
  ses('cam', { guc: 1.2 }); ses('catlak'); flas([1, 0.85, 0.6], 0.4, 260); sars(0.9); dalga(...p, { guc: 0.07, boy: 1, ms: 600 }); halka(p, EL.altin.a, { boy: 3, ms: 480 }); yerHalkasi(x, z, c.r, { boy: 4.6, ms: 700 });
  parca({ n: 30, p: [x, yerY(z) + 0.25, z + 0.1], yay: [1.1, 0.1, 0.3], sac: [1, 3.6], sacAci: [0.3, 2.85], omur: [0.7, 1.4], boy: [0.26, 0.12], renk: [c.a, c.r], hucre: 44, ek: 0.6, don: [0, 6], vdon: [-8, 8], cek: 3.5 }); parca({ n: 30, p, sac: [0.8, 3], omur: [0.6, 1.2], boy: [0.14, 0.02], renk: [c.a, c.k], hucre: H8.isik, sur: 1.2 }); duman(p, { n: 6, boy: 1, renk: [0.3, 0.12, 0.12], alfa: 0.7 });
  if (a) { tw(a, { don: a.cevir * 0.1, ey: 0.92, ger: -0.35, dx: -a.cevir * 0.2 }, 130, 'o2').then(() => bekle(260)).then(() => tw(a, { don: 0, ey: 1, ger: 0, dx: 0 }, 460, 'geri')); }
  await bekle(620);
}

// ---------- hasar, iyileşme ----------
export async function yara(yan, { guc = 1, dot = null, el = null } = {}) {
  const a = S.aktor[yan]; if (!a) return;
  if (dot === 'burn') { parca({ n: 5, p: gogus(a), yay: [0.3, 0.2, 0.05], omur: [0.5, 0.8], boy: [0.6, 0.8], renk: [[1, 1, 1], [1, 0.8, 0.7]], kare: 64, ek: 0.8 }); isik(...gogus(a), EL.od.r, 1.5, 1, 0.5); return vurul(a, { guc: 0.4, renk: [1, 0.6, 0.25], sert: false }); }
  if (dot === 'poison') { duman(gogus(a), { n: 4, boy: 0.6, renk: [0.4, 0.75, 0.2], alfa: 0.7 }); isik(...gogus(a), EL.zehir.r, 1.2, 1, 0.5); return vurul(a, { guc: 0.35, renk: [0.6, 1, 0.3], sert: false }); }
  if (dot === 'kabus') { carp(a, 'kara', 0.5); return vurul(a, { guc: 0.5, renk: [0.8, 0.5, 1], sert: false }); }
  if (dot) return vurul(a, { guc: 0.4, sert: false });
  return vurul(a, { guc, renk: el && EL[el] ? EL[el].a : [1, 1, 1] });
}
// Demir dağın koruması vuruşu geri çevirir
export async function koru(yan) {
  const a = S.aktor[yan]; if (!a) return;
  ses('vurus_yer', { guc: 0.5 }); ses('cam', { guc: 0.4, hiz: 1.4 }); kivilcim(gogus(a), EL.altin, { n: 26 }); sars(0.3); flas(EL.altin.a, 0.16, 200); await kalkan(a, EL.altin, { ms: 800 });
}
// Sersemlikten uyanış: yıldızlar dağılır
export async function uyan(yan) {
  const a = S.aktor[yan]; if (!a) return;
  const p = goz(a); parca({ n: 16, p: [p[0], p[1] + 0.3, p[2] + 0.1], sac: [1.2, 3], omur: [0.4, 0.9], boy: [0.22, 0.05], renk: [[1, 0.95, 0.7], [1, 0.8, 0.25]], hucre: H8.yildiz5, ek: 0.5, don: [0, 6], vdon: [-8, 8] }); auraPatla(a, EL.altin); tw(a, { ey: 1.08, ex: 0.96 }, 110).then(() => tw(a, { ey: 1, ex: 1 }, 260, 'geri')); await bekle(420);
}
// Yetenek işledi: göğsünden altın bir halka açılır
export function yetenek(yan) {
  const a = S.aktor[yan]; if (!a) return;
  const p = gogus(a); halka(p, EL.altin.a, { boy: 2, ms: 520 }); isik(...p, EL.altin.r, 2.2, 1.1, 0.5); tamgalar(a, EL.altin, 5);
}
export function iyiles(yan) { const a = S.aktor[yan]; if (a) return sifa(a, { ms: 650, n: 20 }); return bekle(300); }
export { arenaKoy, HAMLE, KART, TUZAK };
