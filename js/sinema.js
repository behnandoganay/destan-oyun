// Ara sahneler: canlı başlık, açılış filmi, düello girişleri, destan hamleleri, ikinci aşama, final, paket ekranı.
// Hepsi sahne motorunun saatiyle akar; "Geç" düğmesi saati hızlandırıp ekranı karartır.
import { T } from './dil.js';
import { MONSTERS } from './data.js';
import { $, esc, k, wait } from './common.js';
import {
  S, tw, bekle, her, kareBasi, parca, kaynak, serit, dekal, levha, isik, sars, dalga, flas, darbe, nokta, yerY, rst, H8, dunya, boyut, kameraAyarla,
  aktorKoy, arenaKoy, arenaYukle, katTemizle, odak, kamSifirla, sonSifirla, baslat, durdur, YER,
} from './sahne.js';
import { doku, dokuTuval } from './gl.js';
import {
  X, EL, lerp, karis, gogus, agiz, goz, asa, ayak, govde, kare, yokEt, parla, halka, yerHalkasi, cember, catla, duman, kivilcim, korlar, kayalar,
  carp, pence, isin, puskur, bosal, sutun, yagmur, topla, auraPatla, sifa, tamgalar, bogulma, dikenler, yildirim, mermi, atesIzi, hortum,
} from './efekt.js';
import * as D from './dovus.js';
import { ARENA } from './arena.js';
import { kuklaHazirla, kuklaYukle, kuklaUlu } from './kukla.js';
import { kartYuzu } from './art.js';
import { temelHazir, yukleGoster, sahneBosalt, resimYukle } from './yukle.js';
import { ses, muzik, muzikYer, muzikKis, sesHazirla, dokunulduMu } from './ses.js';

const G = 'gorsel/';
const portre = (id) => doku(`${G}canavar/${id}_p.webp`);
const elRenk = (el) => ({ od: '#f2602a', su: '#2ea6dc', yer: '#e0a040', ak: '#a8dcff', kara: '#c060e8' })[el] || '#efc566';

// Destan kesmesinin arka planı ve portre kadrajı: [göz u, göz v, boy (ekran yüksekliği oranı)], göz parlamaları
const SAHNE = {
  gokboru: { arka: { tip: 6, r1: [0.06, 0.26, 0.5], r2: [0.35, 0.8, 1], r3: [0.01, 0.03, 0.09] }, p: [0.53, 0.385, 1.12], g: [[0.53, 0.385]] },
  tulpar: { arka: { tip: 2, r1: [0.2, 0.42, 0.72], r2: [0.85, 1, 1], r3: [0.03, 0.12, 0.32] }, p: [0.6, 0.37, 1.14], g: [[0.76, 0.34]] },
  karakoncolos: { arka: { tip: 2, r1: [0.08, 0.24, 0.45], r2: [0.6, 0.92, 1], r3: [0.01, 0.03, 0.1] }, p: [0.6, 0.44, 1.24], g: [[0.63, 0.437], [0.728, 0.453]] },
  tepegoz: { arka: { tip: 0, r1: [0.42, 0.22, 0.05], r2: [1, 0.68, 0.22], r3: [0.05, 0.03, 0.01] }, p: [0.56, 0.36, 1.12], g: [[0.592, 0.351]] },
  zumruduanka: { arka: { tip: 1, r1: [0.75, 0.12, 0.02], r2: [1, 0.6, 0.12], r3: [0.1, 0.01, 0.01] }, p: [0.5, 0.42, 1.2], g: [[0.61, 0.362]] },
  yelbegen: { arka: { tip: 1, r1: [0.5, 0.04, 0.08], r2: [1, 0.36, 0.05], r3: [0.05, 0, 0.02] }, p: [0.52, 0.42, 1.18], g: [[0.47, 0.25], [0.41, 0.29], [0.81, 0.437], [0.54, 0.5], [0.23, 0.445]] },
  sahmeran: { arka: { tip: 3, r1: [0.02, 0.34, 0.36], r2: [0.3, 1, 0.8], r3: [0, 0.05, 0.1] }, p: [0.5, 0.38, 1.08], g: [[0.475, 0.379], [0.565, 0.375]] },
  albasti: { arka: { tip: 4, r1: [0.42, 0.02, 0.28], r2: [1, 0.12, 0.4], r3: [0.03, 0, 0.05] }, p: [0.48, 0.5, 1.32], g: [[0.44, 0.5], [0.513, 0.497]] },
  erlik: { arka: { tip: 4, r1: [0.6, 0.07, 0.02], r2: [1, 0.4, 0.06], r3: [0.04, 0, 0.01] }, p: [0.52, 0.45, 1.22], g: [[0.51, 0.452], [0.572, 0.447]] },
};

// ---------- ortak ----------
// Ekran oranı -> dünya: (0.5, 0.5) ekranın ortası
const yer = (u, v, z = 0) => { const { W, H } = boyut(); return dunya(u * W, v * H, z); };
// Ekran yüksekliğinin f katı, z derinliğinde kaç dünya birimi
const boyY = (f, z = 0) => { const { H, F } = boyut(); return f * H * (S.kam.z - z) / F; };
const boyX = (f, z = 0) => { const { W, F } = boyut(); return f * W * (S.kam.z - z) / F; };
const kamKur = (o = {}) => { tw(S.kam, { x: 0, y: 1.7, z: 5.2, zoom: 1, don: 0, sin: 1, ox: 0, oy: 0, tam: 0, ...o }, 0); kameraAyarla(); };
const arka = (o) => { S.arka = { mx: 0.5, my: 0.55, hiz: 1, oran: 1, ...o, r1: [...o.r1], r2: [...o.r2], r3: [...(o.r3 || [0.02, 0.02, 0.04])] }; return S.arka; };
const karart = (v, ms = 400) => tw(S.son, { karart: v }, ms, 'io');
const enCok = (soz, ms) => Promise.race([soz, new Promise((r) => setTimeout(r, ms))]);

function yazi(html, ms = 3000, { ust = false, cls = '' } = {}) {
  if (S.atla > 1) return;
  const y = $('snYazi'); y.className = `sn-yazi ${ust ? 'ust' : ''} ${cls}`;
  y.innerHTML = html ? `<span style="--ms:${Math.round(ms * S.k())}ms">${html}</span>` : '';
}
// f ara sahnesini oynatır. kisa: düello içi kesme; dokununca kararmadan hızlanır
let oynayan = 0;
async function oynat(f, { kisa = false } = {}) {
  const s = $('sinema'), d = $('snGec'), bu = ++oynayan;
  s.className = kisa ? 'kisa' : ''; s.hidden = false; d.hidden = kisa; yazi('');
  let bitti = false; // sahne bittikten sonra gelen dokunuş hızlı sarmayı açık bırakmasın
  const gec = () => { if (bitti || bu !== oynayan || S.atla > 1 || !S.var) return; if (kisa) { S.atla = 3.5; return; } $('snYazi').innerHTML = ''; s.classList.add('kara'); S.atla = 90; };
  d.onclick = (e) => { e.stopPropagation(); gec(); };
  s.onclick = kisa ? gec : null;
  try { await f(); } catch (e) { console.warn('ara sahne', e); }
  bitti = true; const atlandi = S.atla > 9; S.atla = 1; yazi('');
  if (atlandi) { s.classList.add('acil'); setTimeout(() => { if (bu === oynayan) s.hidden = true; }, 380); } else if (bu === oynayan) s.hidden = true;
}

// ---------- canlı başlık ----------
let sahne = null, sira = 0;
export function sahneEkran(scr) {
  if (scr !== 'title' && scr !== 'paket') sahne = null;
  if (!S.var) return;
  if (scr === 'title') { baslat(); baslik(); } else if (scr === 'paket') { baslat(); paketSahnesi(); } else if (scr === 'duel') baslat(); else if (scr !== 'sinema') { sira++; durdur(); }
}
const KAYA = 4.35; // uçurumun dünya genişliği (z = -2.2)
// Uçurumdaki kurt; döndürdüğü nesneyle açılış da oynar
function kurtKoy() {
  const z = -2.2, q = yer(0.6, 0.555, z), b = kuklaUlu(); b.olc = KAYA / 6.7;
  levha({ doku: `${G}arena/b_kaya.webp`, x: q[0], y: q[1], z: z - 0.02, w: KAYA, h: KAYA * 0.818, ax: 0.64, ay: 0.318, etek: 0.34, isikli: 0.5, renk: [0.86, 0.94, 1] });
  const a = aktorKoy('p', 'gokboru', b); Object.assign(a, { x: q[0], z, y: q[1] - yerY(z), gol: 0, kenar: [0.55, 0.85, 1, 0.42], isi: 0.9 });
  isik(q[0] + 1.6, q[1] + 1.4, z + 0.8, [0.6, 0.85, 1], 0.26, 2.2);
  return a;
}
export function ulu(a, ms = 2600) {
  tw(a, { mix: 1 }, 300); bekle(260).then(() => ses('uluma', { guc: 0.8 }));
  for (let i = 0; i < 4; i++) bekle(420 + i * 330).then(() => { if (S.aktor[a.yan] === a) halka(agiz(a), [0.45, 0.8, 1], { boy: 1.9 + i * 0.45, ms: 1100, alfa: 0.5 - i * 0.06 }); });
  return bekle(ms).then(() => tw(a, { mix: 0 }, 480));
}
// Ayın önünden geçen Tulpar
function tulparGec() {
  const d = doku(`${G}canavar/tulpar_s.webp`), z = -6.2, a = yer(-0.2, 0.47, z), b = yer(1.25, 0.3, z), l = levha({ doku: d, x: a[0], y: a[1], z, w: 1.5, h: 1.5, renk: [0.1, 0.2, 0.32], alfa: 0.95 });
  tw(l, { x: b[0], y: b[1] }, 7000, 'dz').then(l.sil);
  her((t) => { l.h = 1.5 * (1 + 0.1 * Math.sin(t * 9)); l.don = 0.2 + Math.sin(t * 1.3) * 0.05; kareBasi(() => parca({ n: 0.35, p: [l.x - 0.4, l.y, z], yay: [0.2, 0.15, 0.02], omur: [1, 2], boy: [0.07, 0.02], renk: [[0.8, 1, 1], [0.4, 0.8, 1]], hucre: H8.isik, sur: 1 })); return true; }, 7);
}
const surekli = (ort, f) => { let s = S.t + ort * 0.6; return her(() => { if (S.t > s) { s = S.t + rst(0.7, 1.3) * ort; f(); } return true; }); };

export async function baslik() {
  if (!S.var || sahne === 'baslik') return;
  sahne = 'baslik'; const bu = ++sira;
  if (S.arena?.ad === 'baslik' && S.arena.canli) return; // başka ekrandan dönüldü, sahne duruyor
  if (S.arena?.ad !== 'baslik' || !S.aktor.p) { // açılıştan geliyorsa sahne zaten kurulu
    sahneBosalt(); S.son.karart = 1;
    await enCok(Promise.all([temelHazir(), arenaYukle(ARENA.baslik), doku(`${G}arena/b_kaya.webp`).soz, kuklaYukle('gokboru'), kuklaUlu().saldir.d.soz]), 12000);
    if (bu !== sira) return;
    kamKur(); await arenaKoy(ARENA.baslik, 0); if (bu !== sira) return; kurtKoy(); karart(0, 900);
  }
  baslikCanli();
}
function baslikCanli() {
  const a = S.aktor.p; S.son.vin = 0.5; S.arena.canli = true;
  if (!S.sade) { const t0 = S.t; her(() => { const t = S.t - t0, q = Math.min(1, t / 3); S.kam.x = Math.sin(t * 0.21) * 0.1 * q; S.kam.y = 1.7 + Math.sin(t * 0.17) * 0.04 * q; S.kam.zoom = 1 + (0.5 - 0.5 * Math.cos(t * 0.13)) * 0.035; return true; }); }
  surekli(11, () => ulu(a, rst(2200, 3000))); surekli(19, tulparGec);
}

// ---------- paket ekranı ----------
export async function paketSahnesi() {
  if (!S.var || sahne === 'paket') return;
  sahne = 'paket'; sira++; sahneBosalt(); kamKur();
  arka({ tip: 0, r1: [0.05, 0.24, 0.25], r2: [0.95, 0.66, 0.24], r3: [0.012, 0.04, 0.05], my: 0.58, hiz: 0.8 }); S.son.karart = 1; karart(0, 500);
  await temelHazir(); if (sahne !== 'paket') return;
  const p = yer(0.5, 0.42);
  kaynak({ hiz: 9, p: [p[0], p[1] - 1.2, 0], yay: [1.3, 1.4, 0.6], v: [0, 0.3, 0], vr: [0.12, 0.12, 0], omur: [2.5, 5], boy: [0.06, 0.02], renk: [[1, 0.92, 0.65], [1, 0.7, 0.25]], hucre: H8.isik, girdap: 0.6, kon: 0.3 });
  kaynak({ hiz: 1.4, p: [p[0], p[1], 0], yay: [0.9, 1.1, 0.1], omur: [0.9, 1.5], boy: [0.12, 0.34], renk: [[1, 0.95, 0.75], [1, 0.85, 0.5]], hucre: H8.parilti, kon: 0.4 });
}
const pxYer = (el) => { const c = $('sahne').getBoundingClientRect(), r = el.getBoundingClientRect(); return dunya(r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top, 0); };
// Paketin yırtılması: ışık içeri toplanır, sonra patlar
export async function paketPatla(el) {
  if (!S.var) return;
  const p = pxYer(el), c = EL.altin; ses('paket');
  const h = { x: p[0], y: p[1], z: 0, guc: 9, yut: 0.15 }; if (S.arka) tw(S.arka, { hiz: 5 }, 900);
  kaynak({ hiz: 90, p, yay: [2, 2.6, 0.1], omur: [0.5, 0.9], boy: [0.08, 0.02], renk: [c.a, c.r], hucre: H8.isik, hedef: h, girdap: 1, sur: 1 }, 1);
  const g = kare(0, { x: p[0], y: p[1], z: -0.1, w: 1.5, h: 1.5, renk: c.r, alfa: 0 }); tw(g, { alfa: 1, w: 4.4, h: 4.4 }, 1250, 'i2'); await bekle(1300);
  yokEt(g, 500, { w: 7, h: 7 }); flas([1, 0.92, 0.7], 0.55, 420); sars(0.7); dalga(...p, { guc: 0.07, boy: 1 }); halka(p, c.a, { boy: 5, ms: 700 });
  parca({ n: 60, p, yay: [0.4, 0.6, 0.05], sac: [1, 4.6], omur: [0.7, 1.7], boy: [0.15, 0.03], renk: [[1, 1, 0.9], c.r], hucre: H8.yildiz, sur: 1.6 });
  parca({ n: 26, p, yay: [0.4, 0.6, 0.05], sac: [0.8, 3], omur: [0.9, 1.8], boy: [0.24, 0.18], renk: [[0.25, 0.75, 0.68], [0.1, 0.4, 0.4]], hucre: 44, ek: 0.1, don: [0, 6], vdon: [-7, 7], cek: 2.4, sur: 0.8 });
  if (S.arka) tw(S.arka, { hiz: 0.8 }, 900);
}
const NAD = { nadir: { r: [0.2, 0.55, 1], a: [0.8, 0.95, 1], k: [0.05, 0.2, 0.6] }, epik: { r: [1, 0.24, 0.16], a: [1, 0.8, 0.6], k: [0.5, 0.05, 0.05] }, efsanevi: { r: [1, 0.72, 0.2], a: [1, 0.97, 0.8], k: [0.7, 0.35, 0.05] } };
// Paketten çıkan kartın çevrilişi: nadirliğe göre büyür
export function kartAc(el, nad) {
  ses('cevir'); const c = NAD[nad]; if (!S.var || !c) return;
  const p = pxYer(el), ef = nad === 'efsanevi', ep = nad === 'epik', b = ef ? 2.2 : ep ? 1.5 : 1;
  bekle(170).then(() => {
    ses(ef ? 'efsane' : ep ? 'epik' : 'nadir'); parla(p, c.r, 1.7 * b, 500 + 250 * b); halka(p, c.a, { boy: 1.5 * b, ms: 420 + 140 * b });
    parca({ n: 14 * b * b, p, yay: [0.3, 0.42, 0.05], sac: [0.6, 2 * b], omur: [0.5, 1.2], boy: [0.13, 0.03], renk: [c.a, c.r], hucre: H8.yildiz, sur: 1.6 });
    if (!ef && !ep) return;
    const isn = levha({ doku: X('cember'), x: p[0], y: p[1], z: -0.1, w: 0.6, h: 0.6, ek: 1, renk: c.r }); her((t, dt) => { isn.don += dt * 1.5; }, 1.6); tw(isn, { w: 2.1 * b, h: 2.1 * b }, 600, 'o').then(() => yokEt(isn, 700));
    sars(ef ? 0.8 : 0.4); dalga(...p, { guc: ef ? 0.07 : 0.04, boy: 0.9 });
    if (!ef) return;
    flas(c.a, 0.45, 500); if (S.arka) { tw(S.arka, { r2: [1, 0.85, 0.4], r1: [0.3, 0.2, 0.05] }, 300).then(() => bekle(1500)).then(() => S.arka && tw(S.arka, { r2: [0.95, 0.66, 0.24], r1: [0.05, 0.24, 0.25] }, 1200)); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.2; serit({ omur: 1.1, tip: 0, renk: c.r, en: (v) => 0.02 + v * 0.22, alfa: (u) => 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.1)), zSira: -0.2, yol: (t) => { const q = a + t * 0.5; return [[p[0], p[1], -0.05, 1], [p[0] + Math.cos(q) * 3.4, p[1] + Math.sin(q) * 3.4, -0.05, 0]]; } }); }
    kaynak({ hiz: 26, p: [p[0], p[1] + 1.8, 0], yay: [1.4, 0.2, 0.1], v: [0, -0.7, 0], vr: [0.2, 0.3, 0], omur: [1.4, 2.4], boy: [0.1, 0.03], renk: [c.a, c.r], hucre: H8.yildiz, girdap: 0.8 }, 1.4);
  });
}

