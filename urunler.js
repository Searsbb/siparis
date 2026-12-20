// Ürün listesi: [kategori (s=sebzeler, o=otlar, m=meyveler), ad, fiyat (₺, henüz belli değilse null), birim, fotoğraf (img/ klasöründe, yoksa sıra numarası)]
// Fiyat güncellemesi yalnızca bu dosyada yapılır; sipariş sayfası ve panel buradan okur.
window.URUNLER = [
  ['s','Domates (Lüx)',20,'kg'],['s','Domates (Kokteyl)',75,'kg'],['s','Domates (Salkım)',40,'kg'],['s','Domates (II)',15,'kg'],
  ['s','Biber (Köy)',25,'kg'],['s','Biber (Sivri)',30,'kg'],['s','Biber (Cappy)',50,'kg'],['s','Biber (Çarliston)',25,'kg'],['s','Biber (Dolma)',30,'kg'],
  ['s','Kabak',25,'kg'],['s','Patlıcan',30,'kg'],['s','Salatalık',30,'kg'],['s','Havuç',20,'kg'],['s','Kırmızı Lahana',25,'kg'],['s','Taze Soğan',40,'kg'],
  ['s','Ispanak',30,'kg'],['s','Soğan (Kuru)',12,'kg'],['s','Patates',16,'kg'],['s','Patates (Kumpir)',18,'kg'],['s','Kültür Mantar (Paket 400 g)',65,'paket'],
  ['s','Fasulye',60,'kg'],['s','Sarımsak',170,'kg'],
  ['o',"Aysberk (Kasa 6'lı)",130,'kasa'],['o',"Kıvırcık (Kasa 6'lı)",130,'kasa'],['o',"Kırmızı Kıvırcık (Kasa 6'lı)",130,'kasa'],
  ['o','Maydanoz (Demet)',9,'adet'],['o','Nane (Demet)',9,'adet'],['o','Dereotu (Demet)',9,'adet'],['o','Roka (Demet)',12,'adet'],['o','Tere (Demet)',9,'adet'],['o','Radika',130,'adet'],
  ['m','Limon',140,'kg'],['m','Limon (File)',140,'kg'],['m','Limon (Sandık)',2300,'kasa'],['m','Muz (Yerli)',75,'kg'],['m','Muz (İthal)',105,'kg'],
  ['m','Kivi',185,'kg'],['m','Portakal',58,'kg'],['m','Portakal (II)',48,'kg'],['m','Çilek',180,'kg'],['m','Karpuz',12,'kg'],['m','Kavun',20,'kg'],['m','Ananas',100,'kg'],
  // 20.12.2026'da eklenenler (fiyatları sonra girilecek)
  ['s','Domates (Pembe)',null,'kg','y-domates-pembe'],['s','Pırasa',null,'kg','y-pirasa'],['s','Kereviz',null,'kg','y-kereviz'],['s','Karnabahar',null,'kg','y-karnabahar'],
  ['s','Brokoli',null,'kg','y-brokoli'],['s','Kabak (Bal)',null,'kg','y-kabak-bal'],['s','Pancar',null,'kg','y-pancar'],['s','Havuç (Kırık)',null,'kg','y-havuc-kirik'],
  ['s','Soğan (Kırmızı)',null,'kg','y-sogan-kirmizi'],['s','Sarımsak (Soyulmuş)',null,'kg','y-sarimsak-soyulmus'],['s','Turp (Karpuz)',null,'kg','y-turp-karpuz'],
  ['s','Enginar',null,'adet','y-enginar'],['s','Mantar (İstiridye)',null,'paket','y-mantar-istiridye'],
  ['o','Semizotu',null,'demet','y-semizotu'],['o','Kişniş',null,'paket','y-kisnis'],['o','Reyhan',null,'demet','y-reyhan'],['o','Kuzu Kulağı',null,'demet','y-kuzu-kulagi'],
  ['o','Fesleğen',null,'demet','y-feslegen'],['o','Biberiye',null,'paket','y-biberiye'],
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
