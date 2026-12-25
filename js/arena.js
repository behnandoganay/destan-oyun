// Arenalar: her biri gök, uzak dağlar, orta manzara, zemin, ayrı duran nesneler, hava ve renk ayarından oluşur.
import { S, yerY, isik, kaynak, her, parca, serit, rst, H8, suHalkasi } from './sahne.js';

const G = 'gorsel/arena/';
const g = (ad) => `${G}${ad}.webp`;
// Uzak ve orta manzara: görüntüdeki ufuk çizgisi kameranın göz hizasına (y = 1.7) denk getirilir
const uzak = (ad, or, ufuk, o = {}) => ({ doku: g(`${ad}_uzak`), x: 0, y: 1.7, z: -40, w: 31, h: 31 * or, ax: 0.5, ay: ufuk, ...o });
const orta = (ad, or, taban, o = {}) => ({ doku: g(`${ad}_orta`), x: 0, y: 0.98, z: -8.4, w: 10.4, h: 10.4 * or, ax: 0.5, ay: taban, isikli: 0.6, ...o });
// Zeminde duran nesne: ay = ayağının görüntüdeki yeri
const nes = (ad, x, z, w, or, o = {}) => ({ doku: g(ad), x, z, y: yerY(z) - 0.02, w, h: w * or, ax: 0.5, ay: 0.97, isikli: 1, ...o });

// Düello çemberi: üç boyutlu taşlar, alanın çevresinde
const taslar = (ad, n = 11) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 6.283 + 0.35 + Math.sin(i * 5.1) * 0.12, x = Math.cos(a) * 1.82, z = -1.55 + Math.sin(a) * 2.5, w = 0.3 + 0.1 * Math.sin(i * 3.7);
  return nes(`n_tas_${ad}`, x, z, w, 1, { uv: [(i % 3) / 3, 0, 1 / 3, 1], ay: 0.86, cevir: i % 2 ? 1 : -1 });
});

const hepsi = (...l) => l.flat();
const sabitIsik = (x, y, z, renk, guc, yar, titre = 0) => { const i = isik(x, y, z, renk, guc, yar); i.titre = titre; return i.sil; };