// ---------- düello içi küçük dokunuşlar ----------
// Oynanan kart ekrandayken arkasındaki ışık
export function kartIsigi(el, cevir) {
  if (!S.var) return;
  const { W, H, F } = boyut(), z = 1, c = EL[el] || EL.altin, p = dunya(W / 2, H * 0.5, z), b = Math.min(W * 0.6, 250) * (S.kam.z - z) / F, sr = 6;
  const g = kare(0, { x: p[0], y: p[1], z, w: b, h: b, renk: c.r, alfa: 0, zSira: sr }), y = kare(H8.parilti, { x: p[0], y: p[1], z, w: b, h: b, renk: c.a, alfa: 0, zSira: sr });
  const ms = cevir ? 1250 : 1000; tw(g, { w: b * 3.4, h: b * 3.8, alfa: 0.75 }, 380, 'o'); tw(y, { w: b * 4.4, h: b * 4.4, alfa: 0.6 }, 420, 'o'); her((t, dt) => { y.don += dt * 0.5; }, ms / 1000 + 0.6);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + rst(0, 0.4), u = b * rst(1.5, 2.6), e = b * rst(0.05, 0.14); serit({ omur: ms / 1000 + 0.25, tip: 0, renk: c.r, zSira: sr, en: (v) => e * (0.15 + v), alfa: (q) => 0.5 * Math.sin(Math.PI * Math.min(1, q)), yol: (t) => { const q = a + t * 0.35; return [[p[0], p[1], z, 1], [p[0] + Math.cos(q) * u, p[1] + Math.sin(q) * u * 1.2, z, 0]]; } }); }
  parca({ n: 26, p: [p[0], p[1], z], yay: [b * 0.55, b * 0.75, 0.01], sac: [0.3, 1.3], omur: [0.6, 1.3], gec: [0.05, 0.5], boy: [b * 0.14, 0.02], renk: [c.a, c.r], hucre: H8.yildiz, sur: 1.4 });
  if (cevir) { flas(c.a, 0.3, 260); parca({ n: 16, p: [p[0], p[1], z], yay: [b * 0.4, b * 0.6, 0.01], sac: [0.8, 2.4], omur: [0.5, 1], boy: [b * 0.2, b * 0.1], renk: [[1, 0.9, 0.7], [0.8, 0.5, 0.2]], hucre: 44, ek: 0.4, don: [0, 6], vdon: [-7, 7], cek: 2 }); }
  bekle(ms).then(() => { yokEt(g, 320, { w: b * 6, h: b * 6 }); yokEt(y, 300, { w: b * 6, h: b * 6 }); parla([p[0], p[1], z], c.a, b * 2.4, 320); parca({ n: 30, p: [p[0], p[1], z], yay: [b * 0.3, b * 0.4, 0.01], sac: [1.4, 3.6], omur: [0.4, 0.8], boy: [b * 0.12, 0.02], renk: [c.a, c.r], hucre: H8.isik, sur: 2 }); });
}
// Alan kartı: ışık halkası ufka doğru yayılır, arena onun ardından değişir
export async function alanGec(el) {
  if (!S.var) return;
  const c = EL[el] || EL.altin; tw(S, { los: 0.5 }, 260); sars(0.5);
  for (let i = 0; i < 3; i++) bekle(i * 150).then(() => yerHalkasi(0.1, -1.5, i ? c.r : c.a, { boy: 9 + i * 2, ms: 1100 }));
  cember(0.1, -1.5, c.r, { boy: 5.4, ms: 1200, vdon: 1.4 }); sutun(0.1, -1.5, c, { ms: 900, en: 1.1, guc: 0.5, cem: 0 });
  kaynak({ hiz: 90, p: [0.1, 0.2, -1.6], yay: [2.6, 0.1, 2], v: [0, 2, 0], vr: [0.3, 1, 0], omur: [0.6, 1.4], boy: [0.1, 0.02], renk: [c.a, c.r], hucre: H8.isik, girdap: 1 }, 0.9);
  await bekle(520); flas(c.a, 0.42, 700); dalga(0.1, 1, -1.5, { guc: 0.06, boy: 1.1, ms: 900 }); tw(S, { los: 0 }, 900);
}
// Son vuruş: zaman yavaşlar, renkler çekilir. Süreler ağır çekimde beş kat uzar; bulanıklık ve parlama yalnız darbe anında sürsün, sahne net aksın
export function sonVurus() {
  if (!S.var || S.sade) return;
  S.hiz = 0.22; flas([1, 1, 1], 0.5, 75); ses('sonvurus'); muzikKis(0.04, 1500, 1400);
  Object.assign(S.son, { radyal: 0.8, kroma: 0.01, cizgi: 0.9, cizgiYon: -1, doy: 0.25 });
  tw(S.son, { radyal: 0, kroma: 0 }, 60, 'o2'); tw(S.son, { cizgi: 0, doy: 1 }, 420, 'i2');
  setTimeout(() => { if (S.hiz === 0.22) S.hiz = 1; }, 760 * k());
}

// ---------- düello girişi ----------
const gorulen = new Set();
export async function duelloGiris(R, arenaAd, ben) {
  if (!S.var || S.sade) { await wait(200); return; }
  await enCok(arenaKoy(ARENA[arenaAd], 0), 4000);
  const kisa = gorulen.has(R.id); gorulen.add(R.id);
  await oynat(async () => {
    if (kisa) { S.son.karart = 1; S.los = 0; await karsilasma(R, ben, 1250); } else if (R.boss) await bossGiris(R); else await genelGiris(R, ben);
  }, { kisa });
  if (S.kat) { S.kat = 0; katTemizle(1); S.arka = null; } kamSifirla(0); S.son.karart = 0; S.son.bant = 0; S.los = 0;
}
// Bölgeye varış: kamera arenaya süzülür, sonra iki taraf karşı karşıya
async function genelGiris(R, ben) {
  kamKur({ x: -0.55, y: 2.35, z: 6.6, zoom: 1.32, don: 0.025, sin: 1 }); S.son.karart = 1; S.son.bant = 0.2; S.los = 0;
  karart(0, 420); ses('davul'); const ms = 2500;
  bekle(260).then(() => yazi(`<b class="sn-ad">${esc(R.bolge)}</b><i class="sn-cizgi"></i>`, ms - 350, { ust: true }));
  await tw(S.kam, { x: 0, y: 1.7, z: 5.2, zoom: 1.06, don: 0 }, ms, 'io'); await karsilasma(R, ben, 1900);
}
// Bölünmüş ekran: altta baş canavarın, üstte rakip; ışık çizgisi ikisini ayırır
const RAKIP_FON = { avci: [0.52, 0.32, 0.06], aysu: [0.08, 0.24, 0.62], karakam: [0.36, 0.05, 0.46], ergene: [0.72, 0.22, 0.03], ayaz: [0.12, 0.42, 0.68], erlik: [0.8, 0.08, 0.02] };
async function karsilasma(R, ben, ms) {
  const m = MONSTERS[ben], q1 = SAHNE[ben]; if (!m || !q1) return;
  const c = EL[m.el] || EL.ak, rk = RAKIP_FON[R.id] || [0.5, 0.2, 0.1], bos = R.id === 'erlik', q2 = bos ? SAHNE.erlik : { p: [0.5, 0.45, 0.94], g: [] };
  const d1 = portre(ben), d2 = bos ? portre('erlik') : doku(`${G}rakip/${R.id}_p.webp`); await enCok(Promise.all([d1.soz, d2.soz]), 2500);
  S.kat = 1; kamKur(); S.son.bant = 0; arka({ tip: 7, r1: karis(c.k, c.r, 0.3).map((x) => x * 0.62), r2: rk, r3: [1, 0.96, 0.88], hiz: 1 }); karart(0, 90); flas([1, 0.96, 0.88], 0.5, 260);
  const kes = [0.34, 1, 0.67], h1 = boyY(q1.p[2] * 0.9), h2 = boyY(q2.p[2] * 0.94), a = yer(0.42, 0.695), b = yer(0.62, 0.27);
  const k1 = levha({ doku: d1, x: a[0] - 3.4, y: a[1], z: 0, w: h1 * 760 / 1064, h: h1, ax: q1.p[0], ay: q1.p[1], kes: [...kes, -1], yan: 0.14, renk: [1.06, 1.06, 1.08] }), k2 = levha({ doku: d2, x: b[0] + 3.4, y: b[1], z: 0, w: h2 * (bos ? 760 / 1064 : 700 / 980), h: h2, ax: q2.p[0], ay: q2.p[1], cevir: -1, kes: [...kes, 1], yan: 0.14, renk: [1.1, 1.06, 1.04] });
  const c0 = yer(-0.05, 0.313, 0.05), c1 = yer(1.05, 0.687, 0.05), t0 = S.t, sure = (ms + 900) / 1000; serit({ omur: sure, tip: 0, renk: [1, 0.95, 0.85], zSira: 0.2, en: 0.085, yol: (t) => { const u = Math.min(1, t / 0.14); return [0, 0.5, 1].map((v) => [lerp(c0[0], c1[0], u * v), lerp(c0[1], c1[1], u * v), 0.05, 1]); } });
  her(() => { const u = Math.random(), p = [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), 0.1], y = Math.random() < 0.5; kareBasi(() => parca({ n: 1, p, yay: [0.3, 0.08, 0.02], v: [y ? 0.9 : -0.9, y ? -0.5 : 0.7, 0], vr: [0.6, 0.6, 0], omur: [0.4, 0.9], boy: [0.1, 0.02], renk: y ? [c.a, c.r] : [[1, 0.95, 0.75], karis(rk, [1, 1, 1], 0.35)], hucre: H8.kivilcim, sur: 0.8 })); return S.t - t0 < sure - 0.2; });
  if (S.atla < 2) { const y = $('snYazi'); y.className = 'sn-yazi karsi'; y.style.setProperty('--ms', `${Math.round((ms + 500) * k())}ms`); y.innerHTML = `<div class="ks-ust"><b>${esc(R.ad)}</b><small>${esc(R.unvan)}</small></div><div class="ks-alt"><b>${esc(m.ad)}</b><small>${esc(m.unvan || T('Baş canavarın'))}</small></div><div class="ks-orta">VS</div>`; }
  ses('davul', { guc: 1.2 }); sars(0.45); await tw(k1, { x: a[0] }, 220, 'o5'); tw(k1, { x: a[0] + 0.18, w: k1.w * 1.05, h: h1 * 1.05 }, ms + 400, 'dz'); ses('davul', { guc: 1.3 }); sars(0.6); await tw(k2, { x: b[0] }, 220, 'o5'); tw(k2, { x: b[0] - 0.18, w: k2.w * 1.05, h: h2 * 1.05 }, ms + 200, 'dz');
  await bekle(200); gozler(k1, q1.g, karis(c.r, c.a, 0.3), 0.5); if (bos) gozler(k2, q2.g, [1, 0.14, 0.05], 0.55); ses('goz'); sars(0.3); await bekle(ms - 340);
  // iki yan açılır, arena görünür
  ses('sarj', { hiz: 1.6 }); tw(k1, { x: a[0] - 3, y: a[1] - 0.6, alfa: 0 }, 300, 'i2'); tw(k2, { x: b[0] + 3, y: b[1] + 0.6, alfa: 0 }, 300, 'i2'); tw(S.son, { radyal: 0.9 }, 260, 'i2'); await bekle(250);
  S.kat = 0; katTemizle(1); S.arka = null; S.son.radyal = 0; flas([1, 0.96, 0.88], 0.75, 420); sars(0.6); kamKur({ zoom: 1.12, sin: 0, tam: 1 }); await tw(S.kam, { zoom: 1 }, 420, 'o');
}
// Erlik'in sarayı: karanlıkta meşaleler tutuşur, taht belirir, gözler yanar
async function bossGiris(R) {
  kamKur({ x: 0.1, y: 1.9, z: 5.2, zoom: 1.12, sin: 1 }); S.los = 0.97; S.losRenk = [0.03, 0.005, 0.01]; S.son.karart = 1; S.son.bant = 0.22; await portre('erlik').soz;
  karart(0, 900); ses('gurultu'); yazi(T('Yerin yedi kat altı...'), 2600); tw(S.kam, { zoom: 1.24, y: 1.75 }, 6200, 'dz'); await bekle(1500);
  const mes = [[-1.55, -4.6], [1.8, -2.5], [-2.35, -3.4], [2.6, -4.8]];
  for (const [i, [x, z]] of mes.entries()) {
    const y = yerY(z) + 1.15; ses('alev', { guc: 0.6 + i * 0.1 }); parla([x, y, z + 0.1], EL.od.a, 1.6, 420); isik(x, y, z + 0.5, EL.od.r, 2.4, 1.9, 1.6); parca({ n: 5, p: [x, y + 0.2, z], yay: [0.12, 0.1, 0.02], omur: [0.7, 1.1], boy: [0.9, 1.3], renk: [[1, 1, 1], [1, 0.8, 0.7]], kare: 64, ek: 0.75 }); korlar([x, y, z], { n: 16 }); tw(S, { los: 0.97 - (i + 1) * 0.09 }, 260); await bekle(330);
  }
  // siluet, sonra gözler, sonra ateş
  const q = SAHNE.erlik, p0 = yer(0.5, 0.41, -0.4), h = boyY(1.02, -0.4), l = levha({ doku: portre('erlik'), x: p0[0], y: p0[1] - 0.35, z: -0.4, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], renk: [0.015, 0.005, 0.01], alfa: 0 });
  tw(l, { alfa: 1, y: p0[1] }, 900, 'o'); const hale = kare(0, { x: p0[0], y: p0[1], z: -0.6, w: 1, h: 1, renk: [1, 0.2, 0.05], alfa: 0 }); tw(hale, { w: 6, h: 6.5, alfa: 0.8 }, 1400, 'o'); await bekle(750);
  const L = gozler(l, q.g, [1, 0.12, 0.05], 0.42); ses('goz'); sars(0.3); await bekle(620);
  ses('kukreme_erlik'); sars(1); tw(l, { renk: [1.12, 1.04, 1.02] }, 420, 'o2'); flas([1, 0.35, 0.1], 0.42, 520); dalga(p0[0], p0[1], -0.4, { guc: 0.06, boy: 1.1, ms: 900 }); tw(S, { los: 0.42 }, 500);
  for (const x of [-1.3, 1.3]) kaynak({ hiz: 16, p: [x, -0.6, -0.7], yay: [0.5, 0.2, 0.1], v: [0, 0.8, 0], omur: [0.7, 1.2], boy: [1.3, 1.9], renk: [[1, 1, 1], [1, 0.7, 0.55]], kare: 64, ek: 0.7 }, 2.4);
  kaynak({ hiz: 60, p: [0, -0.6, 0.2], yay: [1.4, 0.3, 0.3], v: [0, 1.4, 0], vr: [0.3, 0.6, 0], omur: [1, 2.2], boy: [0.07, 0.02], renk: [[1, 0.8, 0.35], [1, 0.2, 0.05]], hucre: H8.kor, girdap: 1.2 }, 2.6);
  yazi(`<b class="sn-ad buyuk">${esc(R.ad)}</b><i class="sn-cizgi"></i><small>${esc(R.unvan)}</small>`, 2500); tw(l, { w: l.w * 1.07, h: l.h * 1.07 }, 2600, 'dz'); await bekle(2350);
  L.forEach((g) => yokEt(g, 300)); duman([p0[0], p0[1] - 0.6, 0], { n: 14, boy: 1.5, renk: [0.24, 0.06, 0.08], alfa: 0.9, yay: 1, sac: [0.2, 1.2] }); yokEt(hale, 500); tw(l, { alfa: 0 }, 520).then(l.sil); tw(S.son, { bant: 0 }, 600); tw(S, { los: 0 }, 900); await kamSifirla(900); S.losRenk = [0.02, 0.02, 0.05];
}
// Portrenin gözlerinde parlama; portreyle birlikte kayar
function gozler(l, nk, renk, boy = 0.5) {
  const L = nk.flatMap(([u, v]) => [kare(0, { renk, w: 0.02, h: 0.02 }), kare(H8.parilti, { renk: karis(renk, [1, 1, 1], 0.6), w: 0.02, h: 0.02 })].map((g, i) => { g.nk = [u, v]; g.tip = i; g.buy = 0; tw(g, { buy: 1 }, 260, 'geri'); return g; }));
  her((t) => { for (const g of L) { g.x = l.x + (g.nk[0] - l.ax) * l.w * l.cevir; g.y = l.y + (l.ay - g.nk[1]) * l.h; g.z = l.z; g.zSira = (l.zSira ?? l.z) + 0.01; g.w = g.h = boy * g.buy * (g.tip ? 1.7 : 1) * (0.9 + 0.12 * Math.sin(t * 21)); g.don = g.tip ? t * 0.4 : 0; } return true; }, 8);
  return L;
}

