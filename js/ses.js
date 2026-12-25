// Ses: kısa efektler ve müzik. Tarayıcılar sesi ancak ilk dokunuştan sonra açar.
import { S } from './sahne.js';

const oku = (a, v) => { try { return localStorage.getItem(a) ?? v; } catch { return v; } };
const yazK = (a, v) => { try { localStorage.setItem(a, v); } catch {} };
const D = { ses: oku('destan.ses', '1') === '1', muzik: oku('destan.muzik', '1') === '1' };
export const sesAcik = () => D.ses;
export const muzikAcik = () => D.muzik;
const GS = 0.9, GM = 0.5; // efekt ve müzik ana seviyeleri

let ac = null, anaS = null, anaM = null, kisM = null, harita = null, calan = null, istenen = null, istekT = 0, dokunuldu = false, cozucu = null;
const tampon = new Map(), sonMuzik = [];
const CZ = 'ses/';
export const dokunulduMu = () => dokunuldu;

// Çözme işi ses izni gerektirmez; dosyalar ilk dokunuştan önce hazır olabilir
function coz(b) {
  if (!cozucu) { const O = window.OfflineAudioContext || window.webkitOfflineAudioContext; cozucu = O ? new O(2, 1, 44100) : ac; }
  return new Promise((t, r) => { const p = cozucu.decodeAudioData(b, t, r); p?.then?.(t, r); });
}
function getir(ad) {
  if (!tampon.has(ad)) tampon.set(ad, fetch(`${CZ}${ad}.mp3`).then((r) => { if (!r.ok) throw new Error(`Ses yok: ${ad}`); return r.arrayBuffer(); }).then(coz).catch(() => null));
  return tampon.get(ad);
}
const haritaAl = () => fetch(`${CZ}efekt.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { harita = j; }).catch(() => 0);
let hz_ = null;
export function sesHazirla(...muzikler) { // efektleri ve verilen müzikleri önden indirir
  if (!(window.AudioContext || window.webkitAudioContext)) return Promise.resolve();
  hz_ ||= haritaAl();
  return Promise.all([hz_, D.ses ? getir('efekt') : 0, ...(D.muzik ? muzikler.map((m) => getir(`m_${m}`)) : [])]);
}
function kur() {
  if (ac) return;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try {
    ac = new A();
    const son = ac.createDynamicsCompressor(); son.threshold.value = -13; son.ratio.value = 4; son.attack.value = 0.004; son.release.value = 0.2; son.connect(ac.destination);
    anaS = ac.createGain(); anaM = ac.createGain(); kisM = ac.createGain(); anaS.gain.value = D.ses ? GS : 0; anaM.gain.value = D.muzik ? GM : 0; anaS.connect(son); anaM.connect(kisM); kisM.connect(son);
  } catch { ac = null; return; }
  sesHazirla();
}
function uyan() {
  dokunuldu = true; kur(); if (!ac) return;
  const basla = () => { if (istenen !== (calan?.ad ?? null)) cal(istenen); };
  if (ac.state === 'running') basla(); else ac.resume().then(basla).catch(() => 0);
}
for (const t of ['pointerdown', 'keydown', 'touchend']) addEventListener(t, uyan, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => 0); else ac.resume().catch(() => 0); });

// Efekt: hepsi tek dosyada (efekt.mp3), yerleri efekt.json'da. Aynı ad için birkaç çeşit olabilir.
export async function ses(ad, { guc = 1, el = null, hiz = 1 } = {}) {
  if (!ac || !D.ses || !harita || S.atla > 1 || ac.state !== 'running') return;
  const l = harita[el ? `${ad}_${el}` : ad] || harita[ad]; if (!l) return;
  const b = await getir('efekt'); if (!b) return;
  const [bas, sure, g = 1] = Array.isArray(l[0]) ? l[Math.floor(Math.random() * l.length)] : l;
  const n = ac.createBufferSource(), v = ac.createGain();
  n.buffer = b; n.playbackRate.value = hiz * (0.96 + Math.random() * 0.08); v.gain.value = Math.min(1.6, guc * g);
  n.connect(v).connect(anaS); n.start(0, bas, sure);
}

// Müzik: ad değişince eskisi kısılır, yenisi açılır. null müziği susturur.
export function muzik(ad) { if (ad !== istenen) istekT = performance.now(); istenen = ad; if (ac && ac.state === 'running') cal(ad); }
const sondur = (c, sn) => { if (!c?.v) return; const t = ac.currentTime; c.v.gain.cancelScheduledValues(t); c.v.gain.setValueAtTime(c.v.gain.value, t); c.v.gain.linearRampToValueAtTime(0, t + sn); c.n.stop(t + sn + 0.1); };
function kaynakAc(c, b, d, yer, ac_) {
  const n = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime;
  n.buffer = b; if (d) { n.loop = true; n.loopStart = d[0]; n.loopEnd = d[0] + d[1]; }
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(1, t + ac_); n.connect(v).connect(anaM); n.start(0, yer);
  Object.assign(c, { n, v, b, t0: t - yer });
}
async function cal(ad) {
  if ((calan?.ad ?? null) === ad) return;
  sondur(calan, 0.9); calan = null;
  if (!ad || !D.muzik) return;
  const bu = calan = { ad }, [b] = await Promise.all([getir(`m_${ad}`), hz_ ||= haritaAl()]); if (!b || calan !== bu) return;
  const i = sonMuzik.indexOf(ad); if (i >= 0) sonMuzik.splice(i, 1); sonMuzik.push(ad); if (sonMuzik.length > 2) tampon.delete(`m_${sonMuzik.shift()}`); // bellekte en çok iki müzik
  const d = harita?.[`m_${ad}`], gec = (performance.now() - istekT) / 1000;
  if (d) kaynakAc(bu, b, d, d[0], 1.2); else if (gec < b.duration - 1) kaynakAc(bu, b, null, gec > 0.2 ? gec : 0, gec > 0.2 ? 0.4 : 0.03); // film müziği geç başlarsa kaldığı yerden
}
// Film müziği görüntüden kaydıysa sahne başında doğru yere alınır
export function muzikYer(sn) {
  const c = calan; if (!c?.n || c.n.loop || ac.state !== 'running' || Math.abs(ac.currentTime - c.t0 - sn) < 0.22 || sn > c.b.duration - 0.5) return;
  const { n, v, b } = c; sondur({ n, v }, 0.15); kaynakAc(c, b, null, sn, 0.1);
}
// Büyük anlarda müziği kısar, sonra geri açar
export function muzikKis(oran = 0.2, ms = 1500, don = 900) {
  if (!ac || !kisM || S.atla > 9) return;
  const g = kisM.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(oran, t + 0.09); g.setValueAtTime(oran, t + ms / 1000); g.linearRampToValueAtTime(1, t + (ms + don) / 1000);
}
export function sesAyarla(tur, acik) {
  D[tur] = acik; yazK(`destan.${tur}`, acik ? '1' : '0');
  if (!ac) return;
  const g = tur === 'ses' ? anaS : anaM; g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(acik ? (tur === 'ses' ? GS : GM) : 0, ac.currentTime + 0.15);
  if (tur === 'muzik' && acik && !calan?.n) { calan = null; istekT = performance.now(); cal(istenen); }
}