// ---------- hava olayları ----------
const atesBocegi = (renk = [1, 0.95, 0.45], hiz = 5) => kaynak({ hiz, p: [0, 1, -2], yay: [2.6, 0.8, 3.4], vr: [0.12, 0.1, 0.1], v: [0, 0.03, 0], omur: [2.5, 5], boy: [0.075, 0.03], renk: [renk, renk], hucre: H8.isik, girdap: 0.5, sur: 0.6, alfa: 0.95, kon: 0.3 });
const kor = (hiz = 16, renk = [[1, 0.7, 0.25], [1, 0.2, 0.05]], o = {}) => kaynak({ hiz, p: [0, 0.1, -2], yay: [2.8, 0.2, 3.6], v: [0.08, 0.55, 0], vr: [0.15, 0.3, 0.1], omur: [2, 4.5], boy: [0.05, 0.015], renk, hucre: H8.kor, girdap: 0.9, sur: 0.25, alfa: 1, ...o });
const alev = (x, y, z, boy, renk = [1, 1, 1], hiz = 7) => hepsi(
  kaynak({ hiz, p: [x, y + boy * 0.42, z], yay: [boy * 0.05, 0.01, 0.01], v: [0, 0.05, 0], omur: [0.7, 1.05], boy: [boy, boy * 1.05], boyR: 0.12, renk: [renk, renk], kare: 64, ek: 0.75, alfa: 0.75, kon: 0.25 }),
  kaynak({ hiz: 3, p: [x, y + boy * 0.5, z], yay: [boy * 0.14, 0.05, 0.02], v: [0.05, 0.6, 0], vr: [0.15, 0.25, 0.05], omur: [0.8, 1.8], boy: [0.045, 0.01], renk: [renk[2] > 0.99 ? [1, 0.7, 0.3] : renk, renk[2] > 0.99 ? [1, 0.25, 0.05] : renk], hucre: H8.kor, girdap: 1.2 }),
);
const sis = (renk, o = {}) => kaynak({ hiz: 0.9, p: [0, 0.35, -4], yay: [4.2, 0.25, 3], v: [0.16, 0, 0], vr: [0.08, 0.01, 0], omur: [6, 10], boy: [2, 3.2], renk: [renk, renk], hucre: H8.toz, alfa: 0.2, ek: 0.35, vdon: [-0.05, 0.05], don: [0, 6], kon: 0.4, ...o });
const kar = (hiz = 46) => kaynak({ hiz, p: [0.6, 3.4, -1.6], yay: [4, 0.4, 4.4], v: [-0.5, -0.65, 0], vr: [0.2, 0.2, 0.1], omur: [4, 6], boy: [0.05, 0.05], boyR: 0.7, renk: [[1, 1, 1], [0.85, 0.95, 1]], hucre: H8.isik, girdap: 0.7, alfa: 0.9, ek: 0.4, kon: 0.05 });
const yaprak = (renkler, hiz = 1.6) => kaynak({ hiz, p: [-2.4, 2.6, -2], yay: [2.6, 0.7, 3], v: [0.55, -0.4, 0], vr: [0.25, 0.12, 0.1], omur: [4, 6.5], boy: [0.1, 0.1], renk: renkler, hucre: H8.yaprak, girdap: 1.1, vdon: [-2.5, 2.5], don: [0, 6], alfa: 1, ek: 0, kon: 0.05 });
const ruh = (hiz = 0.7, renk = [[0.6, 1, 0.85], [0.3, 0.7, 1]], o = {}) => kaynak({ hiz, p: [0, 0.6, -5.4], yay: [4, 0.5, 1.6], v: [0.1, 0.32, 0], vr: [0.3, 0.12, 0], omur: [4, 7], boy: [0.5, 0.7], renk, hucre: H8.ruh, girdap: 0.45, sur: 0.2, alfa: 0.34, kon: 0.35, ...o });
// Aralıklı olay: ortalama her `ort` saniyede bir f çağrılır
const arada = (ort, f) => { let s = S.t + rst(0.4, 1) * ort; return her(() => { if (S.t > s) { s = S.t + rst(0.5, 1.5) * ort; f(); } return true; }); };
const kayanYildiz = () => {
  const x = rst(-13, 9), y = rst(9, 15), d = rst(0.7, 1.3), t0 = S.t;
  serit({ omur: 0.9, en: (v) => 0.09 * v, renk: [0.8, 0.95, 1], tip: 0, zSira: -45, yol: () => { const u = (S.t - t0) / 0.9; return [0, 0.25, 0.5, 0.75, 1].map((v) => { const q = Math.max(0, u * 1.2 - 0.35 * (1 - v)); return [x + q * 9 * d, y - q * 4.4 * d, -46, 1]; }); } });
};
const kivilcimYagmuru = (x, y, z) => parca({ n: 26, p: [x, y, z], yay: [0.1, 0.05, 0.05], sac: [0.6, 2.2], sacAci: [0.2, 2.9], omur: [0.5, 1.2], boy: [0.05, 0.02], renk: [[1, 0.9, 0.5], [1, 0.35, 0.05]], hucre: H8.kivilcim, ger: 0.9, cek: 3.2, zemin: 0.35 });