// ---------- destan hamlesi: kesme ----------
export async function destanGiris(e) {
  const m = MONSTERS[e.id], q = SAHNE[e.id], c = EL[e.el] || EL.ak, a = S.aktor[e.side], st = $('stage');
  const yaz = (ms) => { st.className = 'ult'; st.innerHTML = `<div class="ulttxt ${e.side}" style="--c:${elRenk(e.el)};--ms:${ms}ms"><small>${esc(m.ad)}</small><b>${esc(e.name || m.ult.ad)}</b></div>`; st.hidden = false; };
  const bit = () => { st.hidden = true; st.innerHTML = ''; };
  ses('destan_giris'); muzikKis(0.35, 1900, 1200);
  if (!S.var || S.sade || !a) { yaz(1500); await wait(1500); bit(); return; }
  await oynat(async () => {
    // güç toplama
    const dk = portre(e.id); tw(S, { los: 0.82 }, 280); tw(S.son, { radyal: 0.7 }, 520, 'i2'); topla(a, c, { ms: 520, n: 60, boy: 0.13 }); cember(a.x, a.z, c.r, { boy: 3, ms: 520, vdon: 4, ac: 260 }); odak(goz(a), { zoom: 1.75, q: 0.75, ms: 560, e: 'i2' }); sars(0.35);
    await bekle(560); await enCok(dk.soz, 900);
    // portre
    const son = { radyal: 0 }; S.kat = 1; const los = S.los; S.los = 0; kamKur(); arka(q.arka); flas(c.a, 0.6, 320); S.son.radyal = 0;
    const yon = e.side === 'p' ? 1 : -1, z = 0, p = yer(0.5 - yon * 0.03, 0.37, z), h = boyY(q.p[2], z), w = h * 760 / 1064, l = levha({ doku: dk, x: p[0] - yon * 2.4, y: p[1] - 0.1, z, w, h, ax: q.p[0], ay: q.p[1], cevir: yon, renk: [1.05, 1.05, 1.05] });
    const golge = [0, 1].map((i) => levha({ doku: dk, x: l.x, y: l.y, z: z - 0.05 - i * 0.02, w, h, ax: q.p[0], ay: q.p[1], cevir: yon, renk: c.r, ek: 0.9, alfa: 0.32 - i * 0.12 })); her(() => { const pay = 1 - 0.75 ** S.oran; golge.forEach((g, i) => { g.x += (l.x - yon * (0.12 + i * 0.12) - g.x) * pay; g.y = l.y; g.w = l.w * (1.03 + i * 0.03); g.h = l.h * (1.03 + i * 0.03); }); return true; }, 4);
    ses(`kukreme_${e.id}`); yaz(1900); sars(0.5); Object.assign(S.son, { cizgi: 0.55, cizgiYon: 0.02 }); tw(l, { x: p[0], y: p[1] }, 420, 'o5').then(() => tw(l, { x: p[0] + yon * 0.16, w: w * 1.07, h: h * 1.07 }, 1700, 'dz'));
    unsur(e.el, e.id, yon); await bekle(430); gozler(l, q.g, karis(c.r, c.a, 0.3), 0.55); ses('goz'); flas(c.a, 0.25, 260); sars(0.35);
    const pu = [l.x + (q.g[0][0] - l.ax) * l.w * yon, l.y + (l.ay - q.g[0][1]) * l.h, 0]; halka(pu, c.r, { boy: 3.4, ms: 700, alfa: 0.6 }); await bekle(980);
    // düelloya dönüş
    tw(S.son, { radyal: 1.2 }, 220, 'i2'); await tw(l, { w: l.w * 1.7, h: l.h * 1.7 }, 230, 'i2'); S.kat = 0; katTemizle(1); S.arka = null; tw(S.kam, { x: 0, y: 1.7, z: 5.2, zoom: 1.3, don: 0, sin: 0, ox: 0, oy: 0, tam: 1 }, 0); tw(S.son, { ...son, cizgi: 0 }, 260); S.los = los; flas(c.a, 0.6, 380); tw(S.kam, { zoom: 1 }, 520, 'o'); tw(S, { los: 0.35 }, 400); bit();
  }, { kisa: true });
  bit(); if (S.kat) { S.kat = 0; katTemizle(1); S.arka = null; kamSifirla(0); }
}
// Kesmede uçuşan element parçaları
function unsur(el, id, yon) {
  const alt = yer(0.5, 1.02), c = EL[el] || EL.ak, w = boyX(0.6), o = { p: alt, yay: [w, 0.2, 0.4], omur: [1, 2], girdap: 1 };
  if (el === 'od') { kaynak({ ...o, hiz: 16, v: [0, 1.6, 0], boy: [1.1, 1.6], renk: [[1, 1, 1], [1, 0.75, 0.6]], kare: 64, ek: 0.8, omur: [0.7, 1.1], alfa: 0.8 }, 2.2); kaynak({ ...o, hiz: 70, v: [0, 2.6, 0], vr: [0.5, 1, 0], boy: [0.08, 0.02], renk: [c.a, c.r], hucre: H8.kor }, 2.2); }
  else if (el === 'yer') { kaynak({ ...o, hiz: 22, v: [0, 2, 0], vr: [0.3, 1, 0], boy: [0.22, 0.2], renk: [[0.8, 0.66, 0.46], [0.5, 0.4, 0.28]], hucre: H8.tas, ek: 0, don: [0, 6], vdon: [-4, 4], cek: 0.6 }, 2.2); kaynak({ ...o, hiz: 40, v: [0, 1.6, 0], boy: [0.07, 0.02], renk: [c.a, c.r], hucre: H8.isik }, 2.2); }
  else if (id === 'karakoncolos') { const y = yer(0.5 - yon * 0.7, 0.4); kaynak({ hiz: 150, p: y, yay: [0.4, 2.6, 0.5], v: [yon * 5.5, -0.8, 0], vr: [1.6, 0.6, 0], omur: [0.7, 1.2], boy: [0.06, 0.05], boyR: 0.8, renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.isik, ger: 0.16, ek: 0.6 }, 2.2); kaynak({ hiz: 12, p: y, yay: [0.4, 2.4, 0.5], v: [yon * 3.6, -0.5, 0], vr: [1, 0.5, 0], omur: [1, 1.6], boy: [0.2, 0.18], renk: [[1, 1, 1], [0.7, 0.92, 1]], hucre: H8.kar, vdon: [-5, 5], ek: 0.4 }, 2.2); }
  else if (el === 'su') { kaynak({ ...o, hiz: 34, v: [0, 1.4, 0], vr: [0.2, 0.5, 0], boy: [0.14, 0.2], renk: [c.a, c.r], hucre: H8.kabarcik, omur: [1.2, 2.2] }, 2.2); kaynak({ ...o, hiz: 30, v: [0, 1, 0], boy: [0.07, 0.02], renk: [[0.8, 1, 0.9], [0.2, 1, 0.7]], hucre: H8.isik }, 2.2); }
  else if (el === 'kara') { kaynak({ ...o, hiz: 14, v: [0, 1.2, 0], boy: [0.7, 0.9], renk: [c.a, c.r], hucre: H8.ruh, alfa: 0.6 }, 2.2); kaynak({ ...o, hiz: 50, v: [0, 1.8, 0], vr: [0.4, 0.8, 0], boy: [0.08, 0.02], renk: [c.a, c.r], hucre: H8.kor }, 2.2); }
  else { const y = yer(0.5 - yon * 0.6, 0.3); kaynak({ hiz: 22, p: y, yay: [0.5, 2, 0.4], v: [yon * 2.6, 0.2, 0], vr: [1, 0.5, 0], omur: [1, 1.8], boy: [0.2, 0.18], renk: [[1, 1, 1], c.r], hucre: id === 'tulpar' ? H8.tuy : H8.yaprak, vdon: [-4, 4], don: [0, 6], ek: 0.2 }, 2.2); kaynak({ hiz: 60, p: y, yay: [0.5, 2.4, 0.4], v: [yon * 4, 0, 0], vr: [1.4, 0.4, 0], omur: [0.7, 1.3], boy: [0.07, 0.02], renk: [c.a, c.r], hucre: H8.isik, ger: 0.2 }, 2.2); }
}

