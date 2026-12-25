// Efekt yapı taşları: çarpma, pençe, ışın, alev, yıldırım, çatlak, tamga çemberi, şifa...
// Konumlar dünya eksenlerindedir. Her işlev hemen başlar; ms bekleyenler söz (Promise) döner.
import {
  S, tw, bekle, her, kareBasi, parca, kaynak, serit, dekal, levha, isik, sars, dalga, flas, noktaAd, yerY, rst, H8, suHalkasi, atlas, darbe,
} from './sahne.js';
import { doku } from './gl.js';

export const X = (ad) => `gorsel/efekt/${ad}.webp`;
export const EL = {
  od: { r: [1, 0.42, 0.1], a: [1, 0.86, 0.45], k: [0.8, 0.1, 0.03] },
  su: { r: [0.18, 0.7, 1], a: [0.75, 1, 1], k: [0.06, 0.28, 0.7] },
  yer: { r: [1, 0.68, 0.22], a: [1, 0.94, 0.65], k: [0.5, 0.27, 0.1] },
  ak: { r: [0.62, 0.9, 1], a: [1, 1, 0.95], k: [0.35, 0.6, 1] },
  kara: { r: [0.72, 0.22, 1], a: [1, 0.62, 1], k: [0.32, 0.04, 0.5] },
  sifa: { r: [0.35, 1, 0.55], a: [0.95, 1, 0.65], k: [0.1, 0.6, 0.35] },
  zehir: { r: [0.5, 1, 0.2], a: [0.9, 1, 0.5], k: [0.18, 0.5, 0.08] },
  altin: { r: [1, 0.78, 0.3], a: [1, 0.96, 0.75], k: [0.8, 0.45, 0.1] },
  buz: { r: [0.5, 0.85, 1], a: [0.95, 1, 1], k: [0.2, 0.5, 0.95] },
};
export const levhaHazirla = (ad) => doku(X(ad)).soz;
export const lerp = (a, b, t) => a + (b - a) * t;
export const karis = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));

// ---------- canavar üzerindeki noktalar ----------
export const gogus = (a) => noktaAd(a, 'gogus');
export const agiz = (a) => noktaAd(a, 'agiz');
export const goz = (a) => noktaAd(a, 'goz');
export const asa = (a) => noktaAd(a, 'asa');
export const ayak = (a) => [a.x + a.dx, yerY(a.z + a.dz), a.z + a.dz];
// Canavarın görünen genişliği (dünya)
export const govde = (a) => a.bilgi.bekle.gen * a.bilgi.olc * a.olc * 0.62;

// ---------- küçük yardımcılar ----------
// Atlastan tek kare: konumu ve boyu dışarıdan oynatılabilir levha
export function kare(h, o) { return levha({ doku: atlas.parca, uv: [(h % 8) / 8, Math.floor(h / 8) / 8, 0.125, 0.125], ek: 1, ...o }); }
export async function yokEt(l, ms = 250, son = {}) { await tw(l, { alfa: 0, ...son }, ms, 'o2'); l.sil(); }
// Ani ışık topu
export function parla(p, renk, boy = 1, ms = 300, hucre = H8.isik) {
  parca({ n: 1, p, boy: [boy, boy * 1.35], boyR: 0, omur: ms / 1000, renk: [renk, renk], hucre, kon: 0.02, alfa: 1 });
}
export function halka(p, renk, { boy = 1.8, ms = 420, bas = 0.15, don = 0, ez = 1, alfa = 1 } = {}) {
  const l = levha({ doku: X('halka'), x: p[0], y: p[1], z: p[2], w: bas, h: bas * ez, ek: 1, renk, don, alfa });
  tw(l, { w: boy, h: boy * ez }, ms, 'o'); bekle(ms * 0.35).then(() => yokEt(l, ms * 0.65));
  return l;
}
// Zeminde yayılan halka
export function yerHalkasi(x, z, renk, { boy = 3, ms = 600, bas = 0.3, alfa = 1 } = {}) {
  const d = dekal({ doku: doku(X('halka')), x, z, boy: bas, renk, alfa });
  tw(d, { boy }, ms, 'o'); bekle(ms * 0.4).then(async () => { await tw(d, { alfa: 0 }, ms * 0.6, 'dz'); d.sil(); });
}
// Tamga çemberi: zeminde merkezden açılır, döner, söner. kapat() ile biter
export function cember(x, z, renk, { boy = 2.4, ms = 0, vdon = 0.6, alfa = 1, ac = 380 } = {}) {
  const d = dekal({ doku: doku(X('cember')), x, z, boy: boy * 0.6, renk, alfa: 0, vdon, ac: 0.02, yan: 0.6, don: rst(0, 6) });
  tw(d, { boy, alfa, ac: 1 }, ac, 'o');
  d.kapat = async (t = 450) => { await tw(d, { alfa: 0, boy: boy * 1.25 }, t, 'i2'); d.sil(); };
  if (ms) bekle(ms).then(() => d.kapat());
  return d;
}
// Dik duran tamga kalkanı
export function tamgaKalkan(p, renk, { boy = 1.8, ms = 900, vdon = 0.8, don = 0 } = {}) {
  const l = levha({ doku: X('cember'), x: p[0], y: p[1], z: p[2], w: boy * 0.3, h: boy * 0.3, ek: 1, renk, don, alfa: 0 });
  tw(l, { w: boy, h: boy, alfa: 1 }, 260, 'geri'); her((t, dt) => { l.don += vdon * dt; }, ms / 1000 + 0.6);
  bekle(ms).then(() => yokEt(l, 350, { w: boy * 1.3, h: boy * 1.3 }));
  return l;
}
export function catla(x, z, { boy = 2.6, renk = null, ms = 2600 } = {}) {
  const k = dekal({ doku: doku(X('catlak_k')), x, z, boy, ek: 0, alfa: 0.95, ac: 0.15, don: rst(0, 6) });
  tw(k, { ac: 1 }, 170, 'o');
  let l = null;
  if (renk) { l = dekal({ doku: doku(X('catlak')), x, z, boy, renk, alfa: 1, ac: 0.15, don: k.don, yan: 1 }); tw(l, { ac: 1 }, 170, 'o'); bekle(ms * 0.3).then(() => tw(l, { alfa: 0 }, ms * 0.6, 'dz')).then(l.sil); }
  bekle(ms * 0.7).then(() => tw(k, { alfa: 0 }, ms * 0.6, 'dz')).then(k.sil);
}
export function duman(p, { n = 5, boy = 0.9, renk = [0.7, 0.66, 0.6], yay = 0.35, v = [0, 0.25, 0], omur = [0.8, 1.4], alfa = 0.8, sac = [0.1, 0.5] } = {}) {
  parca({ n, p, yay: [yay, yay * 0.3, 0.12], v, sac, sacY: 0.35, omur, boy: [boy * 0.8, boy * 1.9], renk: [renk, renk], kare: 192, ek: 0.12, alfa: alfa * 0.72, don: [0, 6], vdon: [-0.4, 0.4], sur: 1.6, kon: 0.05 });
  parca({ n: n * 0.8, p, yay: [yay * 1.4, yay * 0.35, 0.12], v, sac, sacY: 0.35, omur, boy: [boy * 1.2, boy * 2.6], renk: [renk, renk], hucre: H8.duman, ek: 0.2, alfa: alfa * 0.4, don: [0, 6], vdon: [-0.3, 0.3], sur: 1.4, kon: 0.08 });
}
export function kivilcim(p, renk, { n = 24, hiz = [1.4, 4.2], boy = 0.07, omur = [0.25, 0.7], cek = 2.4, aci = null, ger = 0.55, zemin = 0.3 } = {}) {
  parca({ n, p, yay: [0.06, 0.06, 0.04], sac: hiz, sacAci: aci, omur, boy: [boy, boy * 0.3], renk: [renk.a, renk.r], hucre: H8.kivilcim, ger, cek, sur: 1.2, zemin, kon: 0.01 });
}
export function korlar(p, { n = 16, renk = EL.od, yay = 0.3, v = [0, 0.8, 0], omur = [0.8, 1.8], boy = 0.06 } = {}) {
  parca({ n, p, yay: [yay, yay * 0.5, 0.15], v, vr: [0.6, 0.6, 0.2], omur, boy: [boy, boy * 0.3], renk: [renk.a, renk.k], hucre: H8.kor, girdap: 1.6, sur: 0.8 });
}
export function kayalar(p, { n = 12, renk = [[0.72, 0.62, 0.5], [0.5, 0.42, 0.34]], hiz = [1, 3.2], boy = 0.16, cek = 5 } = {}) {
  parca({ n, p, yay: [0.25, 0.05, 0.15], sac: hiz, sacAci: [0.5, 2.6], omur: [0.7, 1.3], boy: [boy, boy * 0.9], boyR: 0.6, renk, hucre: H8.tas, ek: 0, cek, zemin: 0.35, don: [0, 6], vdon: [-7, 7], kon: 0.01 });
}

