// Oyuncu profili: koleksiyon, deste, akçe, istatistik.
// Önce telefondaki yerel kayıt yüklenir; sayfa kişiye özel veritabanına bağlanabilirse
// kayıt oraya da yazılır (başka cihazdan girince de durur). Daha yeni olan kazanır.
import { MONSTERS, CARDS, BASLANGIC, BASLANGIC_DESTE, EKONOMI, RAKIPLER } from './data.js';

const ILK_CANAVARLAR = Object.keys(MONSTERS).filter((id) => !MONSTERS[id].kilit);

const KEY = 'destan.profil.v1';
const S = { prof: null, db: null, uid: null, bulut: false, timer: null, yaziliyor: false, bekleyen: false };

export function yeniProfil() {
  return {
    v: 1, t: 0, akce: EKONOMI.baslangicAkce, bedava: EKONOMI.hosgeldinPaket,
    kol: { ...BASLANGIC },
    deste: { takim: ['gokboru', 'tepegoz', 'sahmeran'], kartlar: { ...BASLANGIC_DESTE } },
    ist: { zafer: 0, yenilgi: 0, paket: 0 },
    yeni: [], // paketten yeni gelen, henüz destede bakılmamış kartlar
    canavarlar: [...ILK_CANAVARLAR], // sahip olunan canavarlar (yolculukta yenileri açılır)
    harita: { yenilen: [] }, // yenilen rakiplerin kimlikleri
  };
}

function gecerli(p) {
  if (!p || p.v !== 1 || typeof p.kol !== 'object' || !p.deste?.kartlar || !Array.isArray(p.deste.takim)) return null;
  const q = structuredClone(p);
  for (const id of Object.keys(q.kol)) if (!CARDS[id]) delete q.kol[id];
  for (const id of Object.keys(q.deste.kartlar)) if (!CARDS[id]) delete q.deste.kartlar[id];
  q.deste.takim = q.deste.takim.filter((id) => MONSTERS[id]);
  q.yeni = (q.yeni || []).filter((id) => CARDS[id]);
  q.ist = { zafer: 0, yenilgi: 0, paket: 0, ...q.ist };
  q.canavarlar = [...new Set([...ILK_CANAVARLAR, ...(q.canavarlar || [])])].filter((id) => MONSTERS[id]);
  q.harita = { yenilen: (q.harita?.yenilen || []).filter((id) => RAKIPLER.some((r) => r.id === id)) };
  return q;
}

const timeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

export const profil = () => S.prof;
export const bulutta = () => S.bulut;

export function yukleYerel() {
  let local = null;
  try { local = gecerli(JSON.parse(localStorage.getItem(KEY))); } catch {}
  S.prof = local || yeniProfil();
  return S.prof;
}

// Veritabanına arka planda bağlanır; buluttaki kayıt daha yeniyse onChange ile bildirir.
export async function bulutaBaglan(onChange) {
  try {
    const use = window.claude?.use;
    if (!use) return;
    const [db, user] = await Promise.all([timeout(use('db'), 15000), timeout(use('user'), 15000)]);
    if (!db || !user) return;
    const uid = await timeout(user.id(), 10000);
    if (!uid) return;
    S.db = db; S.uid = uid;
    const snap = await timeout(db.doc(`data/users/${uid}/profil`).get(), 10000);
    if (!snap) return;
    S.bulut = true;
    if (snap.exists) {
      const remote = gecerli(snap.data());
      if (remote && (remote.t || 0) > (S.prof.t || 0)) {
        S.prof = remote;
        try { localStorage.setItem(KEY, JSON.stringify(remote)); } catch {}
        onChange?.(remote);
      } else if (S.prof.t) yazBulut();
    } else if (S.prof.t && !snap.metadata?.fromCache) {
      yazBulut(); // yerelde oynanmış ama bulutta henüz yok
    }
  } catch { /* bulut yoksa yerel kayıtla devam */ }
}

async function yazBulut() {
  if (!S.db || !S.uid) return;
  if (S.yaziliyor) { S.bekleyen = true; return; }
  S.yaziliyor = true;
  try { await S.db.doc(`data/users/${S.uid}/profil`).set(structuredClone(S.prof)); } catch {}
  S.yaziliyor = false;
  if (S.bekleyen) { S.bekleyen = false; yazBulut(); }
}

export function kaydet() {
  S.prof.t = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S.prof)); } catch {}
  clearTimeout(S.timer);
  S.timer = setTimeout(yazBulut, 600);
}

// ---------- deste kuralları ----------
export const kopyaSiniri = (id) => EKONOMI.kopya[CARDS[id].nadirlik];
export const desteSayisi = (p) => Object.values(p.deste.kartlar).reduce((a, n) => a + n, 0);

