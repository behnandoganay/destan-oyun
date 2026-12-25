// Oyunun ağzı: günümüz Türkçesi ya da destan ağzı.
// Kaynak metinler kodda ve data.js'te günümüz Türkçesiyle durur; buradaki sözlük onların destan ağzı karşılığını tutar.
// Kullanım: T('sabit metin') ya da T`{0}, {1} yerine geçen ${değerli} metin`. Karşılığı yoksa günümüz Türkçesi görünür.
// Kural: sayılar ve kuralın anlamı iki ağızda birebir aynıdır (tests/dil.mjs denetler).
import { YETENEK, MONSTERS, CARDS, TURLER, TETIK, NADIRLIK, TEPKIME, RAKIPLER } from './data.js';

export const DILLER = { sade: 'Günümüz Türkçesi', destan: 'Destan ağzı' };
const ANAHTAR = 'destan.dil';
let secili = 'sade';

export const SOZLUK = {
  // --- canavar gelişimi (0.9)
  'Seviye {0}': 'Mertebe {0}',
  'Yetenek seçimi bekliyor': 'Hüner seçmen beklenir',
  'Canavarları senin takımınla birlikte güçlendi.': 'Canavarları senin yoldaşlarınla bir güçlendi.',
  'Yetenek seç!': 'Hüner seç!',
  'Henüz seviye atlamadı': 'Daha mertebe almadı',
  'Sonraki seviyeye {0} puan. Takımındayken zafer {1}, yenilgi {2} puan getirir.': 'Sonraki mertebeye {0} nam. Yoldaşınken zafer {1}, bozgun {2} nam getirir.',
  'En yüksek seviyede.': 'Mertebesinin doruğunda.',
  'Seçili': 'Seçtiğin', 'Seç': 'Seç',
  'Onayla: {0} akçe': 'Söz mü? {0} akçe', 'Değiştir: {0} akçe': 'Değiş: {0} akçe',
  '{0}. seviyede açılır': '{0}. mertebede açılır',
  'Yetenek': 'Hüner', 'Yetenek: ': 'Hüner: ',
  '{0}. seviyede bu ikisinden birini seçersin.': '{0}. mertebede bu ikisinden birini seçersin.',
  'Hamleler': 'Hamleleri', 'Efsanesi': 'Destanı',
  'Seviye atladı!': 'Mertebe aldı!',
  'Yeteneği': 'Hüneri', 'Bir yetenek seç': 'Bir hüner seç yiğidim', 'Sonra seçerim': 'Hele bir düşüneyim',
  'Yenilikler': 'Obadan haberler',
  'Canavarların artık seviye atlıyor: güçleniyor, yetenek kazanıyor ve efsaneleri parça parça açılıyor.': 'Canavarların gayrı mertebe alıyor: pazıları güçleniyor, hüner kazanıyor, destanları parça parça açılıyor.',
  'Eski düelloların boşa gitmedi: canavarların o günlerden puan kazandı.': 'Eski cenklerin boşa gitmedi: canavarların o günlerin namını taşıyor.',
  'Yendiğin rakiplerin canavarları da takımınla birlikte güçleniyor.': 'Yendiğin hasımların canavarları da yoldaşlarınla bir güçleniyor.',
  'Düellolar daha çok akçe kazandırıyor.': 'Cenklerden gelen akçe bollaştı.',
  // --- düello iletileri ---
  '{0} için destan göstergesi doldu!': '{0} coştu, destanı dile geldi!',
  'Desten bitti! Yorgunluk {0} hasar verdi.': 'Desten tükendi! Yorgunluk {0} hasar vurdu.',
  '{0}: deste bitti! Yorgunluk {1} hasar verdi.': '{0}: destesi tükendi! Yorgunluk {1} hasar vurdu.',
  'Elin dolu, çektiğin kart yandı.': 'Elin dolup taştı, çektiğin kart kül oldu.',
  '{0}: el dolu, çekilen kart yandı.': '{0}: eli dolup taştı, çektiği kart kül oldu.',
  '{0} demir dağın korumasında: hasar almadı.': '{0} demir dağın kanadı altında: kılına zarar gelmedi.',
  'Yedekteki {0} yere serildi!': 'Yedekte bekleyen {0} toprağa düştü!',
  '{0} yere serildi!': '{0} toprağa düştü!',
  '{0} büyük hamlesini yapamadı!': '{0} büyük hamlesine eremedi!',
  'Tepkime: {0}!': 'Kadim sır uyandı: {0}!',
  '{0} buharın içinde kaldı.': '{0} buğuya gömüldü, gözü görmez oldu.',
  'Tuzağın açıldı: {0}!': 'Kurduğun tuzak işledi: {0}!',
  '{0} tuzak kartını açtı: {1}!': '{0} pusudan tuzağını çıkardı: {1}!',
  '{0} saldırısı yükseldi!': '{0} coştu, saldırısı yükseldi!',
  '{0} saldırısı düştü!': '{0} dermandan kesildi, saldırısı düştü!',
  '{0} savunması yükseldi!': '{0} siper aldı, savunması yükseldi!',
  '{0} savunması düştü!': '{0} siperi yitirdi, savunması düştü!',
  '{0} yanıyor!': '{0} alev aldı!',
  '{0} zehirlendi!': '{0} ağulandı!',
  '{0} sersemledi!': '{0} sersem düştü, yeri göğü karıştırdı!',
  'Elin boştu: fazladan bir kart çektin.': 'Elin boştu, gönlün kalmaya: fazladan bir kart çektin.',
  '{0} eli boştu: fazladan bir kart çekti.': '{0} eli boştu: fazladan bir kart çekti.',
  '{0}: {1} yanıyor...': '{0}: {1} kor üstünde kavruluyor...',
  '{0} yanıyor.': '{0} alevler içinde.',
  '{0} zehirden kıvranıyor.': '{0} ağudan kıvranır.',
  '{0} yedekten kâbus fısıldıyor...': '{0} geriden kâbus fısıldar...',
  '{0} sersem, bu tur saldıramaz.': '{0} sersemdir, bu tur pusat kaldıramaz.',
  'Sıra sende değil.': 'Dur hele yiğidim, sıra sende değil.',
  'Kart yok.': 'Kart yok.',
  'Yeterli kut yok ({0} gerekli).': 'Kutun yetmez ({0} gerek).',
  'Kart dizme alanın dolu: yerine konacak kartı seç.': 'Dizin dolu: yerini verecek kartı seç.',
  'Bu alan zaten etkin.': 'Zaten bu yurttasın.',
  'Bu kart zaten alanında.': 'Bu kart zaten dizinde durur.',
  'Rakibin alanında kart yok.': 'Hasmın dizisinde kart yok.',
  'Geçersiz hedef.': 'Bu hedef olmaz.',
  'Verecek başka kartın yok.': 'Verecek başka kartın yok.',
  'Rakibin elinde kart yok.': 'Hasmın eli bomboş.',
  'Vereceğin kartı seç.': 'Gözden çıkaracağın kartı seç.',
  'Yere serilmiş canavarın yok.': 'Toprağa düşmüş canavarın yok, gönlün ferah ola.',
  'Canavarında rakibe geçecek kötü bir durum yok.': 'Canavarının üstünde hasma savrulacak bir kötülük yok.',
  'Element uyumu: {0} {1} kut ucuza geldi.': 'Kan çekti: {0} {1} kut ucuza geldi.',
  '{0} alandan kaldırıldı.': '{0} diziden çekildi.',
  '{0} kapalı olarak dizildi.': '{0} gizlice pusuya yattı.',
  '{0} kapalı bir kart dizdi...': '{0} yüzü kapalı bir kart dizdi, tetikte ol...',
  '{0} alana dizildi.': '{0} dizideki yerini aldı.',
  'Savaş alanı değişti: {0}!': 'Cenk yeri değişti: {0}!',
  '{0} bozuldu, hiçbir etkisi olmadı!': '{0} bozuldu, yele karışıp gitti!',
  'Kasırga senin {0} kartını savurdu!': 'Kasırga senin {0} kartını önüne kattı!',
  'Kasırga {0} {1} kartını savurdu!': 'Kasırga {0} {1} kartını önüne kattı!',
  '{0} verdin, {1} aldın!': '{0} verdin, {1} aldın; bereketli ola!',
  '{0} senden {1} aldı, {2} verdi!': '{0} senden {1} aldı, yerine {2} bıraktı!',
  '{0} için destan göstergesi azaldı (%{1}).': '{0} yatıştı, destanı söndü (%{1}).',
  '{0} arındı.': '{0} arınıp paklandı.',
  '{0} kut kazanıldı.': 'Gök {0} kut bağışladı.',
  '{0} kendine geldi, bu tur saldırabilir!': '{0} silkinip doğruldu, bu tur hücum edebilir!',
  'Alanda ne varsa yok oldu!': 'Taş üstünde taş, dizide kart kalmadı!',
  '{0} demir dağı delip geri döndü!': '{0} demir dağı eritti, yurduna döndü!',
  'Rüzgâr {0} üstündeki kötülükleri karşıya savurdu!': 'Yel, {0} üstünde ne kötülük varsa hasma savurdu!',
  'Bu tur zaten bir kart adadın.': 'Bu tur göğe adağını verdin.',
  'Elinde kart yok.': 'Elinde kart kalmadı.',
  '{0} göğe adandı, 1 kut kazandın.': '{0} göğe adandı, Tengri 1 kut verdi.',
  '{0}: {1} göğe adandı, 1 kut kazanıldı.': '{0}: {1} göğe adandı, Tengri 1 kut verdi.',
  'Şu an duyurulamaz.': 'Şimdi ilan edilemez.',
  '{0} büyük hamlesine hazırlanıyor: {1}!': 'Uyanık ol! {0} büyük hamlesine soyunur: {1}!',
  'Canavarın sersem, bu tur saldıramaz.': 'Canavarın sersemdir, bu tur hücum edemez.',
  'Bu hamle önce duyurulmalı.': 'Bu hamle evvela ilan edilmeli.',
  'Destan göstergesi dolmadı (%{0}).': 'Destanı daha dile gelmedi (%{0}).',
  'Hamle yok.': 'Hamle yok.',
  '{0} buharın içinde hedefini göremedi, ıskaladı!': '{0} buğuda göz gözü görmez oldu, boşa savurdu!',
  'Saldırı bataklığa saplandı ve ıska geçti!': 'Hücum bataklığa saplandı, hedefine varamadı!',
  'Ayna hasarın yarısını geri yansıttı!': 'Ayna, darbenin yarısını sahibine geri verdi!',
  '{0}: kıvılcım sıçradı!': '{0}: kıvılcım sıçradı, ocak tutuştu!',
  '{0} geri tepmeden hasar aldı.': '{0} kendi hızının bedelini ödedi.',
  'Kurt kapanı kapandı!': 'Kapan şaklayıp kapandı!',
  'Ama etkisiz kaldı...': 'Lakin tutmadı...',
  '{0} destan hamlesi: {1}!': '{0} destanını yazar: {1}!',
  'Yedektekiler de payını aldı!': 'Geride bekleyenler de payını aldı!',
  'Takımın arındı.': 'Yoldaşların arınıp paklandı.',
  '{0} takımı arındı.': '{0} yoldaşları arınıp paklandı.',
  'Şu an değiştiremezsin.': 'Şimdi değişemezsin.',
  'Bu canavar savaşamaz.': 'Bu canavar cenk edecek hâlde değil.',
  'Zaten sahada.': 'Zaten meydanda.',
  '{0}, geri dön!': '{0}, geri çekil, soluklan!',
  'Sahaya {0} çıktı!': 'Er meydanına {0} çıktı!',
  '{0} sahaya {1} çağırdı!': '{0} er meydanına {1} sürdü!',
  'Pusu! {0} sahaya çıkarken saldırıya uğradı.': 'Pusu! {0} meydana adım atar atmaz vuruldu.',
  '{0}: değiştirmek turunu bitirmedi.': '{0}: değişmek sıranı almadı.',
  'Turu bitirdin.': 'Sırayı hasmına verdin.',
  '{0} turu bitirdi.': '{0} sırayı sana verdi.',

  // --- düello ekranı ---
  Korunuyor: 'Esirgendi', 'Yanık {0}': 'Yanık {0}', 'Zehir {0}': 'Ağu {0}', Sersem: 'Sersem', 'Buhar %{0}': 'Buğu %{0}',
  Yanık: 'Yanık', Zehir: 'Ağu', Güç: 'Güç', Zırh: 'Zırh', Can: 'Can', 'Güç {0}': 'Güç {0}', Destek: 'Destek', Destan: 'Destan', 'Destan %{0}': 'Destan %{0}',
  'Destan hazır': 'Destanı hazır', 'Destan hazır!': 'Destan vaktidir!', 'Destek etkileri': 'Yoldaş desteği', 'Yedek: ': 'Yedekte: ',
  '{0} geliyor!': '{0} yaklaşır!', 'Durdur: {0} hasar ya da sersemlet': 'Önünü kes: {0} hasar vur ya da sersemlet',
  'Kapalı kart': 'Yüzü kapalı', Deste: 'Deste', 'Sonraki tur {0}': 'Gelecek tur {0}', 'Alan: {0}': 'Yurt: {0}',
  'Yandı!': 'Tutuştu!', 'Zehirlendi!': 'Ağulandı!', 'Sersemledi!': 'Sersem düştü!', 'Buhar sardı!': 'Buğu bastı!', 'Güçlendi!': 'Kudret buldu!', 'Zayıfladı!': 'Takati kesildi!',
  '— Senin turun —': '— Sıra sende, yiğidim —', '— {0} turu —': '— {0} sırası —', 'Senin sıran': 'Göster kendini!', '{0} sırası': '{0} sırası',
  'Savruldu!': 'Yel aldı!', 'Tuzak açıldı!': 'Tuzak işledi!', 'Buharda ıskaladı!': 'Buğuda ıskaladı!', 'Saldırı boşa gitti!': 'Hücum boşa gitti!', 'Iska!': 'Iska!',
  'Alan yok oldu': 'Yurt yok oldu', 'Koruma altında': 'Dağ esirgedi', 'Hasar almadı!': 'Zarar gelmedi!', 'Kendine geldi!': 'Silkinip doğruldu!',
  'Göğe adandı': 'Göğe adandı', '+1 kut': '+1 kut', 'Hazırlık bozuldu!': 'Hevesi kursağında!',
  'Yedekteki {0} {1} can kazandı.': 'Yedekteki {0} {1} can buldu.', '{0} {1} can kazandı.': '{0} {1} can buldu.',
  'Yeni tepkime': 'Yeni sır', 'Deftere yazıldı': 'Sır defterine yazıldı', 'Yeni tepkime keşfettin!': 'Kadim bir sırra erdin!',
  'Bundan sonra "Saldır" menüsünde bu tepkimeyi doğuracak hamleler işaretlenir.': 'Bundan böyle "Hücum" dediğinde bu sırrı uyandıracak hamleler nişanlanır.',
  Devam: 'Devam edelim', 'Devam ▸': 'Söyle hele ▸',
  Verdiğin: 'Verdiğin', 'Senden aldığı': 'Senden aldığı', Aldığın: 'Aldığın', 'Sana verdiği': 'Sana verdiği',
  'Yedekteki {0} {1} hasar aldı.': 'Yedekteki {0} {1} hasarlık yara aldı.', '{0} {1} hasar aldı': '{0} {1} hasarlık yara aldı',
  'Kritik vuruş!': 'Can evinden!', 'Çok etkili!': 'Yaman vuruş!', 'Pek etkili değil': 'Sönük kaldı', 'Çok etkili': 'Yaman vurur',
  ' (yanık)': ' (yanık)', ' (zehir)': ' (ağu)', ' (yorgunluk)': ' (yorgunluk)', ' (kâbus)': ' (kâbus)',
  ' — çok etkili!': ' — yaman vuruş!', ' — pek etkili değil.': ' — sönük kaldı.', 'Senin ': 'Senin ',
  '{0} öfkelendi: takımının destan göstergesi doldu!': '{0} öfkesinden kudurdu: yoldaşlarının destanı dile geldi!',
  'Canavarın sersem: kart oynayabilir ya da değiştirebilirsin.': 'Canavarın sersemdir: kart sür ya da değiş.',
  'Sıra sende: kart oyna ya da saldır.': 'Sıra sende yiğidim: kart sür ya da hücum et.',
  'Ne olduğunu bilmiyorsun': 'Altında ne yatar, bilinmez',
  'rakip %{0} ıskalar': 'hasım %{0} ıskalar', '+{0} hasar': '+{0} hasar', 'sana +{0} can': 'sana +{0} can', '{0} hasar, yedeklere de': '{0} hasar, yedeklere de',
  Vazgeç: 'Caydım', Geri: 'Geri dön', Kapat: 'Kapat',
  'Hangi kartı vereceksin?': 'Hangi kartı gözden çıkarırsın?', 'İşine yaramayan bir kart seç. Takas yalnız bu düello için geçerli.': 'İşine yaramayan bir kart seç. Takas yalnız bu cenk için geçer.',
  '{0} elinden birini çek': '{0} elinden birini çek', '{0} gidecek. Karşılığında hangisi gelsin?': '{0} gider. Kısmetinde hangisi var, çek bakalım!', '{0}. kapalı kart': '{0}. kapalı kart',
  'Kim geri dönsün?': 'Kim dağdan dönsün?', '1 canla sahaya çıkar ve sonraki turunun başına kadar hasar almaz.': '1 canla meydana çıkar, sonraki turunun başına dek hasar almaz.',
  '{0} canı vardı · Yedek: {1}': '{0} canı vardı · Yedekte: {1}',
  'Hangi kartın yerine?': 'Hangi kartın yerine?', 'Kart dizme alanın dolu. Seçtiğin kart alandan kaldırılacak ve yerine {0} gelecek.': 'Dizin dolu. Seçtiğin kart çekilir, yerine {0} gelir.',
  'Hangi kartı savuracaksın?': 'Yel hangisini alsın?', 'Rakibin alanından bir kart seç.': 'Hasmın dizisinden bir kart seç.',
  'Alan dolu: oynarsan bir kartının yerine geçer.': 'Dizin dolu: sürersen bir kartının yerine geçer.',
  'Element uyumu: sahadaki canavarınla aynı element, {0} kut indirim.': 'Kan çeker: meydandaki canavarınla aynı element, {0} kut ucuza gelir.',
  Adandı: 'Adandı', 'Ada (+1 kut)': 'Ada (+1 kut)', 'Oyna ({0} kut)': 'Sür ({0} kut)', 'Emin misin?': 'Kararın kesin mi?',
  Hazır: 'Hazır', 'Destan hamlesi': 'Destan hamlesi', 'Gösterge %{0}: hasar verdikçe ve aldıkça dolar.': 'Destanı %{0}: yara açtıkça da aldıkça da dolar.',
  '{0} ne yapsın?': '{0} emrini bekler', '{0}/{1} can': '{0}/{1} can', ' · sahada': ' · meydanda', ' · yere serildi': ' · toprağa düştü',
  'Değiştirmek turunu bitirir.': 'Değişmek turunu bitirir.', 'Kimi çağıracaksın?': 'Meydana kimi sürersin?', 'Yeni canavarını seç': 'Sancağı kim devralsın?',
  'Canavarın yere serildi! Yerine kimi çağıracaksın?': 'Canavarın toprağa düştü! Sancağı kim devralsın?',
  'Kut harcamaz, tuzakları tetiklemez.': 'Kut harcamaz, tuzakları uyandırmaz.', 'Yedek yeteneği': 'Yedek hüneri',
  'Rakibin kapalı dizdiği bir kart. Muhtemelen bir tuzak... Saldırırsan açılabilir. Kasırga ile savurabilirsin.': 'Hasmın yüzü kapalı dizdiği bir kart. Belli ki bir tuzak... Hücum edersen açılabilir. Kasırga ile savurabilirsin.',
  'Kapalı dizildi; koşulu gerçekleşince açılacak.': 'Pusuya yattı; vakti gelince açılır.',
  'Senin destek etkilerin': 'Sana arka çıkanlar', '{0} destek etkileri': '{0} arkasındakiler', 'Yedek yetenekleri': 'Yedek hünerleri', 'Sürekli kartlar': 'Daimî kartlar', 'Savaş alanı': 'Cenk yeri',
  ' · yere serildi, etkisiz': ' · toprağa düştü, hükmü yok', 'Yedekte canavar yok.': 'Yedekte canavar kalmadı.', 'Alanda açık kart yok.': 'Dizide yüzü açık kart yok.',
  'senin kartın, iki tarafı da etkiler': 'senin kartın, iki tarafa da işler', '{0} kartı, iki tarafı da etkiler': '{0} kartı, iki tarafa da işler', '{0}: özel etki yok.': '{0}: kimseye arka çıkmaz.',
  'Olay geçmişi': 'Cengin güncesi', Defter: 'Sır defteri', Ayarlar: 'Ayarlar', 'Animasyon hızı': 'Cengin hızı', Yavaş: 'Ağır', Normal: 'Olağan', Hızlı: 'Tez',
  Ses: 'Ses', 'Efekt sesleri': 'Cenk sesleri', Müzik: 'Kopuz ve davul', Açık: 'Açık', Kapalı: 'Kapalı', Tamam: 'Eyvallah', Anladım: 'Eyvallah',
  'Oyunun ağzı': 'Oyunun ağzı',
  'Düello!': 'Cenk başlasın!', '+{0} akçe': '+{0} akçe', ' · ilk zafer ödülü': ' · ilk zafer ganimeti', 'Büyük zafer!': 'Şanlı zafer!', 'Zafer!': 'Zafer senin!', 'Yenilgi...': 'Bozgun...',
  'Ödül kartı!': 'Ganimet kartı!', 'Yeni canavar!': 'Yeni yoldaş!', '{0} koleksiyonuna eklendi.': '{0} sandığına girdi.', '{0} artık takımına katılabilir.': '{0} gayrı sana yoldaştır.',
  'Yedi boy bu destanı söyleyecek: yeraltına inen, Erlik Han\'ı dize getiren kamın destanını.': 'Dinleyin ağalar, dinleyin hatunlar! Yedi kat yere inip Erlik Han\'ı dize getiren kamın destanıdır bu. Yedi boy söyleye, yedi soy dinleye!',
  'Bozkırın hafızası': 'Bozkırın hafızası', Tekrar: 'Bir daha', Yolculuk: 'Sefer', Paketler: 'Heybeler',

  // --- menü, harita, deste, paket ---
  'Tepkime defteri': 'Sır defteri', 'Bütün tepkimeleri keşfettin. Şimdi onları birbirine bağlama zamanı.': 'Bütün sırlara erdin. Gayrı onları birbirine bağlama vaktidir.',
  'Bir canavarın üstündeki durum, doğru elementle buluşunca tepkimeye girer. Keşfetmediklerin bilmece olarak yazılı.': 'Canavarın üstündeki hâl, doğru elementle buluşunca kadim bir sır uyanır. Ermediklerin bilmece diye yazılıdır.',
  'Zorluk {0}/5': 'Çetinlik {0}/5', '{0} akçe': '{0} akçe', '{0} bedava paket': '{0} hediye heybe', '{0} bedava': '{0} hediye',
  'Zafer {0} · Yenilgi {1} · Koleksiyon {2}/{3} · Canavar {4}/{5}': 'Zafer {0} · Bozgun {1} · Sandık {2}/{3} · Canavar {4}/{5}', ' · Kayıt hesabında': ' · Kayıt hesabında',
  ' · sıradaki: {0}': ' · yolunu gözler: {0}', ' · destan tamamlandı': ' · destan tamamdır', 'Akçen yetiyor': 'Akçen yeter', Destem: 'Destem', '{0} yeni kart': '{0} yeni kart', '{0}/{1} kart': '{0}/{1} kart',
  'Bilinmeyen rakip': 'Meçhul hasım', 'Önceki rakibi yen': 'Evvelkini devir de gel', 'Yenildi ✓': 'Devrildi ✓', 'Son savaş': 'Son cenk', Sıradaki: 'Yolunu gözler', Kilitli: 'Kapalı',
  'Önce {0} rakibini yen.': 'Acele etme yiğidim, evvela {0} devrilecek.',
  'Tekrar düello: zafer {0}, yenilgi {1} akçe.': 'Yeniden cenk: zafere {0}, bozguna {1} akçe.', 'İlk zafer: {0} akçe': 'İlk zaferin ganimeti: {0} akçe', ' + {0} kartı': ' + {0} kartı', 'Ödül: {0}': 'Ganimet: {0}', ' + yeni canavar: {0}': ' + yeni yoldaş: {0}',
  Kolay: 'Yumuşak', Orta: 'Çetin', Zor: 'Amansız',
  'destan göstergesi %{0} dolu başlar': 'cenge destanı %{0} dolu başlar', 'her tur +{0} kut': 'her tur +{0} kut alır', 'yarı canda ikinci aşamaya geçer': 'canı yarılanınca asıl yüzünü gösterir', 'büyük hamlesini bir tur önceden belli eder; durdurabilirsin': 'büyük hamlesini bir tur evvel belli eder; önünü kesebilirsin',
  'Dikkat: {0}.': 'Gözün açık ola: {0}.', Takımı: 'Yoldaşları', Düello: 'Cenge gir',
  Tümü: 'Cümlesi', Büyü: 'Efsun', Tuzak: 'Tuzak', Sürekli: 'Daimî', Alan: 'Yurt', Yeni: 'Yeni',
  'Deste hazır. Bir karta dokunursan ayrıntısını görürsün.': 'Desten kuşanıldı. Karta dokun, sırrını gör.', 'Henüz yok': 'Henüz yok', '{0} çıkar': '{0} çıkar', '{0} ekle': '{0} ekle', 'Bu filtrede kart yok.': 'Burada kart yok.',
  'Sende {0} tane · destede {1} · en fazla {2} kopya': 'Sandığında {0} tane · destende {1} · en çok {2} eş', 'Henüz koleksiyonunda yok. Kart paketlerinden çıkabilir.': 'Henüz sandığına girmedi. Heybelerden kısmetine çıkabilir.',
  '{0} yenilince açılır': '{0} devrilince açılır', '{0} ayrıntısı': '{0} hakkında', 'Takımı kaydet ({0}/3)': 'Karar kıldım ({0}/3)',
  'Bedava paket aç ({0})': 'Hediye heybe ({0})', 'Paket aç · {0} akçe': 'Heybe aç · {0} akçe', 'Her pakette {0} kart, en az biri Nadir ya da üstü.': 'Her heybede {0} kart var, en az biri Nadide ya da üstü.',
  'Koleksiyon: {0} kart türü. Kopya sınırını aşan kartlar akçeye dönüşür.': 'Sandığında {0} çeşit kart var. Eş sınırını aşan kart akçe olur.',
  'Yeterli akçe yok. Düello kazan: zafer {0}, yenilgi {1} akçe. Güçlü rakip daha çok kazandırır.': 'Akçen yetmez. Cenge gir: zafere {0}, bozguna {1} akçe. Hasım çetin oldukça ganimet artar.',
  'Yeterli akçe yok.': 'Akçen yetmez.', 'Kartı çevir': 'Kartı çevir', 'Yeni!': 'Yeni!', 'Kartlara dokunarak çevir': 'Dokun, kısmetini çevir', 'Hepsini aç': 'Cümlesini aç', 'Açılan karta dokunursan büyür': 'Açılan karta dokun, yakından bak',
  '{0} yeni kart koleksiyonuna eklendi': '{0} yeni kart sandığına girdi', 'Yeni kart çıkmadı': 'Yeni kart çıkmadı, kısmet öteki heybeye', 'fazla kopyalardan +{0} akçe': 'fazla eşlerden +{0} akçe',
  'Deste koleksiyonundan dolduruldu.': 'Desten sandığından kuşanıldı.', 'Bu canavar yolculukta kazanılır.': 'Bu yoldaş seferde kazanılır.', 'En fazla 3 canavar seçebilirsin.': 'En çok 3 yoldaş alabilirsin.',
  'Takımda 3 farklı canavar olmalı.': 'Yanında 3 ayrı canavar olmalı.', 'Takımda henüz kazanmadığın bir canavar var.': 'Yoldaşların arasında henüz kazanmadığın biri var.',
  'Destede {0} kart olmalı (şu an {1}).': 'Destende {0} kart gerek (şimdi {1}).', '{0}: sende {1} tane var.': '{0}: sandığında {1} tane var.', '{0}: en fazla {1} kopya.': '{0}: en çok {1} eş.',
  'Uyum indirimi': 'Kan çeker', Canavar: 'Canavar',
  'Nasıl oynanır': 'Cenk usulü', 'Açılışı izle': 'Destanı dinle', 'Takımını seç': 'Yoldaşlarını seç', 'Üç canavar seç. İlk seçtiğin düelloyu başlatır; yedekteki ikisi pasif destek verir.': 'Üç canavar seç. İlki cengi başlatır; yedekteki ikisi ona arka çıkar.',
  Menü: 'Otağ', Otomatik: 'Sen kur', 'Kart paketleri': 'Kart heybeleri', Ayar: 'Ayar', Saldır: 'Hücum', Değiştir: 'Değiş', 'Turu bitir': 'Sırayı ver', Geçmiş: 'Günce', 'Geç ▸': 'Geç ▸',
  'Dokun ve değiştir': 'Dokun, değiştir', 'Her karttan en fazla 3, Efsanevi\'den 1': 'Her karttan en çok 3, Efsane\'den 1', Takım: 'Yoldaşlar', Kartlar: 'Kartlar',
  'Takımı değiştir': 'Yoldaşları değiştir', 'Rakip canavarın ayrıntısı': 'Hasmın canavarı hakkında', 'Canavarının ayrıntısı': 'Canavarın hakkında', 'Olay geçmişini aç': 'Cengin güncesini aç',

  // --- ara sahneler ---
  'Baş canavarın': 'Baş yoldaşın', 'Yerin yedi kat altı...': 'Yedi kat yerin dibi...', 'Bozkıra yeniden gün doğdu.': 'Bozkıra gün yeniden doğdu.', 'Erlik Han’ın tahtı yıkıldı,': 'Erlik Han’ın tahtı yerle yeksan oldu,',
  'tutsak ruhlar göğe karıştı.': 'tutsak ruhlar göğe kavuştu.', 'Destan tamamlandı': 'Destan tamamdır', 'Kopuzlar artık senin adını çalacak': 'Kopuzlar gayrı senin adını söyler, adın yüce ola!',
  'Üstte mavi gök,<br>altta yağız yer kılındığında': 'Evvel zamanda, yukarıda mavi gök,<br>aşağıda yağız yer kılındığında', 'ikisinin arasında<br>insanoğlu kılınmış.': 'ikisinin arasına<br>âdemoğlu kondu.',
  'Kamlar, destanların ruhlarını<br>kartlara mühürledi:': 'Ulu kamlar davul döğdü,<br>ruhları kartlara mühürledi:', 'yol gösteren<br>Gökbörü’yü,': 'boylara yol gösteren<br>Gökbörü’yü,', 'gecelerin kâbusu<br>Albastı’yı,': 'uykuların celladı<br>Albastı’yı,', 'zemheri devi<br>Karakoncolos’u...': 'zemherinin devi<br>Karakoncolos’u...',
  'Ama yerin yedi kat altında': 'Lakin yedi kat yerin dibinde', 'Erlik Han uyandı.': 'Erlik Han gözünü açtı.', 'Kutunu kuşan, destanını yaz.': 'Kutunu kuşan yiğidim, destanın yazıla!', 'Destanı aç': 'Destan başlasın', 'Ses açıkken çok daha güzel': 'Sesi aç ki davulu duyasın',
  'Üstte mavi gök, altta yağız yer kılındığında, ikisinin arasında insanoğlu kılınmış.': 'Evvel zamanda, yukarıda mavi gök, aşağıda yağız yer kılındığında, ikisinin arasına âdemoğlu kondu.',
  'Kamlar, destanların ruhlarını kartlara mühürledi.': 'Ulu kamlar davul döğdü, destanların ruhlarını kartlara mühürledi.', 'Ama yerin yedi kat altında Erlik Han uyandı.': 'Lakin yedi kat yerin dibinde Erlik Han gözünü açtı.',

  // --- yükleme ekranı ---
  'Kartın elementi sahadaki canavarınla aynıysa 1 kut ucuza gelir.': 'Kart, meydandaki canavarınla aynı elementtense kan çeker: 1 kut ucuza gelir.',
  'Rakibin kapalı kartı büyük ihtimalle tuzaktır. Kasırga onu savurur.': 'Hasmın yüzü kapalı kartına güvenme, belli ki tuzaktır. Kasırga onu yele verir.',
  'Destan göstergesi hasar verdikçe de aldıkça da dolar.': 'Yara açan da destan yazar, yara alan da. Gösterge ikisinde de dolar.',
  'Yedekteki canavarlar sahadakine destek verir. Takımını buna göre kur.': 'Yedekte bekleyen, meydandakine arka çıkar. Yoldaşını ona göre seç.',
  'Su Od\'u söndürür, Od Yer\'i kavurur, Yer Su\'yu yutar.': 'Su Od\'u söndürür, Od Yer\'i kavurur, Yer Su\'yu yutar. Böyle gelmiş, böyle gider.',
  'Alan kartı iki tarafı da etkiler. Rakibin elementini unutma.': 'Yurt kartı iki tarafa da işler. Hasmın elementini unutmayasın.',
  'Canavarını değiştirmek turunu bitirir ama onu kurtarabilir.': 'Geri çekilmek ayıp değildir yiğidim. Değişmek turunu bitirir, lakin can kurtarır.',
  'Erlik Han yarı canına inince yeraltının kapıları açılır.': 'Erlik Han\'ın canı yarılandı mı yeraltının kapıları açılır, tetikte ol!',
  'İşine yaramayan kartı göğe ada: her tur bir kez 1 kut kazandırır.': 'İşine yaramayan kartı göğe ada: Tengri her tur bir kez 1 kut verir.',
  'Yanan, zehirlenen, sersemleyen rakibe farklı elementlerle vur. Bakalım ne olacak?': 'Yanan, ağulanan, sersemleyen hasma başka başka elementlerle vur. Kadim sırlar öyle uyanır.',
  'Elin boşsa sıran gelince bir yerine iki kart çekersin.': 'Eli boş yiğide gök acır: sıran gelince bir yerine iki kart çekersin.',
  'Ağır kartlar bir turun olağan kutunu aşar. Kut Bereketi ve kart adamayla birikim yap.': 'Ağır kartın bedeli ağırdır, bir turun kutu yetmez. Kut Bereketi ile, adak ile biriktir.',
  'Defterindeki bilmeceler, henüz keşfetmediğin tepkimeleri anlatır.': 'Sır defterindeki bilmeceler, daha ermediğin sırları fısıldar.',
  'Erlik Han büyük hamlesine hazırlanırken sersemletirsen hazırlığı bozulur.': 'Erlik Han büyük hamlesine soyunurken sersemlet, hevesi kursağında kalsın.',
};

