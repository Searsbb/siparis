// Ürün listesi: [kategori (s=sebzeler, o=otlar, m=meyveler), ad, fiyat (kullanılmıyor, fiyat gösterilmez), birim, fotoğraf (img/ klasöründeki dosya adı)]
// Sıra: sayfada her kategori bu sıradadır.
// Fiyat güncellemesi yalnızca bu dosyada yapılır; sipariş sayfası ve panel buradan okur.
window.URUNLER = [
  // Sebzeler
  ['s','Domates (Lüx)',null,'kg','00'],['s','Domates (Kokteyl)',null,'kg','01'],['s','Domates (Salkım)',null,'kg','02'],['s','Domates (II)',null,'kg','03'],
  ['s','Domates (Pembe)',null,'kg','y-domates-pembe'],['s','Biber (Köy)',null,'kg','04'],['s','Biber (Sivri)',null,'kg','05'],['s','Biber (Cappy)',null,'kg','06'],
  ['s','Biber (Çarliston)',null,'kg','07'],['s','Biber (Dolma)',null,'kg','08'],['s','Kabak',null,'kg','09'],['s','Patlıcan',null,'kg','10'],
  ['s','Salatalık',null,'kg','11'],['s','Havuç',null,'kg','12'],['s','Kırmızı Lahana',null,'kg','13'],['s','Soğan (Kuru)',null,'kg','16'],
  ['s','Patates',null,'kg','17'],['s','Patates (Kumpir)',null,'kg','18'],['s','Kültür Mantar (Paket 400 g)',null,'paket','19'],['s','Fasulye',null,'kg','20'],
  ['s','Sarımsak',null,'kg','21'],['s','Pırasa',null,'kg','y-pirasa'],['s','Kereviz',null,'kg','y-kereviz'],['s','Karnabahar',null,'kg','y-karnabahar'],
  ['s','Brokoli',null,'kg','y-brokoli'],['s','Kabak (Bal)',null,'kg','y-kabak-bal'],['s','Pancar',null,'kg','y-pancar'],['s','Havuç (Kırık)',null,'kg','y-havuc-kirik'],
  ['s','Soğan (Kırmızı)',null,'kg','y-sogan-kirmizi'],['s','Sarımsak (Soyulmuş)',null,'kg','y-sarimsak-soyulmus'],['s','Turp (Karpuz)',null,'kg','y-turp-karpuz'],['s','Enginar',null,'adet','y-enginar'],
  ['s','Mantar (İstiridye)',null,'kg','y-mantar-istiridye'],
  // Otlar
  ['o',"Aysberk (Kasa 6-9'lu)",null,'kasa','22'],['o',"Kıvırcık (Kasa 6'lı)",null,'kasa','23'],['o',"Kırmızı Kıvırcık (Kasa 8'li)",null,'kasa','24'],['o','Maydanoz',null,'demet','25'],
  ['o','Nane',null,'demet','26'],['o','Dereotu',null,'demet','27'],['o','Roka',null,'demet','28'],['o','Tere',null,'demet','29'],
  ['o','Radika',null,'demet','30'],['o','Ispanak',null,'kg','15'],['o','Taze Soğan',null,'kg','14'],['o','Semizotu',null,'demet','y-semizotu'],
  ['o','Kişniş',null,'demet','y-kisnis'],['o','Reyhan',null,'demet','y-reyhan'],['o','Kuzu Kulağı',null,'demet','y-kuzu-kulagi'],['o','Fesleğen',null,'demet','y-feslegen'],
  ['o','Biberiye',null,'paket','y-biberiye'],
  // Meyveler
  ['m','Limon',null,'kg','31'],['m','Limon (File)',null,'adet','32'],['m','Limon (Sandık)',null,'kasa','33'],['m','Muz (Yerli)',null,'kg','34'],
  ['m','Muz (İthal)',null,'kg','35'],['m','Kivi',null,'kg','36'],['m','Portakal',null,'kg','37'],['m','Portakal (II)',null,'kg','38'],
  ['m','Çilek',null,'kg','39'],['m','Karpuz',null,'kg','40'],['m','Kavun',null,'kg','41'],['m','Ananas',null,'adet','42'],
  ['m','Mandalina',null,'kg','y-mandalina'],['m','Elma',null,'kg','y-elma'],['m','Elma (Ekşi)',null,'kg','y-elma-eksi'],['m','Avakado',null,'adet','y-avakado'],
  ['m','Nar',null,'kg','y-nar'],['m','Greyfurt',null,'kg','y-greyfurt'],['m','Üzüm (Siyah)',null,'kg','y-uzum-siyah'],['m','Üzüm (Kardinal)',null,'kg','y-uzum-kardinal'],
  ['m','Dut (Kara)',null,'kg','y-dut-kara']
];

