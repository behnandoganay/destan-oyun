// Düello dışı ekranlar: ana menü, yolculuk haritası, deste kurma, takım seçimi, kart paketleri, ödüller.
import { MONSTERS, CARDS, NADIRLIK, EKONOMI, zaferAkcesi, ELEMENTS, RAKIPLER, TEPKIME, SEVIYE, YETENEK, YETENEK_SEVIYE, EFSANE, cogalt } from './data.js';
import { $, esc, show, screen, modal, closeModal, closeOn, toast, cardHtml, monCardHtml, cardModal, svHtml, elChip, wait } from './common.js';
import { canavarResmi, rakipResmi, simge } from './art.js';
import { RAKIP_ARENA } from './arena.js';
import {
  profil, kaydet, desteHatalari, desteSayisi, kopyaSiniri, paketAc, otomatikDoldur, bulutta, acikMi, yenildiMi,
  seviye, seviyeBul, gelisim, ilerleme, secimBekliyor, yetenekSec, puanVer, rakipSeviyesi,
} from './save.js';
import { canavarCani, canavarGucu } from './engine.js';
import { muzik, ses } from './ses.js';
import { T } from './dil.js';
import { paketPatla, kartAc } from './sinema.js';
import { resimYukle } from './yukle.js';
const ZAFER_ARALIK = `${zaferAkcesi(RAKIPLER[0])}–${zaferAkcesi(RAKIPLER[RAKIPLER.length - 1])}`;

// ---------- tepkime defteri ----------
const DURUM = { burn: ['Yanık', 'od'], poison: ['Zehir', 'zehir'], stun: ['Sersem', 'yildiz'] };
export function tepkimeHtml(kind) {
  const t = TEPKIME[kind], [ad, ik] = DURUM[t.durum], n = profil().defter[kind];
  if (!n) return `<div class="tk-satir gizli"><div class="tk-es"><span class="chip">?</span><i>+</i><span class="chip">?</span></div><b>???</b><p>“${esc(t.ipucu)}”</p></div>`;
  return `<div class="tk-satir t-${kind}"><div class="tk-es">${elChip(t.el)}<i>+</i><span class="chip s-${t.durum}">${simge(ik)}${T(ad)}</span></div><b>${esc(t.ad)}</b><p>${esc(t.text)}</p></div>`;
}
export function defterHtml() {
  const L = Object.keys(TEPKIME), n = L.filter((x) => profil().defter[x]).length;
  return `<h3>${T('Tepkime defteri')} <small class="tk-say">${n} / ${L.length}</small></h3>
    <p class="lore">${n === L.length ? T('Bütün tepkimeleri keşfettin. Şimdi onları birbirine bağlama zamanı.') : T('Bir canavarın üstündeki durum, doğru elementle buluşunca tepkimeye girer. Keşfetmediklerin bilmece olarak yazılı.')}</p>
    <div class="tk-liste">${L.map(tepkimeHtml).join('')}</div>`;
}