// data.js nesnelerinin üstüne yazılan alanlar
const VERI = {
  turler: { buyu: 'Efsun', tuzak: 'Tuzak', surekli: 'Daimî', alan: 'Yurt' },
  tetik: { attack: 'hücumda', spell: 'efsunda', switch: 'değişmede', faint: 'toprağa düşünce' },
  nadirlik: { yaygin: { ad: 'Olağan' }, nadir: { ad: 'Nadide' }, epik: { ad: 'Destansı' }, efsanevi: { ad: 'Efsane' } },
  tepkime: {
    buhar: { ad: 'Buğu', text: 'Su, yanan hasma değince alev söner, ortalığı buğu basar: hasım sonraki turunda saldırırsa %50 ihtimalle ıskalar.', kisa: 'hasım ıskalayabilir', ipucu: 'Yanan ormana yağmur indi mi göz gözü görmez olur.' },
    patlama: { ad: 'Patlama', text: 'Od, ağulu hasma değince ağu tutuşur: kalan ağu hasarının %130\'u bir anda vurur.', kisa: 'ağu tutuşur', ipucu: 'Yılanın ağusu kıvılcımı sevmez; ikisi bir araya geldi mi dağ inler.' },
    ezilme: { ad: 'Ezilme', text: 'Yer, sersem hasma değince onu toprağa gömer: saldırının yarısı kadar ek hasar vurur.', kisa: 'ek hasar', ipucu: 'Başı dönene dağ da yıldız görünür; ta ki dağ tepesine inene dek.' },
    arinma: { ad: 'Arınma', text: 'Ak, ağulu hasma değince ağuyu ışığa çevirir: kalan ağu hasarı kadar can bulursun.', kisa: 'ağu sana can olur', ipucu: 'Ak ışık, düşmanın kanındaki ağuyu bile sahibine şifa eyler.' },
    karaalev: { ad: 'Kara Alev', text: 'Kara, yanan hasma değince ateş kararır, bölünür: kalan yanık hasarının %60\'ı hem ona hem yedeklerine vurur.', kisa: 'ateş yedeklere sıçrar', ipucu: 'Karanlık ateşi söndürmez; ona kapı kapı gezmeyi öğretir.' },
  },
  canavar: {
    gokboru: { soz: 'Göğün bozkurdudur; yolunu yitiren boya iz sürer, yurt gösterir.', ult: '60 güçte Ak saldırısı. Bütün yoldaşların 25 can bulur; gücü 3 tur %30 artar.', yedek: 'Yedekte bekledikçe meydandaki canavarın saldırıları %10 güçlenir.', moves: ['Tez ve şaşmaz bir ısırık.', 'Yer gök inler: 3 tur boyunca saldırısı %35 artar.', 'Ay ışığıyla bilenmiş yaman bir pençe.'] },
    zumruduanka: { soz: 'Kaf Dağı\'nın ardında yuva tutmuştur; kül olur, külünden yine doğar.', ult: '100 güçte Od saldırısı; hasmı mutlak yakar.', yedek: 'Yedekte bekledikçe meydandaki canavar her turunun başında 6 can bulur.', moves: ['%25 ihtimalle hasmı yakar.', 'Canının %40\'ı geri gelir, kötü hâlleri silinir.', 'Yeri göğü yakan dalış; hasarın %15\'i kendine döner.'] },
    sahmeran: { soz: 'Yılanların bilge sultanıdır; yer altı sularının sırrını bir o bilir.', ult: 'Bütün yoldaşların 30 can bulur ve arınır; hasım 3 tur ağulanır.', yedek: 'Yedekte bekledikçe hasmın aldığı ağu hasarı 5 artar.', moves: ['Pullu kuyruğuyla okkalı bir darbe.', 'Hafif yaralar, 3 tur ağular.', 'Coşkun bir dalga; kendisi 10 can bulur.'] },
    tepegoz: { soz: 'Alnında tek göz taşıyan devdir; Oğuz yiğitlerinin uykusunu kaçırmıştır.', ult: '110 güçte Yer saldırısı; hasmı mutlak sersemletir.', yedek: 'Yedekte bekledikçe meydandaki canavarın aldığı her hasar 4 azalır.', moves: ['Koca kayayı çakıl gibi savurur.', '%60 ihtimalle hasmı sersemletir: bir tur saldıramaz.', 'Yeri yerinden oynatan bir darbe.'] },
    albasti: { soz: 'Gecenin al saçlı ruhudur; uyuyanın göğsüne çöker, kâbus fısıldar.', ult: '70 güçte Kara saldırısı, hasarın yarısı can olur; hasmın gücü ve zırhı 3 tur %25 düşer.', yedek: 'Yedekte bekledikçe hasmın canavarı her turunun başında 4 hasar alır.', moves: ['Zifirî karanlıktan uzanan tırnaklar.', 'Hasmın savunmasını 3 tur %25 düşürür.', 'Verdiği hasarın yarısı kadar can bulur.'] },
    yelbegen: { soz: 'Yedi başlı ejder-devdir; soluğu değdi mi bozkırda ot bitmez.', ult: '7 kez 20 güçte Od saldırısı; her vuruş %20 ihtimalle yakar.', yedek: 'Yedekte bekledikçe meydandaki canavarın hasarlı hamleleri %15 ihtimalle hasmı yakar.', moves: ['Yedi baştan biri elbet etini bulur.', '%35 ihtimalle hasmı yakar.', 'Dağ devirir; lakin ardından 2 tur savunması düşer.'] },
    tulpar: { soz: 'Kanatlı attır; yiğidi gökte taşır, yel ona yetişemez.', ult: '75 güçte Ak saldırısı; hasmı mutlak sersemletir, gücü 2 tur %30 artar.', yedek: 'Yedekte bekledikçe canavar değiştirmek turunu bitirmez.', moves: ['Göğü yaran toynaklar iner.', 'Bulutları aşar: 2 tur zırhı %50 artar, 12 can bulur, kötü hâlleri silinir.', 'Yücelerden süzülür, yıldırım gibi iner.'] },
    karakoncolos: { soz: 'Zemheri gecesi kapı çalar, adını sorar; cevap vereni buza keser.', ult: '80 güçte Su saldırısı; hasmı mutlak sersemletir, gücünü 3 tur %25 düşürür.', yedek: 'Yedekte bekledikçe meydandaki canavara gelen saldırılar %10 zayıflar.', moves: ['İliğe işleyen buz tırnaklar.', 'Hasmın gücünü 3 tur %25 düşürür.', '%25 ihtimalle hasmı sersemletir.'] },
    erlik: { soz: 'Yeraltının hakanıdır; ölmüşlerin ruhunu derer, Ülgen\'e baş kaldırır.', ult: '85 güçte Kara saldırısı; yedekteki hasımlara da 20 hasar, zırhı 3 tur %25 düşer.', yedek: 'Yedekte bekledikçe meydandaki canavarın destan göstergesi her tur 8 dolar.', moves: ['Ölüyü mezarında titreten asa.', 'Verdiği hasarın yarısı kadar can bulur.', 'Cengi Yeraltı Dünyası\'na çeker, gücü 3 tur %20 artar.'] },
  },
  kart: {
    sifali_ot: 'Dağ otu, yaraya merhem: meydandaki canavarın 30 can bulur.',
    demir_kalkan: 'Döğme demir siper olur: meydandaki canavarının savunması 2 tur %40 artar.',
    cevik_at: 'Kanatlı at tez ulaktır: 2 kart çek.',
    tamga: 'Boyun tamgası esirger: dizide durdukça canavarlarının aldığı her hasar 6 azalır.',
    od_yagmuru: 'Gökten kor yağar: hasmın canavarına 30 Od hasarı.',
    kut_bereketi: 'Bu tur 2 kut bul. Meydandaki canavarın sersemse silkinip doğrulur, bu tur saldırabilir.',
    kam_davulu: 'Davul gümler, kan kaynar: saldırı 3 tur %30 artar.',
    kara_buyu: 'Hasma 10 Kara hasarı ve 3 tur ağu.',
    bataklik: 'Hasım hücum edince açılır: ayağı çamura saplanır, saldırı ıska geçer.',
    kurt_kapani: 'Hasım hücum edince açılır: hücum eden 15 hasar alır, sersem düşer.',
    ocak: 'Ata ocağı tüttükçe: dizide durdukça Od saldırıların %25 güçlenir.',
    umay: 'Umay Ana elini uzatır: meydandaki canavarın 60 can bulur, kötü hâlleri silinir.',
    ayna: 'Hasım hücum edince açılır: hasarın yarısı hücum edene döner.',
    hayat_agaci: 'Dizide durdukça her turunun başında meydandaki canavarın 10 can bulur.',
    kaf_dagi: 'Ak ve Od saldırıları %20 güçlenir. Bedeli: bu yücelikte hiçbir tuzak açılmaz.',
    yeralti: 'Kara ve Su saldırıları %20 güçlenir. Bedeli: Kara olmayan canavarlar her turunun başında 4 hasar alır.',
    ulu_bozkir: 'Yer saldırıları %20 güçlenir. Ucu bucağı görünmeyen bozkırda canavar değiştirmek turu bitirmez.',
    gol_ana: 'Su saldırıları %20 güçlenir, Od saldırıları %20 zayıflar. Meydandaki canavarlar her turunun başında 6 can bulur.',
    kimiz: 'Bozkırın içkisi, yiğidin ilacı: meydandaki canavarın 15 can bulur, 1 kart çek.',
    ok_yagmuru: 'Atlı okçular yay gerer: hasmın canavarına 18 Yer hasarı.',
    yel_ana: 'Yel eser, destanı söndürür: hasma 10 Ak hasarı, destan göstergesi 30 azalır.',
    sis_perdesi: 'Hasım hücum edince açılır: gelen hasar 20 azalır.',
    pusu: 'Hasım canavar değiştirince açılır: meydana çıkan canavar 30 hasar alır.',
    kamin_laneti: 'Hasım efsun kartı sürünce açılır: efsunu bozar, hükmü kalmaz.',
    oc_atesi: 'Canavarın toprağa düşünce açılır: hasmın canavarı 40 Od hasarı alır.',
    bengu_su: 'Ölümsüzlük pınarı: meydandaki canavarın 25 can bulur, kötü hâlleri silinir.',
    ergenekon: 'Demir dağı eriten ateş: hasarlı hamlelerin %25 ihtimalle hasmı yakar.',
    tengri_gozu: 'Gökten saklı ne var: hasmın kapalı kartlarını görürsün, her turun başında 1 fazla kut bulursun.',
    kasirga: 'Bozkırın yeli, hasmın dizisindeki bir kartı savurup yok eder.',
    koz_avucu: 'Ocaktan bir avuç köz savur: hasmın canavarı 3 tur yanar.',
    sel_baskini: 'Dağdan kopan sel önüne geleni alır: hasmın canavarına 30 Su hasarı.',
    engerek: 'Hasım hücum edince açılır: hücum eden 3 tur ağulanır.',
    ters_yel: 'Yel yön değiştirir: canavarındaki yanık, ağu ve zayıflıklar hasma geçer.',
    kam_kazani: 'Kazan kaynadıkça, elementlerin birbirine değdiği yerde doğan güç %50 artar.',
    takas: 'Hasma elinden bir kart ver, onun kapalı üç kartından birini çek al. Cenk bitince kartlar sahibine döner.',
    kopuz: 'Dedem Korkut söyler, yiğidin kanı kaynar: meydandaki canavarının destan göstergesi 40 dolar.',
    surek_avi: 'Bozkır dört yandan sarılır: hasmın canavarına 24 Yer hasarı, yedektekilere de 14 hasar.',
    toy: 'Kazanlar kurula, kımızlar döküle: ayaktaki bütün canavarların 25 can bulur, 1 kart çek.',
    gok_girsin: 'Kılıç üstüne içilen ant: hasmın canavarına 65 Od hasarı.',
    ergenekon_cikis: 'Toprağa düşmüş bir canavarın 1 canla meydana döner. Sonraki turunun başına dek hiç hasar almaz.',
    kalganci_cak: 'Hasmın canavarına 80 Kara, yedeklerine 45 hasar. İki tarafın dizili kartları (tuzak ve daimî) ile yurt yok olur.',
    ulgen: 'Gök Tengri\'nin öfkesi: 55 Ak hasarı, %50 ihtimalle sersemletir.',
  },
  rakip: {
    avci: { unvan: 'Bozkırın okçu yiğidi',
      giris: ['Bre yolcu! Bu bozkırda kurdun izini ben sürerim, avını ben alırım.', 'Kartın varsa çek de görelim! Okum yayından çıktı mı geri dönmez!'],
      zafer: 'Vay aslanım vay! Seni av sandım, meğer kurdun ta kendisiymişsin. Göle varırsan Aysu Hatun\'a selam söyle. Yolun açık, pusatın keskin ola!',
      yenilgi: 'Ha ha! Bozkır, toy olanı bağrına basmaz. Var git, desteni pekiştir, öyle çık karşıma.' },
    aysu: { ad: 'Aysu Hatun', unvan: 'Su Ana\'nın gözcüsü',
      giris: ['Dur hele yolcu! Su Ana\'nın gölüne kirli ayakla basılmaz.', 'Bu sular geleni de unutmaz, gideni de. Bakalım seni yiğit diye mi anacak?'],
      zafer: 'Su seni bağrına bastı yiğidim. Pınarın kurumaya, göl gayrı sana da can vere!',
      yenilgi: 'Göl seni geri çevirdi. Gönlünü daraltma; su dediğin, sabırla taşı bile deler.' },
    karakam: { unvan: 'Erlik\'in ulağı',
      giris: ['Bozkırın yolcusu... Demek ayağın seni Erlik Han\'ın sınırına dek getirdi.', 'Kartlarına sinmiş ruhlara mı güvenirsin? Davulum bir gümledi mi, cümlesi önümde diz çöker.', 'Göster kutunu hele! Cenk başlaya!'],
      zafer: 'Kutun... sandığımdan ağır basarmış. Lakin sevinme: Erlik Han\'ın asıl kamları yolunu gözler.',
      yenilgi: 'Ruhların önümde diz çöktü! Bozkır gayrı sussun, kopuzlar çalmasın!' },
    ergene: { unvan: 'Ergenekon\'un ocak beyi',
      giris: ['Dört yüz yıl şu dağın bağrında demir döğdük, gün yüzü görmedik.', 'Ocağım bir gün olsun sönmedi. Senin ateşin kaç nefes dayanır, görelim hele!'],
      zafer: 'Dağ eriten ateşe denk yürek taşırmışsın. Al, Tulpar gayrı senindir; yolunuz gök, yoldaşınız yel ola!',
      yenilgi: 'Döğülmeyen demirden pusat olmaz yiğidim. Var git, tavını al da gel.' },
    ayaz: { ad: 'Ayaz Alp', unvan: 'Ayaz Ata\'nın torunu',
      giris: ['Zemheri indi, yolcu. Gece vakti kapını kim çalar, bilir misin?', 'Bu yaylada ateş donar, söz donar. Nefesini idareli kullanasın!'],
      zafer: 'Buz çözüldü... Karakoncolos gayrı senin eşiğini bekler. Ocağın hiç sönmeye, yiğidim.',
      yenilgi: 'Ayaz seni yere çaldı. Kar kalkar, bahar gelir; o vakit yine buyur.' },
    erlik: { unvan: 'Yeraltının hakanı',
      giris: ['Demek ulaklarımı bir bir devirdin, kapıma dek geldin...', 'Ülgen\'in göğü burada sana siper olmaz. Yerin altında ferman benimdir!', 'Ruhlarını kendi elinle teslim et; yoksa cümlesini söke söke alırım!'],
      sozler: ['Yeter bre! Açılsın yeraltının kapıları!', 'Ey ölmüşlerin ruhları, kalkın! Gücünüz gücüme katıla!'],
      zafer: 'Olmaz... Bir ölümlü... Erlik\'in tahtını yıktı! Andım olsun, gücüm gayrı senin pusatındır.',
      yenilgi: 'Ruhun gayrı benimdir. Yedi kat yerin dibinde adını anan olmaya!' },
  },
};