// Günlük sipariş Excel'inde kullanılan kısa adlar ve yazım şekli.
// kg ile satılan ürünlerde 7 kilonun üstündeki siparişler Excel'de kasa sayısı olarak yazılır (1 kasa = 12,5 kg).
// Bir ürünün kasası farklıysa 3. değer olarak kilosu yazılır; kasaya çevrilmeyecekse 0 yazılır.
// tür: kg → "3 kg Köy" · adet → "1 Aysberk" (birimsiz: kasa/sandık/adet) · pk → "14 Pk Mantar" · ot → demet kodu ("6D/6M/15R")
// Excel'de farklı bir ad görmek isterseniz yalnızca buradaki kısa adı değiştirmek yeterli.
window.EXCEL_ADLARI = {
  'Domates (Lüx)': ['Domates','kg'], 'Domates (Kokteyl)': ['Kokteyl','kg'], 'Domates (Salkım)': ['Salkım Domates','kg'], 'Domates (II)': ['Domates II','kg'],
  'Biber (Köy)': ['Köy','kg'], 'Biber (Sivri)': ['Kıl Biber','kg'], 'Biber (Cappy)': ['Kır Biber','kg'], 'Biber (Çarliston)': ['Çarliston','kg'], 'Biber (Dolma)': ['Dolma','kg'],
  'Kabak': ['Kabak','kg'], 'Patlıcan': ['Patlıcan','kg'], 'Salatalık': ['Hıyar','kg'], 'Havuç': ['Havuç','kg'], 'Kırmızı Lahana': ['K.Lahana','kg'], 'Taze Soğan': ['T.Soğan','kg'],
  'Ispanak': ['Ispanak','kg'], 'Soğan (Kuru)': ['Soğan','kg'], 'Patates': ['Patates','kg'], 'Patates (Kumpir)': ['Kumpir','kg'], 'Kültür Mantar (Paket 400 g)': ['Mantar','pk'],
  'Fasulye': ['Fasulye','kg'], 'Sarımsak': ['Sarımsak','kg'],
  "Aysberk (Kasa 6-9'lu)": ['Aysberk','adet'], "Kıvırcık (Kasa 6'lı)": ['Kıvırcık','adet'], "Kırmızı Kıvırcık (Kasa 8'li)": ['Kır Kıvırcık','adet'],
  'Maydanoz': ['M','ot'], 'Nane': ['N','ot'], 'Dereotu': ['D','ot'], 'Roka': ['R','ot'], 'Tere': ['T','ot'], 'Radika': ['Radika','bag'],
  'Limon': ['Limon','kg'], 'Limon (File)': ['Limon','kg'], 'Limon (Sandık)': ['Limon','adet'], 'Muz (Yerli)': ['Muz','kg'], 'Muz (İthal)': ['İthal Muz','kg'],
  'Kivi': ['Kivi','kg'], 'Portakal': ['Portakal','kg'], 'Portakal (II)': ['Portakal II','kg'], 'Çilek': ['Çilek','kg'], 'Karpuz': ['Karpuz','kg'], 'Kavun': ['Kavun','kg'], 'Ananas': ['Ananas','kg'],
  'Domates (Pembe)': ['Pembe Domates','kg'], 'Pırasa': ['Pırasa','kg'], 'Kereviz': ['Kereviz','kg'], 'Karnabahar': ['K.Bahar','kg'], 'Brokoli': ['Brokoli','kg'],
  'Kabak (Bal)': ['Bal Kabak','kg'], 'Pancar': ['Pancar','kg'], 'Havuç (Kırık)': ['Kır Havuç','kg'], 'Soğan (Kırmızı)': ['Kır Soğan','kg'],
  'Sarımsak (Soyulmuş)': ['Soy Sarımsak','kg'], 'Turp (Karpuz)': ['Karpuz Turp','kg'], 'Enginar': ['Enginar','adt'], 'Mantar (İstiridye)': ['İstiridye Mantar','pk'],
  'Semizotu': ['S','ot'], 'Kişniş': ['Kişniş','pk'], 'Reyhan': ['Re','ot'], 'Kuzu Kulağı': ['Ku','ot'], 'Fesleğen': ['F','ot'], 'Biberiye': ['Biberiye','pk'],
  'Mandalina': ['Mandalina','kg'], 'Elma': ['Elma','kg'], 'Elma (Ekşi)': ['Ekşi Elma','kg'], 'Avakado': ['Avakado','kg'], 'Nar': ['Nar','kg'], 'Greyfurt': ['Greyfurt','kg'],
  'Üzüm (Siyah)': ['Siyah Üzüm','kg'], 'Üzüm (Kardinal)': ['Kardinal','kg'], 'Dut (Kara)': ['Kara Dut','kg']
};

