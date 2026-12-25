// Oyun verisi: elementler, canavarlar, kartlar, desteler, diyaloglar.
// Yeni kart/canavar eklemek için sadece bu dosyayı düzenlemek yeterli.

export const ELEMENTS = {
  od:   { ad: 'Od',   renk: '#e4572e' },
  su:   { ad: 'Su',   renk: '#2a8fbd' },
  yer:  { ad: 'Yer',  renk: '#9a7440' },
  ak:   { ad: 'Ak',   renk: '#d9c98f' },
  kara: { ad: 'Kara', renk: '#7a3f86' },
};

// Türkçe iyelik eki: "Kara Kam" -> "Kara Kam'ın", "Aysu" -> "Aysu'nun"
export function iyelik(ad) {
  const kucuk = ad.toLocaleLowerCase('tr');
  const sesli = [...kucuk].reverse().find((c) => 'aeıioöuü'.includes(c)) || 'a';
  const ek = { a: 'ın', ı: 'ın', e: 'in', i: 'in', o: 'un', u: 'un', ö: 'ün', ü: 'ün' }[sesli];
  return `${ad}'${'aeıioöuü'.includes(kucuk.slice(-1)) ? 'n' : ''}${ek}`;
}

// Saldıran element -> savunan element : çarpan
const GUCLU = { su: ['od'], od: ['yer'], yer: ['su'], ak: ['kara'], kara: ['ak'] };
export function elementCarpani(saldiran, savunan) {
  if (!saldiran || !savunan) return 1;
  if (GUCLU[saldiran]?.includes(savunan)) return 1.5;
  if (GUCLU[savunan]?.includes(saldiran) && !(saldiran === 'ak' || saldiran === 'kara')) return 0.75;
  return 1;
}

// Element tepkimeleri: `el` elementiyle vuran bir saldırı ya da büyü, `durum` taşıyan rakibe değince olur ve o durumu tüketir.
// Oyuncuya önceden anlatılmaz; ilk kez görünce deftere yazılır (ipucu: defterde keşfedilmemişken görünen bilmece).
export const TEPKIME = {
  buhar:    { ad: 'Buhar', el: 'su', durum: 'burn', sans: 0.5, text: 'Su, yanan rakibe değince ateş söner ve rakibi buhar kaplar: sonraki turunda saldırırsa %50 ihtimalle ıskalar.', kisa: 'rakip ıskalayabilir', ipucu: 'Yanan ormana yağmur inince göz gözü görmez olur.' },
  patlama:  { ad: 'Patlama', el: 'od', durum: 'poison', oran: 1.3, text: 'Od, zehirli rakibe değince zehir tutuşur: kalan zehir hasarının %130\'u bir anda vurur.', kisa: 'zehir tutuşur', ipucu: 'Yılanın ağusu kıvılcımı sevmez; bir araya gelirlerse dağ inler.' },
  ezilme:   { ad: 'Ezilme', el: 'yer', durum: 'stun', oran: 0.5, text: 'Yer, sersem rakibe değince onu toprağa gömer: saldırının yarısı kadar ek hasar verir.', kisa: 'ek hasar', ipucu: 'Başı dönene dağ da yıldız gibi görünür; ta ki tepesine inene dek.' },
  arinma:   { ad: 'Arınma', el: 'ak', durum: 'poison', oran: 1, text: 'Ak, zehirli rakibe değince ağuyu ışığa çevirir: kalan zehir hasarı kadar can kazanırsın.', kisa: 'zehir sana can olur', ipucu: 'Ak ışık düşmanın kanındaki ağuyu bile sahibine şifa eder.' },
  karaalev: { ad: 'Kara Alev', el: 'kara', durum: 'burn', oran: 0.6, text: 'Kara, yanan rakibe değince ateş kararır ve bölünür: kalan yanık hasarının %60\'ı hem ona hem yedeklerine vurur.', kisa: 'ateş yedeklere sıçrar', ipucu: 'Karanlık ateşi söndürmez; ona kapı kapı gezmeyi öğretir.' },
};

export const NADIRLIK = {
  yaygin:   { ad: 'Yaygın' },
  nadir:    { ad: 'Nadir' },
  epik:     { ad: 'Epik' },
  efsanevi: { ad: 'Efsanevi' },
};