let ctx = { startDuel: null };
const M = { filtre: 'hepsi', picks: [], aciliyor: false };
const NAD_SIRA = { yaygin: 0, nadir: 1, epik: 2, efsanevi: 3 };
const TUR_SIRA = { buyu: 0, tuzak: 1, surekli: 2, alan: 3 };
const yildizlar = (n) => `<span class="nstar" aria-label="${T`Zorluk ${n}/5`}">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
const akceYaz = (n) => `${simge('akce')}${T`${n} akçe`}`;

// ---------- ana menü ----------
export function menu() {
  const p = profil(), yenilen = p.harita.yenilen.length, sira = RAKIPLER.find((r, i) => acikMi(p, i) && !yenildiMi(p, i));
  $('akceBar').innerHTML = `<span class="akce">${akceYaz(p.akce)}</span>${p.bedava ? `<span class="bedava">${T`${p.bedava} bedava paket`}</span>` : ''}`;
  $('stat').textContent = T`Zafer ${p.ist.zafer} · Yenilgi ${p.ist.yenilgi} · Koleksiyon ${Object.keys(p.kol).length}/${Object.keys(CARDS).length} · Canavar ${p.canavarlar.length}/${Object.keys(MONSTERS).length}` + (bulutta() ? T(' · Kayıt hesabında') : '');
  $('bStart').innerHTML = `${T('Yolculuk')} <small>${yenilen}/${RAKIPLER.length}${sira ? T` · sıradaki: ${esc(sira.ad)}` : T(' · destan tamamlandı')}</small>`;
  $('bPack').innerHTML = `${T('Paketler')} <small>${p.bedava ? T`${p.bedava} bedava` : p.akce >= EKONOMI.paketFiyat ? T('Akçen yetiyor') : T`${EKONOMI.paketFiyat} akçe`}</small>`;
  $('bDeck').innerHTML = `${T('Destem')} <small>${p.canavarlar.some((id) => secimBekliyor(p, id)) ? T('Yetenek seçimi bekliyor') : p.yeni.length ? T`${p.yeni.length} yeni kart` : T`${desteSayisi(p)}/${EKONOMI.desteBoyu} kart`}</small>`;
  muzik('menu'); show('title'); yenilikler(p);
}
// Oyunu daha önce oynamış olana yeni sürümün getirdikleri bir kez anlatılır
const NOT = 'destan.not', NOT_SURUM = 9;
function yenilikler(p) {
  try { if (parseFloat(localStorage.getItem(NOT)) >= NOT_SURUM) return; localStorage.setItem(NOT, NOT_SURUM); } catch { return; }
  if (!(p.ist.zafer + p.ist.yenilgi)) return;
  modal(`<h3>${T('Yenilikler')}</h3><ul class="help">
    <li>${T('Canavarların artık seviye atlıyor: güçleniyor, yetenek kazanıyor ve efsaneleri parça parça açılıyor.')}</li>
    <li>${T('Eski düelloların boşa gitmedi: canavarların o günlerden puan kazandı.')}</li>
    <li>${T('Yendiğin rakiplerin canavarları da takımınla birlikte güçleniyor.')}</li>
    <li>${T('Düellolar daha çok akçe kazandırıyor.')}</li></ul>
    <div class="row"><button class="btn main" data-x="close">${T('Tamam')}</button></div>`).onclick = (ev) => { if (ev.target.closest('[data-x]')) closeModal(); };
}

export function duelloyaGit(R) {
  const p = profil(), h = desteHatalari(p);
  if (h.length) { toast(h[0]); return deste(); }
  closeModal();
  ctx.startDuel([...p.deste.takim], cogalt(p.deste.kartlar), R);
}

// ---------- yolculuk haritası ----------
const manzara = (R) => `gorsel/harita/${RAKIP_ARENA[R.id]}.webp`;
const bust = (R) => `<img class="hbust" src="gorsel/${R.id === 'erlik' ? 'canavar' : 'rakip'}/${R.id}_p.webp" alt="" draggable="false">`;
export function harita() {
  const p = profil();
  $('hList').innerHTML = RAKIPLER.map((R, i) => {
    const acik = acikMi(p, i), yenik = yenildiMi(p, i), st = yenik ? 'done' : acik ? 'open' : 'locked';
    const o = [R.odul.canavar && MONSTERS[R.odul.canavar].ad, R.odul.kart && CARDS[R.odul.kart].ad].filter(Boolean), odul = o.length ? T`Ödül: ${o.join(' ve ')}` : '';
    return `<div class="hband ${i % 2 ? 'ters' : ''} ${R.boss ? 'boss' : ''} st-${st}" style="background-image:url(${manzara(R)})">
      <button class="node" data-i="${i}" ${acik ? '' : 'aria-disabled="true"'}>${bust(R)}
        <span class="ninfo"><span class="hbolge">${esc(R.bolge)}</span><b>${acik ? esc(R.ad) : T('Bilinmeyen rakip')}</b><small>${acik ? esc(R.unvan) : T('Önceki rakibi yen')}</small>
        ${yildizlar(R.yildiz)}
        <span class="ntag">${yenik ? T('Yenildi ✓') : acik ? (R.boss ? T('Son savaş') : T('Sıradaki')) : `${simge('kilit')} ${T('Kilitli')}`}</span>${acik && !yenik && odul ? `<span class="nodul">${esc(odul)}</span>` : ''}</span>
      </button></div>`;
  }).join('');
  muzik('menu'); show('harita');
  $('hList').querySelector('.st-open')?.scrollIntoView({ block: 'center' });
}

function rakipModal(i) {
  const p = profil(), R = RAKIPLER[i], rsv = rakipSeviyesi(p, R);
  if (!acikMi(p, i)) { toast(T`Önce ${RAKIPLER[i - 1].ad} rakibini yen.`); return; }
  const odul = yenildiMi(p, i) ? T`Tekrar düello: zafer ${zaferAkcesi(R)}, yenilgi ${EKONOMI.yenilgi} akçe.`
    : `${T`İlk zafer: ${R.odul.akce} akçe`}${R.odul.kart ? T` + ${CARDS[R.odul.kart].ad} kartı` : ''}${R.odul.canavar ? T` + yeni canavar: ${MONSTERS[R.odul.canavar].ad}` : ''}.`;
  const zor = T({ kolay: 'Kolay', orta: 'Orta', zor: 'Zor' }[R.ai]);
  const ekstra = [R.eOpts?.destan ? T`destan göstergesi %${R.eOpts.destan} dolu başlar` : '', R.eOpts?.kutBonus ? T`her tur +${R.eOpts.kutBonus} kut` : '', R.faz2 ? T('yarı canda ikinci aşamaya geçer') : '', R.eOpts?.niyet ? T('büyük hamlesini bir tur önceden belli eder; durdurabilirsin') : ''].filter(Boolean);
  ses('sec');
  modal(`<div class="rk-head ${R.boss ? 'boss' : ''}" style="background-image:url(${manzara(R)})">${bust(R)}<div><h3>${esc(R.ad)}</h3><p>${esc(R.unvan)}</p><p>${esc(R.bolge)}</p>
      ${yildizlar(R.yildiz)} <small>${zor}</small></div></div>
    <h4 class="sub">${T('Takımı')}</h4>
    <div class="rk-team">${R.takim.map((id) => monCardHtml(id, 'sade', rsv)).join('')}</div>
    ${yenildiMi(p, i) && rsv > (R.sv || 0) ? `<p class="lore">${T('Canavarları senin takımınla birlikte güçlendi.')}</p>` : ''}
    ${ekstra.length ? `<p class="lore">${T`Dikkat: ${ekstra.join(', ')}.`}</p>` : ''}
    <p class="rk-odul">${odul}</p>
    <div class="row"><button class="btn" data-x="close">${T('Vazgeç')}</button><button class="btn main" data-x="go">${T('Düello')}</button></div>`)
    .onclick = (ev) => {
      const x = ev.target.closest('[data-x]')?.dataset.x;
      if (x === 'close') closeModal();
      if (x === 'go') duelloyaGit(R);
    };
}

// ---------- deste kurma ----------
const FILTRELER = [['hepsi', 'Tümü'], ['buyu', 'Büyü'], ['tuzak', 'Tuzak'], ['surekli', 'Sürekli'], ['alan', 'Alan'], ['yeni', 'Yeni']];

export function deste() { renderDeste(); muzik('menu'); show('deste'); }

function renderDeste() {
  const p = profil(), d = p.deste.kartlar, n = desteSayisi(p), h = desteHatalari(p);
  $('dCount').textContent = `${n}/${EKONOMI.desteBoyu}`;
  $('dCount').classList.toggle('bad', n !== EKONOMI.desteBoyu);
  $('dInfo').textContent = h.length ? h[0] : T('Deste hazır. Bir karta dokunursan ayrıntısını görürsün.');
  $('dInfo').classList.toggle('bad', !!h.length);
  $('dPlay').disabled = !!h.length;
  $('dTeam').innerHTML = p.deste.takim.map((id, i) => `<div class="tm"><span class="tn">${i + 1}</span>${monCardHtml(id, 'sade', seviye(p, id))}${secimBekliyor(p, id) ? `<small class="secbek">${T('Yetenek seç!')}</small>` : `<small>${esc(MONSTERS[id].yedek.ad)}</small>`}</div>`).join('');
  $('dFilter').innerHTML = FILTRELER.map(([k, ad]) => `<button class="${M.filtre === k ? 'on' : ''}" data-f="${k}">${T(ad)}${k === 'yeni' && p.yeni.length ? ` ${p.yeni.length}` : ''}</button>`).join('');
  const ids = Object.keys(CARDS).filter((id) => M.filtre === 'hepsi' || (M.filtre === 'yeni' ? p.yeni.includes(id) : CARDS[id].tur === M.filtre))
    .sort((a, b) => (!p.kol[a]) - (!p.kol[b]) || TUR_SIRA[CARDS[a].tur] - TUR_SIRA[CARDS[b].tur] || CARDS[a].c - CARDS[b].c || NAD_SIRA[CARDS[a].nadirlik] - NAD_SIRA[CARDS[b].nadirlik]);
  $('dList').innerHTML = ids.map((id) => {
    const have = p.kol[id] || 0, inD = d[id] || 0, max = Math.min(have, kopyaSiniri(id));
    if (!have) return `<div class="dk locked" data-id="${id}">${cardHtml(id, 'mini')}<span class="kilitnot">${simge('kilit')}${T('Henüz yok')}</span></div>`;
    return `<div class="dk ${inD ? 'in' : ''}" data-id="${id}">${p.yeni.includes(id) ? `<span class="dyeni">${T('Yeni')}</span>` : ''}${cardHtml(id, 'mini')}
      <div class="dr-ctl"><button data-a="-" ${inD ? '' : 'disabled'} aria-label="${T`${esc(CARDS[id].ad)} çıkar`}">−</button><b>${inD}/${have}</b><button data-a="+" ${inD < max && n < EKONOMI.desteBoyu ? '' : 'disabled'} aria-label="${T`${esc(CARDS[id].ad)} ekle`}">+</button></div></div>`;
  }).join('') || `<p class="empty">${T('Bu filtrede kart yok.')}</p>`;
}

function desteTik(ev) {
  const p = profil(), d = p.deste.kartlar, f = ev.target.closest('[data-f]');
  if (f) { M.filtre = f.dataset.f; ses('sec'); renderDeste(); return; }
  const dk = ev.target.closest('.dk');
  if (!dk) return;
  const id = dk.dataset.id, btn = ev.target.closest('[data-a]');
  if (btn) {
    if (btn.dataset.a === '+') d[id] = (d[id] || 0) + 1;
    else if (--d[id] <= 0) delete d[id];
    ses('kart', { guc: 0.6 }); kaydet(); renderDeste();
    return;
  }
  if (ev.target.closest('.dr-ctl')) return;
  if (p.yeni.includes(id)) { p.yeni = p.yeni.filter((x) => x !== id); kaydet(); renderDeste(); }
  ses('sec');
  cardModal(id, p.kol[id] ? `<p class="lore orta">${T`Sende ${p.kol[id]} tane · destede ${d[id] || 0} · en fazla ${kopyaSiniri(id)} kopya`}</p>`
    : `<p class="lore orta">${T('Henüz koleksiyonunda yok. Kart paketlerinden çıkabilir.')}</p>`);
}

// ---------- takım seçimi ----------
function takimSec() { M.picks = [...profil().deste.takim]; ses('sec'); renderPick(); show('pick'); }
function renderPick() {
  const p = profil(), sahip = p.canavarlar;
  $('pickGrid').innerHTML = Object.keys(MONSTERS).map((id) => {
    const n = M.picks.indexOf(id), kilit = !sahip.includes(id), kim = kilit ? RAKIPLER.find((r) => r.odul.canavar === id) : null;
    return `<div class="pickc ${kilit ? 'kilit' : ''}" data-id="${id}" role="button" tabindex="0" aria-pressed="${n >= 0}">
      ${n >= 0 ? `<span class="pickno">${n + 1}</span>` : ''}${monCardHtml(id, `sade ${n >= 0 ? 'sel' : ''}`, seviye(p, id))}${secimBekliyor(p, id) ? `<span class="dyeni">${T('Yetenek seç!')}</span>` : ''}
      ${kilit ? `<span class="kilitnot">${simge('kilit')}${kim ? T`${esc(kim.ad)} yenilince açılır` : T('Kilitli')}</span>` : ''}<button class="pbilgi" data-b="${id}" aria-label="${T`${esc(MONSTERS[id].ad)} ayrıntısı`}">${simge('bilgi')}</button></div>`;
  }).join('');
  $('bConfirm').disabled = M.picks.length !== 3;
  $('bConfirm').textContent = T`Takımı kaydet (${M.picks.length}/3)`;
}
// Seviye çubuğu: bir sonraki seviyeye ne kaldı?
function gelisimHtml(p, id) {
  const { sv, var: v, gerek } = ilerleme(p, id);
  return `<div class="gelis"><b>${sv ? T`Seviye ${sv}` : T('Henüz seviye atlamadı')}</b>${svHtml(sv)}<div class="gbar"><i style="--w:${gerek ? (v / gerek) * 100 : 100}%"></i></div>
    <small>${gerek ? T`Sonraki seviyeye ${gerek - v} puan. Takımındayken zafer ${SEVIYE.zafer}, yenilgi ${SEVIYE.yenilgi} puan getirir.` : T('En yüksek seviyede.')}</small></div>`;
}
// İki yetenek; `sor` ikinci dokunuşta onaylanacak seçim
function yetenekHtml(p, id, sor = -1, bitti = false) {
  const sv = seviye(p, id), y = gelisim(p, id).y, acik = sv >= YETENEK_SEVIYE;
  const etiket = (i) => (!acik ? simge('kilit') : y === i ? T('Seçili') : y == null ? T('Seç') : bitti ? '' : sor === i ? T`Onayla: ${SEVIYE.degistir} akçe` : T`Değiştir: ${SEVIYE.degistir} akçe`);
  return `<div class="moves yetler">${YETENEK[id].map((t, i) => `<button class="mv yet ${y === i ? 'secili' : ''} ${sor === i ? 'sor' : ''}" data-y="${i}" ${acik && y !== i && !bitti ? '' : 'disabled'} aria-pressed="${y === i}"><b>${esc(t.ad)}</b><span class="meta">${etiket(i) ? `<span class="dtag">${etiket(i)}</span>` : ''}</span><small>${esc(t.text)}</small></button>`).join('')}</div>`;
}
const efsaneHtml = (p, id) => EFSANE[id].map((t, i) => (seviye(p, id) > i ? `<p class="efs">${esc(t)}</p>` : `<p class="efs kapali">${simge('kilit')}${T`${i + 1}. seviyede açılır`}</p>`)).join('');
const hamleHtml = (id) => { const m = MONSTERS[id]; return `<div class="moves">${m.moves.map((mv) => `<div class="mv duz"><b>${esc(mv.ad)}</b><span class="meta">${elChip(mv.el)}${mv.p ? T`Güç ${mv.p}` : T('Destek')}<span class="costd">${mv.c}</span></span><small>${esc(mv.text)}</small></div>`).join('')}
    <div class="mv ult duz"><b>${esc(m.ult.ad)}</b><span class="meta">${elChip(m.ult.el)}<span class="dtag">${T('Destan')}</span></span><small>${esc(m.ult.text)}</small></div>
    <div class="mv duz"><b>${esc(m.yedek.ad)}</b><span class="meta">${T('Yedek yeteneği')}</span><small>${esc(m.yedek.text)}</small></div></div>`; };
// Yetenek düğmesine dokunuldu: ilk seçim hemen işler, değiştirmek onay ister. Yeni `sor` değerini, seçim bittiyse null döndürür.
function yetenekTik(p, id, i, sor) {
  if (gelisim(p, id).y != null && sor !== i) { if (p.akce < SEVIYE.degistir) { toast(T('Yeterli akçe yok.')); return -1; } ses('sec'); return i; }
  if (!yetenekSec(p, id, i)) return -1;
  ses('nadir'); if (screen.cur !== 'duel') toast(T`${MONSTERS[id].ad}: ${YETENEK[id][i].ad}!`); return null;
}
function canavarModal(id, sor = -1, kay = 0) {
  const p = profil(), m = MONSTERS[id], sahip = p.canavarlar.includes(id), el = modal(`<div class="cardview">${monCardHtml(id, '', seviye(p, id))}</div><p class="lore orta">${esc(m.soz)}</p>
    ${sahip ? gelisimHtml(p, id) : ''}
    <h4 class="sub">${T('Yetenek')}</h4>${seviye(p, id) < YETENEK_SEVIYE ? `<p class="lore">${T`${YETENEK_SEVIYE}. seviyede bu ikisinden birini seçersin.`}</p>` : ''}${yetenekHtml(p, id, sor)}
    <h4 class="sub">${T('Hamleler')}</h4>${hamleHtml(id)}
    ${sahip ? `<h4 class="sub">${T('Efsanesi')}</h4>${efsaneHtml(p, id)}` : ''}
    <div class="row"><button class="btn" data-x="close">${T('Kapat')}</button></div>`), ic = el.querySelector('.ic');
  if (sor < 0 && !kay) ses('sec'); else ic.scrollTop = kay;
  el.onclick = (ev) => {
    if (ev.target.closest('[data-x]')) return closeModal();
    const y = ev.target.closest('[data-y]'); if (!y || y.disabled) return;
    const r = yetenekTik(p, id, Number(y.dataset.y), sor); canavarModal(id, r ?? -1, ic.scrollTop || 1);
    if (r === null) screen.cur === 'pick' ? renderPick() : renderDeste();
  };
}

// ---------- seviye atlama ----------
// Düello sonu: takımın puan çubukları (ödül sahnesinin altında dolar)
export function puanHtml(liste) {
  return `<div class="puanlar">${liste.map((g) => {
    const sv = seviyeBul(g.once), alt = SEVIYE.esik[sv - 1] || 0, ust = SEVIYE.esik[sv];
    const w = (x) => (ust ? Math.min(100, ((x - alt) / (ust - alt)) * 100) : 100);
    return `<div class="puan ${g.atladi ? 'atla' : ''}">${canavarResmi(g.id, 'k')}<div><b>${esc(MONSTERS[g.id].ad)}</b>${g.atladi ? `<em>${T('Seviye atladı!')}</em>` : svHtml(sv)}<div class="gbar"><i style="--w0:${w(g.once)}%;--w:${w(g.sonra)}%"></i></div></div></div>`;
  }).join('')}</div>`;
}
// Atlayan her canavar için bir pencere: yeni değerler, yetenek seçimi, efsanenin açılan parçası
export async function seviyeGoster(liste) {
  const p = profil();
  for (const { id, atladi: sv } of liste.filter((g) => g.atladi)) {
    const m = MONSTERS[id], secim = sv === YETENEK_SEVIYE; resimYukle(`gorsel/canavar/${id}_k.webp`); ses('epik'); ses(`kukreme_${id}`, { guc: 0.6 });
    await new Promise((tamam) => {
      const ciz = (bitti) => { modal(`<div class="sva ${secim ? 'sec' : ''}"><small>${T('Seviye atladı!')}</small><h3>${esc(m.ad)}</h3><div class="sva-k">${monCardHtml(id, 'sade', sv)}</div>
          <p class="sva-d"><span>${T('Can')} <b>${canavarCani(id, sv - 1)} › ${canavarCani(id, sv)}</b></span><span>${T('Güç')} <b>${Math.round(canavarGucu(id, sv - 1))} › ${Math.round(canavarGucu(id, sv))}</b></span></p></div>
        ${secim ? `<h4 class="sub">${bitti ? T('Yeteneği') : T('Bir yetenek seç')}</h4>${yetenekHtml(p, id, -1, bitti)}` : ''}
        <h4 class="sub">${T('Efsanesi')}</h4><p class="efs yeni">${esc(EFSANE[id][sv - 1])}</p>
        <div class="row"><button class="btn ${secim && !bitti ? '' : 'main'}" data-x="devam">${secim && !bitti ? T('Sonra seçerim') : T('Devam')}</button></div>`, { locked: true }).onclick = (ev) => {
        if (ev.target.closest('[data-x]')) { closeModal(); return tamam(); }
        const y = ev.target.closest('[data-y]'); if (!y || y.disabled || bitti) return;
        if (yetenekTik(p, id, Number(y.dataset.y), -1) === null) { ciz(true); const ic = document.querySelector('#modal .ic'); ic.scrollTo({ top: ic.scrollHeight, behavior: 'smooth' }); }
      }; };
      ciz(false);
    });
  }
}

// ---------- kart paketleri ----------
export function paketler() { renderPaket(); muzik('menu'); show('paket'); }
function renderPaket() {
  const p = profil(), toplam = Object.keys(CARDS).length, sahip = Object.keys(p.kol).length, can = p.bedava > 0 || p.akce >= EKONOMI.paketFiyat;
  $('pAkce').innerHTML = akceYaz(p.akce);
  $('pOpen').disabled = !can;
  $('pOpen').textContent = p.bedava > 0 ? T`Bedava paket aç (${p.bedava})` : T`Paket aç · ${EKONOMI.paketFiyat} akçe`;
  $('pInfo').innerHTML = `<p>${T`Her pakette ${EKONOMI.paketKart} kart, en az biri Nadir ya da üstü.`}</p>
    <div class="odds">${Object.entries(EKONOMI.olasilik).map(([n, v]) => `<span class="r-${n}"><b>%${Math.round(v * 100)}</b>${NADIRLIK[n].ad}</span>`).join('')}</div>
    <p>${T`Koleksiyon: ${`<b>${sahip}/${toplam}</b>`} kart türü. Kopya sınırını aşan kartlar akçeye dönüşür.`}</p>
    ${can ? '' : `<p class="bad">${T`Yeterli akçe yok. Düello kazan: zafer ${ZAFER_ARALIK}, yenilgi ${EKONOMI.yenilgi} akçe. Güçlü rakip daha çok kazandırır.`}</p>`}`;
}

async function paketAcAnim() {
  if (M.aciliyor) return;
  const sonuc = paketAc(profil());
  if (!sonuc) { toast(T('Yeterli akçe yok.')); return; }
  M.aciliyor = true; renderPaket(); sonuc.forEach((r) => resimYukle(`gorsel/kart/${r.id}.webp`));
  const ekran = $('paket'), wrap = document.createElement('div');
  wrap.className = 'opening';
  wrap.innerHTML = `<div class="op-pack">${$('packArt').innerHTML}</div>`;
  ekran.classList.add('acik'); $('app').append(wrap);
  await Promise.all([paketPatla(wrap.firstElementChild), wait(1420)]);
  wrap.innerHTML = `<div class="op-cards">${sonuc.map((r, i) => `<div class="op-card r-${CARDS[r.id].nadirlik}" data-i="${i}" style="--d:${i}" role="button" tabindex="0" aria-label="${T('Kartı çevir')}">
      <div class="op-in"><div class="face back cardback"></div><div class="face front">${cardHtml(r.id, 'mini')}
      ${r.yeni ? `<span class="op-tag yeni">${T('Yeni!')}</span>` : r.fazla ? `<span class="op-tag fazla">${T`+${r.fazla} akçe`}</span>` : ''}</div></div></div>`).join('')}</div>
    <p class="op-hint">${T('Kartlara dokunarak çevir')}</p>
    <div class="row op-btns"><button class="btn" data-x="all">${T('Hepsini aç')}</button><button class="btn main" data-x="done" hidden>${T('Tamam')}</button></div>`;
  let acik = 0;
  const cevir = (el) => {
    if (el.classList.contains('open')) return;
    const nad = CARDS[sonuc[el.dataset.i].id].nadirlik;
    el.classList.add('open'); el.setAttribute('aria-label', CARDS[sonuc[el.dataset.i].id].ad); acik++; kartAc(el, nad);
    if (acik === sonuc.length) { wrap.querySelector('[data-x=all]').hidden = true; wrap.querySelector('[data-x=done]').hidden = false; wrap.querySelector('.op-hint').textContent = ozet(sonuc); }
    else wrap.querySelector('.op-hint').textContent = T('Açılan karta dokunursan büyür');
  };
  const buyut = (id) => {
    const b = document.createElement('div'); b.className = 'op-buyut'; b.innerHTML = `<div class="cardview">${cardHtml(id)}</div>`;
    b.onclick = (ev) => { ev.stopPropagation(); b.remove(); }; wrap.append(b); ses('sec');
  };
  wrap.onclick = async (ev) => {
    const c = ev.target.closest('.op-card'), x = ev.target.closest('[data-x]')?.dataset.x;
    if (c) return c.classList.contains('open') ? buyut(sonuc[c.dataset.i].id) : cevir(c);
    if (x === 'all') for (const el of wrap.querySelectorAll('.op-card:not(.open)')) { cevir(el); await wait(el.matches('.r-efsanevi, .r-epik') ? 800 : 300); }
    if (x === 'done') { wrap.remove(); ekran.classList.remove('acik'); M.aciliyor = false; renderPaket(); }
  };
  wrap.onkeydown = (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.op-card')) { ev.preventDefault(); ev.target.click(); } };
}
function ozet(sonuc) {
  const y = sonuc.filter((r) => r.yeni).length, a = sonuc.reduce((t, r) => t + r.fazla, 0);
  return [y ? T`${y} yeni kart koleksiyonuna eklendi` : T('Yeni kart çıkmadı'), a ? T`fazla kopyalardan +${a} akçe` : ''].filter(Boolean).join(' · ') + '.';
}

// ---------- ödül ----------
// Düello ödülü. İlk zaferde rakibin özel ödülü (akçe, kart, canavar) verilir.
export function odul(won, R, takim) {
  const p = profil(), o = { akce: won ? zaferAkcesi(R) : EKONOMI.yenilgi, ilk: false, kart: null, canavar: null, gelisim: puanVer(p, takim, won) };
  p.ist[won ? 'zafer' : 'yenilgi']++;
  if (won && R && !p.harita.yenilen.includes(R.id)) {
    o.ilk = true;
    p.harita.yenilen.push(R.id);
    o.akce = R.odul.akce;
    if (R.odul.kart) {
      const id = R.odul.kart;
      if ((p.kol[id] || 0) < kopyaSiniri(id)) { if (!p.kol[id]) p.yeni.push(id); p.kol[id] = (p.kol[id] || 0) + 1; o.kart = id; }
      else o.akce += EKONOMI.fazla[CARDS[id].nadirlik];
    }
    if (R.odul.canavar && !p.canavarlar.includes(R.odul.canavar)) { p.canavarlar.push(R.odul.canavar); o.canavar = R.odul.canavar; }
  }
  p.akce += o.akce;
  kaydet();
  return o;
}

// ---------- başlatma ----------
export function initMeta(c) {
  ctx = c;
  $('helpTpl').content.querySelector('.eko').textContent = `zafer ${ZAFER_ARALIK}, yenilgi ${EKONOMI.yenilgi}; güçlü rakip daha çok kazandırır`;
  $('helpTplD').content.querySelector('.eko').textContent = `zaferde ${ZAFER_ARALIK}, bozgunda ${EKONOMI.yenilgi}; hasım çetin oldukça ganimet artar`;
  const git = (f) => () => { ses('sec'); f(); };
  $('bStart').onclick = git(harita);
  $('hBack').onclick = git(menu);
  $('hList').onclick = (ev) => { const n = ev.target.closest('.node'); if (n) rakipModal(Number(n.dataset.i)); };
  $('bDeck').onclick = git(deste);
  $('bPack').onclick = git(paketler);
  $('dBack').onclick = git(menu);
  $('dPlay').onclick = git(harita);
  $('dAuto').onclick = () => { otomatikDoldur(profil()); ses('kart'); renderDeste(); toast(T('Deste koleksiyonundan dolduruldu.')); };
  $('dList').onclick = desteTik;
  $('dFilter').onclick = desteTik;
  $('dTeam').onclick = takimSec;
  $('pBack').onclick = git(menu);
  $('pOpen').onclick = paketAcAnim;
  $('bBack').onclick = git(deste);
  $('bConfirm').onclick = () => {
    if (M.picks.length !== 3) return;
    profil().deste.takim = [...M.picks];
    kaydet(); deste();
  };
  $('pickGrid').onclick = (ev) => {
    const b = ev.target.closest('[data-b]'); if (b) return canavarModal(b.dataset.b);
    const el = ev.target.closest('.pickc');
    if (!el) return;
    const id = el.dataset.id, i = M.picks.indexOf(id);
    if (el.classList.contains('kilit')) { toast(T('Bu canavar yolculukta kazanılır.')); return; }
    if (i >= 0) M.picks.splice(i, 1);
    else if (M.picks.length < 3) M.picks.push(id);
    else { toast(T('En fazla 3 canavar seçebilirsin.')); return; }
    ses('kart', { guc: 0.7 }); renderPick();
  };
  for (const id of ['dList', 'pickGrid', 'dTeam']) {
    $(id).addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('[role=button]')) { ev.preventDefault(); ev.target.click(); } });
  }
}
