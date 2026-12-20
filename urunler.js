// Ürün listesi: [kategori (s=sebzeler, o=otlar, m=meyveler), ad, fiyat (₺, henüz belli değilse null), birim, fotoğraf (img/ klasöründeki dosya adı)]
// Sıra: sayfada her kategori bu sıradadır.
// Fiyat güncellemesi yalnızca bu dosyada yapılır; sipariş sayfası ve panel buradan okur.
window.URUNLER = [
  // Sebzeler
  ['s','Domates (Lüx)',20,'kg','00'],['s','Domates (Kokteyl)',75,'kg','01'],['s','Domates (Salkım)',40,'kg','02'],['s','Domates (II)',15,'kg','03'],
  ['s','Domates (Pembe)',null,'kg','y-domates-pembe'],['s','Biber (Köy)',25,'kg','04'],['s','Biber (Sivri)',30,'kg','05'],['s','Biber (Cappy)',50,'kg','06'],
  ['s','Biber (Çarliston)',25,'kg','07'],['s','Biber (Dolma)',30,'kg','08'],['s','Kabak',25,'kg','09'],['s','Patlıcan',30,'kg','10'],
  ['s','Salatalık',30,'kg','11'],['s','Havuç',20,'kg','12'],['s','Kırmızı Lahana',25,'kg','13'],['s','Soğan (Kuru)',12,'kg','16'],
  ['s','Patates',16,'kg','17'],['s','Patates (Kumpir)',18,'kg','18'],['s','Kültür Mantar (Paket 400 g)',65,'paket','19'],['s','Fasulye',60,'kg','20'],
  ['s','Sarımsak',170,'kg','21'],['s','Pırasa',null,'kg','y-pirasa'],['s','Kereviz',null,'kg','y-kereviz'],['s','Karnabahar',null,'kg','y-karnabahar'],
  ['s','Brokoli',null,'kg','y-brokoli'],['s','Kabak (Bal)',null,'kg','y-kabak-bal'],['s','Pancar',null,'kg','y-pancar'],['s','Havuç (Kırık)',null,'kg','y-havuc-kirik'],
  ['s','Soğan (Kırmızı)',null,'kg','y-sogan-kirmizi'],['s','Sarımsak (Soyulmuş)',null,'kg','y-sarimsak-soyulmus'],['s','Turp (Karpuz)',null,'kg','y-turp-karpuz'],['s','Enginar',null,'adet','y-enginar'],
  ['s','Mantar (İstiridye)',null,'paket','y-mantar-istiridye'],
  // Otlar
  ['o',"Aysberk (Kasa 6'lı)",130,'kasa','22'],['o',"Kıvırcık (Kasa 6'lı)",130,'kasa','23'],['o',"Kırmızı Kıvırcık (Kasa 6'lı)",130,'kasa','24'],['o','Maydanoz (Demet)',9,'adet','25'],
  ['o','Nane (Demet)',9,'adet','26'],['o','Dereotu (Demet)',9,'adet','27'],['o','Roka (Demet)',12,'adet','28'],['o','Tere (Demet)',9,'adet','29'],
  ['o','Radika',130,'adet','30'],['o','Ispanak',30,'kg','15'],['o','Taze Soğan',40,'kg','14'],['o','Semizotu',null,'demet','y-semizotu'],
  ['o','Kişniş',null,'paket','y-kisnis'],['o','Reyhan',null,'demet','y-reyhan'],['o','Kuzu Kulağı',null,'demet','y-kuzu-kulagi'],['o','Fesleğen',null,'demet','y-feslegen'],
  ['o','Biberiye',null,'paket','y-biberiye'],
  // Meyveler
  ['m','Limon',140,'kg','31'],['m','Limon (File)',140,'kg','32'],['m','Limon (Sandık)',2300,'kasa','33'],['m','Muz (Yerli)',75,'kg','34'],
  ['m','Muz (İthal)',105,'kg','35'],['m','Kivi',185,'kg','36'],['m','Portakal',58,'kg','37'],['m','Portakal (II)',48,'kg','38'],
  ['m','Çilek',180,'kg','39'],['m','Karpuz',12,'kg','40'],['m','Kavun',20,'kg','41'],['m','Ananas',100,'kg','42'],
  ['m','Mandalina',null,'kg','y-mandalina'],['m','Elma',null,'kg','y-elma'],['m','Elma (Ekşi)',null,'kg','y-elma-eksi'],['m','Avakado',null,'kg','y-avakado'],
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
  "Aysberk (Kasa 6'lı)": ['Aysberk','adet'], "Kıvırcık (Kasa 6'lı)": ['Kıvırcık','adet'], "Kırmızı Kıvırcık (Kasa 6'lı)": ['Kır Kıvırcık','adet'],
  'Maydanoz (Demet)': ['M','ot'], 'Nane (Demet)': ['N','ot'], 'Dereotu (Demet)': ['D','ot'], 'Roka (Demet)': ['R','ot'], 'Tere (Demet)': ['T','ot'], 'Radika': ['Radika','adet'],
  'Limon': ['Limon','kg'], 'Limon (File)': ['Limon','kg'], 'Limon (Sandık)': ['Limon','adet'], 'Muz (Yerli)': ['Muz','kg'], 'Muz (İthal)': ['İthal Muz','kg'],
  'Kivi': ['Kivi','kg'], 'Portakal': ['Portakal','kg'], 'Portakal (II)': ['Portakal II','kg'], 'Çilek': ['Çilek','kg'], 'Karpuz': ['Karpuz','kg'], 'Kavun': ['Kavun','kg'], 'Ananas': ['Ananas','kg'],
  'Domates (Pembe)': ['Pembe Domates','kg'], 'Pırasa': ['Pırasa','kg'], 'Kereviz': ['Kereviz','kg'], 'Karnabahar': ['K.Bahar','kg'], 'Brokoli': ['Brokoli','kg'],
  'Kabak (Bal)': ['Bal Kabak','kg'], 'Pancar': ['Pancar','kg'], 'Havuç (Kırık)': ['Kırık Havuç','kg'], 'Soğan (Kırmızı)': ['Kır Soğan','kg'],
  'Sarımsak (Soyulmuş)': ['Soy Sarımsak','kg'], 'Turp (Karpuz)': ['Karpuz Turp','kg'], 'Enginar': ['Enginar','adt'], 'Mantar (İstiridye)': ['İstiridye Mantar','pk'],
  'Semizotu': ['Semizotu','adet'], 'Kişniş': ['Kişniş','pk'], 'Reyhan': ['Re','ot'], 'Kuzu Kulağı': ['Ku','ot'], 'Fesleğen': ['Fesleğen','adet'], 'Biberiye': ['Biberiye','pk'],
  'Mandalina': ['Mandalina','kg'], 'Elma': ['Elma','kg'], 'Elma (Ekşi)': ['Ekşi Elma','kg'], 'Avakado': ['Avakado','kg'], 'Nar': ['Nar','kg'], 'Greyfurt': ['Greyfurt','kg'],
  'Üzüm (Siyah)': ['Siyah Üzüm','kg'], 'Üzüm (Kardinal)': ['Kardinal','kg'], 'Dut (Kara)': ['Kara Dut','kg']
};