// ---------- destan hamlesi: vuruş ----------
// Her canavarın kendi gösterisi; darbe indiği anda çözülür, toparlanma arkada sürer
// Ağızdan hedefe kıvrılan alev kolu: parçacık akışının altındaki parlak öz
function alevKol(f0, f1, kavis, ms, fz) {
  serit({ omur: ms / 1000, tip: 1, sik: 1.1, renk: [0.85, 0.2, 0.02], zSira: S.aktor.e.z + 0.15, en: (v) => 0.05 + v * 0.11, alfa: (u) => 0.55 * Math.min(1, u * 9) * Math.min(1, (1 - u) * 6),
    yol: (t) => { const a = f0(), b = f1(), q = Math.min(1, t / 0.3), P = []; for (let n = 0; n <= 18; n++) { const v = (n / 18) * q; P.push([lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 4 * kavis * v * (1 - v) + 0.03 * Math.sin(t * 13 + fz + v * 7) * v, lerp(a[2], b[2], v) + 0.05, 1]); } return P; } });
}
const on = (a, b, oran = 0.42) => { const g = (govde(a) + govde(b)) * oran; return { dx: b.x - a.x - a.cevir * g, dz: b.z - a.z + (a.yan === 'p' ? 0.3 : -0.25) }; };
const ses2 = (ad, ms, o) => bekle(ms).then(() => ses(ad, o));
const VUR = {
  // Dolunay doğar, kurt ulur, ruh sürüsü rakibin üstünden geçer
  async gokboru(a, b) {
    const u = kuklaUlu(), es = a.bilgi, c = EL.ak; a.bilgi = { ...es, saldir: u.saldir, pin: { ...es.pin, saldir: u.pin.saldir }, agiz: u.agiz, goz: u.goz };
    tw(S, { los: 0.72 }, 400); const x = a.yan === 'p' ? 1.6 : -1.2, hl = kare(0, { x, y: 1, z: -30, w: 20, h: 20, renk: [0.25, 0.6, 1], alfa: 0, gokte: 1 }), ay = levha({ doku: X('ay'), x, y: 0, z: -30, w: 11, h: 11, renk: [0.95, 1.1, 1.35], alfa: 0, gokte: 1 });
    tw(ay, { alfa: 1, y: 6.8 }, 1300, 'o'); tw(hl, { alfa: 0.95, y: 6.8, w: 28, h: 28 }, 1300, 'o'); odak(gogus(a), { zoom: 1.22, q: 0.3, ms: 600 }); await bekle(420);
    ulu(a, 1150); sutun(a.x, a.z, c, { ms: 1100, en: 0.7, guc: 0.4 }); await bekle(900); odak(gogus(b), { zoom: 1.15, q: 0.3, ms: 500 });
    ses('kosu'); D.ruhKosu('gokboru', a.cevir, [0.35, 0.8, 1], 6, { z: b.z + 0.5, ms: 760 }); await bekle(430);
    for (let i = 0; i < 4; i++) { const p = gogus(b); pence([p[0] + rst(-0.2, 0.2), p[1] + rst(-0.2, 0.2), p[2] + 0.1], c.r, { n: 3, boy: 1.3, aci: i % 2 ? -0.7 : -2.4, ms: 380 }); carp(b, 'ak', 0.4); ses('pence', { guc: 0.7 }); await bekle(120); }
    a.bilgi = es; a.mix = 0; await D.atil(a, b, { ms: 200, hazirlik: 90, yuk: 0.6, yak: 0.7, yaklas: 1.24 }); const p = gogus(b); pence(p, [0.4, 0.8, 1], { n: 4, boy: 2.1, aci: -0.75, ms: 230, ara: 26, en: 0.062 }); bekle(130).then(() => pence(p, [0.4, 0.8, 1], { n: 4, boy: 2, aci: -2.4, ms: 230, ara: 26, en: 0.062 })); carp(b, 'ak', 1.7); flas(c.a, 0.4, 300); D.birazdan(a, 260); yokEt(ay, 900); yokEt(hl, 900); tw(S, { los: 0 }, 900);
  },
  // Anka göğe çekilir, rakibin tepesinde küçük bir güneş büyütüp indirir
  async zumruduanka(a, b) {
    const c = EL.od, v = a.cevir; tw(S, { los: 0.66, losRenk: [0.16, 0.02, 0.01] }, 500); a.canli = 1.8; tw(a, { mix: 1 }, 200); ses('kanat'); odak(gogus(a), { zoom: 1.1, q: 0.3, ms: 400 }); a.iz = 0.7; parca({ n: 16, p: gogus(a), sac: [0.4, 1.8], omur: [0.8, 1.6], boy: [0.2, 0.12], renk: [[1, 0.9, 0.5], [1, 0.4, 0.1]], hucre: H8.tuy, ek: 0.3, girdap: 1, don: [0, 6], vdon: [-3, 3] }); await tw(a, { dy: a.yan === 'p' ? 1.5 : 1.0, dx: -v * 0.55, dz: -0.7 }, 520, 'o2'); a.iz = 0;
    const q0 = gogus(b), p0 = [q0[0] - v * 0.12, q0[1] + 1.75, q0[2] + 0.1], g = levha({ doku: X('gunes'), x: p0[0], y: p0[1], z: p0[2], w: 0.1, h: 0.1, ek: 0.35, zSira: 0.6, renk: [1.25, 1.12, 1] }), hl = kare(0, { x: p0[0], y: p0[1], z: p0[2], w: 0.2, h: 0.2, renk: [1, 0.32, 0.05], zSira: 0.59 }), l = isik(...p0, c.r, 0.5, 3);
    her((t, dt) => { g.don += dt * 0.7; l.x = hl.x = g.x; l.y = hl.y = g.y; l.z = g.z + 0.4; hl.w = hl.h = g.w * 2.4; return g.w > 0.02; }, 6); ses('sarj'); tw(S.son, { isi: 0.9 }, 700); tw(l, { guc: 3.4 }, 900);
    const h = { x: p0[0], y: p0[1], z: p0[2], guc: 9, yut: 0.25 }; kaynak({ hiz: 90, p: p0, yay: [2.2, 1.8, 0.4], omur: [0.5, 0.9], boy: [0.11, 0.03], renk: [c.a, c.r], hucre: H8.kor, hedef: h, girdap: 1.4, sur: 1 }, 0.95); isin(() => agiz(a), () => [g.x, g.y, g.z], c, { ms: 950, en: 0.12, ac: 160 }); odak([p0[0], p0[1] - 0.5, p0[2]], { zoom: 1.06, q: 0.45, ms: 700 }); her((t) => { sars(0.1 + t * 0.35); return t < 1; }); await tw(g, { w: 2.9, h: 2.9 }, 1000, 'io'); await bekle(150);
    const q = gogus(b); ses('dusus'); odak(q, { zoom: 1.24, q: 0.4, ms: 300 }); her(() => { kareBasi(() => parca({ n: 2, p: [g.x, g.y, g.z], yay: [0.7, 0.7, 0.05], omur: [0.4, 0.7], boy: [1.1, 0.5], renk: [[1, 1, 1], [1, 0.6, 0.5]], kare: 64, ek: 0.8, don: [0, 6] })); return g.y > q[1] + 0.1; }, 0.6); await tw(g, { x: q[0], y: q[1] + 0.1, z: q[2] + 0.2 }, 300, 'i2');
    g.w = g.h = 0.01; g.sil(); hl.sil(); l.guc = 0; l.sil(); carp(b, 'od', 2); flas([1, 0.6, 0.25], 0.6, 480); sars(1.4); parca({ n: 7, p: q, yay: [0.6, 0.4, 0.1], omur: [0.8, 1.3], gec: [0, 0.2], boy: [2.4, 4], renk: [[1, 1, 1], [1, 0.85, 0.75]], kare: 128, ek: 0.35, don: [0, 6] });
    const f = ayak(b); catla(f[0], f[2], { boy: 4.4, renk: c.r, ms: 2600 }); for (let i = 0; i < 2; i++) bekle(i * 120).then(() => yerHalkasi(f[0], f[2], i ? c.r : c.a, { boy: 7 + i * 2, ms: 800 })); dalga(...q, { guc: 0.1, boy: 1.3, ms: 850 }); for (let i = 0; i < 7; i++) { const an = (i / 7) * 6.283; bekle(60 + i * 25).then(() => parca({ n: 2, p: [f[0] + Math.cos(an) * 1.1, f[1] + 0.3, f[2] + Math.sin(an) * 0.6], yay: [0.1, 0.1, 0.02], omur: [0.8, 1.2], boy: [1.3, 1.8], renk: [[1, 1, 1], [1, 0.7, 0.6]], kare: 64, ek: 0.8 })); } kaynak({ hiz: 60, p: [0, 3, -1.4], yay: [2, 0.2, 1.6], v: [0, -1, 0], vr: [0.3, 0.3, 0], omur: [1, 2], boy: [0.07, 0.02], renk: [c.a, c.r], hucre: H8.kor, girdap: 1.2 }, 1.2);
    bekle(520).then(() => { tw(a, { dy: 0, dx: 0, dz: 0 }, 620, 'io').then(() => tw(a, { mix: 0, canli: 1 }, 260)); tw(S, { los: 0 }, 700).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); tw(S.son, { isi: 0 }, 900); kamSifirla(700); });
  },
  // Şifalı su yükselir; zümrüt yılanlar süzülüp rakibe dolanır
  async sahmeran(a, b) {
    const c = EL.sifa, z = EL.zehir; tw(S, { los: 0.55, losRenk: [0, 0.12, 0.14] }, 400); tw(a, { mix: 1 }, 260); odak(gogus(a), { zoom: 1.15, q: 0.3, ms: 500 }); ses('su'); const f = ayak(a); cember(f[0], f[2], [0.2, 1, 0.75], { boy: 3.4, ms: 1900, vdon: 1.2 });
    for (let i = 0; i < 3; i++) bekle(i * 170).then(() => yerHalkasi(f[0], f[2], i ? [0.2, 0.9, 0.7] : [0.8, 1, 0.95], { boy: 3 + i * 1.6, ms: 900 })); sutun(f[0], f[2], { r: [0.15, 0.95, 0.75], a: [0.8, 1, 0.95], k: [0, 0.4, 0.4] }, { ms: 1300, en: 0.85, guc: 0.5 });
    kaynak({ hiz: 60, p: [f[0], f[1] + 0.1, f[2] + 0.1], yay: [0.9, 0.05, 0.3], v: [0, 1.3, 0], vr: [0.15, 0.5, 0], omur: [0.8, 1.6], boy: [0.12, 0.16], renk: [[0.8, 1, 0.95], [0.2, 0.95, 0.7]], hucre: H8.kabarcik, girdap: 0.7 }, 1.1); await bekle(700); sifa(a, { ms: 900, n: 40 }); if (!b) { D.bitir(a, 300); tw(S, { los: 0 }, 600); return; }
    odak(gogus(b), { zoom: 1.12, q: 0.25, ms: 600 }); ses('tisla');
    for (let i = 0; i < 5; i++) { const fz = i * 1.4, kol = (i - 2) * 0.16, p0 = [a.x + a.cevir * 0.3, a.z], q0 = [b.x, b.z]; const yol = (v) => { const e = Math.min(1, v), x = lerp(p0[0], q0[0], e) + Math.sin(e * 9 + fz) * 0.16 * (1 - e * 0.4), zz = lerp(p0[1], q0[1], e) + kol + Math.cos(e * 8 + fz) * 0.14; if (v <= 1) return [x, yerY(zz) + 0.07 + Math.abs(Math.sin(e * 12 + fz)) * 0.04, zz + 0.12, 1]; const u = v - 1, an = u * 9 + fz; return [q0[0] + Math.cos(an) * govde(b) * 0.34, yerY(q0[1]) + 0.1 + u * 1.15, q0[1] + Math.sin(an) * 0.3 + 0.05, 1]; };
      bekle(i * 90).then(() => { serit({ omur: 1.9, tip: 1, sik: 2.4, renk: i % 2 ? [0.35, 1, 0.4] : [0.2, 0.95, 0.75], en: (v) => 0.075 * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07)) + 0.012, zSira: b.z + 0.3, yol: (t) => { const bs = t * 1.55, P = []; for (let n = 0; n <= 22; n++) P.push(yol(Math.max(0, Math.min(2, bs - (1 - n / 22) * 0.75)))); return P; } }); }); }
    await bekle(980); const p = gogus(b); duman(p, { n: 9, boy: 0.9, renk: [0.35, 0.8, 0.25], alfa: 0.75 }); isik(...p, z.r, 2.2, 1.5, 0.9); tw(b, { ton: [0.35, 1, 0.3, 0.45] }, 300).then(() => tw(b, { ton: [0.35, 1, 0.3, 0] }, 900)); parca({ n: 26, p, yay: [0.45, 0.4, 0.1], v: [0, 0.5, 0], omur: [0.7, 1.6], boy: [0.14, 0.2], renk: [z.a, z.r], hucre: H8.kabarcik }); sars(0.4);
    tw(S, { los: 0 }, 900).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); D.bitir(a, 350);
  },
  // Dev büyür, göğe sıçrar, bütün ağırlığıyla iner
  async tepegoz(a, b) {
    const c = EL.yer, f0 = ayak(a); odak(gogus(a), { zoom: 1.12, q: 0.25, ms: 400 }); tw(S, { los: 0.4 }, 400); ses('gurultu'); catla(f0[0], f0[2], { boy: 2.6, renk: c.r }); tw(a, { ton: [1, 0.35, 0.1, 0.3], mix: 1 }, 500); tamgalar(a, c, 12); her((t) => { sars(0.25 + t * 0.3); return t < 0.7; });
    kaynak({ hiz: 40, p: [f0[0], f0[1], f0[2]], yay: [1.2, 0.05, 0.4], v: [0, 1.4, 0], vr: [0.2, 0.7, 0], omur: [0.6, 1.1], boy: [0.2, 0.16], renk: [[0.8, 0.68, 0.5], [0.45, 0.36, 0.26]], hucre: H8.tas, ek: 0, don: [0, 6], vdon: [-4, 4] }, 0.8); await tw(a, { olc: 1.45 }, 700, 'geri');
    await tw(a, { ey: 0.8, ex: 1.12 }, 170, 'o2'); ses('atla'); duman(ayak(a), { n: 8, boy: 1, sac: [1, 2.4] }); tw(a, { ey: 1.12, ex: 0.94 }, 120); const h = on(a, b, 0.3); a.iz = 1; tw(a, { dx: h.dx, dz: h.dz }, 760, 'dz'); await tw(a, { dy: 4.4 }, 380, 'o2');
    const gl = dekal({ doku: doku(X('halka')), x: b.x, z: b.z, boy: 0.4, ek: 0, renk: [0, 0, 0], alfa: 0.85 }); tw(gl, { boy: 3.4 }, 480, 'i2'); odak(gogus(b), { zoom: 1.24, q: 0.45, ms: 380 }); await bekle(170); ses('dusus'); a.don = -a.cevir * 0.12; await tw(a, { dy: 0 }, 210, 'i2'); gl.sil();
    a.don = 0; a.ey = 0.8; a.ex = 1.15; tw(a, { ey: 1, ex: 1 }, 380, 'geri'); const f = ayak(b); carp(b, 'yer', 2); flas([1, 0.85, 0.55], 0.5, 380); sars(1.4); catla(f[0], f[2], { boy: 6.4, renk: [1, 0.55, 0.12], ms: 3400 }); for (let i = 0; i < 3; i++) bekle(i * 110).then(() => yerHalkasi(f[0], f[2], [1, 0.82, 0.5], { boy: 5 + i * 2.4, ms: 800 })); dalga(f[0], f[1] + 0.4, f[2], { guc: 0.1, boy: 1.3, ms: 850 });
    kayalar([f[0], f[1] + 0.05, f[2]], { n: 44, boy: 0.28, hiz: [2.4, 6.4] }); duman([f[0], f[1] + 0.1, f[2]], { n: 16, boy: 1.4, renk: [0.78, 0.66, 0.5], sac: [1, 3] });
    for (let i = 0; i < 6; i++) { const x = f[0] + (i - 2.5) * 0.46, zz = f[2] - 0.25 - Math.abs(i - 2.5) * 0.05, l = levha({ doku: `${G}arena/n_tas_demir.webp`, uv: [(i % 3) / 3, 0, 1 / 3, 1], x, y: yerY(zz) - 0.9, z: zz, w: 0.8, h: 1.1, ay: 0.9, don: (i - 2.5) * -0.16, isikli: 1, renk: [1.5, 1.2, 0.9] }); bekle(i * 18).then(() => tw(l, { y: yerY(zz) + 0.02 }, 200, 'geri')); bekle(1300).then(() => tw(l, { y: yerY(zz) - 1 }, 500, 'i2')).then(l.sil); }
    bekle(520).then(async () => { tw(a, { ton: [1, 0.35, 0.1, 0], olc: 1 }, 600); tw(S, { los: 0 }, 700); await D.yerine(a, 520); });
  },
  // Karanlık çöker; kızıl saçlar rakibi sarar, dev tırnaklar karanlığı yarar
  async albasti(a, b) {
    const kan = { r: [1, 0.12, 0.3], a: [1, 0.65, 0.75], k: [0.5, 0.01, 0.15] }; tw(S, { los: 0.93 }, 500); tw(S.son, { vin: 1.1, doy: 0.8 }, 500); ses('fisilti'); tw(a, { mix: 1 }, 300); odak(gogus(b), { zoom: 1.18, q: 0.35, ms: 900 }); const q = gogus(b), GZ = [];
    for (let i = 0; i < 12; i++) { const x = rst(-1.5, 1.5), y = rst(0.5, 3), bo = rst(0.7, 1.3); for (const d of [-0.075, 0.075]) { const g = kare(0, { x: x + d * bo, y, z: -5.5, w: 0.02, h: 0.02, renk: [1, 0.1, 0.18] }); GZ.push(g); bekle(i * 65).then(() => tw(g, { w: 0.24 * bo, h: 0.13 * bo }, 150, 'geri')); } } await bekle(520);
    ses('sarmal'); const TEL = 26, p0 = goz(a), gb = govde(b); for (let i = 0; i < TEL; i++) { const fz = i * 2.4, yn = i % 2 ? 1 : -1, uc = q[1] - 0.55 + (i / (TEL - 1)) * 1.05, kal = i % 4 ? 0.03 : 0.022, yay = rst(0.45, 0.95), don = rst(4.5, 7.5), ucx = rst(0.34, 0.46);
      serit({ omur: 1.75, tip: i % 4 ? 3 : 0, sik: 2, renk: [[0.55, 0.12, 0.02], [0.85, 0.04, 0.05], [1, 0.24, 0.05], [0.6, 0.02, 0.06]][i % 4], en: (v) => kal * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) ** 0.5, zSira: b.z + 0.25, alfa: (u) => Math.min(1, (1 - u) * 4),
        yol: (t) => { const uz = Math.min(1, t * (1.7 + (i % 5) * 0.12)), P = []; for (let n = 0; n <= 44; n++) { const v = (n / 44) * uz, e = Math.min(1, v / 0.58), an = Math.max(0, v - 0.5) * don * 2 * yn + fz, sar = Math.min(1, Math.max(0, v - 0.44) * 4), ss = sar * sar * (3 - 2 * sar), ser = 1 - ss;
          P.push([lerp(p0[0], q[0], e) + Math.sin(e * 6 + fz + t * 5) * 0.13 * ser + Math.cos(an) * gb * ucx * ss, lerp(p0[1] + 0.12, uc, e * e * (3 - 2 * e)) + Math.sin(e * 3.1) * yay * ser + Math.cos(e * 9 + fz - t * 6) * 0.05 * ser + Math.sin(an) * 0.05 * ss, lerp(p0[2], q[2], e) + 0.1 + Math.sin(an) * 0.15 * ss, 1]); } return P; } }); }
    await bekle(620); tw(b, { ton: [1, 0.1, 0.25, 0.4], ex: 0.92 }, 250); bogulma(b, kan, { ms: 500, n: 20 }); await bekle(220);
    for (let i = 0; i < 3; i++) { const p = gogus(b); ses('pence', { guc: 1.1 }); pence([p[0], p[1], p[2] + 0.3], [1, 0.16, 0.34], { n: 4, boy: [2, 2.1, 2.5][i], aci: [-0.7, -2.45, -1.57][i], ms: 220, ara: 24, en: 0.06, aralik: 0.2 }); sars(0.6); carp(b, 'kara', i === 2 ? 1.7 : 0.6); if (i < 2) await bekle(190); }
    flas([1, 0.2, 0.35], 0.4, 320); bosal(b, a, kan, { n: 60, ms: 900 }); tw(b, { ton: [1, 0.1, 0.25, 0], ex: 1 }, 700); GZ.forEach((g, i) => bekle(200 + i * 14).then(() => yokEt(g, 200))); tw(S, { los: 0 }, 900); tw(S.son, { vin: 0.55, doy: 1 }, 800); D.bitir(a, 600);
  },
  // Yedi ağızdan yedi alev: ilk vuruşta çözülür, kalanı sonraki hasarlarla akar
  async yelbegen(a, b) {
    const c = EL.od; tw(S, { los: 0.6, losRenk: [0.14, 0.02, 0.01] }, 400); const v = a.cevir; odak(gogus(a), { zoom: 1.12, q: 0.3, ms: 450 }); tw(a, { mix: 1, ey: 1.05 }, 260); tw(a, { dx: -v * (a.yan === 'p' ? 0.62 : 0.3), dz: a.yan === 'p' ? 0.25 : -0.2 }, 560, 'io'); ses('sarj'); topla(a, c, { ms: 620, n: 80, boy: 0.12 }); her((t) => { sars(0.15 + t * 0.4); return t < 0.6; }); await bekle(640); ses('kukreme_yelbegen');
    const AG = [[0.93, 0.36], [0.86, 0.25], [0.76, 0.17], [0.95, 0.48], [0.68, 0.12], [0.88, 0.57], [0.6, 0.2]], KV = [0.04, 0.16, 0.34, -0.08, 0.52, -0.2, 0.7], sn = 7 * 230 + 500; odak([(a.x + a.dx + b.x) / 2, 1, (a.z + b.z) / 2], { zoom: 0.98, q: 0.1, ms: 500 }); tw(S.son, { isi: 1.2 }, 300); const lh = isik(...gogus(b), c.r, 2.6, 2.4); lh.titre = 0.3; bekle(sn).then(lh.sil);
    AG.forEach(([u, w], i) => bekle(i * 70).then(() => { const s = () => nokta(a, u, w), t0 = S.t, n = [rst(-0.3, 0.3), lerp(-0.35, 0.45, i / 6)]; parla(s(), c.a, 0.9, 200); ses('alev', { guc: 0.5 });
      puskur(s, () => { const q = gogus(b), t = S.t - t0; return [q[0] + n[0] + Math.sin(t * 5 + i) * 0.12, q[1] + n[1] + Math.cos(t * 4 + i * 2) * 0.1, q[2]]; }, 'alev', { ms: sn - i * 60, guc: 0.6, kavis: KV[i], sik: 3.4, seyrek: 0.6 }); alevKol(s, () => { const q = gogus(b); return [q[0] + n[0], q[1] + n[1], q[2] + 0.1]; }, KV[i], sn - i * 60, i); }));
    await bekle(430); carp(b, 'od', 0.9); let i = 0; const vur = async () => { while (i++ < 6) { await bekle(230); const p = gogus(b); carp(b, 'od', 0.55 + i * 0.1, { p: [p[0] + rst(-0.35, 0.35), p[1] + rst(-0.3, 0.3), p[2]] }); } const p = gogus(b), f = ayak(b); parca({ n: 5, p, yay: [0.4, 0.3, 0.1], omur: [0.8, 1.2], gec: [0, 0.2], boy: [1.8, 2.8], renk: [[1, 1, 1], [1, 0.85, 0.75]], kare: 128, ek: 0.35, don: [0, 6] }); darbe(p, [1, 0.85, 0.5]); catla(f[0], f[2], { boy: 4.4, renk: c.r }); yerHalkasi(f[0], f[2], c.a, { boy: 6.5, ms: 800 }); sars(1.3); flas([1, 0.6, 0.25], 0.45, 420); dalga(...p, { guc: 0.07, boy: 1 }); tw(S, { los: 0 }, 800).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); tw(S.son, { isi: 0 }, 800); bekle(260).then(() => D.yerine(a, 520)); }; vur();
  },
  // Göğe tırmanış, bulutların arasından ışık gibi iniş
  async tulpar(a, b) {
    const c = EL.ak; a.canli = 1.9; tw(a, { mix: 1 }, 180); tw(S, { los: 0.45, losRenk: [0.1, 0.2, 0.35] }, 400); odak(gogus(a), { zoom: 1.12, q: 0.25, ms: 400 }); ses('kanat'); hortum(ayak(a)[0], a.z, { ms: 900, boy: 2.2 }); await tw(a, { dy: 0.5 }, 380, 'o2'); a.iz = 1; ses('atla'); parla(gogus(a), c.a, 2, 300, H8.yildiz); parca({ n: 26, p: gogus(a), sac: [0.6, 2.2], omur: [1, 2], boy: [0.22, 0.2], renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.tuy, ek: 0.15, girdap: 1, cek: 0.5, sur: 1.4, don: [0, 6], vdon: [-3, 3] });
    await tw(a, { dy: 5.2, dx: a.cevir * 0.4 }, 420, 'i2'); odak(gogus(b), { zoom: 1.05, q: 0.1, ms: 400 }); const f = ayak(b);
    for (let i = 0; i < 6; i++) bekle(i * 95).then(() => { const an = i * 1.05, x = f[0] + Math.cos(an) * 1.05, z = f[2] + Math.sin(an) * 0.7; sutun(x, z, c, { ms: 900, en: 0.2, guc: 0.45, cem: 0.8 }); ses('isik', { guc: 0.5, hiz: 0.9 + i * 0.08 }); }); cember(f[0], f[2], c.r, { boy: 4, ms: 1100, vdon: 2.4 }); await bekle(660);
    const g = on(a, b, 0.24); a.dx = g.dx - a.cevir * 1.5; a.dz = g.dz; a.don = -a.cevir * 0.7; odak(gogus(b), { zoom: 1.26, q: 0.4, ms: 260 }); ses('dusus'); const q0 = [a.x + a.dx, a.z + a.dz], t0 = S.t; serit({ omur: 0.75, tip: 0, renk: c.r, en: (v) => 0.42 * v, zSira: b.z + 0.1, yol: () => { const v = Math.min(1, (S.t - t0) / 0.2), x = a.x + a.dx, y = yerY(a.z + a.dz) + a.dy + 0.7; return [[q0[0] - a.cevir * 0.6, 6.4, q0[1], 0], [lerp(q0[0], x, 0.6), lerp(5, y, 0.6 * v), q0[1], 0.6], [x, y, a.z + a.dz, 1]]; } });
    await tw(a, { dx: g.dx, dy: 0.05 }, 200, 'i2'); carp(b, 'ak', 1.9); flas([0.85, 0.97, 1], 0.35, 380); sars(1.2); sutun(f[0], f[2], c, { ms: 1100, en: 0.62, guc: 0.42 }); yerHalkasi(f[0], f[2], c.a, { boy: 7, ms: 800 }); yerHalkasi(f[0], f[2], c.r, { boy: 5, ms: 1000 }); dalga(...gogus(b), { guc: 0.09, boy: 1.2, ms: 800 }); duman(f, { n: 10, boy: 1.1, renk: [0.85, 0.94, 1], sac: [1, 2.8] });
    parca({ n: 34, p: [f[0], f[1] + 1, f[2]], sac: [0.8, 3.2], omur: [1.2, 2.4], boy: [0.24, 0.2], renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.tuy, ek: 0.15, girdap: 1, cek: 0.6, sur: 1.4, don: [0, 6], vdon: [-3, 3] }); tw(a, { don: 0 }, 220); bekle(420).then(() => { tw(S, { los: 0 }, 700).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); D.yerine(a, 520); });
  },
  // Zemheri: her şey donar, tek yumrukta buz tuz olur
  async karakoncolos(a, b) {
    const c = EL.buz; tw(S, { los: 0.5, losRenk: [0.03, 0.08, 0.16] }, 500); tw(S.son, { kal: [0.02, 0.05, 0.1], doy: 0.7, vin: 0.8 }, 500); ses('ruzgar', { guc: 1.1 }); tw(a, { mix: 1 }, 260); odak(gogus(b), { zoom: 1.08, q: 0.2, ms: 700 }); const r = S.ruzgar; S.ruzgar = 2; const v = a.cevir;
    kaynak({ hiz: 260, p: [-v * 0.8, 1.6, -1.2], yay: [3, 1.6, 2.2], v: [v * 7, -1.4, 0], vr: [1.8, 0.9, 0], omur: [0.45, 0.8], boy: [0.05, 0.05], boyR: 0.7, renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.isik, ek: 0.5, ger: 0.4, girdap: 1.8 }, 1.7); kaynak({ hiz: 34, p: [-v * 0.8, 1.3, -1.4], yay: [2.8, 1.2, 1.8], v: [v * 5, -0.7, 0], vr: [1, 0.6, 0], omur: [0.6, 1], boy: [0.18, 0.15], renk: [[1, 1, 1], [0.75, 0.93, 1]], hucre: H8.kar, ek: 0.5, girdap: 1.6, vdon: [-5, 5] }, 1.7);
    const dn = D.dekalDon(b, 4.6, 2300); await bekle(520); ses('don'); tw(b, { don2: 1 }, 620); b.canli = 0; const f = ayak(b), B = [];
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, zz = f[2] + (i % 2 ? 0.22 : -0.2), l = levha({ doku: `${G}arena/n_buz.webp`, x: f[0] + u * govde(b) * 0.62, y: yerY(zz) - 0.05, z: zz, w: 0.75, h: 0.02, ay: 0.96, don: -u * 0.42, cevir: i % 2 ? 1 : -1, isikli: 1, alfa: 0.94, renk: [1.05, 1.1, 1.2] }); B.push(l); bekle(i * 45).then(() => tw(l, { h: rst(1, 1.5) * (1.15 - Math.abs(u) * 0.4), w: rst(0.8, 1) }, 240, 'geri')); } sars(0.5); await bekle(760);
    S.ruzgar = r; tw(S, { los: 0.75 }, 200); await bekle(180); await D.atil(a, b, { ms: 170, hazirlik: 220, yuk: 0.15, yak: 0.72, yaklas: 1.28 }); const p = gogus(b); ses('cam'); b.don2 = 0; b.canli = 1; carp(b, 'buz', 1.9); flas([0.85, 0.97, 1], 0.6, 420); sars(1.3); dalga(...p, { guc: 0.09, boy: 1.2, ms: 750 }); B.forEach((l) => l.sil());
    parca({ n: 60, p, yay: [0.5, 0.5, 0.1], sac: [1.4, 5], omur: [0.7, 1.5], boy: [0.26, 0.16], renk: [[1, 1, 1], [0.6, 0.88, 1]], hucre: H8.buz, ek: 0.25, don: [0, 6], vdon: [-9, 9], cek: 4.5, zemin: 0.35 }); parca({ n: 40, p, yay: [0.4, 0.4, 0.1], sac: [0.5, 2.4], omur: [0.8, 1.8], boy: [0.12, 0.03], renk: [[1, 1, 1], c.r], hucre: H8.parilti, sur: 1.4 }); duman(p, { n: 9, boy: 1.2, renk: [0.85, 0.94, 1], alfa: 0.6 });
    D.birazdan(a, 340); bekle(380).then(() => { sonSifirla(800); tw(S, { los: 0 }, 800).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); }); return dn;
  },
  // Yer yarılır, yeraltının dev eli rakibin ardından yükselip üstüne kapanır
  async erlik(a, b) {
    const c = { r: [1, 0.3, 0.08], a: [1, 0.85, 0.5], k: [0.6, 0.05, 0.02] }, dk = doku(`${G}arena/e_el.webp`); await enCok(dk.soz, 700); tw(S, { los: 0.7, losRenk: [0.12, 0.01, 0.02] }, 450); tw(a, { mix: 1 }, 280); ses('gurultu'); const p0 = asa(a); parla(p0, EL.kara.a, 1.4, 400); isik(...p0, EL.kara.r, 2, 1.6, 0.8); await bekle(330);
    const f = ayak(b), z = f[2] - 0.35; odak([f[0], f[1] + 1.1, f[2]], { zoom: 1.06, q: 0.3, ms: 600 }); catla(f[0], f[2], { boy: 5, renk: c.r, ms: 3600 }); cember(f[0], f[2], [1, 0.2, 0.1], { boy: 3.6, ms: 1700, vdon: -2 }); her((t) => { sars(0.5); return t < 0.9; }); kaynak({ hiz: 90, p: [f[0], f[1], z], yay: [0.8, 0.05, 0.2], v: [0, 2.4, 0], vr: [0.6, 1, 0], omur: [0.6, 1.3], boy: [0.12, 0.03], renk: [c.a, c.r], hucre: H8.kor, girdap: 1 }, 1.4); isik(f[0], f[1] + 0.5, f[2] + 0.6, c.r, 2.4, 2, 2); await bekle(260);
    // el yerden çıkar: görüntünün önce parmakları, sonra bileği görünür
    const l = levha({ doku: dk, x: f[0], y: yerY(z) + 0.02, z, w: 1.8, h: 0.01, ay: 1, uv: [0, 0, 1, 0.01], renk: [1.1, 1, 1] }), o = { v: 0.01, b: 2.57 }; her(() => { l.uv = [0, 0, 1, o.v]; l.h = o.b * o.v; return l.alfa > 0.01; }, 4); ses('yarilma'); await tw(o, { v: 1 }, 620, 'o'); her((t) => { l.don = Math.sin(t * 16) * 0.02; return t < 0.34; }); await bekle(340);
    ses('dusus'); l.zSira = f[2] + 0.4; tw(l, { w: 2.5 }, 170, 'i2'); await tw(o, { b: 1.1 }, 170, 'i2'); carp(b, 'kara', 2); flas([1, 0.35, 0.15], 0.5, 420); sars(1.4); dalga(f[0], f[1] + 0.5, f[2], { guc: 0.1, boy: 1.3, ms: 850 }); yerHalkasi(f[0], f[2], c.a, { boy: 7, ms: 800 }); kayalar([f[0], f[1] + 0.05, f[2]], { n: 26, boy: 0.24, hiz: [2, 5.6] }); duman([f[0], f[1] + 0.1, f[2]], { n: 12, boy: 1.2, renk: [0.3, 0.1, 0.1], sac: [1, 2.6] });
    // yakalanan ruhlar Erlik'e akar
    const h = { x: 0, y: 0, z: 0, guc: 7, yut: 0.25 }; her(() => { [h.x, h.y, h.z] = gogus(a); return true; }, 2); kaynak({ hiz: 20, p: gogus(b), yay: [0.5, 0.4, 0.1], sac: [0.8, 2], omur: [1, 1.5], boy: [0.5, 0.28], renk: [[0.8, 1, 0.92], [0.4, 1, 0.7]], hucre: H8.ruh, hedef: h, girdap: 1.6, sur: 1 }, 0.8);
    bekle(360).then(async () => { l.koz = [1, 0.35, 0.1, 0]; await tw(l, { koz: [1, 0.35, 0.1, 1.02] }, 700, 'dz'); l.sil(); }); bekle(500).then(() => { tw(S, { los: 0 }, 800).then(() => { S.losRenk = [0.02, 0.02, 0.05]; }); kamSifirla(700); D.bitir(a, 200); });
  },
};
export async function destanVur(yan, id) {
  const a = S.aktor[yan], b = S.aktor[yan === 'p' ? 'e' : 'p'];
  if (!S.var || !a || !VUR[id] || (!b && id !== 'sahmeran')) return wait(400);
  $('duel').classList.add('gizli');
  await VUR[id](a, b);
  if (id === 'sahmeran') $('duel').classList.remove('gizli');
}

