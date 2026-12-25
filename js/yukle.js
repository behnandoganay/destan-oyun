// Yükleme: sahnenin kurulumu, düello öncesi görsellerin hazırlanması ve ilerleme perdesi.
import { T } from './dil.js';
import { MONSTERS, CARDS } from './data.js';
import { $, k } from './common.js';
import { S, sahneKur, atlasKur, arenaYukle, arenaKaldir, temizle, kamSifirla, sonSifirla, tw } from './sahne.js';
import { doku, dokuTemizle } from './gl.js';
import { X, levhaHazirla } from './efekt.js';
import { ARENA, RAKIP_ARENA } from './arena.js';
import { kuklaYukle } from './kukla.js';

export const gorselVar = () => S.var;
let atlasSoz = null;

// WebGL yoksa oyun, canavarları resim olarak gösteren sade görünümle çalışır
export async function sahneBaslat(cv) {
  if (!sahneKur(cv)) { document.body.classList.add('duz'); return false; }
  atlasSoz = atlasKur({ parca: X('parca'), alev: X('alev'), patla: X('patla'), duman: X('duman') });
  return true;
}
export const temelHazir = () => (S.var ? Promise.all([atlasSoz, ...['halka', 'cember', 'catlak', 'catlak_k', 'don'].map(levhaHazirla)]) : Promise.resolve());

const onbellek = new Map();
// Arayüzde kullanılacak resmi önceden indirir; bulunamazsa beklemeyi bozmaz
export function resimYukle(url) {
  if (!onbellek.has(url)) onbellek.set(url, new Promise((ok) => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = url; }));
  return onbellek.get(url);
}

const SOZ = [
  'Kartın elementi sahadaki canavarınla aynıysa 1 kut ucuza gelir.',
  'Rakibin kapalı kartı büyük ihtimalle tuzaktır. Kasırga onu savurur.',
  'Destan göstergesi hasar verdikçe de aldıkça da dolar.',
  'Yedekteki canavarlar sahadakine destek verir. Takımını buna göre kur.',
  'Su Od\'u söndürür, Od Yer\'i kavurur, Yer Su\'yu yutar.',
  'Alan kartı iki tarafı da etkiler. Rakibin elementini unutma.',
  'Canavarını değiştirmek turunu bitirir ama onu kurtarabilir.',
  'Erlik Han yarı canına inince yeraltının kapıları açılır.',
  'İşine yaramayan kartı göğe ada: her tur bir kez 1 kut kazandırır.',
  'Yanan, zehirlenen, sersemleyen rakibe farklı elementlerle vur. Bakalım ne olacak?',
  'Elin boşsa sıran gelince bir yerine iki kart çekersin.',
  'Ağır kartlar bir turun olağan kutunu aşar. Kut Bereketi ve kart adamayla birikim yap.',
  'Defterindeki bilmeceler, henüz keşfetmediğin tepkimeleri anlatır.',
  'Erlik Han büyük hamlesine hazırlanırken sersemletirsen hazırlığı bozulur.',
];
// Uzun süren yüklemede ilerleme perdesini gösterir; kısa sürerse hiç görünmez
export async function yukleGoster(isler, ad = '', { hemen = false } = {}) {
  const el = $('yukle'), n = isler.length || 1; let biten = 0;
  $('ykAd').textContent = ad; $('ykSoz').textContent = T(SOZ[Math.floor(Math.random() * SOZ.length)]);
  $('ykBar').style.setProperty('--w', '4%');
  const ac = () => { el.hidden = false; }, t = hemen ? (ac(), 0) : setTimeout(ac, 280);
  const son = Promise.all(isler.map((p) => Promise.resolve(p).catch(() => 0).then(() => { biten++; $('ykBar').style.setProperty('--w', `${4 + (biten / n) * 96}%`); })));
  // bağlantı takılırsa oyun yine de açılır; eksik görseller geldikçe görünür
  await Promise.race([son, new Promise((r) => setTimeout(r, 25000))]);
  clearTimeout(t); el.hidden = true;
}

// Sahneyi boşaltır: canlı başlık, paket ekranı ya da önceki düello
export function sahneBosalt() {
  if (!S.var) return;
  temizle(); arenaKaldir(); S.aktor.p = S.aktor.e = null;
  S.arka = null; S.kat = 0; S.hiz = 1; S.ruzgar = 0.25; tw(S, { los: 0 }, 0);
  kamSifirla(0); sonSifirla(0);
}

// Düellonun görselleri: iki takım, rakibin arenası, kart resimleri. Önceki düellodan kalan dokular bellekten atılır.
export async function duelloYukle(R, takim, deste = []) {
  sahneBosalt();
  const ids = [...new Set([...takim, ...R.takim])], arenalar = [ARENA[RAKIP_ARENA[R.id]] || ARENA.bozkir, ...(R.faz2 ? [ARENA.yeralti2] : [])];
  if (S.var) {
    const kalan = new Set(arenalar.flatMap((t) => [t.gok, t.bulut?.doku, t.zemin?.doku, ...t.katman.map((l) => l.doku)]));
    dokuTemizle((u) => u.startsWith('gorsel/efekt/') || kalan.has(u) || ids.some((id) => u.startsWith(`gorsel/canavar/${id}_`)));
  }
  const kartlar = [...new Set([...deste, ...(R.deste || [])])].filter((id) => CARDS[id]);
  await yukleGoster([
    temelHazir(), ...arenalar.map((t) => arenaYukle(t)), ...ids.map(kuklaYukle), ...ids.map((id) => resimYukle(`gorsel/canavar/${id}_k.webp`)), resimYukle(`gorsel/rakip/${R.id}.webp`),
    ...['cerceve_yaygin', 'cerceve_nadir', 'cerceve_epik', 'cerceve_efsanevi', 'sirt', 'serit', 'panel', 'panel_sade'].map((a) => resimYukle(`gorsel/ui/${a}.webp`)),
  ], R.ad);
  // geri kalanlar düello sürerken iner
  setTimeout(() => {
    kartlar.forEach((id) => resimYukle(`gorsel/kart/${id}.webp`));
    if (S.var && kartlar.includes('kalganci_cak')) ['kaya', 'gunes'].forEach(levhaHazirla);
    if (S.var) ids.forEach((id) => MONSTERS[id] && doku(`gorsel/canavar/${id}_p.webp`));
  }, 900 * k());
}