// Çarpma yıldızı: merkezden dışa fırlayan ince ışık iğneleri
export function kesik([x, y, z], c, g = 1, n = 9) {
  const f = rst(0, 6.28);
  for (let i = 0; i < n; i++) {
    const a = f + (i / n) * 6.283 + rst(-0.2, 0.2), L = rst(0.55, 1.25) * g, ca = Math.cos(a), sa = Math.sin(a);
    serit({ omur: 0.24, tip: 0, renk: i % 3 ? c.r : c.a, zSira: z + 0.12, en: (v, u) => 0.05 * g * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (1 - u), alfa: (u) => 1.2 - u,
      yol: (t) => { const q = 1 - (1 - Math.min(1, t / 0.2)) ** 3, r0 = L * q * 0.55 + 0.08, r1 = L * q + 0.12; return [[x + ca * r0, y + sa * r0, z + 0.1, 1], [x + ca * (r0 + r1) / 2, y + sa * (r0 + r1) / 2, z + 0.1, 1], [x + ca * r1, y + sa * r1, z + 0.1, 1]]; } });
  }
}
// ---------- çarpma: elemente göre ----------
export function carp(a, el = 'ak', g = 1, o = {}) {
  const [x, y, z0] = o.p || gogus(a), z = z0 + 0.06, c = EL[el] || EL.ak, p = [x, y, z], yz = o.yz ?? a?.z ?? z0;
  isik(x, y, z + 0.6, c.r, 1.5 * g, 1.1, 0.5);
  dalga(x, y, z, { guc: 0.034 * g, boy: 0.45 + 0.2 * g });
  sars(0.3 + 0.36 * g);
  halka(p, c.a, { boy: 1.9 * g, ms: 380 });
  const kg = g > 1 ? 1 + (g - 1) * 0.3 : g; parla(p, c.a, 0.8 * kg, 110); parla(p, karis(c.r, [0, 0, 0], 0.25), 1.6 * kg, 240); kesik(p, c, g);
  if (g >= 1.65) darbe(p, karis(c.a, [1, 1, 1], 0.35));
  if (g > 0.95) yerHalkasi(x, yz, c.r, { boy: 2.8 * g, ms: 520, alfa: 0.8 });
  kivilcim(p, c, { n: 14 * g + 8, hiz: [1.5, 4.6 * g] });
  if (el === 'od') {
    parca({ n: 2 + g, p, yay: [0.14 * g, 0.12 * g, 0.03], v: [0, 0.25, 0], omur: [0.55, 0.85], boy: [1.15 * g, 1.75 * g], renk: [[1, 1, 1], [1, 1, 1]], kare: 128, ek: 0.35, alfa: 1, don: [0, 6], kon: 0.01 });
    korlar(p, { n: 16 * g }); duman([x, y + 0.2, z - 0.05], { n: 2 * g, boy: 0.8 * g, renk: [0.25, 0.2, 0.19], alfa: 0.6, omur: [1, 1.7] });
  } else if (el === 'su') {
    parca({ n: 26 * g, p, yay: [0.12, 0.12, 0.05], sac: [1, 3.4 * g], omur: [0.45, 1], boy: [0.09, 0.05], renk: [[0.85, 1, 1], [0.3, 0.75, 1]], hucre: H8.damla, ek: 0.55, ger: 0.3, cek: 5.5, sur: 0.5, kon: 0.01 });
    parca({ n: 3, p: [x, y + 0.15, z], yay: [0.1, 0.05, 0.02], omur: [0.3, 0.5], boy: [0.8 * g, 1.5 * g], renk: [[0.8, 1, 1], [0.4, 0.85, 1]], hucre: H8.sicrama, ek: 0.7, kon: 0.01 });
    duman(p, { n: 3 * g, boy: 0.6 * g, renk: [0.65, 0.9, 1], alfa: 0.5, omur: [0.5, 0.9] });
    parca({ n: 7 * g, p, yay: [0.4, 0.3, 0.1], v: [0, 0.4, 0], omur: [0.7, 1.5], boy: [0.1, 0.13], renk: [[0.8, 1, 1], [0.6, 0.95, 1]], hucre: H8.kabarcik, girdap: 0.8 });
  } else if (el === 'yer') {
    kayalar([x, y - 0.1, z], { n: 12 * g, boy: 0.15 * g }); duman([x, y - 0.1, z - 0.04], { n: 4 * g, boy: 0.75 * g, renk: [0.78, 0.66, 0.5] });
    if (g > 0.8) catla(x, yz, { boy: 2.2 * g, renk: [1, 0.6, 0.15] });
  } else if (el === 'ak') {
    parca({ n: 9 * g, p, yay: [0.3, 0.3, 0.05], sac: [0.3, 1.4], omur: [0.3, 0.8], boy: [0.32, 0.05], renk: [c.a, c.r], hucre: H8.yildiz, sur: 2 });
    parca({ n: 3, p, omur: [0.2, 0.32], boy: [1.4 * g, 2.2 * g], renk: [c.a, c.r], hucre: H8.parilti, don: [0, 3], kon: 0.01 });
    parca({ n: 4 * g, p, sac: [0.4, 1.3], omur: [1, 1.8], boy: [0.17, 0.15], renk: [[1, 1, 1], [0.8, 0.95, 1]], hucre: H8.tuy, ek: 0.1, girdap: 1, cek: 0.4, sur: 1.6, don: [0, 6], vdon: [-3, 3] });
  } else if (el === 'kara') {
    duman(p, { n: 4 * g, boy: 0.85 * g, renk: [0.24, 0.09, 0.36], alfa: 0.85, omur: [0.6, 1.1] });
    parca({ n: 3 * g, p, sac: [0.5, 1.1], v: [0, 0.5, 0], omur: [0.7, 1.2], boy: [0.35, 0.5], renk: [[0.85, 0.55, 1], [0.5, 0.2, 0.9]], hucre: H8.ruh, girdap: 1.4, sur: 1, alfa: 0.7 });
    parca({ n: 16 * g, p, yay: [0.2, 0.2, 0.05], sac: [0.4, 2], omur: [0.5, 1.1], boy: [0.09, 0.02], renk: [c.a, c.k], hucre: H8.isik, girdap: 2.2, sur: 1.6 });
  } else if (el === 'buz') {
    parca({ n: 16 * g, p, yay: [0.1, 0.1, 0.05], sac: [1, 3.6 * g], omur: [0.5, 1.1], boy: [0.2, 0.12], boyR: 0.6, renk: [[1, 1, 1], [0.6, 0.9, 1]], hucre: H8.buz, ek: 0.35, cek: 4.5, don: [0, 6], vdon: [-6, 6], zemin: 0.3, kon: 0.01 });
    parca({ n: 9 * g, p, yay: [0.3, 0.3, 0.05], sac: [0.2, 0.9], omur: [0.8, 1.6], boy: [0.14, 0.1], renk: [[1, 1, 1], [0.7, 0.92, 1]], hucre: H8.kar, vdon: [-2, 2], sur: 1.2, cek: 0.4 });
    duman(p, { n: 3 * g, boy: 0.7 * g, renk: [0.85, 0.95, 1], alfa: 0.55 });
  }
  if (S.arena?.t.zemin?.su) suHalkasi(x, yz, 1.2);
}