// Hamle efektleri (fx):
//  burn: yakma ihtimali, poison: zehir tur sayısı, stun: sersemletme ihtimali,
//  drain: verilen hasarın can olarak dönen oranı, recoil: kendine dönen oran,
//  heal: sabit iyileşme, healPct: azami canın oranı, cleanse: durumları sil,
//  self / foe: { stat, mult, turns } güçlendirme/zayıflatma
// Kart etkileri ek olarak: gonder (kötü durumları rakibe geçir), takas, tepkime (tepkime gücü çarpanı)
// ult: destan hamlesi (gösterge dolunca, kut harcamaz, tuzakları tetiklemez)
//  ek efektler: teamHeal (tüm takım), foe2 (ikinci zayıflatma), hits (çoklu vuruş), burnEach
// yedek: canavar yedekteyken sahadakine verdiği pasif destek
//  atkMult, regen, poisonBonus, armor, foeDot, burnChance
export const MONSTERS = {
  gokboru: {
    ad: 'Gökbörü', el: 'ak', nadirlik: 'efsanevi', hp: 144, atk: 67, def: 50,
    soz: 'Göğün kurdu; Türk boylarına yol gösteren bozkırın bekçisi.',
    ult: { ad: 'Bozkırın Çağrısı', el: 'ak', p: 60, fx: { teamHeal: 25, self: { stat: 'atk', mult: 1.3, turns: 3 } }, text: '60 güçte Ak saldırısı. Takımındaki tüm canavarlar 25 can kazanır; gücü 3 tur %30 artar.' },
    yedek: { ad: 'Sürü Ruhu', fx: { atkMult: 1.1 }, text: 'Yedekteyken sahadaki canavarın saldırıları %10 güçlenir.' },
    moves: [
      { ad: 'Diş Darbesi', el: 'ak', p: 40, c: 0, text: 'Hızlı ve kesin bir ısırık.' },
      { ad: 'Gök Uluması', el: 'ak', p: 0, c: 2, fx: { self: { stat: 'atk', mult: 1.35, turns: 3 } }, text: '3 tur boyunca saldırısı %35 artar.' },
      { ad: 'Ay Pençesi', el: 'ak', p: 75, c: 3, text: 'Ay ışığıyla parlayan güçlü bir pençe.' },
    ],
  },
  zumruduanka: {
    ad: 'Zümrüdüanka', el: 'od', nadirlik: 'epik', hp: 126, atk: 69, def: 45,
    soz: 'Kaf Dağı\'nın ardında yaşar; küllerinden yeniden doğar.',
    ult: { ad: 'Kızıl Güneş', el: 'od', p: 100, fx: { burn: 1 }, text: '100 güçte Od saldırısı; rakibi kesin yakar.' },
    yedek: { ad: 'Sıcak Kül', fx: { regen: 6 }, text: 'Yedekteyken sahadaki canavar her turunun başında 6 can kazanır.' },
    moves: [
      { ad: 'Kor Kanat', el: 'od', p: 40, c: 0, fx: { burn: 0.25 }, text: '%25 ihtimalle rakibi yakar.' },
      { ad: 'Küllerden Doğuş', el: 'od', p: 0, c: 3, fx: { healPct: 0.4, cleanse: true }, text: 'Canının %40\'ını yeniler, kötü durumları siler.' },
      { ad: 'Güneş Dalışı', el: 'od', p: 85, c: 3, fx: { recoil: 0.15 }, text: 'Yıkıcı dalış; hasarın %15\'i kendine döner.' },
    ],
  },
  sahmeran: {
    ad: 'Şahmeran', el: 'su', nadirlik: 'epik', hp: 140, atk: 65, def: 54,
    soz: 'Yılanların bilge sultanı; yeraltı sularının sırrını bilir.',
    ult: { ad: 'Ölümsüzlük Sırrı', el: 'su', p: 0, fx: { teamHeal: 30, cleanse: true, poison: 3 }, text: 'Takımındaki tüm canavarlar 30 can kazanır ve arınır; rakip 3 tur zehirlenir.' },
    yedek: { ad: 'Zehir Bilgisi', fx: { poisonBonus: 5 }, text: 'Yedekteyken rakibin aldığı zehir hasarı 5 artar.' },
    moves: [
      { ad: 'Kuyruk Çarpması', el: 'su', p: 40, c: 0, text: 'Pullu kuyruğuyla sert bir darbe.' },
      { ad: 'Zehirli Bakış', el: 'su', p: 30, c: 2, fx: { poison: 3 }, text: 'Hafif hasar verir, 3 tur zehirler.' },
      { ad: 'Bilgelik Dalgası', el: 'su', p: 58, c: 3, fx: { heal: 10 }, text: 'Güçlü dalga; kendisi 10 can kazanır.' },
    ],
  },
  tepegoz: {
    ad: 'Tepegöz', el: 'yer', nadirlik: 'nadir', hp: 143, atk: 55, def: 56,
    soz: 'Alnında tek gözü olan dev; Oğuz destanlarının korkusu.',
    ult: { ad: 'Tepegöz\'ün Öfkesi', el: 'yer', p: 110, fx: { stun: 1 }, text: '110 güçte Yer saldırısı; rakibi kesin sersemletir.' },
    yedek: { ad: 'Dev Gölgesi', fx: { armor: 4 }, text: 'Yedekteyken sahadaki canavarın aldığı her hasar 4 azalır.' },
    moves: [
      { ad: 'Kaya Fırlat', el: 'yer', p: 40, c: 0, text: 'Koca bir kayayı savurur.' },
      { ad: 'Tek Göz Bakışı', el: 'yer', p: 0, c: 2, fx: { stun: 0.6 }, text: '%60 ihtimalle rakibi sersemletir: bir tur saldıramaz.' },
      { ad: 'Dağ Ezişi', el: 'yer', p: 80, c: 3, text: 'Yeri sarsan devasa bir darbe.' },
    ],
  },
  albasti: {
    ad: 'Albastı', el: 'kara', nadirlik: 'nadir', hp: 125, atk: 66, def: 48,
    soz: 'Gecenin kızıl saçlı ruhu; uykuya kâbus fısıldar.',
    ult: { ad: 'Kâbusların Gecesi', el: 'kara', p: 70, fx: { drain: 0.5, foe: { stat: 'def', mult: 0.75, turns: 3 }, foe2: { stat: 'atk', mult: 0.75, turns: 3 } }, text: '70 güçte Kara saldırısı, hasarın yarısı can olur; rakibin gücü ve zırhı 3 tur %25 düşer.' },
    yedek: { ad: 'Kâbus Fısıltısı', fx: { foeDot: 4 }, text: 'Yedekteyken rakibin canavarı her turunun başında 4 hasar alır.' },
    moves: [
      { ad: 'Gölge Tırnağı', el: 'kara', p: 42, c: 0, text: 'Karanlıktan uzanan tırnaklar.' },
      { ad: 'Kâbus', el: 'kara', p: 25, c: 2, fx: { foe: { stat: 'def', mult: 0.75, turns: 3 } }, text: 'Rakibin savunmasını 3 tur %25 düşürür.' },
      { ad: 'Can Emme', el: 'kara', p: 55, c: 2, fx: { drain: 0.5 }, text: 'Verdiği hasarın yarısı kadar can kazanır.' },
    ],
  },
  yelbegen: {
    ad: 'Yelbegen', el: 'od', nadirlik: 'efsanevi', hp: 148, atk: 65, def: 52,
    soz: 'Yedi başlı ejder-dev; nefesi bozkırı kavurur.',
    ult: { ad: 'Yedi Başın Alevi', el: 'od', p: 20, hits: 7, fx: { burnEach: 0.2 }, text: '7 kez 20 güçte Od saldırısı; her vuruş %20 ihtimalle yakar.' },
    yedek: { ad: 'Kızıl Pullar', fx: { burnChance: 0.15 }, text: 'Yedekteyken sahadaki canavarın hasarlı hamleleri %15 ihtimalle rakibi yakar.' },
    moves: [
      { ad: 'Yedi Baş Isırığı', el: 'od', p: 38, c: 0, text: 'Başlarından biri mutlaka isabet eder.' },
      { ad: 'Alev Soluğu', el: 'od', p: 60, c: 2, fx: { burn: 0.35 }, text: '%35 ihtimalle rakibi yakar.' },
      { ad: 'Yedi Başlı Öfke', el: 'od', p: 95, c: 4, fx: { self: { stat: 'def', mult: 0.8, turns: 2 } }, text: 'Muazzam hasar; ardından 2 tur savunması düşer.' },
    ],
  },
};