// Ürün fotoğrafları: ana sitedeki (ciceksebzemeyve.com) beyaz arka planlı fotoğraflar. Anahtar = ürünün görsel kimliği.
window.URUN_FOTO = {
  "00": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/domates-lux.jpg",
  "01": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/domates-kokteyl.jpg",
  "02": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/domates-salkim.jpg",
  "03": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/domates-ii.jpg",
  "y-domates-pembe": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/domates-pembe-1.jpg",
  "04": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biber-koy.jpg",
  "05": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biber-sivri.jpg",
  "06": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biber-cappy.jpg",
  "07": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biber-carliston.jpg",
  "08": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biber-dolma.jpg",
  "09": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kabak.jpg",
  "10": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/patlican.jpg",
  "11": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/salatalik.jpg",
  "12": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/havuc.jpg",
  "13": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kirmizi-lahana.jpg",
  "16": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/sogan-kuru.jpg",
  "17": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/patates.jpg",
  "18": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/patates-kumpir.jpg",
  "19": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kultur-mantar-400-g.jpg",
  "20": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/fasulye.jpg",
  "21": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/sarimsak.jpg",
  "y-pirasa": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/pirasa-1.jpg",
  "y-kereviz": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kereviz-1.jpg",
  "y-karnabahar": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/karnabahar-1.jpg",
  "y-brokoli": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/brokoli-1.jpg",
  "y-kabak-bal": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kabak-bal-1.jpg",
  "y-pancar": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/pancar-1.jpg",
  "y-havuc-kirik": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/havuc-kirik-2.jpg",
  "y-sogan-kirmizi": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/sogan-kirmizi-1.jpg",
  "y-sarimsak-soyulmus": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/sarimsak-soyulmus-1.jpg",
  "y-turp-karpuz": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/turp-karpuz-1.jpg",
  "y-enginar": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/enginar-canagi.jpg",
  "y-mantar-istiridye": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/mantar-istiridye-1.jpg",
  "22": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/aysberk-kasa-6-li.jpg",
  "23": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kivircik-kasa-6-li.jpg",
  "24": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kirmizi-kivircik-kasa-6-li.jpg",
  "25": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/maydanoz-demet.jpg",
  "26": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/nane-demet.jpg",
  "27": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/dereotu-demet.jpg",
  "28": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/roka-demet.jpg",
  "29": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/tere-demet.jpg",
  "30": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/radika.jpg",
  "15": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/ispanak.jpg",
  "14": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/taze-sogan.jpg",
  "y-semizotu": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/semizotu-1.jpg",
  "y-kisnis": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kisnis-1.jpg",
  "y-reyhan": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/reyhan-1.jpg",
  "y-kuzu-kulagi": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kuzu-kulagi-1.jpg",
  "y-feslegen": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/feslegen-1.jpg",
  "y-biberiye": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/biberiye-1.jpg",
  "31": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/limon.jpg",
  "32": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/limon-file.jpg",
  "33": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/limon-sandik.jpg",
  "34": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/muz-yerli.jpg",
  "35": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/muz-ithal.jpg",
  "36": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kivi.jpg",
  "37": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/portakal.jpg",
  "38": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/portakal-ii.jpg",
  "39": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/cilek.jpg",
  "40": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/karpuz.jpg",
  "41": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/kavun.jpg",
  "42": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/ananas.jpg",
  "y-mandalina": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/mandalina-1.jpg",
  "y-elma": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/elma-1.jpg",
  "y-elma-eksi": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/elma-eksi-1.jpg",
  "y-avakado": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/avakado-1.jpg",
  "y-nar": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/nar-1.jpg",
  "y-greyfurt": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/greyfurt-1.jpg",
  "y-uzum-siyah": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/uzum-siyah-1.jpg",
  "y-uzum-kardinal": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/uzum-kardinal-1.jpg",
  "y-dut-kara": "https://ciceksebzemeyve.wordpress.com/wp-content/uploads/2026/12/dut-kara-1.jpg"
};