// ---------- pençe ve kılıç izleri ----------
// n paralel yay; aci: çizgilerin yönü (radyan), yon: +1 soldan sağa
export function pence(p, renk, { n = 3, aci = -0.75, boy = 1.25, ms = 240, ara = 45, en = 0.075, kavis = 0.2, sik = 1.4, aralik = 0.19 } = {}) {
  const c = Math.cos(aci), s = Math.sin(aci), [x, y, z] = p, kal = en * 1.09 * boy ** 0.6;
  for (let i = 0; i < n; i++) {
    const of = (i - (n - 1) / 2) * aralik * boy, b = boy * (1 - Math.abs(i - (n - 1) / 2) * 0.12), t0 = S.t + (i * ara) / 1000, om = ms / 1000 * 1.9;
    serit({
      t0, omur: om, tip: 2, sik, renk, en: (v, u) => kal * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.7 * (1 - u * 0.75), zSira: z + 0.08, alfa: (u) => Math.min(1, (1 - u) * 1.8) ** 1.4,
      yol: (t) => { // uç hızla ilerler, iz arkasından silinir
        const h = Math.min(1, t / (ms / 1000)), q = 1 - (1 - h) ** 3, ku = Math.max(0, (t / om - 0.42) / 0.58) ** 1.6 * 0.94, pts = [];
        for (let k = 0; k <= 16; k++) { const v = ku * q + (k / 16) * q * (1 - ku), l = (v - 0.5) * 1.5 * b, e = kavis * b * (1 - (2 * v - 1) ** 2) + of; pts.push([x + l * c - e * s, y + l * s + e * c, z + 0.08, 1]); }
        return pts;
      },
    });
    bekle(i * ara).then(() => isik(x, y, z + 0.4, renk, 1.1, 0.8, 0.25));
  }
}
// Dönen büyük hilal kesik (ay pençesi, kılıç)
export function hilal(p, renk, { boy = 1.5, a0 = 2.4, a1 = -0.7, ms = 260, en = 0.24, ez = 0.8 } = {}) {
  const [x, y, z] = p;
  serit({
    omur: ms / 1000 * 1.9, tip: 2, sik: 1.8, renk, zSira: z + 0.09, en: (v, u) => en * Math.sin(Math.PI * v) ** 0.8 * (1 - u * 0.6), alfa: (u) => Math.min(1, (1 - u) * 2.2),
    yol: (t) => {
      const q = 1 - (1 - Math.min(1, t / (ms / 1000))) ** 3, ku = Math.max(0, q - 0.75) * 0.5, pts = [];
      for (let k = 0; k <= 22; k++) { const v = lerp(ku, q, k / 22), a = lerp(a0, a1, v); pts.push([x + Math.cos(a) * boy * 0.62, y + Math.sin(a) * boy * 0.62 * ez, z + 0.09, 1]); }
      return pts;
    },
  });
}
// Kapanan dişler: iki kıvrık çene hızla birleşir
export async function isir(p, renk = [1, 1, 1], boy = 1) {
  const [x, y, z] = p, L = [];
  for (const yon of [1, -1]) for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) / 2.5, au = Math.abs(u), b = boy * (au > 0.9 ? 0.3 : au > 0.5 ? 0.46 : 0.32);
    L.push([kare(41, { x: x + u * 0.46 * boy, y: y + yon * (0.8 - au * au * 0.26) * boy, z: z + 0.1, w: b * 0.8 * (u < 0 ? 1 : -1), h: b * 1.15 * yon, ek: 0.35, renk, alfa: 0, don: -u * yon * 0.3 }), yon]);
  }
  L.forEach(([l, yon]) => tw(l, { alfa: 1, y: l.y + yon * 0.06 * boy }, 90, 'o2')); await bekle(95);
  L.forEach(([l, yon]) => tw(l, { y: l.y - yon * 0.46 * boy }, 90, 'i')); await bekle(90);
  bekle(90).then(() => L.forEach(([l, yon]) => yokEt(l, 170, { y: l.y + yon * 0.1 })));
}