// Yolculukta kazanılan canavarlar (başlangıçta kilitli)
Object.assign(MONSTERS, {
  tulpar: {
    ad: 'Tulpar', el: 'ak', nadirlik: 'epik', hp: 140, atk: 69, def: 53, kilit: true,
    soz: 'Kanatlı at; kahramanları göklerde taşır, rüzgârdan hızlıdır.',
    ult: { ad: 'Gök Seferi', el: 'ak', p: 75, fx: { stun: 1, self: { stat: 'atk', mult: 1.3, turns: 2 } }, text: '75 güçte Ak saldırısı; rakibi kesin sersemletir, gücü 2 tur %30 artar.' },
    yedek: { ad: 'Rüzgâr Ayak', fx: { freeSwitch: true }, text: 'Yedekteyken canavar değiştirmek turunu bitirmez.' },
    moves: [
      { ad: 'Toynak Darbesi', el: 'ak', p: 40, c: 0, text: 'Göğü yaran toynaklar.' },
      { ad: 'Göğe Yükseliş', el: 'ak', p: 0, c: 2, fx: { self: { stat: 'def', mult: 1.5, turns: 2 }, heal: 12, cleanse: true }, text: 'Bulutların üstüne çıkar: 2 tur zırhı %50 artar, 12 can kazanır, kötü durumları silinir.' },
      { ad: 'Gök Dalışı', el: 'ak', p: 76, c: 3, text: 'Yüksekten süzülüp çarpar.' },
    ],
  },
  karakoncolos: {
    ad: 'Karakoncolos', el: 'su', nadirlik: 'nadir', hp: 140, atk: 58, def: 56, kilit: true,
    soz: 'Zemheri gecelerinde kapı çalan kıllı yaratık; cevap vereni dondurur.',
    ult: { ad: 'Zemheri Gecesi', el: 'su', p: 80, fx: { stun: 1, foe: { stat: 'atk', mult: 0.75, turns: 3 } }, text: '80 güçte Su saldırısı; rakibi kesin sersemletir, gücünü 3 tur %25 düşürür.' },
    yedek: { ad: 'Kapı Çalan Ayaz', fx: { incoming: 0.9 }, text: 'Yedekteyken sahadaki canavara gelen saldırılar %10 zayıflar.' },
    moves: [
      { ad: 'Buz Pençesi', el: 'su', p: 40, c: 0, text: 'Dondurucu tırnaklar.' },
      { ad: 'Soğuk Nefes', el: 'su', p: 30, c: 2, fx: { foe: { stat: 'atk', mult: 0.75, turns: 3 } }, text: 'Rakibin gücünü 3 tur %25 düşürür.' },
      { ad: 'Kar Fırtınası', el: 'su', p: 68, c: 3, fx: { stun: 0.25 }, text: '%25 ihtimalle rakibi sersemletir.' },
    ],
  },
  erlik: {
    ad: 'Erlik Han', el: 'kara', nadirlik: 'efsanevi', hp: 148, atk: 62, def: 52, kilit: true,
    soz: 'Yeraltının hükümdarı; ölülerin ruhlarını toplar, Ülgen\'e baş kaldırır.',
    ult: { ad: 'Erlik\'in Hükmü', el: 'kara', p: 85, fx: { benchDmg: 20, foe: { stat: 'def', mult: 0.75, turns: 3 } }, text: '85 güçte Kara saldırısı; yedekteki rakiplere de 20 hasar, zırhı 3 tur %25 düşer.' },
    yedek: { ad: 'Ruh Toplayıcı', fx: { gaugeRegen: 8 }, text: 'Yedekteyken sahadaki canavarın destan göstergesi her tur 8 dolar.' },
    moves: [
      { ad: 'Kara Asa', el: 'kara', p: 45, c: 0, text: 'Ölüleri titreten asa darbesi.' },
      { ad: 'Ruh Toplama', el: 'kara', p: 50, c: 2, fx: { drain: 0.5 }, text: 'Verdiği hasarın yarısı kadar can kazanır.' },
      { ad: 'Yeraltı Kapısı', el: 'kara', p: 0, c: 3, fx: { field: 'yeralti', self: { stat: 'atk', mult: 1.2, turns: 3 } }, text: 'Savaşı Yeraltı Dünyası\'na çeker, gücü 3 tur %20 artar.' },
    ],
  },
});

// Canavar seviyeleri. Takımdaki canavar düellodan puan alır (zafer/yenilgi); `esik` puanlarında seviye atlar.
// guc: her seviyede can ve saldırıya eklenen oran. 2. seviyede iki yetenekten biri seçilir, `degistir` akçeyle sonradan değişir.
export const SEVIYE = { esik: [6, 16, 30], zafer: 2, yenilgi: 1, guc: 0.04, degistir: 50 };
export const YETENEK_SEVIYE = 2;

// Seçilebilir yetenekler. fx anahtarlarının karşılığı engine.js'de `yetenek(m)` ile aranır:
//  yalniz: ayakta tek kalınca saldırı çarpanı, kendiYedek: yedek yeteneği sahadayken de işler, sonKor: bir kez 1 canla kurtulma,
//  durumVurus: { durum: çarpan }, diken: saldırana karşılık, regen, ilkDarbe / girisVurus: sahaya çıkınca ilk alınan / verilen saldırı,
//  dusukCan: yarı canın altında çarpan, giris: çıkınca rakibe zayıflık, av: yere serince can, ikinci: ek ısırık, yanmaz, burnChance,
//  olumGosterge: bir canavar serilince gösterge, alanZirh: { alan, mult }
export const YETENEK = {
  gokboru: [
    { ad: 'Yalnız Kurt', fx: { yalniz: 1.4 }, text: 'Ayakta kalan son canavarınsa saldırıları %40 güçlenir.' },
    { ad: 'Sürü Başı', fx: { kendiYedek: true }, text: 'Sürü Ruhu o sahadayken de işler: saldırıları %10 güçlenir.' },
  ],
  zumruduanka: [
    { ad: 'Son Kor', fx: { sonKor: true }, text: 'Düelloda bir kez, onu yere serecek darbeden 1 canla kurtulur.' },
    { ad: 'Kor Yürek', fx: { durumVurus: { burn: 1.5 } }, text: 'Yanan rakibe saldırıları %50 güçlenir.' },
  ],
  sahmeran: [
    { ad: 'Yılan Pulları', fx: { diken: { sans: 0.5, poison: 2 } }, text: 'Ona saldıran rakip %50 ihtimalle 2 tur zehirlenir.' },
    { ad: 'Bengü Pınar', fx: { regen: 6 }, text: 'Sahadayken her turunun başında 6 can kazanır.' },
  ],
  tepegoz: [
    { ad: 'Taş Deri', fx: { ilkDarbe: 0.5 }, text: 'Sahaya çıkınca aldığı ilk saldırının hasarı yarıya iner.' },
    { ad: 'Kör Öfke', fx: { dusukCan: 1.25 }, text: 'Canı yarının altındayken saldırıları %25 güçlenir.' },
  ],
  albasti: [
    { ad: 'Karabasan', fx: { giris: { stat: 'def', mult: 0.8, turns: 2 } }, text: 'Sahaya çıkınca rakibin savunması 2 tur %20 düşer.' },
    { ad: 'Can Avcısı', fx: { av: 50 }, text: 'Saldırısıyla yere serdiği her rakip ona 50 can kazandırır.' },
  ],
  yelbegen: [
    { ad: 'Yedinci Baş', fx: { ikinci: { sans: 0.3, oran: 0.5 } }, text: 'Vuran hamlelerinden sonra %30 ihtimalle bir baş daha ısırır: hasarın yarısını yeniden verir.' },
    { ad: 'Ejder Kanı', fx: { yanmaz: true, burnChance: 0.2 }, text: 'Hiç yanmaz. Vuran hamleleri %20 ihtimalle rakibi yakar.' },
  ],
  tulpar: [
    { ad: 'Rüzgâr Binicisi', fx: { kendiYedek: true }, text: 'Rüzgâr Ayak o sahadayken de işler: onu geri çağırmak turunu bitirmez.' },
    { ad: 'Gök Nalı', fx: { girisVurus: 1.35 }, text: 'Sahaya çıktıktan sonraki ilk saldırısı %35 güçlenir.' },
  ],
  karakoncolos: [
    { ad: 'Buz Kürk', fx: { diken: { sans: 0.35, foe: { stat: 'atk', mult: 0.8, turns: 2 } } }, text: 'Ona saldıran rakibin gücü %35 ihtimalle 2 tur %20 düşer.' },
    { ad: 'Zemheri Dişi', fx: { durumVurus: { stun: 1.4 } }, text: 'Sersem rakibe saldırıları %40 güçlenir.' },
  ],
  erlik: [
    { ad: 'Ruh Haracı', fx: { olumGosterge: 30 }, text: 'Sahadayken bir canavar yere serilirse destan göstergesi 30 dolar.' },
    { ad: 'Yeraltı Postu', fx: { alanZirh: { alan: 'yeralti', mult: 0.8 } }, text: 'Savaş Yeraltı Dünyası\'ndayken saldırı ve büyülerden %20 az hasar alır.' },
  ],
};