// Ürünlerin eski adları → yeni adları. Eski adla verilmiş siparişler Excel'de ve panelde yine tanınır.
window.ESKI_ADLAR = {
  "Aysberk (Kasa 6'lı)": "Aysberk (Kasa 6-9'lu)",
  "Kıvırcık": "Kıvırcık (Kasa 6'lı)",
  "Kırmızı Kıvırcık (Kasa 6'lı)": "Kırmızı Kıvırcık (Kasa 8'li)",
  "Maydanoz (Demet)": "Maydanoz",
  "Nane (Demet)": "Nane",
  "Dereotu (Demet)": "Dereotu",
  "Roka (Demet)": "Roka",
  "Tere (Demet)": "Tere"
};
Object.keys(window.ESKI_ADLAR).forEach(e => { const y = window.ESKI_ADLAR[e]; if (window.EXCEL_ADLARI[y] && !window.EXCEL_ADLARI[e]) window.EXCEL_ADLARI[e] = window.EXCEL_ADLARI[y]; });

// Ürün kartının altında her zaman görünen bilgi notları (anahtar = ürünün görsel kimliği)
window.URUN_NOTLARI = { "32": "1 file = 1 kg" }; // Limon (File)

// Otlar kasayla da satılır: 1 kasa = 20 demet (sipariş sayfasında müşteriye gösterilir).
window.KASA_DEMET = 20;
// Birden fazla birimle satılabilen ürünler (ilk birim varsayılandır). Anahtar = ürünün görsel kimliği.
window.URUN_BIRIMLER = (function () {
  const b = {};
  const ozel = {
    "22": ["kasa", "adet"], "23": ["kasa", "adet"], "24": ["kasa", "adet"],
    // Domatesler kasayla da alınır
    "00": ["kg", "adet", "kasa"], "y-domates-pembe": ["kg", "adet", "kasa"],   // Domates (Lüx), Domates (Pembe)
    "01": ["kg", "kasa"], "02": ["kg", "kasa"], "03": ["kg", "kasa"],          // Domates (Kokteyl), (Salkım), (II)
    "19": ["paket", "kg"],
    "y-biberiye": ["paket", "demet"],
    "14": ["kg", "adet"],   // Taze Soğan
    "15": ["kg", "demet"],  // Ispanak: kilo ya da demet
    "y-mantar-istiridye": ["kg", "paket"], // İstiridye mantarı: kilo (varsayılan) ya da paket
    "y-kisnis": ["demet", "kasa"],         // Kişniş: demet ya da kasa (1 kasa = 20 demet)
    "16": ["kg", "çuval"],                 // Soğan (Kuru)
    "17": ["kg", "çuval"],                 // Patates
    "18": ["kg", "adet", "çuval"]          // Patates (Kumpir)
  };
  // yalnızca kilo: Çilek, Üzümler, Dut; Domates Kokteyl/Salkım/II; Biber Köy/Sivri/Cappy/Çarliston;
  // Salatalık, Havuç, Havuç Kırık, Soğan Kırmızı, Fasulye, Pırasa, Pancar, Sarımsak Soyulmuş; Portakal II
  const sadeceKilo = new Set(["39", "y-uzum-siyah", "y-uzum-kardinal", "y-dut-kara",
    "01", "02", "03", "04", "05", "06", "07", "11", "12", "y-havuc-kirik", "y-sogan-kirmizi",
    "20", "y-pirasa", "y-pancar", "y-sarimsak-soyulmus", "38"]);
  window.URUNLER.forEach(([c, n, p, u, img]) => {
    if (ozel[img]) { b[img] = ozel[img]; return; }
    const tur = (window.EXCEL_ADLARI[n] || [])[1];
    if (tur === 'ot') { b[img] = ["demet", "kasa"]; return; }               // otlar: demet ya da kasa (1 kasa = 20 demet)
    if ((c === 's' || c === 'm') && u === 'kg' && !sadeceKilo.has(img)) b[img] = ["kg", "adet"]; // sebze ve meyveler: kilo ya da adet
  });
  return b;
})();