// ---------- mermi ----------
// Eğri üzerinde uçan nesne; hedefe varınca çözülür. baş: levha; iz: her karede bırakılan parça
export function mermi(p0, p1, { ms = 420, kavis = 0.5, bas = null, iz = null, don = 0, isikRenk = null, e = 'dz', yonel = false, olcek = null } = {}) {
  return new Promise((ok) => {
    const d = ms / 1000, l = isikRenk ? isik(...p0, isikRenk, 1.3, 0.8) : null; let once = p0, bitti = false;
    const bit = () => { if (bitti) return; bitti = true; l?.sil(); bas?.sil?.(); ok(); };
    if (!S.var) return bekle(ms).then(bit);
    const kapat = her((t, dt) => {
      const u = Math.min(1, t / d), v = e === 'i' ? u * u : u, p = [lerp(p0[0], p1[0], v), lerp(p0[1], p1[1], v) + 4 * kavis * v * (1 - v), lerp(p0[2], p1[2], v)];
      if (bas) { bas.x = p[0]; bas.y = p[1]; bas.z = p[2] + 0.02; if (yonel) bas.don = Math.atan2(p[1] - once[1], p[0] - once[0]) + yonel; else bas.don += don * dt; if (olcek) bas.w = bas.h = olcek(u); }
      if (l) { l.x = p[0]; l.y = p[1]; l.z = p[2] + 0.3; }
      if (iz) kareBasi(() => iz(p, u, once)); once = p;
      if (u >= 1) { bit(); return false; }
      return true;
    });
    bekle(ms + 400).then(() => { kapat(); bit(); });
  });
}
export const atesIzi = (boy = 0.45) => (p, u, once = p) => {
  for (const v of [0, 0.34, 0.67]) parca({ n: 1, p: [lerp(p[0], once[0], v), lerp(p[1], once[1], v), lerp(p[2], once[2], v)], yay: [0.03, 0.03, 0.02], omur: [0.22, 0.4], boy: [boy * 0.9, boy * 0.25], renk: [[1, 1, 1], [1, 0.65, 0.45]], kare: 128, ek: 0.85, don: [0, 6], kon: 0.02, alfa: 0.8 });
  parca({ n: 1, p, omur: 0.09, boy: [boy * 1.1, boy * 0.9], renk: [[1, 0.85, 0.5], [1, 0.5, 0.15]], hucre: H8.isik, kon: 0.01 }); korlar(p, { n: 0.8, yay: 0.08, omur: [0.4, 0.9] });
};