export function desteHatalari(p) {
  const h = [];
  const t = p.deste.takim;
  if (t.length !== 3 || new Set(t).size !== 3) h.push('Takımda 3 farklı canavar olmalı.');
  if (t.some((id) => !p.canavarlar.includes(id))) h.push('Takımda henüz kazanmadığın bir canavar var.');
  const n = desteSayisi(p);
  if (n !== EKONOMI.desteBoyu) h.push(`Destede ${EKONOMI.desteBoyu} kart olmalı (şu an ${n}).`);
  for (const [id, c] of Object.entries(p.deste.kartlar)) {
    if (c > (p.kol[id] || 0)) h.push(`${CARDS[id].ad}: sende ${p.kol[id] || 0} tane var.`);
    if (c > kopyaSiniri(id)) h.push(`${CARDS[id].ad}: en fazla ${kopyaSiniri(id)} kopya.`);
  }
  return h;
}

// ---------- paket açma ----------
const HAVUZ = Object.keys(CARDS).reduce((o, id) => ((o[CARDS[id].nadirlik] ||= []).push(id), o), {});

function zarNadirlik() {
  let r = Math.random();
  for (const [n, p] of Object.entries(EKONOMI.olasilik)) { if ((r -= p) < 0) return n; }
  return 'yaygin';
}

// Paketi açar, profili günceller ve çıkan kartları döndürür.
export function paketAc(p) {
  const bedava = p.bedava > 0;
  if (!bedava && p.akce < EKONOMI.paketFiyat) return null;
  if (bedava) p.bedava--; else p.akce -= EKONOMI.paketFiyat;
  const nad = Array.from({ length: EKONOMI.paketKart }, zarNadirlik);
  if (nad.every((n) => n === 'yaygin')) nad[nad.length - 1] = 'nadir'; // her pakette en az bir Nadir
  const SIRA = ['yaygin', 'nadir', 'epik', 'efsanevi'];
  const sonuc = nad.map((n0) => {
    // O nadirlikteki her kart doluysa bir üst nadirlikten ver (boşa tekrar kartı çıkmasın)
    let n = n0;
    if (Math.random() < EKONOMI.yukselt) for (let i = SIRA.indexOf(n0); i < SIRA.length; i++) {
      if (HAVUZ[SIRA[i]].some((x) => (p.kol[x] || 0) < kopyaSiniri(x))) { n = SIRA[i]; break; }
    }
    // Koleksiyonda olmayan kartlar daha sık, kopya sınırına ulaşmışlar daha seyrek çıkar
    const A = EKONOMI.agirlik, havuz = HAVUZ[n].map((x) => [x, !p.kol[x] ? A.yeni : p.kol[x] < kopyaSiniri(x) ? A.eksik : A.dolu]);
    let r = Math.random() * havuz.reduce((t, [, w]) => t + w, 0);
    const id = (havuz.find(([, w]) => (r -= w) < 0) || havuz[0])[0];
    const sahip = p.kol[id] || 0;
    const yeni = sahip === 0;
    let fazla = 0;
    if (sahip >= kopyaSiniri(id)) { fazla = EKONOMI.fazla[n]; p.akce += fazla; }
    else p.kol[id] = sahip + 1;
    if (yeni && !p.yeni.includes(id)) p.yeni.push(id);
    return { id, yeni, fazla };
  });
  p.ist.paket++;
  kaydet();
  return sonuc;
}

// Desteyi koleksiyondan otomatik doldurur (eksik varsa ucuz ve yaygın kartlardan başlar).
export function otomatikDoldur(p) {
  const d = p.deste.kartlar;
  for (const id of Object.keys(d)) { d[id] = Math.min(d[id], p.kol[id] || 0, kopyaSiniri(id)); if (!d[id]) delete d[id]; }
  let n = desteSayisi(p);
  const sirali = Object.keys(p.kol).sort((a, b) => CARDS[a].c - CARDS[b].c);
  while (n < EKONOMI.desteBoyu) {
    const id = sirali.find((x) => (d[x] || 0) < Math.min(p.kol[x], kopyaSiniri(x)));
    if (!id) break;
    d[id] = (d[id] || 0) + 1; n++;
  }
  while (n > EKONOMI.desteBoyu) {
    const id = Object.keys(d).sort((a, b) => CARDS[b].c - CARDS[a].c)[0];
    if (--d[id] <= 0) delete d[id];
    n--;
  }
  kaydet();
}

// ---------- yolculuk ----------
export const acikMi = (p, i) => i === 0 || p.harita.yenilen.includes(RAKIPLER[i - 1].id);
export const yenildiMi = (p, i) => p.harita.yenilen.includes(RAKIPLER[i].id);
