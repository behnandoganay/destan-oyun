// Çizim çözünürlüğünü cihazın gücüne göre seçer. Yalnız ölçer ve karar verir; tuvali sahne.js boyutlar.
// 1) Karelerin yarısından çoğu yavaşsa bir kademe iner.
// 2) İki kademe inmek de hızlandırmadıysa sorun çizim değildir (ör. pil tasarrufu ekranı 30 karede tutar): görüntüyü boşuna bulanık
//    bırakmaz, inmeye başladığı kademeye döner ve uzun süre yeniden denemez.
// 3) Geçici yavaşlık (yükleme, ısınma) bitince bir kademe çıkar; tutmazsa geri iner ve bir sonraki denemeyi daha geç yapar.
const PENCERE = 90, YAVAS = 26, ORAN = 0.78, EN_AZ = 1, BEKLE = 10e3;

export function kaliteKur(ust) {
  const kademe = [ust];
  while (kademe.at(-1) * ORAN > EN_AZ) kademe.push(kademe.at(-1) * ORAN);
  if (kademe.at(-1) > EN_AZ) kademe.push(EN_AZ);
  const son = kademe.length - 1;
  let i = 0, n = 0, yavas = 0, top = 0;
  let ilk = 0, bas = 0;         // inişin başındaki ortalama kare süresi ve kademe
  let cikti = false;            // son pencerede bir kademe çıkıldı mı
  let sure = 0, bekle = BEKLE;  // son değişiklikten beri geçen süre ve çıkmayı denemeden önce beklenecek süre
  let kilit = 0, kilitBoy = 180e3;
  const git = (j) => { i = j; sure = 0; return kademe[j]; };
  // Her karede süresiyle (ms) çağrılır. Değişiklik gerekiyorsa yeni çözünürlüğü, yoksa 0 döndürür
  return (dt) => {
    n++; top += dt; if (dt > YAVAS) yavas++;
    if (n < (cikti ? PENCERE / 3 : PENCERE)) return 0; // çıkış denemesi tutmadıysa çabuk vazgeç
    const ort = top / n, agir = yavas > n / 2;
    sure += top; kilit -= top; n = yavas = top = 0;
    const yeniCikti = cikti; cikti = false;
    if (agir) {
      if (yeniCikti) { bekle = Math.min(bekle * 3, 240e3); return git(i + 1); }
      if (kilit > 0) return 0;
      if (!ilk) { ilk = ort; bas = i; }
      else if (i > bas && (i - bas >= 2 || i === son) && ort > ilk * 0.9) { kilit = kilitBoy; kilitBoy *= 5; ilk = 0; return git(bas); }
      return i < son ? git(i + 1) : 0;
    }
    ilk = 0; if (yeniCikti) bekle = BEKLE;
    if (i > 0 && sure >= bekle) { cikti = true; return git(i - 1); }
    return 0;
  };
}