// ---------- ışın ve akışlar ----------
export function isin(f0, f1, renk, { ms = 600, en = 0.16, ac = 110, sarmal = true, tip = 0 } = {}) {
  const al = (f) => (typeof f === 'function' ? f() : f), d = ms / 1000, yol = (n, dal = 0, faz = 0) => (t) => {
    const a = al(f0), b = al(f1), q = Math.min(1, t / (ac / 1000)), P = [];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    for (let k = 0; k <= n; k++) { const v = (k / n) * q, s = dal * Math.sin(v * L * 5.2 - t * 26 + faz) * Math.min(1, v * 5) * Math.min(1, (1 - v) * 6 + 0.25); P.push([lerp(a[0], b[0], v) - dy / L * s, lerp(a[1], b[1], v) + dx / L * s, lerp(a[2], b[2], v) + 0.05, 1]); }
    return P;
  };
  const al2 = (u) => Math.min(1, (1 - u) * 5);
  serit({ omur: d, tip, sik: 1.4, renk: renk.r, en: (v, u) => en * (0.85 + 0.15 * Math.sin(S.t * 60 + v * 9)) * Math.min(1, (1 - u) * 5), yol: yol(10), alfa: al2 });
  serit({ omur: d, tip: 1, sik: 2.6, renk: renk.r, en: () => en * 2.1, yol: yol(10), alfa: (u) => al2(u) * 0.8 });
  if (sarmal) for (const f of [0, Math.PI]) serit({ omur: d, tip: 0, renk: renk.a, en: 0.03, yol: yol(36, en * 1.5, f), alfa: al2 });
  const i0 = isik(...al(f0), renk.r, 1.4, 0.8, d), i1 = isik(...al(f1), renk.r, 2.2, 1.1, d); i0.titre = i1.titre = 0.3;
  kaynak({ hiz: 60, p: al(f1), yay: [0.12, 0.12, 0.03], sac: [0.6, 2.6], omur: [0.2, 0.55], boy: [0.07, 0.02], renk: [renk.a, renk.r], hucre: H8.kivilcim, ger: 0.5, cek: 2, once: (t, o) => { o.p = al(f1); } }, d * 0.9);
  return bekle(ms);
}
// Püskürme: alev, soğuk nefes, zehir. Parçalar ağızdan hedefe koni halinde akar
export function puskur(f0, f1, tur, { ms = 800, guc = 1, kavis = 0, sik = 1, seyrek = 1 } = {}) {
  const al = (f) => (typeof f === 'function' ? f() : f), d = ms / 1000;
  const T = {
    alev: { renk: EL.od, kare: 128, ek: 0.7, boy: [0.18, 0.95], c: [[1, 1, 1], [1, 0.75, 0.6]], hiz: 46, bas: 128 },
    buz: { renk: EL.buz, kare: 192, ek: 0.55, boy: [0.14, 0.95], c: [[0.8, 0.97, 1], [0.55, 0.85, 1]], hiz: 34 },
    zehir: { renk: EL.zehir, kare: 192, ek: 0.4, boy: [0.12, 0.8], c: [[0.65, 1, 0.35], [0.3, 0.75, 0.2]], hiz: 30 },
    kara: { renk: EL.kara, kare: 192, ek: 0.35, boy: [0.14, 0.9], c: [[0.7, 0.35, 1], [0.3, 0.08, 0.5]], hiz: 32 },
  }[tur];
  const l = isik(...al(f1), T.renk.r, 2 * guc, 1.2, d + 0.3); l.titre = 0.35; isik(...al(f0), T.renk.r, 1.4, 0.7, d).titre = 0.3;
  const sure = 0.34, ivme = (8 * kavis) / (sure * sure), kalk = (4 * kavis) / sure; // kavis: akış yay çizerek gider
  kaynak({ cek: ivme, ...{ hiz: T.hiz * guc * sik, kare: T.kare, ek: T.ek, renk: T.c, boy: T.boy.map((b) => b * guc), boyR: 0.25, omur: [sure * 1.05, sure * 1.5], don: [0, 6], vdon: [-2, 2], kon: 0.05, alfa: 0.95, p: al(f0) }, once: (t, o) => { const a = al(f0), b = al(f1); o.p = a; o.v = [(b[0] - a[0]) / sure, (b[1] - a[1]) / sure + kalk, (b[2] - a[2]) / sure]; o.vr = [0.35, 0.35, 0.2]; } }, d);
  const ek = tur === 'buz' ? { hucre: H8.kar, boy: [0.09, 0.13], ek: 0.6 } : tur === 'alev' ? { hucre: H8.kor, boy: [0.06, 0.03] } : { hucre: H8.isik, boy: [0.08, 0.03] };
  kaynak({ hiz: 40 * guc * seyrek, cek: ivme, ...ek, renk: [T.renk.a, T.renk.r], omur: [0.3, 0.75], girdap: 2, p: al(f0), once: (t, o) => { const a = al(f0), b = al(f1); o.p = a; o.v = [(b[0] - a[0]) / sure, (b[1] - a[1]) / sure + kalk, (b[2] - a[2]) / sure]; o.vr = [0.8, 0.8, 0.3]; } }, d);
  return bekle(ms);
}
// Emilen can: hedeften kaynağa akan küreler
export function bosal(a, b, renk, { n = 34, ms = 700 } = {}) {
  const p = gogus(a), h = { guc: 13, yut: 0.16, x: 0, y: 0, z: 0 }, d = ms / 1000;
  her(() => { const q = gogus(b); h.x = q[0]; h.y = q[1]; h.z = q[2]; return true; }, d + 1.4);
  kaynak({ hiz: n / d, p, yay: [0.25, 0.3, 0.05], sac: [0.6, 1.8], omur: [0.9, 1.3], boy: [0.15, 0.06], renk: [renk.a, renk.r], hucre: H8.isik, hedef: h, sur: 1.3, girdap: 1.6, kon: 0.05 }, d);
  for (const f of [0, 2.1, 4.2]) serit({
    omur: d + 0.25, tip: 1, sik: 2.4, renk: renk.r, en: (v) => 0.05 + 0.05 * Math.sin(Math.PI * v), alfa: (u) => Math.min(1, u * 6) * Math.min(1, (1 - u) * 4),
    yol: (t) => { const A = gogus(a), B = gogus(b), P = []; for (let k = 0; k <= 22; k++) { const v = k / 22, s = 0.3 * Math.sin(Math.PI * v) * Math.sin(v * 5 + f + t * 3); P.push([lerp(A[0], B[0], v) + s * 0.5, lerp(A[1], B[1], v) + s + 0.35 * Math.sin(Math.PI * v), lerp(A[2], B[2], v) + 0.05, 1]); } return P; },
  });
  isik(...p, renk.r, 1.8, 1, d); isik(...gogus(b), renk.r, 1.4, 1, d + 0.4);
  return bekle(ms);
}