// Efsaneler: her seviyede bir parça açılır. Destan dilinde yazılıdır, iki ağızda da aynıdır.
export const EFSANE = {
  gokboru: [
    'Obası basıldığında geriye tek bir çocuk kaldı. Onu ocağın külünden bir kurt çıkardı; yarasını yaladı, kendi yavrusu gibi büyüttü.',
    'Çocuk büyüdü, boy oldu, dağların arasına sığmaz oldu. Yol arayan beylerin önüne bir sabah gök yeleli bir kurt düştü: “Ardımdan gelin.”',
    'Derler ki Gökbörü\'nün asıl heybetini sürüsü yanındayken gören olmamış. Ne zaman ki yoldaşları toprağa düşer, o tek başına kalır... İşte o gece ay başka doğarmış.',
  ],
  zumruduanka: [
    'Kaf Dağı\'nın doruğunda, hiçbir kuşun kanat yetiremediği yerde bir yuva vardır. Dalları öd ağacından, harcı güneş ışığındandır.',
    'Yolunu yitiren yiğide tüyünden bir tane verir: “Darda kalınca yak.” Tüyü yakan, göğün kızardığını görür.',
    'Avcılar onu bir kez düşürmüş, sevinmişler. Oysa cenk bitmemişti. Yoldaşları vazgeçmeyip dövüşmüş; zafer onların olduğunda, sabaha karşı kül kıpırdamış.',
  ],
  sahmeran: [
    'Camsap onu bal kuyusunun dibinde buldu: yarısı kadın, yarısı yılan, sesi su gibi. Bin yıllık bilgiyi ona bir bir anlattı.',
    'İnsanoğlu sözünde durmadı, yerini söyledi. Şahmeran giderken bile öğüt verdi: “Benden ağu da çıkar, derman da. Hangisini içtiğini bil.”',
    'Lokman Hekim\'in defterinin son yaprağı yırtıktır. Kalan satırda şu yazar: “Önce ağusunu akıttı, sonra ak ışığa tuttu. Ağu derman oldu, Şahmeran güldü.”',
  ],
  tepegoz: [
    'Bir peri kızının pınar başında bıraktığı yığından çıktı; vurdukça büyüdü. Oğuz beyleri acıyıp obaya aldı. Keşke almasaydı.',
    'Parmağındaki yüzük yüzünden ona ne ok batardı ne kılıç işlerdi. Oğuz her gün iki adam, beş yüz koyun verip canını satın aldı.',
    'Oğuz yedi kez üstüne yürüdü, yedisinde de dağıldı. Ozanlar bunu fısıltıyla söyler: “O gün ona ne yoldaşı el verdi ne çobanı. Karşısına kim çıktıysa, hepsini kendi eliyle serdi.”',
  ],
  albasti: [
    'Kızıl saçını ırmak kıyısında tarar. Işığı sönük evi sever, yalnız yatanın göğsüne çöker.',
    'Demirden korkar. Yakasına iğne batırılan Albastı, o iğneyi bir çocuk çıkarana dek evin işini görürmüş; ama her işi tersinden.',
    'Güneşin değdiği yerde ondan yalnız bir gölge görürsün. Lakin yerin altında, güneşin hiç doğmadığı yerde son nefesi o alırsa... gülen artık gölge değildir.',
  ],
  yelbegen: [
    'Altay\'da çocuklara derler ki: “Çıkma dışarı, boğasına binmiş Yelbegen geçiyor.” Yedi başından biri hep uyanıktır.',
    'Gök, bir gece onu durdursun diye Ay\'ı yere indirdi. Ay onu tuttuğu gibi götürdü. Aydaki lekeler onun gölgesidir.',
    'Yelbegen bu hıncı unutmadı. Yedi ağzını birden açıp göğün ak soylusunu tek solukta yutacağı günü bekler. O gün gelirse açlığı dinmez, büyür.',
  ],
  tulpar: [
    'Adı anılan her yiğidin altında bir Tulpar vardır. Yiğit hangi gün doğduysa, atı da o gün doğmuştur.',
    'Kanatlarını yalnız karanlıkta açar, kimseye göstermez. Gören olursa kanat düşer, at bir daha uçmazmış.',
    'Seyisler bilir: Tulpar tayı kırk gün saklanır, kimse el sürmez. Cenge girer de çıkana dek ona tek bir kamçı, tek bir ok değmezse, o gün ahırın damı yetmez.',
  ],
  karakoncolos: [
    'Zemheride, yılın en uzun gecelerinde çıkar. Kapıyı çalar, tanıdığın birinin sesiyle adını söyler.',
    'Yolda önüne dikilip sorar: “Nereden gelirsin? Nereye gidersin?” Yanlış söyleyeni ayazda bırakır.',
    'Nineler torunlarına tek bir şey belletir: “Yanında durduğu sürece ne sorarsa sorsun, cevabın kara olsun. Bir değil, iki değil, üç kez.”',
  ],
  erlik: [
    'Başlangıçta yalnız su vardı. Suyun dibinden ilk toprağı Erlik çıkardı; bir parçasını da ağzında sakladı.',
    'Sakladığı toprak büyüdü, dağ oldu, bataklık oldu. Ülgen öfkelendi, onu yerin altına sürdü. İki kardeş o günden beri konuşmaz.',
    'Kamlar ant içirmeden söylemez: Erlik\'in tahtının ardında bir yıldırım yanığı vardır. “Kardeşimin şimşeği bir gün benim elimden düşerse,” demiş, “o gün yine bir oluruz.”',
  ],
};

