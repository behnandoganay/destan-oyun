// Oyuncu profili: koleksiyon, deste, akçe, istatistik.
// Önce telefondaki yerel kayıt yüklenir; sayfa kişiye özel veritabanına bağlanabilirse
// kayıt oraya da yazılır (başka cihazdan girince de durur). Daha yeni olan kazanır.
import { T } from './dil.js';
import { MONSTERS, CARDS, BASLANGIC, BASLANGIC_DESTE, EKONOMI, RAKIPLER, TEPKIME, SEVIYE, YETENEK, YETENEK_SEVIYE } from './data.js';

const ILK_CANAVARLAR = Object.keys(MONSTERS).filter((id) => !MONSTERS[id].kilit);

const SURUM = 9; // kart kuralları değişince artar; eski kayıtlar `gecir` ile bir kez uyarlanır
const KEY = 'destan.profil.v1';
const S = { prof: null, db: null, uid: null, bulut: false, timer: null, yaziliyor: false, bekleyen: false };

export function yeniProfil() {
  return {
    v: 1, surum: SURUM, t: 0, akce: EKONOMI.baslangicAkce, bedava: EKONOMI.hosgeldinPaket,
    kol: { ...BASLANGIC },
    deste: { takim: ['gokboru', 'tepegoz', 'sahmeran'], kartlar: { ...BASLANGIC_DESTE } },
    ist: { zafer: 0, yenilgi: 0, paket: 0 },
    yeni: [], // paketten yeni gelen, henüz destede bakılmamış kartlar
    canavarlar: [...ILK_CANAVARLAR], // sahip olunan canavarlar (yolculukta yenileri açılır)
    harita: { yenilen: [] }, // yenilen rakiplerin kimlikleri
    gelisim: {}, // canavar gelişimi: { canavar: { x: puan, y: seçilen yetenek (0/1) ya da null } }
    defter: {}, // keşfedilen element tepkimeleri: { tepkime: kaç kez görüldü }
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
  q.defter = Object.fromEntries(Object.entries(q.defter || {}).filter(([k, n]) => TEPKIME[k] && n > 0));
  q.harita = { yenilen: (q.harita?.yenilen || []).filter((id) => RAKIPLER.some((r) => r.id === id)) };
  q.gelisim = Object.fromEntries(Object.entries(q.gelisim || {}).filter(([id, g]) => MONSTERS[id] && g).map(([id, g]) => [id, { x: Math.max(0, Math.floor(Number(g.x) || 0)), y: YETENEK[id][g.y] && g.x >= SEVIYE.esik[YETENEK_SEVIYE - 1] ? Number(g.y) : null }]));
  if (!(q.surum >= 8)) gecir8(q);
  if (!(q.surum >= SURUM)) gecir9(q);
  return q;
}
// 0.8: desteler 20 karttan 30'a çıktı. Yeni başlangıç koleksiyonunun eksikleri ve kazanılmış ödül kartları hediye edilir,
// deste 30'a tamamlanır, yeni kartları tanımak için birkaç paket verilir.
function gecir8(q) {
  const ver = (id, n) => { if ((q.kol[id] || 0) >= n) return; if (!q.kol[id] && !q.yeni.includes(id)) q.yeni.push(id); q.kol[id] = n; };
  for (const [id, n] of Object.entries(BASLANGIC)) ver(id, n);
  for (const R of RAKIPLER) if (R.odul.kart && q.harita.yenilen.includes(R.id)) ver(R.odul.kart, 1);
  q.bedava = (q.bedava || 0) + EKONOMI.guncellemePaket;
  q.surum = 8;
  // Önce hazır destenin kartlarıyla, yetmezse koleksiyonun ucuz kartlarıyla tamamla
  const d = q.deste.kartlar; let n = desteSayisi(q);
  for (let tur = 1; tur <= 3 && n < EKONOMI.desteBoyu; tur++) for (const [id, k] of Object.entries(BASLANGIC_DESTE)) if (n < EKONOMI.desteBoyu && tur <= k && (d[id] || 0) < tur) { d[id] = (d[id] || 0) + 1; n++; }
  otomatikDoldur(q, false);
}
// 0.9: canavar seviyeleri geldi. Eski düellolar boşa gitmesin: takımdakiler yetenek seçmeye bir zafer kala,
// öteki canavarlar ilk seviyeye bir adım kala başlar.
function gecir9(q) {
  const puan = q.ist.zafer * SEVIYE.zafer + q.ist.yenilgi * SEVIYE.yenilgi, [a, b] = SEVIYE.esik;
  for (const id of q.canavarlar) if (!q.gelisim[id] && puan) q.gelisim[id] = { x: Math.min(puan, q.deste.takim.includes(id) ? b - SEVIYE.zafer : a - SEVIYE.yenilgi), y: null };
  q.surum = SURUM;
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

// ---------- tepkime defteri ----------
export const biliyor = (kind) => !!S.prof?.defter?.[kind];
// Görülen tepkimeyi deftere işler; ilk kez görüldüyse true döner
export function defterYaz(kind) {
  const d = (S.prof.defter ||= {}), ilk = !d[kind];
  d[kind] = (d[kind] || 0) + 1;
  if (ilk) kaydet(); // sayaçlar düello sonundaki kayıtla birlikte yazılır
  return ilk;
}

// ---------- deste kuralları ----------
export const kopyaSiniri = (id) => EKONOMI.kopya[CARDS[id].nadirlik];
export const desteSayisi = (p) => Object.values(p.deste.kartlar).reduce((a, n) => a + n, 0);

export function desteHatalari(p) {
  const h = [];
  const t = p.deste.takim;
  if (t.length !== 3 || new Set(t).size !== 3) h.push(T('Takımda 3 farklı canavar olmalı.'));
  if (t.some((id) => !p.canavarlar.includes(id))) h.push(T('Takımda henüz kazanmadığın bir canavar var.'));
  const n = desteSayisi(p);
  if (n !== EKONOMI.desteBoyu) h.push(T`Destede ${EKONOMI.desteBoyu} kart olmalı (şu an ${n}).`);
  for (const [id, c] of Object.entries(p.deste.kartlar)) {
    if (c > (p.kol[id] || 0)) h.push(T`${CARDS[id].ad}: sende ${p.kol[id] || 0} tane var.`);
    if (c > kopyaSiniri(id)) h.push(T`${CARDS[id].ad}: en fazla ${kopyaSiniri(id)} kopya.`);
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
export function otomatikDoldur(p, yaz = true) {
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
  if (yaz) kaydet();
}

// ---------- canavar gelişimi ----------
export const gelisim = (p, id) => p.gelisim[id] || { x: 0, y: null };
export const seviyeBul = (x) => SEVIYE.esik.filter((e) => x >= e).length;
export const seviye = (p, id) => seviyeBul(gelisim(p, id).x);
// Yetenek seçme hakkı doğmuş ama henüz seçilmemiş mi?
export const secimBekliyor = (p, id) => seviye(p, id) >= YETENEK_SEVIYE && gelisim(p, id).y == null;
// Bir sonraki seviyeye giden yol: { sv, var, gerek } (son seviyede gerek 0)
export function ilerleme(p, id) {
  const { x } = gelisim(p, id), sv = seviyeBul(x), alt = SEVIYE.esik[sv - 1] || 0, ust = SEVIYE.esik[sv];
  return { sv, var: ust ? x - alt : 0, gerek: ust ? ust - alt : 0 };
}
// Düello takımı: motorun beklediği { id, sv, yt }
export const takimKur = (p, takim) => takim.map((id) => ({ id, sv: seviye(p, id), yt: seviye(p, id) >= YETENEK_SEVIYE ? gelisim(p, id).y : null }));
// Yenilmiş rakibin canavarları, oyuncunun şu anki takımının ortalama seviyesine kadar büyür
export function rakipSeviyesi(p, R) {
  if (!p.harita.yenilen.includes(R.id)) return R.sv || 0;
  return Math.max(R.sv || 0, Math.floor(p.deste.takim.reduce((t, id) => t + seviye(p, id), 0) / p.deste.takim.length));
}
export function rakipTakimi(p, R) {
  const sv = rakipSeviyesi(p, R);
  return R.takim.map((id) => ({ id, sv, yt: sv >= YETENEK_SEVIYE ? Math.floor(Math.random() * 2) : null }));
}
// Düello sonunda takıma puan yazar: [{ id, once, sonra, atladi }]
export function puanVer(p, takim, won) {
  return takim.map((id) => {
    const g = (p.gelisim[id] ||= { x: 0, y: null }), once = g.x;
    g.x = Math.min(SEVIYE.esik.at(-1), g.x + (won ? SEVIYE.zafer : SEVIYE.yenilgi));
    return { id, once, sonra: g.x, atladi: seviyeBul(g.x) > seviyeBul(once) ? seviyeBul(g.x) : 0 };
  });
}
// Yetenek seçer; ilk seçim bedava, değiştirmek akçe ister. Başarısızsa false.
export function yetenekSec(p, id, y) {
  if (seviye(p, id) < YETENEK_SEVIYE || !YETENEK[id][y]) return false;
  const g = p.gelisim[id]; if (g.y === y) return true;
  if (g.y != null) { if (p.akce < SEVIYE.degistir) return false; p.akce -= SEVIYE.degistir; }
  g.y = y; kaydet(); return true;
}

// ---------- yolculuk ----------
export const acikMi = (p, i) => i === 0 || p.harita.yenilen.includes(RAKIPLER[i - 1].id);
export const yenildiMi = (p, i) => p.harita.yenilen.includes(RAKIPLER[i].id);