// ---------- gökten inenler ----------
export function yildirim(x, z, { renk = [0.75, 0.92, 1], n = 3, yuk = 6.4, guc = 1, dal = 3, ust = null } = {}) {
  const y0 = yerY(z) + 0.02;
  const yol = (x0, y0_, x1, y1, m, s) => { const P = [[x0, y0_, z + 0.05, 1]]; for (let i = 1; i <= m; i++) { const v = i / m; P.push([lerp(x0, x1, v) + rst(-s, s) * Math.sin(Math.PI * v) ** 0.5, lerp(y0_, y1, v) + rst(-s, s) * 0.4, z + 0.05, 1]); } return P; };
  for (let i = 0; i < n; i++) bekle(i * 75).then(() => {
    const tx = ust ? ust[0] : x + rst(-0.7, 0.7), ty = ust ? ust[1] : y0 + yuk, P = yol(tx, ty, x, y0, 15, 0.42);
    serit({ omur: 0.17, tip: 0, renk, en: (v) => 0.17 * guc * (1 - v * 0.45), yol: P, alfa: (u) => 1.2 - u });
    for (let j = 0; j < dal; j++) { const b = P[3 + Math.floor(Math.random() * 9)], a = rst(-1, 1) > 0 ? 1 : -1; serit({ omur: 0.14, tip: 0, renk, en: (v) => 0.07 * guc * (1 - v), yol: yol(b[0], b[1], b[0] + a * rst(0.4, 1.2), b[1] - rst(0.5, 1.4), 7, 0.2) }); }
    isik(x, y0 + 1, z + 0.5, renk, 3.2 * guc, 2.2, 0.2);
  });
  flas(renk, 0.42 * guc, 260); sars(0.55 * guc);
  dalga(x, y0 + 0.4, z, { guc: 0.04 * guc, boy: 0.8 });
  catla(x, z, { boy: 2.3 * guc, renk, ms: 1900 });
  kivilcim([x, y0 + 0.1, z + 0.1], { a: [1, 1, 1], r: renk }, { n: 34 * guc, hiz: [1.4, 5], aci: [0.3, 2.85] });
}
// Işık sütunu: arkada yumuşak ışın, önde ince akan perdeler (canavar görünür kalır)
export function sutun(x, z, renk, { ms = 900, en = 0.5, yuk = 6.5, cem = 1.9, guc = 1 } = {}) {
  const y = yerY(z) + 0.03, d = ms / 1000, zar = (u) => Math.min(1, u * 7) * Math.min(1, (1 - u) * 3.2), L = [0, 0.03, 0.09, 0.25, 0.5, 0.75, 1];
  const yol = (dx) => L.map((v) => [x + dx, y + v * yuk, z, (v < 0.02 ? 0 : 1) * (1 - v * 0.55)]);
  serit({ omur: d, tip: 0, renk: renk.r, en: (v, u) => en * 1.5 * zar(u) * (0.9 + 0.1 * Math.sin(S.t * 40)), yol: yol(0), alfa: (u) => zar(u) * 0.55 * guc, zSira: z - 0.08 });
  serit({ omur: d, tip: 1, sik: 1.2, renk: renk.r, en: (v, u) => en * 1.7 * zar(u), yol: yol(0), alfa: (u) => zar(u) * 0.4 * guc, zSira: z - 0.06 });
  for (const f of [-1, -0.35, 0.4, 1]) serit({ omur: d * (1 - Math.abs(f) * 0.12), tip: 0, renk: renk.a, en: (v, u) => 0.035 * zar(u), yol: (t) => yol(f * en * (0.8 + 0.12 * Math.sin(t * 5 + f * 4))), alfa: (u) => zar(u) * 0.5 * guc, zSira: z + (f > 0 ? 0.2 : -0.05) });
  if (cem) cember(x, z, renk.r, { boy: cem, ms: ms * 0.75, ac: 240 });
  const l = isik(x, y + 0.9, z + 0.6, renk.r, 1.5 * guc, 1.5, d * 1.2); l.titre = 0.12;
  kaynak({ hiz: 70, p: [x, y + 0.1, z + 0.05], yay: [en * 1.4, 0.1, 0.25], v: [0, 2.4, 0], vr: [0.1, 1.2, 0], omur: [0.5, 1.3], boy: [0.085, 0.02], renk: [renk.a, renk.r], hucre: H8.kivilcim, ger: 0.6, girdap: 0.4 }, d * 0.8);
}
// Gökten düşen çoklu nesne (ateş, ok, buz): her biri yere ya da canavara çarpar
export async function yagmur(a, tur, { n = 8, ms = 900, guc = 0.45 } = {}) {
  const [x, , z] = ayak(a), L = [], gx = govde(a) * 0.5;
  for (let i = 0; i < n; i++) {
    const g = (i / n) * ms * rst(0.85, 1.1), hx = x + rst(-gx, gx) * 1.25, hz = z + rst(-0.35, 0.3), hy = i % 2 ? yerY(hz) + 0.05 : gogus(a)[1] + rst(-0.25, 0.25), p1 = [hx, hy, hz], p0 = [hx - a.cevir * rst(1.6, 2.4) * -1, hy + 4.4, hz - 0.4];
    L.push(bekle(g).then(async () => {
      if (tur === 'od') { await mermi(p0, p1, { ms: 380, kavis: 0, iz: atesIzi(0.42), isikRenk: EL.od.r }); carp(a, 'od', guc, { p: p1 }); }
      else if (tur === 'ok') {
        const o = kare(42, { x: p0[0], y: p0[1], z: p0[2], w: 0.8, h: 0.8, ek: 0, renk: [1.1, 0.98, 0.75] });
        await mermi(p0, p1, { ms: 260, kavis: 0, bas: o, yonel: -Math.PI / 2, iz: (p) => parca({ n: 1, p, omur: 0.16, boy: [0.06, 0.01], renk: [[1, 0.95, 0.8], [1, 0.8, 0.4]], hucre: H8.isik, alfa: 0.6 }) });
        const s = kare(42, { x: p1[0], y: p1[1], z: p1[2] + 0.03, w: 0.8, h: 0.8, ek: 0, renk: [1.1, 0.98, 0.75], don: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) - Math.PI / 2 }); bekle(700).then(() => yokEt(s, 300));
        kivilcim(p1, EL.yer, { n: 6, hiz: [0.6, 2] }); duman(p1, { n: 1, boy: 0.35, renk: [0.8, 0.7, 0.55], omur: [0.4, 0.7] }); sars(0.22);
      } else if (tur === 'buz') {
        const o = kare(H8.buz, { x: p0[0], y: p0[1], z: p0[2], w: 0.5, h: 0.8, ek: 0.3, renk: [0.85, 0.97, 1] });
        await mermi(p0, p1, { ms: 330, kavis: 0, bas: o, yonel: Math.PI / 2, isikRenk: EL.buz.r }); carp(a, 'buz', guc, { p: p1 });
      }
    }));
  }
  return Promise.all(L);
}