export const ARENA = {
  bozkir: {
    ad: 'bozkir', gok: g('gok_bozkir'), tas: 'bozkir', yildiz: 0.5, bulut: { doku: g('bulut_gece'), alfa: 0.72, sis: 0.25 },
    katman: [
      uzak('bozkir', 0.358, 0.66, { sis: 0.22 }), orta('bozkir', 0.4, 0.8),
      nes('n_balbal', -1.95, -4.6, 1.15, 1), nes('n_balbal', 2.35, -5.6, 1, 1, { cevir: -1 }),
      nes('n_ot', -1.7, -2.6, 1.7, 0.368, { sal: 0.12 }), nes('n_ot', 1.95, -1.5, 1.5, 0.368, { sal: 0.12, cevir: -1 }), nes('n_ot', 0.1, -6.6, 2.4, 0.368, { sal: 0.1 }),
      nes('n_ot', -1.25, 1.75, 1.7, 0.368, { sal: 0.14, bulan: 1.6 }), nes('n_ot', 1.35, 1.95, 1.6, 0.368, { sal: 0.14, bulan: 2, cevir: -1 }),
    ],
    zemin: { doku: g('bozkir_zemin'), olcek: 0.15, cim: 1 },
    renk: { hale: [0.16, 0.4, 0.46, 0.36], arkaIsik: [0.5, 0.85, 1, 0.38], ortam: [0.86, 0.95, 1.02], sis: [0.12, 0.3, 0.33], sisM: 0.75, kaz: [1.02, 1.05, 1.08], kal: [0, 0.005, 0.012], doy: 1.08, kont: 1.05 },
    golge: { x: -0.5, z: 0.16, koyu: 0.6 },
    hava: () => hepsi(atesBocegi([0.95, 1, 0.45], 6), sis([0.45, 0.75, 0.8]), yaprak([[0.55, 0.75, 0.6], [0.4, 0.6, 0.5]], 0.5), arada(7, kayanYildiz), sabitIsik(-3.2, 1.6, -7.6, [1, 0.62, 0.25], 0.8, 1.2, 0.12)),
  },
  gunduz: {
    ad: 'gunduz', gok: g('gok_gunduz'), tas: 'gunduz', bulut: { doku: g('bulut_gunduz'), alfa: 0.96, y: 0.6 },
    katman: [
      uzak('gunduz', 0.358, 0.66, { sis: 0.2 }), orta('gunduz', 0.4, 0.8, { isikli: 0.3 }),
      nes('n_balbal_g', -1.95, -4.6, 1.15, 1), nes('n_balbal_g', 2.35, -5.6, 1, 1, { cevir: -1 }),
      nes('n_ot_g', -1.7, -2.6, 1.7, 0.368, { sal: 0.12 }), nes('n_ot_g', 1.95, -1.5, 1.5, 0.368, { sal: 0.12, cevir: -1 }), nes('n_ot_g', 0.1, -6.6, 2.4, 0.368, { sal: 0.1 }),
      nes('n_ot_g', -1.25, 1.75, 1.7, 0.368, { sal: 0.14, bulan: 1.6 }), nes('n_ot_g', 1.35, 1.95, 1.6, 0.368, { sal: 0.14, bulan: 2, cevir: -1 }),
    ],
    zemin: { doku: g('gunduz_zemin'), olcek: 0.15, cim: 1 },
    renk: { hale: [0.86, 0.94, 0.86, 0.17], arkaIsik: [1, 1, 0.9, 0.2], flas: 0.62, ortam: [1.12, 1.1, 1.04], sis: [0.78, 0.86, 0.84], sisM: 0.45, kaz: [1.02, 1, 0.97], doy: 1.06, kont: 1.04, esik: 0.93, huzme: 0.25, huzmeP: [9.2, 13, -58] },
    golge: { x: -0.4, z: 0.2, koyu: 0.42 },
    hava: () => hepsi(kaynak({ hiz: 6, p: [-1, 1.2, -2], yay: [3, 1, 3], v: [0.3, 0.06, 0], vr: [0.1, 0.1, 0.1], omur: [4, 7], boy: [0.05, 0.05], renk: [[1, 1, 0.9], [1, 1, 0.85]], hucre: H8.isik, girdap: 0.6, alfa: 0.75, ek: 0.3, kon: 0.2 }), yaprak([[0.7, 0.9, 0.35], [0.85, 0.85, 0.3]], 0.9),
      kaynak({ hiz: 0.6, p: [-2.6, 1.7, -2.4], yay: [0.4, 0.8, 2.6], v: [0.6, -0.12, 0], vr: [0.2, 0.1, 0], omur: [5, 7], boy: [0.08, 0.08], renk: [[1, 0.75, 0.85], [1, 1, 1]], hucre: H8.petal, girdap: 0.9, vdon: [-2, 2], alfa: 1, ek: 0 })),
  },
  kaf: {
    ad: 'kaf', gok: g('gok_kaf'), tas: 'kaf', yildiz: 0.2, bulut: { doku: g('bulut_kaf'), alfa: 0.92, y: -0.4, hiz: 0.0026 },
    katman: [
      uzak('kaf', 0.517, 0.735, { sis: 0.16 }), orta('kaf', 0.533, 0.86),
      nes('n_zumrut', -1.9, -3.9, 1.25, 1, { etek: 0.12 }), nes('n_zumrut', 2.3, -5.2, 1.15, 1, { etek: 0.12, cevir: -1 }), nes('n_zumrut', 1.72, -0.7, 0.62, 1, { etek: 0.12 }), nes('n_zumrut', -1.35, 1.7, 0.85, 1, { etek: 0.12, bulan: 1.8, cevir: -1 }),
    ],
    zemin: { doku: g('kaf_zemin'), olcek: 0.15, lav: 0 },
    renk: { hale: [1, 0.86, 0.68, 0.5], arkaIsik: [1, 0.9, 0.7, 0.4], flas: 0.66, ortam: [1.08, 0.98, 0.94], sis: [0.98, 0.7, 0.48], sisM: 0.6, kaz: [1.05, 0.99, 0.95], doy: 1.08, kont: 1.04, esik: 0.9, huzme: 0.35, huzmeP: [-4.6, 3.4, -58] },
    golge: { x: 0.55, z: 0.14, koyu: 0.5 },
    hava: () => hepsi(sis([1, 0.86, 0.72], { hiz: 1.6, v: [0.42, 0, 0], alfa: 0.26 }), atesBocegi([0.35, 1, 0.7], 7), kaynak({ hiz: 7, p: [-1, 1.7, -2], yay: [3.4, 1.3, 3.4], v: [0.6, -0.1, 0], vr: [0.2, 0.1, 0], omur: [3, 5], boy: [0.04, 0.04], renk: [[1, 0.95, 0.85], [1, 0.9, 0.8]], hucre: H8.isik, girdap: 0.8, alfa: 0.8, ek: 0.5 }), sabitIsik(-1.9, 0.7, -3.6, [0.2, 1, 0.6], 0.55, 0.9, 0.05)),
  },
  yeralti: {
    ad: 'yeralti', gok: g('gok_yeralti'), tas: 'yeralti',
    katman: [
      uzak('yeralti', 0.467, 0.68, { isikli: 0 }), orta('yeralti', 0.45, 0.84),
      nes('n_dikit', -2, -3.8, 1.25, 1, { etek: 0.2, yan: 0.3 }), nes('n_dikit', 2.45, -5, 1.2, 1, { etek: 0.2, yan: 0.3, cevir: -1 }), nes('n_mesale', -1.5, -2.7, 0.62, 1.4), nes('n_mesale', 1.75, -4.4, 0.62, 1.4), nes('n_dikit', 1.5, 1.7, 0.95, 1, { etek: 0.2, yan: 0.3, bulan: 1.8, cevir: -1, y: -0.42 }),
    ],
    zemin: { doku: g('yeralti_zemin'), olcek: 0.15, lav: 1 },
    renk: { hale: [0.07, 0.012, 0.012, 0.6], arkaIsik: [1, 0.5, 0.2, 0.6], ortam: [1, 0.84, 0.82], sis: [0.42, 0.09, 0.05], sisM: 0.7, kaz: [1.08, 0.96, 0.93], kal: [0.012, 0, 0], doy: 1.06, kont: 1.06, isi: 0.35 },
    golge: { x: 0.5, z: 0.15, koyu: 0.7 },
    hava: () => hepsi(kor(20), sis([0.6, 0.18, 0.12], { alfa: 0.24, ek: 0.15 }), ruh(0.8, [[1, 0.55, 0.35], [1, 0.25, 0.2]]), alev(-1.5, 0.97, -2.68, 0.55), alev(1.75, 1.17, -4.38, 0.55), sabitIsik(-1.5, 1.2, -2.4, [1, 0.5, 0.15], 0.9, 0.9, 0.2), sabitIsik(1.75, 1.35, -4.1, [1, 0.5, 0.15], 0.9, 0.9, 0.2)),
  },
  gol: {
    ad: 'gol', gok: g('gok_gol'), yildiz: 0.3, bulut: { doku: g('bulut_gunduz'), alfa: 0.7, renk: [1, 0.95, 0.88], sis: 0.2 },
    katman: [
      uzak('gol', 0.358, 0.66, { sis: 0.25 }), orta('gol', 0.4, 0.8),
      nes('n_saz', -1.95, -2.9, 1.5, 0.733, { etek: 0.34, yan: 0.24, sal: 0.1 }), nes('n_saz', 2.5, -4.6, 1.5, 0.733, { etek: 0.34, yan: 0.24, sal: 0.1, cevir: -1 }), nes('n_nilufer', 0.25, -4.9, 0.9, 0.548, { ay: 0.55 }), nes('n_nilufer', 1.62, -0.9, 0.62, 0.548, { ay: 0.55, cevir: -1 }), nes('n_nilufer', -1.75, -1.2, 0.6, 0.548, { ay: 0.55 }), nes('n_saz', -1.55, 1.75, 1.2, 0.733, { etek: 0.34, yan: 0.24, sal: 0.12, bulan: 2, y: -0.4 }),
    ],
    zemin: { doku: g('gol_zemin'), olcek: 0.15, su: 1, son: -8.6 },
    renk: { hale: [0.8, 0.92, 0.88, 0.2], arkaIsik: [1, 1, 0.95, 0.24], flas: 0.72, ortam: [0.98, 1.02, 1.02], sis: [0.62, 0.8, 0.76], sisM: 0.5, kaz: [1, 1.02, 1.02], doy: 1.06, kont: 1.03, esik: 0.9, huzme: 0.3, huzmeP: [-3.4, 2.7, -58] },
    golge: { koyu: 0 },
    hava: () => hepsi(sis([0.9, 1, 0.98], { hiz: 1.3, alfa: 0.24 }), atesBocegi([0.6, 1, 0.95], 6), kaynak({ hiz: 5, p: [0, 0.3, -3], yay: [3, 0.12, 3.2], omur: [0.7, 1.6], boy: [0.12, 0.02], renk: [[1, 1, 0.9], [1, 1, 1]], hucre: H8.parilti, alfa: 0.9 }), arada(2.4, () => suHalkasi(rst(-1.8, 1.8), rst(-5, 1), rst(0.25, 0.6))), kaynak({ hiz: 0.5, p: [-2.4, 1.6, -2.4], yay: [0.4, 0.8, 2.6], v: [0.45, -0.18, 0], vr: [0.2, 0.1, 0], omur: [5, 7], boy: [0.09, 0.09], renk: [[1, 0.8, 0.9], [1, 0.7, 0.85]], hucre: H8.petal, girdap: 0.9, vdon: [-2, 2], alfa: 1, ek: 0 })),
  },
  orman: {
    ad: 'orman', gok: g('gok_orman'), tas: 'orman', yildiz: 0.2, bulut: { doku: g('bulut_gece'), alfa: 0.5, renk: [0.7, 1, 0.8] },
    katman: [
      uzak('orman', 0.467, 0.68, { z: -26, w: 21, h: 21 * 0.467, sis: 0.1 }), orta('orman', 0.467, 0.83),
      nes('n_agac', -2.35, -3.4, 2.9, 1, { etek: 0.07 }), nes('n_agac', 2.75, -5.2, 3, 1, { etek: 0.07, cevir: -1 }), nes('n_mesale_m', -1.42, -4.3, 0.6, 1.4), nes('n_mesale_m', 1.95, -2.6, 0.56, 1.4), nes('n_ot', -1.4, 1.75, 1.6, 0.368, { sal: 0.12, bulan: 1.8 }), nes('n_ot', 1.45, 1.95, 1.5, 0.368, { sal: 0.12, bulan: 2, cevir: -1 }),
    ],
    zemin: { doku: g('orman_zemin'), olcek: 0.15 },
    renk: { hale: [0.14, 0.36, 0.34, 0.42], arkaIsik: [0.6, 1, 0.95, 0.36], ortam: [0.88, 0.98, 0.96], sis: [0.16, 0.36, 0.32], sisM: 0.8, kaz: [0.98, 1.05, 1.02], kal: [0.004, 0.008, 0.012], doy: 1.02, kont: 1.06, huzme: 0.18, huzmeP: [-4.4, 9, -40] },
    golge: { x: 0.5, z: 0.15, koyu: 0.6 },
    hava: () => hepsi(sis([0.5, 0.85, 0.75], { hiz: 1.8, alfa: 0.26 }), sis([0.55, 0.35, 0.9], { hiz: 0.6, alfa: 0.2 }), atesBocegi([0.72, 0.45, 1], 6), ruh(0.6, [[0.6, 0.45, 1], [0.4, 0.9, 0.9]]), yaprak([[0.6, 0.45, 0.25], [0.5, 0.35, 0.2]], 1.4), alev(-1.42, 1.13, -4.28, 0.52, [0.85, 0.5, 1]), alev(1.95, 0.88, -2.58, 0.5, [0.85, 0.5, 1]), sabitIsik(-1.42, 1.35, -4, [0.65, 0.3, 1], 0.95, 0.9, 0.2), sabitIsik(1.95, 1.1, -2.3, [0.65, 0.3, 1], 0.95, 0.9, 0.2)),
  },
  ayaz: {
    ad: 'ayaz', gok: g('gok_ayaz'), tas: 'ayaz', yildiz: 0.4, bulut: { doku: g('bulut_gece'), alfa: 0.45, renk: [0.85, 0.95, 1.2], y: -0.6 },
    katman: [
      uzak('ayaz', 0.358, 0.66, { sis: 0.18 }), orta('ayaz', 0.417, 0.82),
      nes('n_cam', -2.2, -3.6, 1.9, 1.333, { etek: 0.2 }), nes('n_cam', 2.7, -5, 2, 1.333, { etek: 0.2, cevir: -1 }), nes('n_buz', 1.85, -1.8, 0.8, 1, { etek: 0.12 }), nes('n_buz', -1.65, -5.6, 1, 1, { etek: 0.12, cevir: -1 }), nes('n_buz', -1.5, 1.7, 0.8, 1, { etek: 0.12, bulan: 1.8, cevir: -1, y: -0.35 }),
    ],
    zemin: { doku: g('ayaz_zemin'), olcek: 0.15 },
    renk: { hale: [0.62, 0.8, 0.98, 0.24], arkaIsik: [0.85, 0.97, 1, 0.24], flas: 0.5, ortam: [0.92, 1, 1.08], sis: [0.5, 0.68, 0.86], sisM: 0.55, kaz: [0.97, 1.01, 1.05], doy: 1.04, kont: 1.04, esik: 0.92 },
    golge: { x: 0.5, z: 0.15, koyu: 0.42 },
    hava: () => hepsi(kar(), sis([0.85, 0.94, 1], { hiz: 1.4, v: [-0.5, 0, 0], alfa: 0.24 }), kaynak({ hiz: 2.5, p: [0.8, 2.8, -1], yay: [3, 0.4, 3], v: [-0.4, -0.5, 0], vr: [0.2, 0.15, 0.1], omur: [4, 6], boy: [0.1, 0.1], renk: [[0.9, 0.97, 1], [0.8, 0.95, 1]], hucre: H8.kar, girdap: 0.7, vdon: [-1, 1], alfa: 0.85, ek: 0.4 })),
  },
  demir: {
    ad: 'demir', gok: g('gok_demir'), tas: 'demir',
    katman: [
      uzak('demir', 0.467, 0.68, { z: -30, w: 24, h: 24 * 0.467, isikli: 0 }), orta('demir', 0.433, 0.83),
      nes('n_ors', -1.75, -3.4, 1.1, 0.625, { ay: 0.95 }), nes('n_ors', 2.05, -4.9, 1.1, 0.625, { cevir: -1, ay: 0.95 }), nes('n_mesale', -2.05, -5.4, 0.66, 1.4), nes('n_mesale', 1.7, -2.4, 0.58, 1.4),
    ],
    zemin: { doku: g('demir_zemin'), olcek: 0.15, lav: 0.7 },
    renk: { hale: [0.07, 0.022, 0.012, 0.66], arkaIsik: [1, 0.68, 0.25, 0.7], ortam: [1.04, 0.92, 0.84], sis: [0.42, 0.18, 0.08], sisM: 0.6, kaz: [1.05, 0.99, 0.93], doy: 1.04, kont: 1.05, isi: 0.25 },
    golge: { x: 0.45, z: 0.18, koyu: 0.62 },
    hava: () => hepsi(kor(14), sis([0.5, 0.3, 0.2], { alfa: 0.2, ek: 0.1 }), alev(-2.05, 1.32, -5.38, 0.58), alev(1.7, 0.9, -2.38, 0.52), arada(1.6, () => kivilcimYagmuru(rst(0, 1) < 0.5 ? -1.8 : 2, rst(0.95, 1.2), rst(0, 1) < 0.5 ? -3.3 : -4.8)), sabitIsik(-1.75, 1.2, -3.1, [1, 0.6, 0.2], 1, 0.9, 0.2), sabitIsik(2.05, 1.3, -4.6, [1, 0.6, 0.2], 1, 0.9, 0.2)),
  },
  saray: {
    ad: 'saray', gok: g('gok_saray'), tas: 'saray',
    katman: [
      uzak('saray', 0.467, 0.68, { z: -30, w: 24, h: 24 * 0.467, isikli: 0 }), orta('saray', 0.467, 0.84),
      nes('n_sutun', -2.35, -3.6, 1.25, 2.687, { ay: 0.965 }), nes('n_sutun', 2.75, -5, 1.25, 2.687, { ay: 0.965, cevir: -1 }), nes('n_mesale_k', -1.55, -4.6, 0.66, 1.4), nes('n_mesale_k', 1.8, -2.5, 0.6, 1.4),
    ],
    zemin: { doku: g('saray_zemin'), olcek: 0.15, lav: 0.35 },
    renk: { hale: [0.08, 0.012, 0.03, 0.55], arkaIsik: [1, 0.42, 0.4, 0.55], ortam: [1, 0.86, 0.94], sis: [0.26, 0.05, 0.12], sisM: 0.65, kaz: [1.05, 0.97, 1.02], kal: [0.008, 0, 0.01], doy: 1.05, kont: 1.06 },
    golge: { x: 0.5, z: 0.15, koyu: 0.7 },
    hava: () => hepsi(kor(10, [[1, 0.45, 0.3], [0.8, 0.1, 0.15]]), sis([0.6, 0.15, 0.25], { alfa: 0.24, ek: 0.15 }), ruh(1, [[1, 0.5, 0.45], [0.8, 0.25, 0.4]]), alev(-1.55, 1.24, -4.58, 0.58, [1, 0.72, 0.7]), alev(1.8, 0.93, -2.48, 0.54, [1, 0.72, 0.7]), sabitIsik(-1.55, 1.45, -4.3, [1, 0.35, 0.2], 1, 0.95, 0.2), sabitIsik(1.8, 1.15, -2.2, [1, 0.35, 0.2], 1, 0.95, 0.2)),
  },
};