// Kart türleri: buyu (anında), tuzak (kapalı konur, tetiklenince açılır),
// surekli (alanda kaldıkça etki eder), alan (savaş alanını değiştirir)
export const TURLER = {
  buyu: 'Büyü', tuzak: 'Tuzak', surekli: 'Sürekli', alan: 'Alan',
};
// Tuzak tetikleyicileri (fx.trigger; yoksa 'attack')
export const TETIK = {
  attack: 'saldırıda', spell: 'büyüde', switch: 'değiştirmede', faint: 'yere serilince',
};
// Element uyumu: kartın elementi sahadaki canavarınla aynıysa kart 1 kut ucuzlar.
export const UYUM_INDIRIM = 1;

export const CARDS = {
  sifali_ot:    { ad: 'Şifalı Ot', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C00}', el: 'yer', fx: { heal: 30 }, text: 'Aktif canavarın 30 can kazanır.' },
  demir_kalkan: { ad: 'Demir Kalkan', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C06}', el: 'yer', fx: { self: { stat: 'def', mult: 1.4, turns: 2 } }, text: 'Aktif canavarının savunması 2 tur %40 artar.' },
  cevik_at:     { ad: 'Çevik Tulpar', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C11}', el: 'ak', fx: { draw: 2 }, text: 'Kanatlı at haber getirir: 2 kart çek.' },
  tamga:        { ad: 'Tamga Taşı', tur: 'surekli', c: 2, nadirlik: 'yaygin', rune: '\u{10C14}', el: 'yer', fx: { armor: 6 }, text: 'Alanda kaldıkça canavarların aldığı her hasar 6 azalır.' },
  od_yagmuru:   { ad: 'Od Yağmuru', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C16}', el: 'od', fx: { dmg: 30 }, text: 'Rakip canavara 30 Od hasarı.' },
  kut_bereketi: { ad: 'Kut Bereketi', tur: 'buyu', c: 0, nadirlik: 'nadir', rune: '\u{10C43}', el: 'ak', fx: { kut: 2, uyandir: true }, text: 'Bu tur 2 kut kazan. Aktif canavarın sersemse kendine gelir ve bu tur saldırabilir.' },
  kam_davulu:   { ad: 'Kam Davulu', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C1A}', el: 'kara', fx: { self: { stat: 'atk', mult: 1.3, turns: 3 } }, text: 'Davulun ritmi coşturur: saldırı 3 tur %30 artar.' },
  kara_buyu:    { ad: 'Kara Büyü', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C1E}', el: 'kara', fx: { dmg: 10, poison: 3 }, text: 'Rakibe 10 Kara hasarı ve 3 tur zehir.' },
  bataklik:     { ad: 'Bataklık', tur: 'tuzak', c: 1, nadirlik: 'nadir', rune: '\u{10C21}', el: 'su', fx: { trap: 'miss' }, text: 'Rakip saldırdığında açılır: saldırı ıska geçer.' },
  kurt_kapani:  { ad: 'Kurt Kapanı', tur: 'tuzak', c: 2, nadirlik: 'nadir', rune: '\u{10C23}', el: 'yer', fx: { trap: 'snare' }, text: 'Rakip saldırdığında açılır: saldıran 15 hasar alır ve sersemler.' },
  ocak:         { ad: 'Ocak Ateşi', tur: 'surekli', c: 2, nadirlik: 'nadir', rune: '\u{10C26}', el: 'od', fx: { aura: { el: 'od', mult: 1.25 } }, text: 'Alanda kaldıkça Od saldırıların %25 güçlenir.' },
  umay:         { ad: 'Umay\'ın Kutsaması', tur: 'buyu', c: 3, nadirlik: 'epik', rune: '\u{10C2D}', el: 'ak', fx: { heal: 60, cleanse: true }, text: 'Aktif canavarın 60 can kazanır, kötü durumları silinir.' },
  ayna:         { ad: 'Ayna Kalkanı', tur: 'tuzak', c: 2, nadirlik: 'epik', rune: '\u{10C30}', el: 'su', fx: { trap: 'mirror' }, text: 'Rakip saldırdığında açılır: hasarın yarısı saldırana yansır.' },
  hayat_agaci:  { ad: 'Hayat Ağacı', tur: 'surekli', c: 3, nadirlik: 'epik', rune: '\u{10C34}', el: 'yer', fx: { regen: 10 }, text: 'Alanda kaldıkça her turunun başında aktif canavarın 10 can kazanır.' },
  // Alan efektleri: els (güçlenen), weak (zayıflayan), noTraps, tickDmg/safe, regen, freeSwitch, bg (arka plan)
  kaf_dagi:     { ad: 'Kaf Dağı', tur: 'alan', c: 2, nadirlik: 'epik', rune: '\u{10C38}', el: 'ak', fx: { field: { els: ['ak', 'od'], mult: 1.2, noTraps: true, bg: 'kaf' } }, text: 'Ak ve Od saldırıları %20 güçlenir. Bedeli: bu yükseklikte hiçbir tuzak açılmaz.' },
  yeralti:      { ad: 'Yeraltı Dünyası', tur: 'alan', c: 2, nadirlik: 'epik', rune: '\u{10C3D}', el: 'kara', fx: { field: { els: ['kara', 'su'], mult: 1.2, tickDmg: 4, safe: 'kara', bg: 'yeralti' } }, text: 'Kara ve Su saldırıları %20 güçlenir. Bedeli: Kara olmayan canavarlar her turunun başında 4 hasar alır.' },
  ulu_bozkir:   { ad: 'Ulu Bozkır', tur: 'alan', c: 1, nadirlik: 'nadir', rune: '\u{10C47}', el: 'yer', fx: { field: { els: ['yer'], mult: 1.2, freeSwitch: true, bg: 'gunduz' } }, text: 'Yer saldırıları %20 güçlenir. Uçsuz bucaksız bozkırda canavar değiştirmek turu bitirmez.' },
  gol_ana:      { ad: 'Su Ana\'nın Gölü', tur: 'alan', c: 2, nadirlik: 'epik', rune: '\u{10C04}', el: 'su', fx: { field: { els: ['su'], mult: 1.2, weak: ['od'], regen: 6, bg: 'gol' } }, text: 'Su saldırıları %20 güçlenir, Od saldırıları %20 zayıflar. Aktif canavarlar her turunun başında 6 can kazanır.' },
  kimiz:        { ad: 'Kımız', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C02}', el: 'yer', fx: { heal: 15, draw: 1 }, text: 'Bozkırın içeceği: aktif canavarın 15 can kazanır, 1 kart çek.' },
  ok_yagmuru:   { ad: 'Ok Yağmuru', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C24}', el: 'yer', fx: { dmg: 18 }, text: 'Atlı okçular: rakip canavara 18 Yer hasarı.' },
  yel_ana:      { ad: 'Yel Ana\'nın Nefesi', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C36}', el: 'ak', fx: { dmg: 10, gaugeDrain: 30 }, text: 'Rüzgâr destanı söndürür: rakibe 10 Ak hasarı, destan göstergesi 30 azalır.' },
  sis_perdesi:  { ad: 'Sis Perdesi', tur: 'tuzak', c: 1, nadirlik: 'yaygin', rune: '\u{10C09}', el: 'su', fx: { trap: 'fog', trigger: 'attack' }, text: 'Rakip saldırdığında açılır: gelen hasar 20 azalır.' },
  pusu:         { ad: 'Pusu', tur: 'tuzak', c: 1, nadirlik: 'nadir', rune: '\u{10C0D}', el: 'yer', fx: { trap: 'ambush', trigger: 'switch' }, text: 'Rakip canavar değiştirdiğinde açılır: sahaya çıkan canavar 30 hasar alır.' },
  kamin_laneti: { ad: 'Kam\'ın Laneti', tur: 'tuzak', c: 2, nadirlik: 'epik', rune: '\u{10C1C}', el: 'kara', fx: { trap: 'counter', trigger: 'spell' }, text: 'Rakip büyü kartı oynadığında açılır: büyüyü bozar, hiçbir etkisi olmaz.' },
  oc_atesi:     { ad: 'Öç Ateşi', tur: 'tuzak', c: 2, nadirlik: 'epik', rune: '\u{10C28}', el: 'od', fx: { trap: 'revenge', trigger: 'faint' }, text: 'Canavarın yere serildiğinde açılır: rakibin canavarı 40 Od hasarı alır.' },
  bengu_su:     { ad: 'Bengü Su', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C2A}', el: 'su', fx: { heal: 25, cleanse: true }, text: 'Ölümsüzlük suyu: aktif canavarın 25 can kazanır, kötü durumları silinir.' },
  ergenekon:    { ad: 'Ergenekon Ocağı', tur: 'surekli', c: 2, nadirlik: 'epik', rune: '\u{10C32}', el: 'od', fx: { burnAura: 0.25 }, text: 'Demir dağı eriten ateş: hasarlı hamlelerin %25 ihtimalle rakibi yakar.' },
  tengri_gozu:  { ad: 'Tengri\'nin Gözü', tur: 'surekli', c: 4, nadirlik: 'efsanevi', rune: '\u{10C3A}', el: 'ak', fx: { reveal: true, kutBonus: 1 }, text: 'Gök her şeyi görür: rakibin kapalı kartlarını görürsün ve her turun başında 1 fazla kut kazanırsın.' },
  kasirga:      { ad: 'Kasırga', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C45}', el: 'ak', fx: { destroy: 1 }, text: 'Bozkır rüzgârı rakibin alanındaki bir kartı savurup yok eder.' },
  // Faz 1: durum bırakan ve tepkimeleri besleyen kartlar
  koz_avucu:    { ad: 'Köz Avucu', tur: 'buyu', c: 1, nadirlik: 'yaygin', rune: '\u{10C18}', el: 'od', fx: { burn: 3 }, text: 'Ocaktan bir avuç köz savur: rakip canavar 3 tur yanar.' },
  sel_baskini:  { ad: 'Sel Baskını', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C3E}', el: 'su', fx: { dmg: 30 }, text: 'Dağdan kopan sel: rakip canavara 30 Su hasarı.' },
  engerek:      { ad: 'Engerek Yuvası', tur: 'tuzak', c: 1, nadirlik: 'nadir', rune: '\u{10C0B}', el: 'kara', fx: { trap: 'venom' }, text: 'Rakip saldırdığında açılır: saldıran 3 tur zehirlenir.' },
  ters_yel:     { ad: 'Ters Yel', tur: 'buyu', c: 1, nadirlik: 'nadir', rune: '\u{10C20}', el: 'ak', fx: { gonder: true }, text: 'Rüzgâr yön değiştirir: canavarındaki yanık, zehir ve zayıflıklar rakibe geçer.' },
  kam_kazani:   { ad: 'Kam Kazanı', tur: 'surekli', c: 2, nadirlik: 'epik', rune: '\u{10C2F}', el: 'od', fx: { tepkime: 1.5 }, text: 'Kazan kaynadıkça, elementlerin birbirine değdiği yerde doğan güç %50 artar.' },
  takas:        { ad: 'Takas', tur: 'buyu', c: 1, nadirlik: 'nadir', rune: '\u{10C0F}', el: 'kara', fx: { takas: true }, text: 'Rakibe elinden bir kart ver, onun kapalı üç kartından birini seçip al. Düello bitince kartlar sahibine döner.' },
  // 0.8: otuz kartlık desteler için
  kopuz:        { ad: 'Kopuz Sesi', tur: 'buyu', c: 2, nadirlik: 'nadir', rune: '\u{10C12}', el: 'ak', fx: { gaugeGain: 40 }, text: 'Dedem Korkut\'un kopuzu yiğidi anlatır: aktif canavarının destan göstergesi 40 dolar.' },
  surek_avi:    { ad: 'Sürek Avı', tur: 'buyu', c: 3, nadirlik: 'nadir', rune: '\u{10C1F}', el: 'yer', fx: { dmg: 24, benchDmg: 14 }, text: 'Bozkır dört yandan kuşatılır: rakip canavara 24 Yer hasarı, yedektekilere de 14 hasar.' },
  toy:          { ad: 'Toy Şöleni', tur: 'buyu', c: 3, nadirlik: 'nadir', rune: '\u{10C27}', el: 'yer', fx: { teamHeal: 25, draw: 1 }, text: 'Kazanlar kurulur, kımız dökülür: ayaktaki bütün canavarların 25 can kazanır, 1 kart çek.' },
  // Ağır kartlar: bir turun olağan 6 kutunu zorlayan ya da aşan kartlar
  gok_girsin:   { ad: 'Gök Girsin Kızıl Çıksın', tur: 'buyu', c: 5, nadirlik: 'epik', rune: '\u{10C2C}', el: 'od', fx: { dmg: 65 }, text: 'Kılıç üstüne içilen ant: rakip canavara 65 Od hasarı.' },
  ergenekon_cikis: { ad: 'Ergenekon\'dan Çıkış', tur: 'buyu', c: 7, nadirlik: 'efsanevi', rune: '\u{10C2E}', el: 'od', fx: { dirilt: 1 }, text: 'Yere serilmiş bir canavarın 1 canla sahaya döner. Sonraki turunun başına kadar hiç hasar almaz.' },
  kalganci_cak: { ad: 'Kalgançı Çak', tur: 'buyu', c: 8, nadirlik: 'efsanevi', rune: '\u{10C3F}', el: 'kara', fx: { dmg: 80, benchDmg: 45, yikim: true }, text: 'Rakip canavara 80 Kara, yedeklerine 45 hasar. İki tarafın dizili kartları (tuzak ve sürekli) ile alan kartı yok olur.' },
  ulgen:        { ad: 'Ülgen\'in Şimşeği', tur: 'buyu', c: 4, nadirlik: 'efsanevi', rune: '\u{10C41}', el: 'ak', fx: { dmg: 55, stun: 0.5 }, text: 'Gök tanrısının öfkesi: 55 Ak hasarı, %50 ihtimalle sersemletir.' },
};