// ---------- Erlik'in ikinci aşaması ----------
export async function faz2(sozler, degis) {
  if (!S.var || S.sade) { for (const s of sozler) { yazi(esc(s), 1700); $('sinema').hidden = false; await wait(1700); } $('sinema').hidden = true; yazi(''); await degis(); return; }
  const q = SAHNE.erlik, c = { r: [1, 0.22, 0.05], a: [1, 0.75, 0.4], k: [0.5, 0.03, 0.01] }, a = S.aktor.e; let degisti = false; const gec = async () => { if (!degisti) { degisti = true; await degis(); } };
  await oynat(async () => {
    // zaman ağırlaşır, Erlik doğrulur
    ses('gurultu'); tw(S, { los: 0.7 }, 400); tw(S.son, { doy: 0.45, vin: 0.95 }, 500); if (a) { odak(goz(a), { zoom: 1.5, q: 0.6, ms: 900 }); topla(a, c, { ms: 900, n: 70 }); tw(a, { olc: 1.12, ton: [1, 0.15, 0.05, 0.35] }, 900); } her((t) => { sars(0.25 + t * 0.35); return t < 0.9; }); await bekle(900);
    await enCok(portre('erlik').soz, 800); S.kat = 1; S.los = 0; tw(S.son, { doy: 1, vin: 0.7 }, 0); kamKur(); arka({ tip: 1, r1: [0.42, 0.03, 0.02], r2: [1, 0.3, 0.05], r3: [0.03, 0, 0.01], hiz: 0.8 }); flas(c.a, 0.5, 420); S.son.bant = 0.16;
    const p = yer(0.5, 0.36), h = boyY(1.18), l = levha({ doku: portre('erlik'), x: p[0], y: p[1] - 0.5, z: 0, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], renk: [0.12, 0.03, 0.03] }); tw(l, { y: p[1] }, 2600, 'o'); tw(l, { w: l.w * 1.12, h: h * 1.12 }, 4600, 'dz');
    const alt = yer(0.5, 1.02); kaynak({ hiz: 22, p: alt, yay: [boyX(0.6), 0.2, 0.3], v: [0, 1.8, 0], omur: [0.8, 1.3], boy: [1.3, 2], renk: [[1, 1, 1], [1, 0.65, 0.5]], kare: 64, ek: 0.75, alfa: 0.85 }, 6); kaynak({ hiz: 80, p: alt, yay: [boyX(0.6), 0.2, 0.4], v: [0, 2.6, 0], vr: [0.5, 1, 0], omur: [1.2, 2.4], boy: [0.08, 0.02], renk: [c.a, c.r], hucre: H8.kor, girdap: 1.2 }, 6);
    const L = gozler(l, q.g, [1, 0.14, 0.04], 0.6); ses('goz'); await bekle(300); yazi(esc(sozler[0] || ''), 2000); tw(l, { renk: [0.75, 0.5, 0.46] }, 1500); await bekle(1950);
    ses('kukreme_erlik'); yazi(esc(sozler[1] || ''), 1900); tw(l, { renk: [1.3, 0.95, 0.85] }, 420, 'o2'); sars(1.1); dalga(...p, { guc: 0.07, boy: 1.2, ms: 900 }); flas(c.r, 0.35, 400);
    kaynak({ hiz: 16, p: alt, yay: [boyX(0.55), 0.3, 0.3], v: [0, 2, 0], vr: [0.7, 0.6, 0], omur: [1.4, 2.4], boy: [0.55, 0.7], renk: [[0.85, 1, 0.92], [0.35, 1, 0.65]], hucre: H8.ruh, girdap: 1.8, alfa: 0.75 }, 3); await bekle(1050);
    // ekran çatlar, ardından yeraltı açılır
    const M = yer(0.5, 0.5, 0.6), C = []; for (let i = 0; i < 3; i++) { ses('catlak', { hiz: 1 + i * 0.1 }); sars(0.7 + i * 0.25); const cl = levha({ doku: X('catlak'), x: M[0] + (i - 1) * 0.25, y: M[1] + (i - 1) * -0.5, z: 0.6, w: 1.2, h: 1.2, ek: 1, renk: [1, 0.75, 0.4], don: i * 2.1 }); tw(cl, { w: 4.4 + i * 2, h: 4.4 + i * 2 }, 130, 'o'); C.push(cl); flas([1, 0.6, 0.3], 0.18, 160); await bekle(270); }
    ses('cam'); flas([1, 0.75, 0.5], 0.95, 700); sars(1.4); L.length = 0; katTemizle(1); S.kat = 0; S.arka = null; await gec();
    // yeni arena: kamera tepeden iner, ruhlar kalkar
    parca({ n: 40, p: [0, 1, 1], yay: [1.2, 1.4, 0.1], sac: [1, 4], omur: [0.7, 1.5], boy: [0.4, 0.2], renk: [[1, 0.7, 0.4], [0.7, 0.15, 0.05]], hucre: 44, ek: 0.4, don: [0, 6], vdon: [-7, 7], cek: 4 });
    kamKur({ x: 0.5, y: 2.9, z: 7, zoom: 1.35, don: -0.05 }); tw(S.son, { bant: 0.16 }, 0); ses('patla'); for (let i = 0; i < 5; i++) bekle(200 + i * 260).then(() => { const x = (i % 2 ? 1 : -1) * rst(0.9, 2), z = rst(-5, -1); sutun(x, z, c, { ms: 900, en: 0.35, guc: 0.8, cem: 1.2 }); catla(x, z, { boy: 2, renk: c.r, ms: 2400 }); sars(0.6); });
    kaynak({ hiz: 14, p: [0, 0.1, -2.5], yay: [2.4, 0.1, 2.4], v: [0, 1, 0], vr: [0.5, 0.4, 0], omur: [1.6, 2.8], boy: [0.5, 0.65], renk: [[0.85, 1, 0.92], [0.35, 1, 0.65]], hucre: H8.ruh, girdap: 1.6, alfa: 0.6 }, 2.4); await tw(S.kam, { x: 0, y: 1.7, z: 5.2, zoom: 1, don: 0, sin: 0 }, 2100, 'io');
    const e = S.aktor.e; if (e) { e.kenar = [0.25, 1, 0.72, 0.95]; tw(e, { mix: 1, olc: 1.08 }, 260); ses('kukreme_erlik', { hiz: 0.9 }); auraPatla(e, c, { boy: 3.4 }); halka(agiz(e), c.r, { boy: 3, ms: 600 }); sars(0.9); await bekle(620); tw(e, { mix: 0 }, 400); } tw(S.son, { bant: 0 }, 400);
  });
  await gec(); if (S.kat) { S.kat = 0; katTemizle(1); } S.arka = null; tw(S, { los: 0 }, 300); sonSifirla(300); kamSifirla(300);
}