for (const a of Object.values(ARENA)) if (a.tas) a.katman.push(...taslar(a.tas));

// Yeraltı kapıları açılınca: aynı mağara, daha kızgın ve ruhlarla dolu
ARENA.yeralti2 = {
  ...ARENA.yeralti, ad: 'yeralti2',
  renk: { ...ARENA.yeralti.renk, ortam: [0.98, 0.9, 0.92], manzara: [0.8, 0.62, 0.66], zemin: [0.86, 0.72, 0.74], kaz: [1.1, 0.94, 0.96], isi: 0.6 },
  hava: () => hepsi(ARENA.yeralti.hava(), kor(18), ruh(2.6, [[0.75, 1, 0.8], [0.4, 0.9, 0.7]], { alfa: 0.5 }), arada(3.2, () => { const x = rst(-2, 2); parca({ n: 18, p: [x, yerY(-6), -6], yay: [0.2, 0.05, 0.1], v: [0, 2.6, 0], vr: [0.6, 1, 0.2], omur: [0.6, 1.3], boy: [0.14, 0.04], renk: [[1, 0.75, 0.3], [1, 0.2, 0.05]], hucre: H8.kor, cek: 3 }); })),
};

// Ay ışığında göl: Aysu'nun mekânı (alan kartı oynanınca gün doğumundaki göle döner)
ARENA.golgece = {
  ...ARENA.gol, ad: 'golgece', gok: ARENA.bozkir.gok, bulut: ARENA.bozkir.bulut, yildiz: 0.5,
  renk: { hale: [0.14, 0.36, 0.46, 0.38], arkaIsik: [0.55, 0.88, 1, 0.36], ortam: [0.8, 0.94, 1.08], manzara: [0.42, 0.56, 0.72], zemin: [0.5, 0.68, 0.82], sis: [0.12, 0.3, 0.38], sisM: 0.6, kaz: [0.98, 1.04, 1.1], kal: [0, 0.004, 0.012], doy: 1.05, kont: 1.05 },
  hava: () => hepsi(sis([0.5, 0.8, 0.9], { hiz: 1.4, alfa: 0.24 }), atesBocegi([0.5, 0.9, 1], 8), kaynak({ hiz: 6, p: [0, 0.3, -3], yay: [3, 0.12, 3.2], omur: [0.7, 1.6], boy: [0.12, 0.02], renk: [[0.8, 0.95, 1], [0.6, 0.85, 1]], hucre: H8.parilti, alfa: 0.8 }), arada(2.4, () => suHalkasi(rst(-1.8, 1.8), rst(-5, 1), rst(0.25, 0.6))), arada(9, kayanYildiz)),
};

