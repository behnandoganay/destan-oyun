// Görsel yardımcıları: canavar, kart ve rakip resimleri; küçük çizgisel simgeler; sahne için kart yüzü.
import { MONSTERS, CARDS } from './data.js';

const G = 'gorsel/';
const im = (src, cls) => `<img class="${cls}" src="${G}${src}.webp" alt="" loading="lazy" decoding="async" draggable="false">`;
// tur: p = saydam portre, k = boyalı zeminli portre, b = bütün gövde
export const canavarResmi = (id, tur = 'k', cls = '') => im(`canavar/${id}_${tur}`, `mon m-${tur} ${cls}`);
export const kartResmi = (id, cls = '') => im(`kart/${id}`, `kres ${cls}`);
export const rakipResmi = (id, cls = '') => im(`rakip/${id}`, `kam ${cls}`);

// Yüklenemeyen resim gizlenir; altındaki zemin ve tamga görünür
document.addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('yok'); }, true);

// ---------- simgeler ----------
const YOL = {
  buhar: 'M3 8c2-2.6 4.2-2.6 6.2-.9s3.900 1.500 5.700-.3c1.300-1.300 3.400-1.500 6.100.2v2.700c-2-1.200-3.500-1.200-4.700-.1-2.500 2.300-5.300 2.300-8 .1C6.800 8.400 5 8.800 3 11Zm0 5.500c2-2.600 4.200-2.600 6.200-.9s3.900 1.500 5.700-.3c1.300-1.300 3.400-1.500 6.100.2v2.700c-2-1.200-3.500-1.200-4.700-.1-2.500 2.300-5.300 2.300-8 .1-1.500-1.300-3.300-.9-5.300 1.300Zm0 5.500c2-2.600 4.200-2.600 6.200-.9s3.900 1.500 5.700-.3c1.300-1.300 3.400-1.500 6.100.2v2.700c-2-1.200-3.500-1.200-4.700-.1-2.500 2.300-5.300 2.300-8 .1C6.800 19.400 5 19.800 3 22Z',
  can: 'M12 21C5 15.5 2.5 12 2.5 8.4 2.5 5.4 4.8 3.5 7.3 3.5c1.9 0 3.7 1 4.7 2.9 1-1.9 2.8-2.9 4.7-2.9 2.5 0 4.8 1.9 4.8 4.9 0 3.6-2.5 7.1-9.5 12.6z',
  guc: 'M20.8 2.4l-1.2 5.2-9 9 1.6 1.6-1.4 1.4-2.4-2.4-3.6 3.6-2-2 3.6-3.6L4 12.8l1.4-1.4L7 13l9-9 4.8-1.6z',
  zirh: 'M12 2l8.5 3v6.2c0 5-3.4 8.7-8.5 10.8-5.1-2.1-8.5-5.8-8.5-10.8V5L12 2zm0 3.1v13.5c3.3-1.7 5.6-4.2 5.6-7.5V7.1L12 5.1z',
  yildiz: 'M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6 12 2z',
  kilit: 'M7 10V7.5a5 5 0 0110 0V10h1.5v11h-13V10H7zm2.6 0h4.8V7.5a2.4 2.4 0 00-4.8 0V10z',
  od: 'M12.8 2c.6 3.4 5.7 6.2 5.7 12a6.5 6.5 0 01-13 0c0-2.7 1.4-4.6 2.7-6 .2 1.7.9 2.7 1.8 3.2C9.7 7.8 10.6 4.4 12.8 2z',
  zehir: 'M12 2c3.6 4.9 6.2 8.2 6.2 12a6.2 6.2 0 01-12.4 0C5.8 10.2 8.4 6.900 12 2zm-2.700 11.200a2.700 2.700 0 002.700 4.200v-1.600c-1 0-1.500-1-1.300-2.100z',
  yukari: 'M12 3l8 8h-4.600v3H8.600v-3H4l8-8zm-3.400 13h6.800v2.200H8.600V16zm0 3.600h6.800V21H8.600v-1.400z',
  asagi: 'M12 21l-8-8h4.600v-3h6.800v3H20l-8 8zM8.600 5.800h6.800V8H8.600V5.800zm0-2.800h6.800v1.400H8.600V3z',
  bilgi: 'M12 2a10 10 0 100 20 10 10 0 000-20zm-1.300 5h2.600v2.500h-2.600V7zm0 4h2.600v6.500h-2.600V11z',
  akce: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 2.500a7.500 7.500 0 110 15 7.500 7.500 0 010-15zm0 2.500l-3.500 5 3.500 5 3.500-5L12 7z',
};
export const simge = (ad, cls = '') => `<svg class="sm sm-${ad} ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${YOL[ad]}"/></svg>`;

// ---------- sahnedeki kart yüzü (çağırma sahnesi) ----------
const yuk = new Map();
function resim(url) {
  if (!yuk.has(url)) yuk.set(url, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { yuk.delete(url); ok(null); }; i.src = url; }));
  return yuk.get(url);
}
export async function kartYuzu(id) {
  const m = MONSTERS[id] || CARDS[id], canavar = !!MONSTERS[id];
  const [a, c, p] = await Promise.all([resim(`${G}${canavar ? `canavar/${id}_k` : `kart/${id}`}.webp`), resim(`${G}ui/cerceve_${m.nadirlik}.webp`), resim(`${G}ui/plaka_${m.nadirlik}.webp`), document.fonts?.load?.('800 40px "Alegreya SC"').catch(() => 0)]);
  const t = document.createElement('canvas'); t.width = 504; t.height = 704;
  const g = t.getContext('2d'); g.save(); g.beginPath(); g.roundRect ? g.roundRect(8, 8, 488, 688, 26) : g.rect(8, 8, 488, 688); g.clip();
  g.fillStyle = '#101c20'; g.fillRect(0, 0, 504, 704);
  if (a) { const o = Math.max(504 / a.width, 704 / a.height), w = a.width * o, h = a.height * o; g.drawImage(a, (504 - w) / 2, (704 - h) / 2, w, h); }
  const gr = g.createLinearGradient(0, 520, 0, 704); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = gr; g.fillRect(0, 520, 504, 184); g.restore();
  if (c) g.drawImage(c, 0, 0, 504, 704);
  if (p) g.drawImage(p, 24, 596, 456, 74);
  g.font = '800 40px "Alegreya SC", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.8)'; g.fillStyle = '#ffeebf';
  g.strokeText(m.ad, 252, 634, 380); g.fillText(m.ad, 252, 634, 380);
  return t;
}