// ---------- düello sonu ----------
export async function sonuc(won) {
  if (!S.var || S.sade) { await wait(300); return; }
  const a = S.aktor.p, b = S.aktor.e;
  if (won && a) {
    const c = EL.altin; odak(gogus(a), { zoom: 1.24, q: 0.5, ms: 700 }); tw(a, { mix: 1, canli: 1.6 }, 300); ses(`kukreme_${a.id}`); sutun(a.x, a.z, c, { ms: 1500, en: 0.9, guc: 0.5 }); cember(a.x, a.z, c.r, { boy: 3.6, ms: 1600 }); auraPatla(a, c, { boy: 3 }); for (let i = 0; i < 3; i++) bekle(i * 190).then(() => halka(agiz(a), c.r, { boy: 2.2 + i * 0.5, ms: 620, alfa: 0.6 }));
    kaynak({ hiz: 46, p: [0, 3, -0.6], yay: [1.8, 0.3, 1.4], v: [0, -0.8, 0], vr: [0.3, 0.3, 0], omur: [2, 3.2], boy: [0.11, 0.08], renk: [c.a, c.r], hucre: H8.yildiz, girdap: 1 }, 1.8); kaynak({ hiz: 16, p: [0, 3, -0.6], yay: [1.8, 0.3, 1.4], v: [0, -0.7, 0], vr: [0.4, 0.2, 0], omur: [2.4, 3.6], boy: [0.13, 0.12], renk: [[0.3, 0.95, 0.85], [0.9, 0.35, 0.25]], hucre: H8.petal, ek: 0, girdap: 1.2, don: [0, 6], vdon: [-4, 4] }, 1.8); await bekle(1500); tw(a, { mix: 0, canli: 1 }, 400);
  } else if (!won) { tw(S, { los: 0.6 }, 900); tw(S.son, { doy: 0.15, vin: 0.95 }, 900); if (b) { odak(gogus(b), { zoom: 1.2, q: 0.4, ms: 1100 }); tw(b, { olc: 1.1, mix: 1 }, 900); ses(`kukreme_${b.id}`, { hiz: 0.85 }); } kaynak({ hiz: 40, p: [0, 3, -0.4], yay: [1.9, 0.3, 1.4], v: [0.1, -0.6, 0], vr: [0.2, 0.2, 0], omur: [2.4, 4], boy: [0.05, 0.04], renk: [[0.7, 0.7, 0.72], [0.4, 0.4, 0.42]], hucre: H8.toz, ek: 0, girdap: 0.8 }, 2.4); await bekle(1500); }
}
// Yumuşak yer gölgesi
let golgeD = null;
function golgeDoku() {
  if (golgeD) return golgeD;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (golgeD = dokuTuval(c));
}
// Erlik'in sonu: ruhlar özgür kalır, bozkıra gün doğar
export async function final(takim = []) {
  if (!S.var || S.sade) { const s = $('sinema'); s.hidden = false; yazi(T('Bozkıra yeniden gün doğdu.'), 2400); await wait(2400); s.hidden = true; yazi(''); return; }
  const c = EL.altin, q = SAHNE.erlik; ses('gurultu');
  await oynat(async () => {
    await tw(S, { los: 1 }, 700); await Promise.all([enCok(portre('erlik').soz, 900), enCok(arenaYukle(ARENA.safak), 6000)]); S.kat = 1; S.los = 0; kamKur(); S.son.bant = 0.16; arka({ tip: 4, r1: [0.5, 0.05, 0.03], r2: [1, 0.35, 0.08], r3: [0.03, 0, 0.01], hiz: 1.3 }); S.son.karart = 1; karart(0, 600);
    const p = yer(0.5, 0.38), h = boyY(1.05), l = levha({ doku: portre('erlik'), x: p[0], y: p[1], z: 0, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], renk: [0.9, 0.7, 0.66], koz: [1, 0.5, 0.15, 0] }), L = gozler(l, q.g, [1, 0.2, 0.08], 0.5); her((t) => { l.don = Math.sin(t * 31) * 0.004 * Math.min(3, t); return true; }, 4.4);
    yazi(T('Erlik Han’ın tahtı yıkıldı,'), 2300); ses('kukreme_erlik', { hiz: 0.75 }); sars(0.6); await bekle(1500); L.forEach((g) => tw(g, { buy: 0 }, 900));
    // külden savruluş ve özgür kalan ruhlar
    ses('kul'); tw(l, { koz: [1, 0.55, 0.18, 1.02] }, 2700, 'dz'); kaynak({ hiz: 130, p: [p[0], p[1] - 0.2, 0.1], yay: [0.9, 1.5, 0.05], v: [0.5, 0.9, 0], vr: [0.5, 0.6, 0], omur: [1, 2.4], boy: [0.09, 0.02], renk: [c.a, [1, 0.3, 0.08]], hucre: H8.kor, girdap: 1.6 }, 2.6);
    await bekle(800); yazi(T('tutsak ruhlar göğe karıştı.'), 2500); ses('koro'); kaynak({ hiz: 20, p: [p[0], p[1] - 1.4, 0.1], yay: [1.1, 0.5, 0.2], v: [0, 1.9, 0], vr: [0.5, 0.6, 0], omur: [1.6, 2.6], boy: [0.55, 0.75], renk: [[0.95, 1, 0.95], [0.5, 1, 0.8]], hucre: H8.ruh, girdap: 1.7, alfa: 0.85 }, 2.6); if (S.arka) tw(S.arka, { r1: [0.5, 0.36, 0.14], r2: [1, 0.9, 0.55], r3: [0.2, 0.12, 0.04] }, 2200, 'io');
    await bekle(1300); for (let i = 0; i < 7; i++) { const x = p[0] + (i - 3) * 0.42; serit({ omur: 1.9, tip: 0, renk: [1, 0.86, 0.5], en: (v) => 0.1 + v * 0.3, alfa: (u) => 0.75 * Math.sin(Math.PI * Math.min(1, u)), t0: S.t + i * 0.09, yol: [[x * 0.4, p[1] - 3, 0.2, 1], [x * 2.2, p[1] + 3.4, 0.2, 0.3]] }); } await bekle(900); tw(S.son, { huzme: 0.9 }, 500); await tw(S.son, { flas: [1, 0.95, 0.8, 1] }, 620, 'i2');
    // şafak
    sahneBosalt(); S.son.flas = [1, 0.95, 0.8, 1]; S.son.bant = 0.16; await arenaKoy(ARENA.safak, 0); kamKur({ y: 2.3, z: 6.2, zoom: 1.2, oy: 10 }); muzik('zafer'); tw(S.son, { flas: [1, 0.95, 0.8, 0] }, 1500, 'o2'); tw(S.kam, { y: 1.7, z: 5.2, zoom: 0.98, oy: 58 }, 6800, 'io'); const gl = golgeDoku();
    const ekip = takim.filter((id) => MONSTERS[id]); await enCok(Promise.all(ekip.map(kuklaYukle)), 1500);
    const D3 = [[0, 0.4, 1.12], [-0.92, -1.5, 1.05], [1, -1.9, 1.05]]; ekip.slice(0, 3).forEach((id, i) => { const b = kuklaHazirla(id), [x, z, o] = D3[i], w = b.bekle.gen * b.olc * o; levha({ doku: b.bekle.d, x, y: yerY(z) - 0.25 + b.ucus, z, w, h: w, ax: b.bekle.ax, ay: b.bekle.ay, cevir: x > 0.5 ? -1 : 1, renk: [1.1, 0.95, 0.8], isikli: 0.4 }); dekal({ doku: gl, x, z: z - 0.02, boy: w * 0.95, ek: 0, renk: [0.1, 0.05, 0.03], alfa: 0.62 }); });
    kaynak({ hiz: 14, p: [-2, 1.6, 0], yay: [1.6, 1.4, 2], v: [0.9, -0.12, 0], vr: [0.3, 0.2, 0], omur: [3, 5], boy: [0.1, 0.09], renk: [[1, 0.8, 0.45], [1, 0.6, 0.35]], hucre: H8.petal, ek: 0.1, girdap: 1, don: [0, 6], vdon: [-3, 3] }); kaynak({ hiz: 16, p: [0, 0.8, 0], yay: [2, 1.4, 2], v: [0.2, 0.2, 0], omur: [3, 5], boy: [0.06, 0.02], renk: [[1, 0.95, 0.75], [1, 0.8, 0.45]], hucre: H8.isik, girdap: 0.6 });
    await bekle(900); yazi(T('Bozkıra yeniden gün doğdu.'), 2700, { ust: true }); await bekle(2700); ses('zafer_gong'); yazi(`<b class="sn-ad buyuk">${T('Destan tamamlandı')}</b><i class="sn-cizgi"></i><small>${T('Kopuzlar artık senin adını çalacak')}</small>`, 3600, { ust: true }); parca({ n: 50, p: [0, 1.6, 0.4], yay: [1.1, 0.4, 0.1], sac: [0.6, 2.4], omur: [1, 2.2], boy: [0.14, 0.03], renk: [c.a, c.r], hucre: H8.yildiz, sur: 1.2 }); await bekle(3300); tw(S.son, { bant: 0 }, 400);
  });
  if (S.arena?.ad !== 'safak') { sahneBosalt(); await enCok(arenaKoy(ARENA.safak, 0), 3000); }
}