// Başlık ve açılış: bulut denizinin üstünde dev ay. Sinema kadrajı (kam.sin = 1) içindir
const bant = (y, z, w, uv, kay, o = {}) => ({ doku: g('bulut_gece'), x: 0, y, z, w, h: (w / uv) * 0.307, ay: 0.88, uv: [o.bas || 0, 0, uv, 1], kay, sis: 0.12, ...o });
ARENA.baslik = {
  ad: 'baslik', gok: g('gok_baslik'), gokOlc: 1.55, gokY: -31, gokA: 0.8, yildiz: 0.8,
  katman: [
    { doku: 'gorsel/efekt/parca.webp', uv: [0, 0, 0.125, 0.125], x: 5.1, y: -5.4, z: -57, w: 62, h: 62, ek: 1, renk: [0.32, 0.6, 0.85], alfa: 0.62 },
    { doku: 'gorsel/efekt/ay.webp', x: 5.1, y: -5.4, z: -56, w: 21, h: 21, renk: [1.12, 1.1, 1.06] },
    bant(-14.4, -50, 64, 1.7, 0.0011, { renk: [0.62, 0.86, 0.95], alfa: 0.92 }), bant(-11.2, -36, 48, 1.25, -0.0017, { renk: [0.74, 0.95, 1], bas: 0.4 }), bant(-8.6, -24, 36, 1.05, 0.0028, { renk: [0.86, 1, 1], bas: 0.15 }),
  ],
  renk: { ortam: [0.92, 1, 1.08], sis: [0.1, 0.3, 0.36], kaz: [1.02, 1.04, 1.08], doy: 1.08, kont: 1.06, esik: 0.8 },
  hava: () => hepsi(arada(4.5, kayanYildiz), kaynak({ hiz: 7, p: [0, 0.2, 0], yay: [1.6, 1.6, 1.6], v: [0.2, 0.16, 0], vr: [0.12, 0.1, 0], omur: [3, 6], boy: [0.045, 0.02], renk: [[0.7, 1, 1], [0.5, 0.85, 1]], hucre: H8.isik, girdap: 0.6, alfa: 0.85, kon: 0.3 }), sis([0.55, 0.85, 0.95], { hiz: 1.1, p: [0, -1.1, -0.6], yay: [2.4, 0.3, 1], v: [0.14, 0.01, 0], alfa: 0.2 })),
};
// Final: Erlik düşünce bozkıra doğan gün
ARENA.safak = {
  ...ARENA.gunduz, ad: 'safak', gok: g('gok_kaf'), yildiz: 0.15, bulut: { doku: g('bulut_kaf'), alfa: 0.85, y: 0.4, hiz: 0.002 },
  renk: { ortam: [1.12, 0.98, 0.86], manzara: [1.06, 0.8, 0.64], zemin: [1.12, 0.9, 0.66], sis: [1, 0.72, 0.46], sisM: 0.55, kaz: [1.06, 1, 0.94], doy: 1.08, kont: 1.04, esik: 0.88, huzme: 0.55, huzmeP: [-4.6, 3.4, -58] },
};

// Rakibin kendi mekânı; alan kartları (fx.field.bg) doğrudan aynı adlı arenayı açar
export const RAKIP_ARENA = { avci: 'bozkir', aysu: 'golgece', karakam: 'orman', ergene: 'demir', ayaz: 'ayaz', erlik: 'saray' };