const cogalt = (obj) => Object.entries(obj).flatMap(([id, n]) => Array(n).fill(id));

// Yeni oyuncunun başlangıç koleksiyonu (32 kart) ve hazır destesi (30 kart)
export const BASLANGIC = {
  sifali_ot: 3, demir_kalkan: 2, cevik_at: 2, tamga: 1, sis_perdesi: 2, od_yagmuru: 2, kut_bereketi: 1, ok_yagmuru: 2, kimiz: 2,
  kam_davulu: 2, bataklik: 1, kurt_kapani: 1, ocak: 1, kasirga: 1, pusu: 1, ulu_bozkir: 1, bengu_su: 1, koz_avucu: 2,
  sel_baskini: 1, yel_ana: 1, kopuz: 1, gok_girsin: 1,
};
export const BASLANGIC_DESTE = { ...BASLANGIC };
delete BASLANGIC_DESTE.ulu_bozkir; delete BASLANGIC_DESTE.pusu;

export const DECKS = {
  oyuncu: cogalt(BASLANGIC_DESTE),
  karaKam: cogalt({
    sifali_ot: 2, kara_buyu: 3, od_yagmuru: 2, kam_davulu: 2, cevik_at: 2, koz_avucu: 2, takas: 1, kimiz: 2, ok_yagmuru: 2,
    ayna: 1, engerek: 2, kurt_kapani: 1, kamin_laneti: 1, oc_atesi: 1, yeralti: 1, sis_perdesi: 1, kopuz: 1,
    hayat_agaci: 1, tamga: 1, demir_kalkan: 1,
  }),
};
export { cogalt };