// Hedef nesne, alan, destan ağzı karşılığı; günümüz Türkçesi ilk yüklemede saklanır
const YERLER = [];
const yer = (o, alan, yeni) => { if (o && yeni !== undefined) YERLER.push([o, alan, o[alan], yeni]); };
for (const k in VERI.turler) yer(TURLER, k, VERI.turler[k]);
for (const k in VERI.tetik) yer(TETIK, k, VERI.tetik[k]);
for (const k in VERI.nadirlik) yer(NADIRLIK[k], 'ad', VERI.nadirlik[k].ad);
for (const k in VERI.tepkime) for (const a in VERI.tepkime[k]) yer(TEPKIME[k], a, VERI.tepkime[k][a]);
for (const k in VERI.kart) yer(CARDS[k], 'text', VERI.kart[k]);
const YETENEK_D = {
  gokboru: ['Ayakta kalan son yoldaşınsa hücumları %40 yamanlaşır.', 'Sürü Ruhu o meydandayken de işler: hücumları %10 yamanlaşır.'],
  zumruduanka: ['Cenkte bir kez, onu toprağa düşürecek darbeden 1 canla kurtulur.', 'Yanan hasma hücumları %50 yamanlaşır.'],
  sahmeran: ['Ona hücum eden hasım %50 ihtimalle 2 tur ağulanır.', 'Meydandayken her turunun başında 6 can bulur.'],
  tepegoz: ['Meydana çıkınca yediği ilk hücumun hasarı yarıya iner.', 'Canı yarının altına düşünce hücumları %25 yamanlaşır.'],
  albasti: ['Meydana çıkınca hasmın zırhı 2 tur %20 düşer.', 'Kendi hücumuyla toprağa düşürdüğü her hasım ona 50 can bağışlar.'],
  yelbegen: ['Vuran hamlelerinden sonra %30 ihtimalle bir baş daha ısırır: hasarın yarısını yeniden vurur.', 'Ateş ona işlemez. Vuran hamleleri %20 ihtimalle hasmı yakar.'],
  tulpar: ['Rüzgâr Ayak o meydandayken de işler: onu geri çağırmak turunu bitirmez.', 'Meydana çıktıktan sonraki ilk hücumu %35 yamanlaşır.'],
  karakoncolos: ['Ona hücum eden hasmın gücü %35 ihtimalle 2 tur %20 kesilir.', 'Sersem hasma hücumları %40 yamanlaşır.'],
  erlik: ['Meydandayken bir canavar toprağa düşerse destan göstergesi 30 dolar.', 'Cenk Yeraltı Dünyası\'ndayken hücum ve efsunlardan %20 az hasar alır.'],
};
for (const k in YETENEK_D) YETENEK_D[k].forEach((t, i) => yer(YETENEK[k][i], 'text', t));
for (const k in VERI.canavar) {
  const d = VERI.canavar[k], m = MONSTERS[k];
  yer(m, 'soz', d.soz); yer(m.ult, 'text', d.ult); yer(m.yedek, 'text', d.yedek); d.moves.forEach((t, i) => yer(m.moves[i], 'text', t));
}
for (const R of RAKIPLER) {
  const d = VERI.rakip[R.id];
  for (const a of ['ad', 'unvan', 'giris', 'zafer', 'yenilgi']) yer(R, a, d[a]);
  yer(R.faz2, 'sozler', d.sozler);
}
export const VERI_YERLERI = YERLER;