// ---------- canavarın üstünde kalan ya da onu saran etkiler ----------
// Enerji toplama: parçalar çevreden gövdeye çekilir, canavar parlar
export function topla(a, renk, { ms = 600, n = 40, boy = 1.3 } = {}) {
  const h = { guc: 9, yut: 0.1, x: 0, y: 0, z: 0 }, d = ms / 1000;
  her(() => { const q = gogus(a); h.x = q[0]; h.y = q[1]; h.z = q[2]; return true; }, d + 0.8);
  const q = gogus(a);
  kaynak({ hiz: n / d, p: q, once: (t, o) => { const b = rst(0, 6.283), c = gogus(a), R = boy * rst(0.7, 1.1); o.p = [c[0] + Math.cos(b) * R, c[1] + Math.sin(b) * R, c[2] + 0.1]; }, omur: [0.4, 0.7], boy: [0.05, 0.11], renk: [renk.r, renk.a], hucre: H8.isik, hedef: h, sur: 1.4, kon: 0.3 }, d);
  tw(a, { isi: 1.8, kenar: [...renk.r, 0.9] }, ms, 'i2').then(() => tw(a, { isi: 0.55, kenar: [...renk.r, 0] }, 500, 'o2'));
  isik(...q, renk.r, 1.4, 1.1, d + 0.3);
  return bekle(ms);
}
export function auraPatla(a, renk, { boy = 2.4 } = {}) {
  const [x, y, z] = gogus(a), f = ayak(a);
  halka([x, y, z + 0.05], renk.a, { boy, ms: 480 }); yerHalkasi(f[0], f[2], renk.r, { boy: boy * 1.35, ms: 620 });
  parla([x, y, z], renk.r, boy * 1.1, 380); isik(x, y, z + 0.5, renk.r, 2.2, 1.6, 0.6); dalga(x, y, z, { guc: 0.02, boy: 0.6 });
  parca({ n: 26, p: [f[0], f[1] + 0.05, f[2]], yay: [govde(a) * 0.5, 0.05, 0.15], v: [0, 1.5, 0], vr: [0.2, 0.9, 0], omur: [0.5, 1.2], boy: [0.1, 0.02], renk: [renk.a, renk.r], hucre: H8.kivilcim, ger: 0.7 });
}
export function sifa(a, { renk = EL.sifa, ms = 900, n = 30 } = {}) {
  const f = ayak(a), g = govde(a), d = ms / 1000, z = f[2];
  cember(f[0], z, renk.r, { boy: g * 1.7, ms: ms * 0.8, vdon: 1.2 }); isik(f[0], f[1] + 0.7, z + 0.6, renk.r, 1.5, 1.4, d * 1.2);
  kaynak({ hiz: n / d, p: [f[0], f[1] + 0.05, z], yay: [g * 0.55, 0.05, 0.25], v: [0, 0.75, 0], vr: [0.05, 0.35, 0], omur: [0.8, 1.5], boy: [0.13, 0.03], renk: [renk.a, renk.r], hucre: H8.yildiz, girdap: 0.6 }, d);
  kaynak({ hiz: 7, p: [f[0], f[1] + 0.2, z], yay: [g * 0.5, 0.2, 0.25], v: [0, 0.45, 0], omur: [1, 1.6], boy: [0.13, 0.12], renk: [renk.a, renk.r], hucre: H8.yaprak, ek: 0.35, girdap: 1.6, don: [0, 6], vdon: [-3, 3] }, d);
  for (const fz of [0, Math.PI]) serit({
    omur: d * 1.15, tip: 0, renk: renk.r, en: (v) => 0.045 * Math.sin(Math.PI * v), alfa: (u) => Math.min(1, u * 6) * Math.min(1, (1 - u) * 3), zSira: z + 0.2,
    yol: (t) => { const b = Math.min(1.5, t / d * 1.7), P = []; for (let k = 0; k <= 26; k++) { const v = b - (1 - k / 26) * 0.55; if (v < 0) continue; const q = v * 9 + fz; P.push([f[0] + Math.cos(q) * g * 0.6, f[1] + v * 1.35, z + 0.2, 1]); } return P; },
  });
  tw(a, { kenar: [...renk.r, 0.8], ton: [...renk.r, 0.18] }, ms * 0.35, 'o2').then(() => tw(a, { kenar: [...renk.r, 0], ton: [...renk.r, 0] }, ms * 0.6, 'o2'));
  return bekle(ms * 0.7);
}
export function kalkan(a, renk, { ms = 950 } = {}) {
  const [x, y, z] = gogus(a), p = [x + a.cevir * govde(a) * 0.42, y, z + 0.12], g = govde(a);
  tamgaKalkan(p, renk.r, { boy: g * 1.25, ms }); halka(p, renk.a, { boy: g * 1.5, ms: 500 }); isik(p[0], p[1], p[2] + 0.4, renk.r, 1.8, 1.3, ms / 1000);
  parca({ n: 16, p, yay: [0.1, g * 0.5, 0.05], sac: [0.2, 0.9], omur: [0.5, 1.1], boy: [0.1, 0.03], renk: [renk.a, renk.r], hucre: H8.yildiz, sur: 1.5 });
  tw(a, { kenar: [...renk.r, 0.9] }, 200).then(() => tw(a, { kenar: [...renk.r, 0] }, ms, 'dz'));
  return bekle(ms * 0.6);
}
// Yükselen tamga harfleri
export function tamgalar(a, renk, n = 9) {
  const f = ayak(a), g = govde(a);
  parca({ n, p: [f[0], f[1] + 0.3, f[2] + 0.1], yay: [g * 0.6, 0.3, 0.2], v: [0, 0.8, 0], vr: [0.1, 0.3, 0], omur: [0.8, 1.5], gec: [0, 0.4], boy: [0.24, 0.16], renk: [renk.a, renk.r], hucre: H8.tamga, girdap: 0.4 });
}
export function bogulma(a, renk, { ms = 900, n = 26 } = {}) { // çevresinde dönen karanlık
  const d = ms / 1000, f = gogus(a), g = govde(a);
  kaynak({ hiz: n / d, p: f, yay: [g * 0.6, g * 0.45, 0.2], v: [0, 0.2, 0], omur: [0.6, 1.1], boy: [0.55, 0.9], renk: [renk.k, karis(renk.k, [0, 0, 0], 0.5)], kare: 192, ek: 0.1, alfa: 0.75, don: [0, 6], vdon: [-1, 1], girdap: 1.2 }, d);
  return bekle(ms);
}
// Zeminden sırayla fışkıran dikenler (buz, kaya, kara)
export function dikenler(p0, p1, { doku: dk = 'gorsel/arena/n_buz.webp', n = 6, ms = 420, boy = 0.8, renk = EL.buz, uv = [0, 0, 1, 1], or = 1, ay = 0.97 } = {}) {
  for (let i = 1; i <= n; i++) {
    const v = i / n, x = lerp(p0[0], p1[0], v) + rst(-0.06, 0.06), z = lerp(p0[2], p1[2], v) + 0.05, b = boy * (0.45 + 0.7 * v) * rst(0.85, 1.15);
    bekle((i / n) * ms).then(() => {
      const l = levha({ doku: dk, uv, x, y: yerY(z), z, w: b * 0.7, h: 0.01, ay, isikli: 0.7, cevir: Math.random() < 0.5 ? 1 : -1 });
      tw(l, { h: b * or, w: b }, 150, 'geri'); isik(x, yerY(z) + 0.3, z + 0.3, renk.r, 1.1, 0.8, 0.35);
      parca({ n: 6, p: [x, yerY(z) + 0.05, z + 0.05], yay: [b * 0.3, 0.03, 0.05], sac: [0.5, 1.8], sacAci: [0.5, 2.6], omur: [0.4, 0.8], boy: [0.1, 0.05], renk: [renk.a, renk.r], hucre: renk === EL.buz ? H8.buz : H8.tas, ek: renk === EL.buz ? 0.3 : 0, cek: 4, don: [0, 6], vdon: [-5, 5] });
      duman([x, yerY(z) + 0.05, z], { n: 1, boy: 0.4, renk: karis(renk.a, [0.7, 0.7, 0.7], 0.5), omur: [0.4, 0.8], alfa: 0.5 }); sars(0.2);
      bekle(ms + 650 - i * 40).then(() => yokEt(l, 260, { h: 0.02 }));
    });
  }
  return bekle(ms + 60);
}
// Yerde ilerleyen su duvarı
export function suDuvari(p0, p1, { ms = 620, boy = 1.1, renk = EL.su } = {}) {
  const d = ms / 1000, yon = Math.sign(p1[0] - p0[0]) || 1; let son = 0;
  her((t) => {
    const u = Math.min(1, t / d), v = u * u * (3 - 2 * u), x = lerp(p0[0], p1[0], v), z = lerp(p0[2], p1[2], v), y = yerY(z), b = boy * (0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.72 + 0.12)));
    kareBasi(() => {
      parca({ n: 2, p: [x, y + b * 0.42, z + 0.05], yay: [0.1, 0.06, 0.16], v: [yon * 0.8, 0.5, 0], omur: [0.28, 0.42], boy: [b * 1.15, b * 1.4], renk: [[0.65, 0.97, 1], [0.12, 0.5, 0.85]], hucre: H8.sicrama, ek: 0.35, kon: 0.05, alfa: 0.95 });
      parca({ n: 2, p: [x, y + b * 0.25, z], yay: [0.16, 0.1, 0.1], v: [yon * 0.5, 0.15, 0], omur: [0.35, 0.6], boy: [b * 0.7, b], renk: [[0.35, 0.8, 0.95], [0.08, 0.35, 0.65]], kare: 192, ek: 0.15, don: [0, 6], alfa: 0.85 });
      parca({ n: 3, p: [x, y + b * 0.55, z + 0.08], yay: [0.12, 0.1, 0.15], v: [yon * 1.6, 1.1, 0], vr: [0.7, 0.8, 0.2], omur: [0.4, 0.8], boy: [0.08, 0.04], renk: [[1, 1, 1], [0.5, 0.85, 1]], hucre: H8.damla, ek: 0.6, ger: 0.3, cek: 5 });
    });
    if (t - son > 0.09) { son = t; yerHalkasi(x, z, renk.r, { boy: 1.4, ms: 420, alfa: 0.6 }); isik(x, y + 0.5, z + 0.4, renk.r, 1.2, 1, 0.25); if (S.arena?.t.zemin?.su) suHalkasi(x, z, 1.2); }
    return u < 1;
  }, d + 0.1);
  return bekle(ms);
}
// Rüzgâr hortumu: üstte genişleyen, dönen yumuşak huni
export function hortum(x, z, { ms = 1100, boy = 2.4, renk = [0.8, 0.92, 1] } = {}) {
  const y = yerY(z), d = ms / 1000, zar = (u) => Math.min(1, u * 5) * Math.min(1, (1 - u) * 4);
  const R = (v) => (0.1 + 0.62 * v ** 1.35) * boy * 0.42, X0 = (t, v) => x + (Math.sin(t * 2.2 + v * 3) * 0.16 + Math.sin(t * 3.7 + v * 5) * 0.06) * v;
  // gövde: üst üste binen dönen halkalar; önde parlak, arkada sönük
  const n = 15;
  for (let i = 0; i < n; i++) serit({
    omur: d, tip: 1, sik: 1.6, renk: i % 4 ? renk.map((q) => q * 0.8) : [0.95, 1, 1.05], zSira: z + (i % 2 ? 0.2 : -0.1), en: () => 0.1 + 0.16 * (i / n), alfa: (u) => zar(u) * (i % 4 ? 0.62 : 0.85) * (1 - 0.3 * (i / n)),
    yol: (t) => {
      const P = [], v0 = (i / n + t * 0.35) % 1, q0 = t * (13 - 4 * v0) + i * 2.4, uc = Math.min(1, v0 * 8) * Math.min(1, (1 - v0) * 5);
      for (let k = 0; k <= 26; k++) { const s = k / 26, q = q0 + s * 4.9, v = Math.min(1, v0 + s * 0.07), r = R(v); P.push([X0(t, v) + Math.cos(q) * r, y + v * boy + Math.sin(q) * r * 0.2, z, uc * Math.sin(Math.PI * s) * (0.55 + 0.45 * Math.sin(q))]); }
      return P;
    },
  });
  // iç dolgu: huniyi dolduran toz ve sis
  kaynak({ hiz: 46, p: [x, y, z], omur: [0.4, 0.7], boy: [0.6, 1], renk: [renk.map((q) => q * 0.75), [0.36, 0.42, 0.5]], hucre: H8.duman, ek: 0.12, alfa: 0.4, don: [0, 6], vdon: [-7, -3], once: (t, o) => { const v = Math.random() ** 0.8; o.p = [X0(t, v), y + v * boy, z]; o.yay = [R(v) * 0.7, 0.08, 0.1]; o.boy = [0.35 + 1.0 * v, 0.55 + 1.4 * v]; } }, d * 0.92);
  kaynak({ hiz: 60, p: [x, y + 0.2, z], once: (t, o) => { const q = t * 14 + Math.random(), v = Math.random(), r = R(v) * 1.15; o.p = [X0(t, v) + Math.cos(q) * r, y + v * boy, z + (Math.sin(q) > 0 ? 0.15 : -0.15)]; o.v = [-Math.sin(q) * 3, 1.4, 0]; }, omur: [0.35, 0.8], boy: [0.15, 0.09], renk: [[0.85, 0.8, 0.65], [0.6, 0.6, 0.5]], hucre: H8.yaprak, ek: 0, don: [0, 6], vdon: [-9, 9] }, d);
  duman([x, y + 0.1, z], { n: 7, boy: 0.9, sac: [0.5, 1.6], renk: [0.75, 0.72, 0.66], alfa: 0.55 }); sars(0.35);
  return bekle(ms);
}