// ---------- açılış filmi ----------
const ANAHTAR = 'destan.acilis';
export const acilisIzlendi = () => { try { return localStorage.getItem(ANAHTAR) === '1'; } catch { return true; } };
const MONTAJ = ['tepegoz', 'sahmeran', 'zumruduanka', 'yelbegen', 'tulpar'];
export async function acilis() {
  const bitir_ = () => { try { localStorage.setItem(ANAHTAR, '1'); } catch {} };
  if (!S.var) { bitir_(); return; }
  for (const s of document.querySelectorAll('.screen')) s.hidden = true;
  sahne = 'acilis'; const bu = ++sira; baslat(); sahneBosalt(); S.son.karart = 1; const kartlar = Object.keys(MONSTERS);
  await yukleGoster([temelHazir(), sesHazirla('acilis', 'menu'), doku(`${G}ui/sirt.webp`).soz, arenaYukle(ARENA.baslik), doku(`${G}arena/b_kaya.webp`).soz, kuklaYukle('gokboru'), kuklaUlu().saldir.d.soz, kuklaYukle('erlik'), doku(`${G}arena/e_agac.webp`).soz, doku(`${G}arena/e_el.webp`).soz, ...Object.keys(SAHNE).map((id) => portre(id).soz), ...kartlar.map((id) => resimYukle(`${G}canavar/${id}_k.webp`)), resimYukle(`${G}ui/logo.webp`), document.fonts?.load?.('700 24px "Alegreya SC"')], 'Destan Kartları');
  if (bu !== sira) return;
  if (S.sade) { kamKur(); await arenaKoy(ARENA.baslik, 0); kurtKoy(); karart(0, 600); await oynat(async () => { for (const t of ['Üstte mavi gök, altta yağız yer kılındığında, ikisinin arasında insanoğlu kılınmış.', 'Kamlar, destanların ruhlarını kartlara mühürledi.', 'Ama yerin yedi kat altında Erlik Han uyandı.']) { yazi(T(t), 5200); await bekle(5200); } }); bitir_(); sahne = null; return; }
  const yuz = (await Promise.all(kartlar.map(kartYuzu))).map(dokuTuval); if (bu !== sira) return yuz.forEach((d) => d.sil());
  const hiz = S.k; S.k = () => FILM_HIZ; // müzik bu tempoya göre yazıldı
  if (!dokunulduMu()) await kapi();
  muzik('acilis');
  const b0 = S.t, AK = 15.95 / 4, muhur = (i) => () => sMuhur(MUHUR[i], yuz[kartlar.indexOf(MUHUR[i][0])], i === 2);
  await oynat(async () => {
    for (const [t, f] of [[0, sGok], [10.45, () => sAgac(yuz)], [10.45 + AK, muhur(0)], [10.45 + AK * 2, muhur(1)], [10.45 + AK * 3, muhur(2)], [26.4, sMontaj], [30.9, sErlik], [37.05, sKarsi], [39.35, sLogo]]) {
      const fark = t / FILM_HIZ - (S.t - b0); window.__film?.push([t, +fark.toFixed(3)]); if (fark > 0.004) await bekle(fark * 1000); // sahneler müziğin ölçülerinde başlar
      if (t) muzikYer(t); await f();
    }
  });
  yuz.forEach((d) => d.sil());
  S.k = hiz; muzik(null); bitir_(); S.kat = 0;
  if (S.arena?.ad !== 'baslik') sahneBosalt(); // yarıda geçildiyse başlık kendi sahnesini kurar
  sahne = null;
}
const FILM_HIZ = 1.08;
// İlk girişte mühürlü kart: dokununca açılır, film başlar. Tarayıcılar sesi de ancak bu dokunuşla açar.
async function kapi() {
  S.kat = 0; S.son.bant = 0; S.son.flas = [0, 0, 0, 0]; kamKur({ zoom: 0.94 }); tw(S.kam, { zoom: 1 }, 1800, 'o'); arka({ tip: 0, r1: [0.03, 0.17, 0.2], r2: [0.9, 0.58, 0.2], r3: [0.004, 0.016, 0.024], my: 0.45, hiz: 0.7 }); S.son.karart = 1; karart(0, 900);
  const o = yer(0.5, 0.43), h = boyY(0.4), c = EL.altin, t0 = S.t, dis = levha({ doku: X('cember'), x: o[0], y: o[1], z: -0.3, w: h * 1.5, h: h * 1.5, ek: 1, renk: c.r, alfa: 0 }), hl = kare(0, { x: o[0], y: o[1], z: -0.2, w: h * 1.7, h: h * 1.9, renk: c.r, alfa: 0 }), kr = levha({ doku: doku(`${G}ui/sirt.webp`), x: o[0], y: o[1], z: 0, w: h * 0.714, h, alfa: 0, renk: [1.12, 1.12, 1.12] });
  tw(kr, { alfa: 1 }, 700, 'o'); tw(dis, { alfa: 0.6 }, 1400, 'o'); tw(hl, { alfa: 0.55 }, 1400, 'o'); const acik = { v: 1 };
  her(() => { const t = S.t - t0; if (!acik.v) return false; dis.don = t * 0.16; kr.y = o[1] + Math.sin(t * 1.5) * 0.035; kr.don = Math.sin(t * 0.8) * 0.018; kr.cevir = 0.985 + 0.015 * Math.cos(t * 1.1); hl.w = h * (1.7 + 0.12 * Math.sin(t * 2.2)); return true; }, 1e6);
  const ky = kaynak({ hiz: 16, p: [o[0], o[1] - 0.6, 0.1], yay: [1.1, 1.2, 0.4], v: [0, 0.35, 0], vr: [0.14, 0.14, 0], omur: [1.8, 3.6], boy: [0.07, 0.02], renk: [[1, 0.94, 0.7], c.r], hucre: H8.isik, girdap: 0.6 }, 1e6);
  const s = $('sinema'), y = $('snYazi'); s.className = 'kisa'; s.hidden = false; $('snGec').hidden = true; y.className = 'sn-yazi kapi'; y.innerHTML = `<button type="button" class="btn main">${T('Destanı aç')}</button><small>${T('Ses açıkken çok daha güzel')}</small>`; 
  await new Promise((r) => { s.onclick = r; addEventListener('keydown', r, { once: true }); }); s.onclick = null; y.innerHTML = ''; ses('davul', { guc: 1.2 }); bekle(260).then(() => ses('paket', { guc: 0.7 }));
  acik.v = 0; ky?.(); tamgaSac(o, c); tw(S.arka, { hiz: 5 }, 600, 'i2'); tw(dis, { w: h * 3, h: h * 3, don: dis.don + 1.4, alfa: 1 }, 760, 'i2'); tw(kr, { w: kr.w * 1.9, h: kr.h * 1.9 }, 760, 'i2'); tw(hl, { w: h * 5, h: h * 5, alfa: 1 }, 760, 'i2'); sars(0.4); await bekle(420); await tw(S.son, { flas: [1, 0.93, 0.7, 1] }, 340, 'i2');
  sahneBosalt(); S.son.karart = 1; S.son.flas = [1, 0.93, 0.7, 1]; await tw(S.son, { flas: [0.5, 0.2, 0.05, 0] }, 420, 'o2');
}
const tamgaSac = (p, c) => parca({ n: 26, p, yay: [0.3, 0.45, 0.05], sac: [0.6, 3], omur: [0.7, 1.4], boy: [0.3, 0.12], renk: [c.a, c.r], hucre: H8.tamga, sur: 1.5, vdon: [-2, 2] });
// Samanyolu'ndan aşağı, dolunayın önünde uluyan kurda
async function sGok() {
  kamKur(); await arenaKoy(ARENA.baslik, 0); const a = kurtKoy(); kamKur({ zoom: 2.05, oy: boyut().H * 0.52, x: -0.1 }); S.son.bant = 0.16; karart(0, 1800); ses('ruzgar', { guc: 0.6 });
  bekle(500).then(() => yazi(T('Üstte mavi gök,<br>altta yağız yer kılındığında'), 3700)); await bekle(700); tw(S.kam, { zoom: 1.06, oy: 0, x: 0 }, 6900, 'io'); await bekle(3700);
  yazi(T('ikisinin arasında<br>insanoğlu kılınmış.'), 3300); await bekle(2300); ulu(a, 2300); await bekle(700); sars(0.25); tw(S.kam, { zoom: 1.5, ox: -26, oy: -70 }, 2300, 'i2'); await bekle(1500); await tw(S.son, { flas: [0.75, 0.95, 1, 0.9] }, 620, 'i2');
}
// Hayat ağacının çevresinde dönen mühürlü kartlar
async function sAgac(yuzler) {
  sahneBosalt(); S.son.bant = 0.16; S.son.flas = [0.75, 0.95, 1, 0.9]; kamKur({ zoom: 1.3, oy: 60 }); arka({ tip: 6, r1: [0.03, 0.24, 0.3], r2: [0.3, 1, 0.75], r3: [0.005, 0.02, 0.06] }); tw(S.son, { flas: [0.75, 0.95, 1, 0] }, 900, 'o2'); tw(S.kam, { zoom: 1, oy: 0 }, 3300, 'io');
  const tb = yer(0.5, 0.74, -1.6), g = levha({ doku: doku(`${G}arena/e_agac.webp`), x: tb[0], y: tb[1], z: -1.6, w: 1.2, h: 1.2, ay: 0.93, renk: [1.1, 1.1, 1], sal: 0.03 }), hl = kare(0, { x: tb[0], y: tb[1] + 1.8, z: -1.7, w: 1, h: 1, renk: [0.35, 1, 0.6], alfa: 0.7 }); tw(g, { w: 3.7, h: 3.7 }, 1900, 'o'); tw(hl, { w: 7, h: 7 }, 2000, 'o'); ses('koro', { guc: 0.7 });
  kaynak({ hiz: 34, p: [tb[0], tb[1] + 1.6, -1.2], yay: [1.7, 1.5, 1], v: [0, 0.28, 0], vr: [0.2, 0.2, 0], omur: [1.6, 3.4], boy: [0.07, 0.02], renk: [[1, 1, 0.75], [0.45, 1, 0.6]], hucre: H8.isik, girdap: 0.8 }); kaynak({ hiz: 7, p: [tb[0], tb[1] + 2.6, -1.2], yay: [1.6, 0.6, 1], v: [0.1, -0.4, 0], vr: [0.2, 0.1, 0], omur: [2.4, 4], boy: [0.12, 0.11], renk: [[0.8, 1, 0.5], [0.5, 0.9, 0.4]], hucre: H8.yaprak, ek: 0.1, girdap: 1, don: [0, 6], vdon: [-3, 3] });
  const n = yuzler.length, K = yuzler.map((d) => levha({ doku: d, x: 0, y: -6, z: -1.6, w: 0.01, h: 0.01, alfa: 0 })), o = { r: 0.2, b: 0 }; bekle(500).then(() => { tw(o, { r: 1.32, b: 1 }, 1400, 'o'); }); const t0 = S.t;
  her(() => { const t = S.t - t0; K.forEach((l, i) => { const an = (i / n) * 6.283 + t * 0.95, s = Math.sin(an), cz = -1.6 + s * 1.25 * o.r, is = 0.72 + 0.4 * (s * 0.5 + 0.5); l.x = tb[0] + Math.cos(an) * o.r; l.z = cz; l.y = tb[1] + 1.45 + Math.sin(an * 2 + i) * 0.14 + (i % 2 ? 0.28 : -0.12); l.w = 0.62 * o.b; l.h = 0.866 * o.b; l.cevir = Math.max(0.08, 0.62 + 0.38 * Math.abs(Math.cos(an + t * 1.7 + i))); l.alfa = Math.min(1, o.b * 1.4); l.renk = [is, is, is + 0.02]; }); return true; });
  await bekle(600); yazi(T('Kamlar, destanların ruhlarını<br>kartlara mühürledi:'), 3000); await bekle(2560); ses('isik', { guc: 0.7 }); tw(S.kam, { zoom: 2.1, oy: 120 }, 470, 'i2'); await tw(S.son, { flas: [0.8, 0.95, 1, 0.85] }, 450, 'i2');
}
// Bir ruhun mühürlenmesi: dev ruh belirir, tamga çemberine çekilir; kart dönünce canavar karttadır
const MUHUR = [['gokboru', 'yol gösteren<br>Gökbörü’yü,'], ['albasti', 'gecelerin kâbusu<br>Albastı’yı,'], ['karakoncolos', 'zemheri devi<br>Karakoncolos’u...']];
async function sMuhur([id, soz], yuz, son) {
  const q = SAHNE[id], m = MONSTERS[id], c = EL[m.el], yon = id === 'albasti' ? -1 : 1, sirt = doku(`${G}ui/sirt.webp`);
  sahneBosalt(); S.son.bant = 0.16; kamKur({ zoom: 1.1 }); tw(S.kam, { zoom: 1 }, 3500, 'o'); arka({ ...q.arka, hiz: 0.8 }); S.son.flas = [...c.a, 0.7]; tw(S.son, { flas: [...c.a, 0] }, 460, 'o2');
  const p = yer(0.5, 0.34), kp = yer(0.5, 0.45), h = boyY(q.p[2] * 0.94), ch = boyY(0.4), l = levha({ doku: portre(id), x: p[0] - yon * 0.35, y: p[1], z: -0.3, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], cevir: yon, alfa: 0, ek: 0.3, renk: karis([1, 1, 1], c.a, 0.35) });
  tw(l, { alfa: 0.95, x: p[0] }, 620, 'o'); unsur(m.el, id, yon); gozler(l, q.g, karis(c.r, c.a, 0.3), 0.42); yazi(T(soz), 3150); ses(`kukreme_${id}`, { guc: 0.55, hiz: 0.9 }); sars(0.2);
  await bekle(980);
  const dis = levha({ doku: X('cember'), x: kp[0], y: kp[1], z: 0, w: ch * 0.5, h: ch * 0.5, ek: 1, renk: c.r, alfa: 0 }), ic = levha({ doku: X('cember'), x: kp[0], y: kp[1], z: 0.02, w: ch * 0.3, h: ch * 0.3, ek: 1, renk: karis(c.r, c.a, 0.5), alfa: 0 }), t0 = S.t;
  her(() => { const t = S.t - t0; dis.don = t * 0.9 * yon; ic.don = -t * 1.6 * yon; return true; }, 4); tw(dis, { w: ch * 2, h: ch * 2, alfa: 0.95 }, 560, 'o'); tw(ic, { w: ch * 1.42, h: ch * 1.42, alfa: 0.7 }, 640, 'o');
  const kr = levha({ doku: sirt, x: kp[0], y: kp[1], z: 0.1, w: ch * 0.2, h: ch * 0.28, alfa: 0, renk: [1.12, 1.12, 1.12] }); tw(kr, { alfa: 1, w: ch * 0.714, h: ch }, 420, 'geri'); ses('sarj', { guc: 0.8 });
  await bekle(260);
  // ruh, dönen şeritlerle karta akar
  for (let i = 0; i < 6; i++) { const b = S.t + i * 0.05; serit({ omur: 0.95, t0: b, tip: 0, renk: i % 2 ? c.a : c.r, en: (v) => 0.03 + 0.12 * Math.sin(Math.PI * v), alfa: (u) => Math.min(1, 1.6 * Math.sin(Math.PI * Math.min(1, u))), z: 0.2, yol: () => { const u = (S.t - b) / 0.95; return Array.from({ length: 16 }, (_, j) => { const s = Math.max(0, Math.min(1, u * 1.5 - j * 0.034)), r = 2.1 * (1 - s) ** 1.3, an = i * 1.047 + s * 5.4 * yon; return [kp[0] + Math.cos(an) * r, kp[1] + Math.sin(an) * r * 1.15, 0.2, 1]; }); } }); }
  const hd = { guc: 11, yut: 0.12, x: kp[0], y: kp[1], z: 0.2 }; kaynak({ hiz: 110, p: kp, once: (t, o) => { const b = rst(0, 6.283), R = rst(1.2, 2.2); o.p = [kp[0] + Math.cos(b) * R, kp[1] + Math.sin(b) * R, 0.15]; }, omur: [0.5, 0.8], boy: [0.05, 0.12], renk: [c.r, c.a], hucre: H8.isik, hedef: hd, sur: 1.2, kon: 0.2 }, 0.75);
  tw(S.son, { radyal: 0.5 }, 700, 'i2'); await tw(l, { w: l.w * 0.05, h: l.h * 0.05, x: kp[0], y: kp[1], don: yon * 1.7, alfa: 1 }, 820, 'i2');
  // mühür kapanır, kart döner
  l.sil(); S.son.radyal = 0; await tw(kr, { cevir: 0.05 }, 90, 'i2'); kr.doku = yuz; tw(kr, { cevir: 1, w: ch * 0.8, h: ch * 1.12 }, 330, 'geri'); ses('efsane', { guc: 0.6 }); ses('davul', { guc: 1.1 }); tamgaSac(kp, c); parla([kp[0], kp[1], 0.05], c.r, 3.4, 620); halka([kp[0], kp[1], 0.12], c.a, { boy: 4.4, ms: 560 }); dalga(...kp, { guc: 0.05, boy: 1.4, ms: 700 }); sars(0.6); flas(c.a, 0.42, 380); tw(dis, { w: ch * 3.6, h: ch * 3.6, alfa: 0 }, 760, 'o2'); tw(ic, { alfa: 0.25 }, 600, 'o2');
  await bekle(son ? 760 : 900); tw(kr, { don: -yon * 0.05 }, 380, 'io'); if (son) { tw(kr, { w: ch * 2.4, h: ch * 3.36 }, 560, 'i2'); await bekle(180); await tw(S.son, { flas: [1, 0.93, 0.7, 0.95] }, 380, 'i2'); return; }
  await bekle(170); tw(kr, { y: kp[1] + boyY(0.9), don: yon * 0.5 }, 330, 'i2'); await tw(S.son, { flas: [...c.a, 0.6] }, 300, 'i2');
}
// Canavarlar: davul vuruşlarıyla hızlı kesmeler
async function sMontaj() {
  for (const [i, id] of MONTAJ.entries()) {
    const q = SAHNE[id], m = MONSTERS[id], c = EL[m.el], yon = i % 2 ? -1 : 1; sahneBosalt(); S.son.bant = 0.16; kamKur(); arka(q.arka); S.son.flas = [...c.a, i ? 0.55 : 0.95]; tw(S.son, { flas: [...c.a, 0] }, 330, 'o2'); Object.assign(S.son, { cizgi: 0.5, cizgiYon: 0.02 * yon });
    const p = yer(0.5 - yon * 0.03, 0.4), h = boyY(q.p[2]), l = levha({ doku: portre(id), x: p[0] - yon * 1.7, y: p[1], z: 0, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], cevir: yon }); tw(l, { x: p[0] }, 240, 'o5').then(() => tw(l, { x: p[0] + yon * 0.12, w: l.w * 1.06, h: l.h * 1.06 }, 900, 'dz')); unsur(m.el, id, yon);
    ses('davul', { guc: 1.1 }); bekle(130).then(() => { gozler(l, q.g, karis(c.r, c.a, 0.3), 0.5); ses(`kukreme_${id}`, { guc: 0.6 }); }); sars(0.6); yazi(`<b class="sn-ad">${esc(m.ad)}</b>`, 860); await bekle(830);
  }
}
// Yeraltı: önce dev el, sonra Erlik
async function sErlik() {
  sahneBosalt(); S.son.bant = 0.16; kamKur({ zoom: 1.12 }); S.son.karart = 1; arka({ tip: 1, r1: [0.22, 0.015, 0.01], r2: [0.75, 0.16, 0.02], r3: [0.015, 0, 0.004], hiz: 0.55 }); karart(0, 900); ses('gurultu'); yazi(T('Ama yerin yedi kat altında'), 2300); tw(S.kam, { zoom: 1 }, 5600, 'o');
  const alt = yer(0.5, 1.04), hE = boyY(0.66, 0.3), l = levha({ doku: doku(`${G}arena/e_el.webp`), x: alt[0], y: alt[1] - hE, z: 0.3, w: hE * 0.7, h: hE, ay: 1, renk: [1.15, 1, 1] }); kaynak({ hiz: 60, p: alt, yay: [boyX(0.6), 0.2, 0.4], v: [0, 2.2, 0], vr: [0.5, 0.9, 0], omur: [1.2, 2.6], boy: [0.08, 0.02], renk: [[1, 0.8, 0.4], [1, 0.2, 0.04]], hucre: H8.kor, girdap: 1.2 }); kaynak({ hiz: 12, p: alt, yay: [boyX(0.6), 0.2, 0.3], v: [0, 1.2, 0], omur: [0.8, 1.3], boy: [1.2, 1.8], renk: [[1, 1, 1], [1, 0.6, 0.45]], kare: 64, ek: 0.75, alfa: 0.8 });
  await bekle(500); sars(0.7); ses('yarilma'); tw(l, { y: alt[1] + 0.1 }, 900, 'geri'); await bekle(1500); tw(l, { y: alt[1] - hE }, 520, 'i2'); await bekle(330);
  const q = SAHNE.erlik, p = yer(0.5, 0.36), h = boyY(1.18), e = levha({ doku: portre('erlik'), x: p[0], y: p[1] - 0.6, z: 0, w: h * 760 / 1064, h, ax: q.p[0], ay: q.p[1], renk: [0.02, 0.005, 0.005], alfa: 0 }); tw(e, { alfa: 1, y: p[1] }, 900, 'o'); await bekle(720); gozler(e, q.g, [1, 0.13, 0.04], 0.6); ses('goz'); sars(0.35); await bekle(420);
  yazi(T('Erlik Han uyandı.'), 2100); ses('kukreme_erlik'); tw(e, { renk: [1.2, 0.98, 0.92] }, 500, 'o2'); tw(e, { w: e.w * 1.08, h: h * 1.08 }, 2000, 'dz'); flas([1, 0.35, 0.1], 0.45, 500); sars(1.1); dalga(...p, { guc: 0.07, boy: 1.2, ms: 900 }); await bekle(1850); await karart(1, 200);
}
// Kurt ile Erlik karşı karşıya: ekran çapraz yarılır, bakışırlar, sonra tek çarpışma
async function sKarsi() {
  sahneBosalt(); S.son.bant = 0.16; kamKur(); arka({ tip: 7, r1: [0.08, 0.36, 0.7], r2: [0.85, 0.1, 0.03], r3: [1, 0.96, 0.88], hiz: 1 }); S.son.karart = 1; karart(0, 80);
  const q1 = SAHNE.gokboru, q2 = SAHNE.erlik, kes = [0.34, 1, 0.67], w = 760 / 1064, h1 = boyY(1.0), h2 = boyY(1.02), a = yer(0.43, 0.685), b = yer(0.6, 0.3);
  const k1 = levha({ doku: portre('gokboru'), x: a[0] - 3.4, y: a[1], z: 0, w: h1 * w, h: h1, ax: q1.p[0], ay: q1.p[1], kes: [...kes, -1], renk: [1.05, 1.08, 1.12] }), k2 = levha({ doku: portre('erlik'), x: b[0] + 3.4, y: b[1], z: 0, w: h2 * w, h: h2, ax: q2.p[0], ay: q2.p[1], cevir: -1, kes: [...kes, 1], renk: [1.15, 1, 0.96] });
  const c0 = yer(-0.05, 0.5 - 0.187, 0.05), c1 = yer(1.05, 0.5 + 0.187, 0.05), t0 = S.t; serit({ omur: 2.4, tip: 0, renk: [1, 0.95, 0.85], zSira: 0.2, en: 0.09, yol: (t) => { const u = Math.min(1, t / 0.14); return [[c0[0], c0[1], 0.05, 1], [lerp(c0[0], c1[0], u * 0.5), lerp(c0[1], c1[1], u * 0.5), 0.05, 1], [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), 0.05, 1]]; } });
  her(() => { const u = Math.random(), p = [lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), 0.1], y = Math.random() < 0.5; kareBasi(() => parca({ n: 2, p, yay: [0.3, 0.08, 0.02], v: [y ? 0.9 : -0.9, y ? -0.5 : 0.7, 0], vr: [0.6, 0.6, 0], omur: [0.4, 0.9], boy: [0.1, 0.02], renk: y ? [[0.85, 1, 1], [0.3, 0.75, 1]] : [[1, 0.85, 0.5], [1, 0.25, 0.05]], hucre: H8.kivilcim, sur: 0.8 })); return S.t - t0 < 2.2; });
  ses('davul', { guc: 1.2 }); sars(0.5); await tw(k1, { x: a[0] }, 230, 'o5'); tw(k1, { x: a[0] + 0.2, w: k1.w * 1.05, h: h1 * 1.05 }, 1700, 'dz'); ses('davul', { guc: 1.3 }); sars(0.6); await tw(k2, { x: b[0] }, 230, 'o5'); tw(k2, { x: b[0] - 0.2, w: k2.w * 1.05, h: h2 * 1.05 }, 1500, 'dz');
  await bekle(260); gozler(k1, q1.g, [0.2, 0.8, 1], 0.6); await bekle(170); gozler(k2, q2.g.map(([u, v]) => [u, v]), [1, 0.14, 0.05], 0.6); ses('goz'); sars(0.4); await bekle(560);
  ses('sarj', { hiz: 1.4 }); if (S.arka) tw(S.arka, { hiz: 2.4 }, 400, 'i2'); tw(k1, { x: a[0] + 0.5, y: a[1] + 0.3, w: k1.w * 1.25, h: k1.h * 1.25 }, 380, 'i2'); tw(k2, { x: b[0] - 0.5, y: b[1] - 0.3, w: k2.w * 1.25, h: k2.h * 1.25 }, 380, 'i2'); tw(S.son, { radyal: 1.5, kroma: 0.01 }, 380, 'i2'); await bekle(370);
  ses('patla', { guc: 1.3 }); sars(1.4); const o = yer(0.5, 0.5, 0.4); halka(o, [1, 1, 1], { boy: 6, ms: 600 }); parca({ n: 70, p: o, sac: [2, 7], omur: [0.3, 0.8], boy: [0.2, 0.03], renk: [[1, 1, 1], [1, 0.8, 0.4]], hucre: H8.kivilcim, ger: 0.3, sur: 1 }); await tw(S.son, { flas: [1, 1, 1, 1] }, 200, 'i2');
}
// Beyazdan başlığa: logo iner, oyunun ana ekranı aynı sahnede açılır
async function sLogo() {
  sahneBosalt(); S.son.flas = [1, 1, 1, 1]; kamKur(); await arenaKoy(ARENA.baslik, 0); const a = kurtKoy(); kamKur({ zoom: 1.12 }); a.mix = 1; ulu(a, 2600); tw(S.son, { flas: [1, 1, 1, 0] }, 1300, 'o2'); tw(S.kam, { zoom: 1 }, 4200, 'o'); ses('zafer_gong');
  if (S.atla < 9) { const y = $('snYazi'); y.className = 'sn-yazi logolu'; y.innerHTML = `<div class="logo"><img src="${G}ui/logo.webp" alt="Destan Kartları" width="900" height="520"></div><span class="alt" style="--ms:${Math.round(3300 * S.k())}ms">${T('Kutunu kuşan, destanını yaz.')}</span>`; }
  const o = yer(0.5, 0.17, 0.5); bekle(250).then(() => { parca({ n: 60, p: o, yay: [0.9, 0.35, 0.05], sac: [0.4, 2.2], omur: [0.9, 2], boy: [0.14, 0.03], renk: [EL.altin.a, EL.altin.r], hucre: H8.yildiz, sur: 1.4 }); parla(o, EL.altin.r, 3.4, 900); }); await bekle(3400);
}
// Sahneleri tek tek denemek için
export const parcalar = { oynat, sGok, sAgac, sMontaj, sErlik, sKarsi, sLogo };