// Ekonomi: akçe, paketler, deste kuralları
export const EKONOMI = {
  guncellemePaket: 2, // yeni kartlar gelince eski kayıtlara bir kereliğine
  paketFiyat: 100, paketKart: 5, zafer: 40, yildizPayi: 5, yenilgi: 15, baslangicAkce: 100, hosgeldinPaket: 2, // yıldızPayi: rakibin birinciden sonraki her yıldızı için ek zafer akçesi
  olasilik: { yaygin: 0.54, nadir: 0.3, epik: 0.13, efsanevi: 0.03 },
  fazla: { yaygin: 2, nadir: 5, epik: 15, efsanevi: 40 }, // kopya sınırını aşan kartın akçe karşılığı
  agirlik: { yeni: 4, eksik: 1, dolu: 0.5 }, yukselt: 0.4, // paketten çıkma ağırlıkları; dolu nadirlikten bir üstüne geçme olasılığı
  desteBoyu: 30, kopya: { yaygin: 3, nadir: 3, epik: 3, efsanevi: 1 },
};
export const zaferAkcesi = (R) => EKONOMI.zafer + EKONOMI.yildizPayi * ((R?.yildiz || 1) - 1);

// Yolculuk: sırayla açılan rakipler. ai: kolay/orta/zor; eOpts: boss avantajları.
// sv: takımının en düşük seviyesi (yenilince senin takımınla birlikte büyür; bkz. save.js rakipTakimi)
// odul.kart: ilk zaferde verilen kart; odul.canavar: ilk zaferde açılan canavar.
// faz2: boss canavarı yarı canın altına düşünce oynanan ara sahne ve alan değişimi.
export const RAKIPLER = [
  {
    id: 'avci', ad: 'Avcı Kaya', unvan: 'Bozkır avcısı', bolge: 'Bozkır', portre: 'avci', yildiz: 1,
    ai: 'kolay', takim: ['tepegoz', 'gokboru', 'zumruduanka'],
    deste: cogalt({ sifali_ot: 3, demir_kalkan: 3, cevik_at: 3, ok_yagmuru: 3, kimiz: 3, sis_perdesi: 3, od_yagmuru: 2, kurt_kapani: 2, tamga: 1, ulu_bozkir: 1, pusu: 2, kam_davulu: 2, surek_avi: 2 }),
    odul: { akce: 100, kart: 'ok_yagmuru' },
    giris: ['Hey yolcu! Bu bozkırda kurtları ben avlarım.', 'Kartların varsa göster bakalım; okum hiç şaşmaz!'],
    zafer: 'Vay be... Sen avcı değil, kurdun ta kendisisin. Yolun açık olsun.',
    yenilgi: 'Ha! Bozkır acemilere acımaz. Desteni güçlendir de gel.',
  },
  {
    id: 'aysu', ad: 'Aysu', unvan: 'Su Ana\'nın bekçisi', bolge: 'Göl', portre: 'aysu', yildiz: 2,
    ai: 'kolay', takim: ['sahmeran', 'tepegoz', 'zumruduanka'],
    deste: cogalt({ gol_ana: 1, bataklik: 2, sis_perdesi: 3, sifali_ot: 2, kimiz: 3, cevik_at: 3, demir_kalkan: 3, ok_yagmuru: 3, sel_baskini: 3, yel_ana: 3, bengu_su: 2, hayat_agaci: 1, toy: 1 }),
    odul: { akce: 110, kart: 'gol_ana' },
    giris: ['Su Ana\'nın gölüne kirli ayakla basılmaz.', 'Bu sular her şeyi hatırlar. Bakalım seni nasıl hatırlayacak?'],
    zafer: 'Su seni kabul etti. Göl artık sana da can verir.',
    yenilgi: 'Göl seni geri çevirdi. Sabırlı ol; su taşı bile deler.',
  },
  {
    id: 'karakam', ad: 'Kara Kam', unvan: 'Erlik\'in elçisi', bolge: 'Kara Orman', portre: 'karakam', yildiz: 3,
    ai: 'orta', takim: ['albasti', 'yelbegen', 'zumruduanka'], eOpts: { kutBonus: 0, destan: 15 },
    deste: DECKS.karaKam,
    odul: { akce: 120, kart: 'kamin_laneti' },
    giris: [
      'Bozkırın yolcusu... Erlik Han\'ın sınırına kadar gelmişsin.',
      'Kartlarındaki ruhlar seni korur mu sanıyorsun? Davulum çaldığında hepsi bana boyun eğecek.',
      'Göster bakalım kutunu! Düello başlasın!',
    ],
    zafer: 'Kutun... sandığımdan güçlüymüş. Ama Erlik Han\'ın asıl kamları seni bekliyor.',
    yenilgi: 'Ruhların bana boyun eğdi! Bozkır yine sessizliğe gömülecek.',
  },
  {
    id: 'ergene', ad: 'Demirci Ergene', unvan: 'Ergenekon\'un ocakçısı', bolge: 'Demir Dağ', portre: 'demirci', yildiz: 4, sv: 1,
    ai: 'zor', takim: ['yelbegen', 'tepegoz', 'zumruduanka'], eOpts: { kutBonus: 0, destan: 20 },
    deste: cogalt({ ergenekon: 1, ocak: 1, od_yagmuru: 3, kaf_dagi: 1, kam_davulu: 2, demir_kalkan: 2, engerek: 1, tamga: 2, oc_atesi: 1, kurt_kapani: 2, sifali_ot: 3, ok_yagmuru: 2, kut_bereketi: 1, kasirga: 1, gok_girsin: 1, koz_avucu: 2, cevik_at: 2, kimiz: 2 }),
    odul: { akce: 130, kart: 'ergenekon_cikis', canavar: 'tulpar' },
    giris: ['Dört yüz yıl bu dağın içinde demir döğdük.', 'Ocağım hiç sönmedi. Bakalım senin ateşin ne kadar dayanacak?'],
    zafer: 'Dağı eriten ateşe denk bir yürek... Al, Tulpar artık seninle uçsun.',
    yenilgi: 'Demir dövülmeden kılıç olmaz. Git, tavını al da gel.',
  },
  {
    id: 'ayaz', ad: 'Ayaz', unvan: 'Ayaz Ata\'nın torunu', bolge: 'Ayaz Yaylası', portre: 'ayaz', yildiz: 4,
    ai: 'zor', takim: ['karakoncolos', 'sahmeran', 'gokboru'], eOpts: { kutBonus: 0, destan: 30 },
    deste: cogalt({ yel_ana: 3, sis_perdesi: 2, gol_ana: 1, bataklik: 2, ayna: 1, bengu_su: 1, umay: 1, kasirga: 1, cevik_at: 3, demir_kalkan: 2, pusu: 1, kam_davulu: 1, tamga: 1, kut_bereketi: 1, sel_baskini: 2, ters_yel: 1, koz_avucu: 1, sifali_ot: 2, surek_avi: 1, ok_yagmuru: 1, kopuz: 1 }),
    odul: { akce: 140, canavar: 'karakoncolos' },
    giris: ['Zemheri geldi, yolcu. Kapını çalan kim, bilir misin?', 'Bu yaylada nefesin bile donar.'],
    zafer: 'Buz eridi... Karakoncolos bundan sonra senin kapını bekleyecek.',
    yenilgi: 'Soğuk seni yendi. Baharı bekle, belki o zaman.',
  },
  {
    id: 'erlik', ad: 'Erlik Han', unvan: 'Yeraltının hükümdarı', bolge: 'Yeraltı', portre: 'erlik', yildiz: 5, boss: true, sv: 1,
    ai: 'zor', takim: ['erlik', 'albasti', 'yelbegen'], eOpts: { kutBonus: 0, destan: 50, niyet: 'erlik' },
    deste: cogalt({ yeralti: 1, kamin_laneti: 1, oc_atesi: 1, kara_buyu: 3, kam_davulu: 2, engerek: 1, kurt_kapani: 1, sifali_ot: 2, kimiz: 3, tamga: 1, kasirga: 1, demir_kalkan: 2, ok_yagmuru: 2, od_yagmuru: 2, koz_avucu: 1, takas: 1, cevik_at: 2, kut_bereketi: 2, kalganci_cak: 1 }),
    odul: { akce: 200, kart: 'kalganci_cak', canavar: 'erlik' },
    giris: [
      'Demek elçilerimi tek tek yendin...',
      'Ülgen\'in gökleri seni koruyamaz burada. Yeraltında hüküm benimdir!',
      'Ruhlarını bana teslim et, ya da hepsini ben alırım!',
    ],
    faz2: { esik: 0.5, sozler: ['Yeter! Yeraltının kapıları açılsın!', 'Ölülerin ruhları, bana güç verin!'], alan: 'yeralti' },
    zafer: 'Olamaz... Bir ölümlü... Erlik\'in tahtı sarsıldı! Bundan sonra gücüm de senin hizmetinde olsun.',
    yenilgi: 'Ruhun artık benim. Yeraltında sonsuza dek kalacaksın!',
  },
];

export const RAKIP = {
  ad: 'Kara Kam',
  giris: [
    'Bozkırın yolcusu... Erlik Han\'ın sınırına kadar gelmişsin.',
    'Kartlarındaki ruhlar seni korur mu sanıyorsun? Davulum çaldığında hepsi bana boyun eğecek.',
    'Göster bakalım kutunu! Düello başlasın!',
  ],
  zafer: 'Kutun... sandığımdan güçlüymüş. Ama Erlik Han\'ın asıl kamları seni bekliyor.',
  yenilgi: 'Ruhların bana boyun eğdi! Bozkır yine sessizliğe gömülecek.',
};
