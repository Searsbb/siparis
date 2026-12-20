// Ürün listesi: [kategori (s=sebzeler, o=otlar, m=meyveler), ad, fiyat (₺), birim]
// Fiyat güncellemesi yalnızca bu dosyada yapılır; sipariş sayfası ve panel buradan okur.
window.URUNLER = [
  ['s','Domates (Lüx)',20,'kg'],['s','Domates (Kokteyl)',75,'kg'],['s','Domates (Salkım)',40,'kg'],['s','Domates (II)',15,'kg'],
  ['s','Biber (Köy)',25,'kg'],['s','Biber (Sivri)',30,'kg'],['s','Biber (Cappy)',50,'kg'],['s','Biber (Çarliston)',25,'kg'],['s','Biber (Dolma)',30,'kg'],
  ['s','Kabak',25,'kg'],['s','Patlıcan',30,'kg'],['s','Salatalık',30,'kg'],['s','Havuç',20,'kg'],['s','Kırmızı Lahana',25,'kg'],['s','Taze Soğan',40,'kg'],
  ['s','Ispanak',30,'kg'],['s','Soğan (Kuru)',12,'kg'],['s','Patates',16,'kg'],['s','Patates (Kumpir)',18,'kg'],['s','Kültür Mantar (Paket 400 g)',65,'kg'],
  ['s','Fasulye',60,'kg'],['s','Sarımsak',170,'kg'],
  ['o',"Aysberk (Kasa 6'lı)",130,'kasa'],['o',"Kıvırcık (Kasa 6'lı)",130,'kasa'],['o',"Kırmızı Kıvırcık (Kasa 6'lı)",130,'kasa'],
  ['o','Maydanoz (Demet)',9,'adet'],['o','Nane (Demet)',9,'adet'],['o','Dereotu (Demet)',9,'adet'],['o','Roka (Demet)',12,'adet'],['o','Tere (Demet)',9,'adet'],['o','Radika',130,'adet'],
  ['m','Limon',140,'kg'],['m','Limon (File)',140,'kg'],['m','Limon (Sandık)',2300,'kasa'],['m','Muz (Yerli)',75,'kg'],['m','Muz (İthal)',105,'kg'],
  ['m','Kivi',185,'kg'],['m','Portakal',58,'kg'],['m','Portakal (II)',48,'kg'],['m','Çilek',180,'kg'],['m','Karpuz',12,'kg'],['m','Kavun',20,'kg'],['m','Ananas',100,'kg']
];

// Günlük sipariş Excel'inde kullanılan kısa adlar ve yazım şekli.
// 3. değer (varsa): bir kasanın kilosu. 7 kilonun üstündeki siparişler Excel'de kasa sayısı olarak yazılır.
// tür: kg → "3 kg Köy" · adet → "1 Aysberk" (birimsiz: kasa/sandık/adet) · pk → "14 Pk Mantar" · ot → demet kodu ("6D/6M/15R")
// Excel'de farklı bir ad görmek isterseniz yalnızca buradaki kısa adı değiştirmek yeterli.
window.EXCEL_ADLARI = {
  'Domates (Lüx)': ['Domates','kg',15], 'Domates (Kokteyl)': ['Kokteyl','kg'], 'Domates (Salkım)': ['Salkım Domates','kg'], 'Domates (II)': ['Domates II','kg',15],
  'Biber (Köy)': ['Köy','kg'], 'Biber (Sivri)': ['Kıl Biber','kg'], 'Biber (Cappy)': ['Kır Biber','kg'], 'Biber (Çarliston)': ['Çarliston','kg'], 'Biber (Dolma)': ['Dolma','kg'],
  'Kabak': ['Kabak','kg'], 'Patlıcan': ['Patlıcan','kg'], 'Salatalık': ['Hıyar','kg'], 'Havuç': ['Havuç','kg'], 'Kırmızı Lahana': ['K.Lahana','kg'], 'Taze Soğan': ['T.Soğan','kg'],
  'Ispanak': ['Ispanak','kg'], 'Soğan (Kuru)': ['Soğan','kg'], 'Patates': ['Patates','kg'], 'Patates (Kumpir)': ['Kumpir','kg'], 'Kültür Mantar (Paket 400 g)': ['Mantar','pk'],
  'Fasulye': ['Fasulye','kg'], 'Sarımsak': ['Sarımsak','kg'],
  "Aysberk (Kasa 6'lı)": ['Aysberk','adet'], "Kıvırcık (Kasa 6'lı)": ['Kıvırcık','adet'], "Kırmızı Kıvırcık (Kasa 6'lı)": ['Kır Kıvırcık','adet'],
  'Maydanoz (Demet)': ['M','ot'], 'Nane (Demet)': ['N','ot'], 'Dereotu (Demet)': ['D','ot'], 'Roka (Demet)': ['R','ot'], 'Tere (Demet)': ['T','ot'], 'Radika': ['Radika','adet'],
  'Limon': ['Limon','kg'], 'Limon (File)': ['Limon','kg'], 'Limon (Sandık)': ['Limon','adet'], 'Muz (Yerli)': ['Muz','kg'], 'Muz (İthal)': ['İthal Muz','kg'],
  'Kivi': ['Kivi','kg'], 'Portakal': ['Portakal','kg'], 'Portakal (II)': ['Portakal II','kg'], 'Çilek': ['Çilek','kg'], 'Karpuz': ['Karpuz','kg'], 'Kavun': ['Kavun','kg'], 'Ananas': ['Ananas','kg']
};