export const dil = () => secili;

export function T(metin, ...deger) {
  const anahtar = typeof metin === 'string' ? metin : metin.reduce((a, s, i) => `${a}{${i - 1}}${s}`);
  const s = (secili === 'destan' && SOZLUK[anahtar]) || anahtar;
  return deger.length ? s.replace(/\{(\d)\}/g, (_, i) => deger[i]) : s;
}

// index.html'deki sabit yazılar: data-t yazıyı, data-ta aria-label'ı işaretler
function sayfa() {
  if (typeof document === 'undefined') return;
  for (const el of document.querySelectorAll('[data-t]')) { el.dataset.t ||= el.textContent; el.textContent = T(el.dataset.t); }
  for (const el of document.querySelectorAll('[data-ta]')) { el.dataset.ta ||= el.getAttribute('aria-label'); el.setAttribute('aria-label', T(el.dataset.ta)); }
}

export function dilAyarla(yeni, sakla = true) {
  secili = DILLER[yeni] ? yeni : 'sade';
  for (const [o, alan, sade, destan] of YERLER) o[alan] = secili === 'destan' ? destan : sade;
  if (sakla) try { localStorage.setItem(ANAHTAR, secili); } catch {}
  sayfa();
}

let kayitli = null;
try { kayitli = localStorage.getItem(ANAHTAR); } catch {}
if (typeof document !== 'undefined') dilAyarla(kayitli, false);
