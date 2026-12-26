// Günlük sipariş Excel'i: siparişleri dükkânın kendi Excel düzenine yerleştirir.
// Şablon (sablon.xlsx) dükkânın 18.12.2026 Cuma dosyasından alındı: yazı tipi, punto, kenarlık, sütun genişliği ve
// yazdırma ayarları olduğu gibi duruyor; bu dosya yalnızca hücrelerin içine yazı koyar.
(function (kok) {
  const OTLAR = { M: 'Maydanoz', D: 'Dereotu', N: 'Nane', R: 'Roka', Re: 'Reyhan', T: 'Tere', Ku: 'Kuzu Kulak', S: 'Semizotu', F: 'Fesleğen' };
  const OT_SIRA = ['Re', 'F', 'S', 'N', 'Ku', 'T', 'D', 'R', 'M'];
  // Sağ sayfadaki toplam listesinin sırası (dükkânın son bir aylık dosyalarından çıkarıldı).
  const SIRA = ['Domates', 'Pembe Domates', 'Salkım Domates', 'Domates II', 'Kokteyl', 'Aysberk', 'Kıvırcık', 'Kır Kıvırcık', 'Radika',
    'Karpuz Turp', 'Biberiye', 'Kır Soğan', 'Havuç', 'Kır Havuç', 'Pırasa', 'Ispanak', 'Kereviz', 'K.Lahana', 'Pancar', 'K.Bahar', 'Brokoli', 'Kişniş',
    'Enginar', 'T.Soğan', 'Roka#kasa', 'Maydanoz#kasa', 'Dereotu#kasa', 'Nane#kasa', 'Tere#kasa', 'Kuzu Kulak#kasa', 'Reyhan#kasa', 'Semizotu#kasa', 'Fesleğen#kasa', 'Bal Kabak', 'Kumpir', 'Sarımsak', 'Soğan', 'Soy Sarımsak', 'Patates', 'Muz', 'İthal Muz', 'Kivi', 'Limon',
    'Portakal', 'Portakal II', 'Greyfurt', 'Avakado', 'Nar', 'Mandalina', 'Çilek', 'Karpuz', 'Kavun', 'Ananas', 'Siyah Üzüm', 'Kardinal', 'Kara Dut',
    'Ekşi Elma', 'Elma', 'İstiridye Mantar', 'Mantar', 'Hıyar', 'Fasulye', 'Dolma', 'Kabak', 'Kıl Biber', 'Çarliston', 'Patlıcan', 'Köy', 'Kır Biber'];
  const OT_TOPLAM_SIRA = ['Maydanoz', 'Dereotu', 'Nane', 'Roka', 'Reyhan', 'Tere', 'Kuzu Kulak', 'Semizotu', 'Fesleğen'];
  // Sağ sayfada ürün adı: Limon ile Limon File aynı satırda "Limon" olarak toplanır (dükkânın yazımı).
  const OZET_AD = { 'Limon File': 'Limon', 'Kırık Havuç': 'Kır Havuç' };
  const TASMA_SINIR = 3; // sütunun sonuna sığmayan firmanın en fazla bu kadar satırı sonraki sütuna bölünür
  const SAG_MAX = 32; // sağ sayfadaki toplam hücresine sığan yazı uzunluğu (karakter)
  const GUN_AD = { 'Pazartesi': 'PAZARTESİ', 'Çarşamba': 'ÇARŞAMBA', 'Cuma': 'CUMA' };
  const GUN_NO = { 'Pazartesi': 1, 'Çarşamba': 3, 'Cuma': 5 };
  const SUTUN = ['A', 'B', 'C', 'D', 'E'];
  const ILK = 2, SON = 44; // sol sayfada kullanılan satırlar (dükkânın dosyalarında 2–44. satırlar dolduruluyor)

  const sayi = t => { const m = String(t).replace(',', '.').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; };
  const yaziSayi = n => { const r = Math.round(n * 100) / 100; return String(r).replace('.', ','); };
  const trBuyuk = s => String(s).toLocaleUpperCase('tr-TR');

  // Kilo siparişleri kendiliğinden kasaya çevrilmez: kasanın kaç kilo geleceği belli olmadığı için müşterinin kilosu yazılır.
  // 7 kilonun üstündeki siparişler panelde sarı gösterilir; kasaya çevirmek isterseniz panelden siz çevirirsiniz.
  const KASA_ESIK = 7;
  // Otlar: 20 adet (demet) 1 kasadır. 20 ve üstü kasa olarak yazılır; artan adet bakiyenin üstündeki ot satırına yazılır
  // (25 Maydanoz → "1 Maydanoz" kasa satırı + ot satırında "5M").
  // Ot satırının hücreye sığıp sığmadığı yazının gerçek genişliğiyle ölçülür (şablonun yazı tipi Arial 10; harf genişlikleri
  // Arial'ın kendi ölçüleri, 1000 = 1 em). Sütun genişliği şablondaki genişlikten; dükkânın 11.12 listesinde
  // "10K/10D/10R/10M" A sütununa tam sığıyor, ölçü buna göre ayarlandı.
  const ARIAL = { '/': 278, ',': 278, '.': 278, M: 833, N: 722, D: 722, R: 722, T: 611, K: 667, S: 667, F: 611, u: 556, e: 556 };
  const genislik = t => [...String(t)].reduce((a, c) => a + (/\d/.test(c) ? 556 : (ARIAL[c] || 600)), 0) * 10 * 96 / 72 / 1000;
  const SUTUN_GENISLIK = { A: 14.99, B: 14.99, C: 15.13, D: 14.41, E: 13.99 }; // şablondaki sütun genişlikleri
  const sigar = (t, sutun) => genislik(t) <= SUTUN_GENISLIK[sutun || 'A'] * 7.33 + 0.5;
  // Sipariş vermeyenlerin satırı ("PİLİTA 5.125,02") E sütununa sığıyor mu. Büyük harflerin gerçek Arial genişliğiyle ölçülür.
  const DUZ_BUYUK = { ' ': 278, '-': 333, '.': 278, ',': 278, C: 722, D: 722, F: 611, G: 778, H: 722, I: 278, J: 500, L: 556, M: 833, N: 722, O: 778, Q: 778, R: 722, T: 611, U: 722, W: 944, Z: 611 };
  const ekSigar = t => [...String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((a, c) => a + (/\d/.test(c) ? 556 : DUZ_BUYUK[c] || 667), 0) * 10 * 96 / 72 / 1000 <= SUTUN_GENISLIK.E * 7.33 - 4;
  // Firma adının yanındaki parça sayısı: "PİLİTA (12)". Ad kalın 9 punto, parantez ince 7 punto yazılır. Ad uzunsa sığana kadar
  // en az 7 puntoya küçültülür; yine sığmazsa sayı başa alınır ki hücrenin sonunda kesilip kaybolmasın: "(12) ÇOK UZUN AD".
  const ARIAL_KALIN = { ' ': 278, A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 556, K: 722, L: 611, M: 833,
    N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '.': 278, ',': 278, '-': 333, '&': 722, "'": 238, '/': 278, '(': 333, ')': 333 };
  const kalinGenislik = (t, punto) => [...String(t).replace(/ı/g, 'I').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()]
    .reduce((a, c) => a + (/\d/.test(c) ? 556 : (ARIAL_KALIN[c] || 722)), 0) * punto * 96 / 72 / 1000;
  const PARCA_PUNTO = 7;
  function adBicim(ad, parca, sutun) {
    const ek = [...` (${yaziSayi(parca)})`].reduce((a, c) => a + (/\d/.test(c) ? 556 : c === ' ' || c === ',' ? 278 : 333), 0) * PARCA_PUNTO * 96 / 72 / 1000;
    const yer = SUTUN_GENISLIK[sutun] * 7 - 3; // hücrenin iç boşluğu ve kalın kenarlığı düşülür
    for (const punto of [9, 8.5, 8, 7.5, 7]) if (kalinGenislik(ad, punto) + ek <= yer) return { punto, basta: false };
    return { punto: 7, basta: true };
  }
  // Bir satırın kaç parça olduğu, yazısından. Kasa/çuval (birimsiz) kendi sayısı kadar; kg/Pk/Bğ/Adt satırı 1; ot satırında her ot 1.
  // Önizlemede elle yapılan düzeltmeler de bu kuralla sayılır.
  function satirParca(yazi) {
    const t = String(yazi).trim();
    // Ot satırı; elle yazılan biçimleri de tanır: "20N/5M/7D", "Ku/3D/3R", "5Rey/15Roka", "20/M", "20M"
    if (t.includes('/') || /^\d+(?:[.,]\d+)?(M|D|N|Re|R|T|Ku|K|S|F)$/.test(t))
      return t.split('/').filter(p => /[a-zçğıöşü]/i.test(p) && !/^\s*0+(?![\d.,])/.test(p)).length;
    const m = /^(\d+(?:[.,]\d+)?)\s*(\S*)/.exec(t);
    if (!m || !(sayi(m[1]) > 0)) return 0;
    return /^(kg|pk|bğ|adt|adet)\.?$/i.test(m[2]) ? 1 : sayi(m[1]);
  }
  const yuvarla = n => Math.round(n * 100) / 100;
  // Firma adı hücresinden sonraki kalın hücreye (bakiye satırı ya da sonraki firma) kadar olan satırların parça toplamı.
  // Firma iki sütuna bölünmüşse sayım sonraki sütunun başından sürer. oku(ref) -> { yazi, kalin }
  function firmaParca(ref, oku) {
    let s = SUTUN.indexOf(ref[0]), r = +ref.slice(1) + 1, t = 0;
    for (; s < SUTUN.length; s++, r = ILK) for (; r <= SON + 1; r++) {
      const h = oku(SUTUN[s] + r); if (!h) continue;
      if (h.kalin) return yuvarla(t);
      if (!h.ekBakiye) t += satirParca(h.yazi);
    }
    return yuvarla(t);
  }

  const OT_KASA = { M: 20, N: 20, D: 20, R: 20, T: 20, S: 20, Re: 20, Ku: 20, F: 20 };
  const var_ = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // Panelde seçilebilen birimler ve Excel'deki karşılıkları
  // Çuval da kasa gibi birimsiz yazılır: 1 çuval Patates → "1 Patates".
  const BIRIM_TUR = { kasa: 'adet', 'çuval': 'adet', kg: 'kg', adet: 'adt', paket: 'pk', demet: 'bag' };
  const TUR_BIRIM = { adet: 'kasa', kg: 'kg', adt: 'adet', pk: 'paket', bag: 'demet' };
  // Anormal durumlar (panelde ve önizlemede kırmızı): müşterinin yazdığıyla çok çelişen seçim ya da olağandışı büyük miktar.
  const BUYUK = { kg: 150, adet: 200, kasa: 30, 'çuval': 30, paket: 50, demet: 200 };
  function anormalMi(ilkQ, ilkU, q, u, her) {
    if (BUYUK[ilkU] && ilkQ > BUYUK[ilkU]) return 'çok büyük miktar';
    if (BUYUK[u] && q > BUYUK[u]) return 'çok büyük miktar';
    // Kilodan kasaya/çuvala çevrilen satırda kasa sayısı kilodan fazlaysa büyük ihtimalle yanlış yazılmıştır.
    if (ilkU === 'kg' && (u === 'kasa' || u === 'çuval') && q > ilkQ) return `${yaziSayi(ilkQ)} kg için ${yaziSayi(q)} ${u}`;
    if (her && u === 'kasa' && q * her > ilkQ + her - 1) return `= ${yaziSayi(q * her)} adet`;
    if (ilkU === 'kasa' && u === 'kg' && q < ilkQ * 3) return 'kilo az';
    return '';
  }
  // Paneldeki elle seçim: { q, u } (sayı + birim). Eski kayıtlar sayıdır: >0 kasa sayısı, 0 "müşterinin yazdığı gibi".
  function secimOku(ayar, anahtar) {
    if (!var_(ayar, anahtar)) return null;
    const v = ayar[anahtar];
    if (typeof v === 'number') return v > 0 ? { q: v, u: 'kasa' } : { ayni: true };
    if (v && typeof v === 'object' && Number(v.q) > 0 && BIRIM_TUR[v.u]) return { q: Number(v.q), u: v.u };
    return null;
  }

  // Ürün adını bulur. Ad birebir aynı yazılmasa da tanınır: kıvrık kesme işareti (’), görünmez boşluk, büyük/küçük harf
  // farkı; parantez içi değişmiş olsa bile ("Kırmızı Kıvırcık (Kasa 6'lı)" → "Kırmızı Kıvırcık (Kasa 8'li)") parantezden
  // önceki ad tek bir ürüne çıkıyorsa o ürün kabul edilir.
  const adNorm = t => String(t).replace(/&nbsp;|&#160;|\u00a0/g, ' ').replace(/&#8217;|&#8216;|&#039;|&#39;|[’‘`´]/g, "'")
    .replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr-TR');
  const adKok = t => adNorm(t).replace(/\s*\(.*\)\s*$/, '').trim();
  const dizinler = new WeakMap();
  function adBul(ad, adlar) {
    if (!adlar) return null;
    if (adlar[ad]) return adlar[ad];
    let d = dizinler.get(adlar);
    if (!d) {
      d = { tam: new Map(), kok: new Map() };
      Object.keys(adlar).forEach(k => {
        d.tam.set(adNorm(k), adlar[k]);
        const kk = adKok(k), h = adlar[k], v = d.kok.get(kk);
        if (v === undefined) d.kok.set(kk, h);
        else if (v && (v[0] !== h[0] || v[1] !== h[1])) d.kok.set(kk, null); // birden fazla farklı ürün: tahmin yapılmaz
      });
      dizinler.set(adlar, d);
    }
    return d.tam.get(adNorm(ad)) || d.kok.get(adKok(ad)) || null;
  }

  // Bir sipariş satırını Excel'deki yazıma çevirir.
  function cevir(u, adlar) {
    const harita = adBul(u.ad, adlar);
    const q = sayi(u.miktar);
    const birim = String(u.miktar).replace(/^[\s\d.,]+/, '').trim().toLocaleLowerCase('tr-TR');
    if (harita) {
      const [kisa, tur] = harita;
      if (tur === 'ot') return /^(kasa|sandık|sandik)/.test(birim) ? { tur: 'adet', ad: OTLAR[kisa] || kisa, q, ot: true } : { tur: 'ot', kod: kisa, q };
      // Miktarda başka bir birim açıkça yazılmışsa (elle eklenen siparişlerde olabilir) onu kullan.
      // Limon (File): 1 file = 1 kg, Excel'de kilo yazılır ("2 kg Limon")
      if (/^limon\s*\(file\)$/i.test(String(u.ad).trim()) && /^(adt|adet|tane|file)/.test(birim)) return { tur: 'kg', ad: kisa, q };
      if (/^(bğ|bag|bağ|demet)/.test(birim) && tur !== 'adet') return { tur: 'bag', ad: kisa, q };
      if (/^(pk|paket)/.test(birim)) return { tur: 'pk', ad: kisa, q };
      if (/^(kasa|sandık|sandik)/.test(birim)) return { tur: 'adet', ad: kisa, q };
      if (/^(çuval|cuval)/.test(birim)) return { tur: 'adet', ad: kisa, q, cuval: true };
      // Kasayla satılan üründe (Kıvırcık (Kasa 6'lı), Limon (Sandık)) birim adet seçildiyse tek tek sayılır: "3 Adt Kıvırcık".
      if (/^(adt|adet|tane)/.test(birim) && (tur === 'kg' || tur === 'adet' || /kasa|sandık/i.test(u.ad))) return { tur: 'adt', ad: kisa, q };
      // Paketle satılan ürün (mantar) kilo olarak istendiyse kilo yazılır.
      if (/^(kg|kilo)/.test(birim)) return { tur: 'kg', ad: kisa, q, kasasiz: tur === 'pk' };
      return { tur, ad: kisa, q };
    }
    // Listede olmayan, elle yazılmış ürün
    let tur = 'adet';
    if (/^(kg|kilo)/.test(birim)) tur = 'kg';
    else if (/^(pk|paket)/.test(birim)) tur = 'pk';
    else if (/^(bğ|bag|bağ|demet)/.test(birim)) tur = 'bag';
    else if (/^(adt|adet|tane)/.test(birim)) tur = 'adt';
    const cuval = /^(çuval|cuval)/.test(birim);
    // Müşterinin yazdığı ad: aynı ürün farklı yazılsa da (kestane / Kestane) toplamda tek satır olsun.
    const ad = String(u.ad).replace(/\s+/g, ' ').trim();
    return { tur, ad: ad.charAt(0).toLocaleUpperCase('tr-TR') + ad.slice(1), q, cuval };
  }

  // Sol sayfada uzun adlar dükkânın kısaltmasıyla yazılır (hücreye sığsın diye); sağ sayfada tam ad kalır.
  const SOL_KISA = { 'Salkım Domates': 'Slkm Dmts' };
  function satirYazi(x0) {
    const x = SOL_KISA[x0.ad] ? { ...x0, ad: SOL_KISA[x0.ad] } : x0;
    if (x.tur === 'kg') return `${yaziSayi(x.q)} kg ${x.ad}`;
    if (x.tur === 'pk') return `${yaziSayi(x.q)} Pk ${x.ad}`;
    if (x.tur === 'bag') return `${yaziSayi(x.q)} Bğ ${x.ad}`;
    if (x.tur === 'adt') return `${yaziSayi(x.q)} Adt ${x.ad}`;
    return `${yaziSayi(x.q)} ${x.ad}`;
  }

  function otKodu(otlar) {
    const k = Object.entries(otlar).filter(([, q]) => q > 0)
      .sort((a, b) => a[1] - b[1] || OT_SIRA.indexOf(a[0]) - OT_SIRA.indexOf(b[0]));
    if (!k.length) return [];
    // Sayı ile otun kısaltması bitişik yazılır, otlar arasına "/" konur: 20N/5M/7D
    // Kuzu Kulağı "Ku" yazılır; satır hücreye sığmayacak kadar uzunsa "K" yazılır (3K/3T/3D/3R/3M).
    // İkisi de sığmazsa satır ikiye (gerekirse daha fazlasına) bölünür: "1N/3Ku/3D" + "3R/3M" (dükkânın yazımı).
    // Her satır { yazi, kisa }: kisa, "Ku" yerine "K" yazılmış hali; daha dar bir sütuna (D, E) düşerse o kullanılır.
    const parca = k.map(([kod, q]) => yaziSayi(q) + kod), yazi = parca.join('/');
    const K = t => t.replace(/(\d)Ku(?=\/|$)/g, '$1K');
    if (sigar(yazi)) return [{ yazi, kisa: K(yazi) }];
    if (sigar(K(yazi))) return [{ yazi: K(yazi), kisa: K(yazi) }];
    const satirlar = [];
    parca.forEach(p => { const son = satirlar[satirlar.length - 1];
      if (son !== undefined && sigar(son + '/' + p)) satirlar[satirlar.length - 1] = son + '/' + p; else satirlar.push(p); });
    return satirlar.map(t => ({ yazi: t, kisa: K(t) }));
  }

  // Siparişleri firmaya göre birleştirir (aynı gün aynı firmadan gelen siparişler tek blok olur).
  // ayar: panelde elle seçilen kasa sayıları, "FİRMA|Ürün" (otlar için "FİRMA|ot:R") -> kasa sayısı (0 = kilo/adet kalsın).
  // siraKoru: siparişler panelde elle sıralandıysa o sıra korunur (yoksa geliş saatine göre sıralanır).
  function firmalar(siparisler, adlar, ayar, siraKoru) {
    ayar = ayar || {};
    const liste = [];
    (siraKoru ? siparisler.slice() : siparisler.slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)))).forEach(s => {
      const ad = (s.firma || '').trim() || 'FİRMA ADI YOK';
      const anahtar = trBuyuk(ad);
      let f = liste.find(x => x.anahtar === anahtar);
      if (!f) { f = { anahtar, ad: trBuyuk(ad), kalemler: [], otlar: {} }; liste.push(f); }
      s.urunler.forEach(u => {
        const x = cevir(u, adlar);
        if (!x.q) return;
        if (x.tur === 'ot') { f.otlar[x.kod] = (f.otlar[x.kod] || 0) + x.q; return; }
        const v = f.kalemler.find(k => k.ad === x.ad && k.tur === x.tur);
        if (v) { v.q += x.q; if (!x.cuval) v.cuval = false; } else f.kalemler.push({ ...x });
      });
    });
    liste.forEach(f => {
      f.ayarlar = []; // panelde gösterilen kilo/kasa satırları: her ürün, sayı + birim (kg/adet/kasa/paket/demet)
      f.kalemler = f.kalemler.map(k => {
        const ilk = k.cuval ? 'çuval' : (TUR_BIRIM[k.tur] || 'adet');
        // Eski kayıtlarla uyum: kilo ürünlerinde anahtar "FİRMA|Ürün", diğerlerinde "FİRMA|Ürün|tür"
        const anahtar = f.anahtar + '|' + k.ad + (k.tur === 'kg' ? '' : '|' + k.tur);
        const oto = { q: k.q, u: ilk }; // müşterinin yazdığı gibi; kasaya çevirmek dükkânın kararı
        let sec = secimOku(ayar, anahtar);
        if (sec && sec.ayni) sec = { q: k.q, u: ilk };
        const elle = !!sec; sec = sec || oto;
        const karar = k.tur === 'kg' && !k.kasasiz && k.q > KASA_ESIK && !elle; // 7 kg üstü: kasaya çevirmek isterseniz siz çevirin
        const anormal = anormalMi(k.q, ilk, sec.q, sec.u);
        const durum = anormal ? 'anormal' : karar ? 'karar' : elle ? 'elle' : '';
        f.ayarlar.push({ anahtar, ad: k.ad, musteri: yaziSayi(k.q) + ' ' + ilk, ilkQ: k.q, ilkU: ilk, oto, q: sec.q, u: sec.u, elle, karar, anormal, durum });
        const degisti = !(sec.u === ilk && sec.q === k.q);
        return { tur: BIRIM_TUR[sec.u], ad: k.ad, q: sec.q, ot: k.ot, karar, durum, anormal, musteriYazi: degisti ? yaziSayi(k.q) + ' ' + ilk : '' };
      });
      // Otlar: 20 adet 1 kasa; kasadan artan adet bakiyenin üstündeki ot satırına yazılır.
      Object.keys(f.otlar).forEach(kod => {
        const her = OT_KASA[kod] || 20, q = f.otlar[kod];
        if (!(q > 0)) return;
        const anahtar = f.anahtar + '|ot:' + kod, ad = OTLAR[kod] || kod;
        const otoKasa = Math.floor(q / her);
        const oto = otoKasa > 0 ? { q: otoKasa, u: 'kasa' } : { q, u: 'demet' };
        let sec = secimOku(ayar, anahtar);
        if (sec && sec.ayni) sec = { q, u: 'demet' };
        const elle = !!sec; sec = sec || oto;
        const anormal = anormalMi(q, 'demet', sec.q, sec.u, her);
        const durum = anormal ? 'anormal' : elle ? 'elle' : '';
        const satir = { anahtar, ad, musteri: yaziSayi(q) + ' demet', ilkQ: q, ilkU: 'demet', oto, q: sec.q, u: sec.u, elle, karar: false, ot: true, her, anormal, durum, kod };
        f.ayarlar.push(satir);
        if (sec.u === 'adet' || sec.u === 'demet') { f.otlar[kod] = sec.q; if (durum) (f.otDurum = f.otDurum || {})[kod] = durum; return; } // ot satırında adet olarak kalır
        f.otlar[kod] = 0;
        if (sec.u === 'kasa') { satir.artan = Math.max(0, q - sec.q * her); f.otlar[kod] = satir.artan; }
        const tur = BIRIM_TUR[sec.u];
        const v = f.kalemler.find(k => k.ot && k.ad === ad && k.tur === tur);
        if (v) { v.q += sec.q; v.musteriYazi = yaziSayi(q) + ' adet'; if (durum) v.durum = durum; }
        else f.kalemler.push({ tur, ad, q: sec.q, ot: true, durum, anormal, musteriYazi: yaziSayi(q) + ' adet' });
      });
      // Dükkânın düzeni: önce birimsiz (kasa/adet) olanlar küçükten büyüğe, sonra kg/Pk olanlar küçükten büyüğe.
      const birimsiz = f.kalemler.filter(k => k.tur === 'adet').sort((a, b) => a.q - b.q);
      const digeri = f.kalemler.filter(k => k.tur !== 'adet').sort((a, b) => a.q - b.q);
      f.satirlar = birimsiz.concat(digeri).map(k => ({ yazi: satirYazi(k),
        not: k.anormal ? `kontrol edin: ${k.anormal}` : k.musteriYazi ? `müşteri ${k.musteriYazi} yazdı` : k.karar ? 'kasaya çevirmek isterseniz panelden çevirin' : '',
        karar: !!k.karar, durum: k.durum || '' }));
      const kodlar = otKodu(f.otlar);
      // Ot satırı: içindeki otlardan biri anormalse kırmızı, elle değiştirildiyse yeşil
      const od = Object.values(f.otDurum || {});
      kodlar.forEach(kod => f.satirlar.push({ yazi: kod.yazi, kisa: kod.kisa, not: '', durum: od.includes('anormal') ? 'anormal' : od.includes('elle') ? 'elle' : '' }));
    });
    return liste;
  }

  // Sağ sayfadaki ürün toplamları
  function toplamlar(siparisler, adlar, ayar) {
    const t = {};
    const ekle = (ad, tur, q) => { const k = OZET_AD[ad] || ad; (t[k] = t[k] || { U: [], K: [], A: [], P: [], B: [], O: [] })[tur].push(q); };
    // Aynı firmanın aynı gün verdiği siparişler toplanmış haliyle sayılır (dükkânın listesinde her firma bir kez geçer).
    firmalar(siparisler, adlar, ayar).forEach(f => {
      f.kalemler.forEach(x => ekle(x.ot ? x.ad + '#kasa' : x.ad, { adet: 'U', kg: 'K', adt: 'A', pk: 'P', bag: 'B' }[x.tur], x.q));
      Object.entries(f.otlar).forEach(([kod, q]) => { if (q > 0) ekle(OTLAR[kod] || kod, 'O', q); });
    });
    const sira = ad => { const i = SIRA.indexOf(ad); if (i > -1) return i; const j = OT_TOPLAM_SIRA.indexOf(ad); return j > -1 ? 1000 + j : 900; };
    return Object.keys(t).sort((a, b) => sira(a) - sira(b) || a.localeCompare(b, 'tr')).map(ad => {
      const g = t[ad]; const art = a => a.slice().sort((x, y) => x - y);
      let deger;
      if (g.O.length) deger = g.O.length === 1 ? g.O[0] : art(g.O).map(yaziSayi).join('+');
      else {
        const U = g.U.reduce((a, b) => a + b, 0);
        // Aynı üründe kilo ile adet/demet karışıksa birimler açık yazılır: "1 + ( 2 kg+10 Adet )"; sığmazsa Adet → Adt.
        const karisik = g.K.length && (g.A.length || g.B.length);
        const icYap = adetAd => {
          const ic = [];
          if (g.K.length) ic.push(...art(g.K).map(q => yaziSayi(q) + (karisik ? ' kg' : '')));
          if (g.A.length) ic.push(...art(g.A).map(q => yaziSayi(q) + ' ' + adetAd));
          if (g.B.length) ic.push(...art(g.B).map(q => yaziSayi(q) + ' Bğ'));
          return ic;
        };
        let ic = icYap(karisik ? 'Adet' : 'Adt');
        if (karisik && `${U ? yaziSayi(U) + ' + ' : ''}( ${ic.join('+')} )`.length > SAG_MAX) ic = icYap('Adt');
        const pk = art(g.P).map(q => yaziSayi(q) + ' Pk');
        if (pk.length && !U && !ic.length) deger = pk.length === 1 ? yaziSayi(g.P[0]) + ' Pk' : pk.join('+');
        else if (U && !ic.length && !pk.length) deger = U;
        else if (!U && !pk.length && g.B.length && !g.K.length && !g.A.length) deger = art(g.B).map(q => yaziSayi(q) + ' Bğ').join('+');
        else if (!U && ic.length === 1 && !pk.length && g.K.length === 1) deger = ic[0] + ' kg';
        else if (!U && ic.length === 1 && !pk.length && g.A.length === 1) deger = ic[0].replace(' Adt', ' Adet');
        else {
          const parca = ic.concat(pk);
          deger = U ? `${yaziSayi(U)} + ( ${parca.join('+')} )` : `( ${parca.join('+')} )`;
        }
      }
      return { ad: ad.replace('#kasa', ''), deger };
    });
  }

  function tarihBaslik(tarih, gun) {
    const g = String(tarih.getDate()).padStart(2, '0'), a = String(tarih.getMonth() + 1).padStart(2, '0'), y = tarih.getFullYear();
    const ad = GUN_AD[gun] || trBuyuk(gun);
    return { sol: `${g}  / ${a} / ${y}  ${ad}`, sag: `${g}  / ${a} / ${y} ${ad}`, dosya: `${g}.${a}.${y}_${ad}` };
  }

  // O günün en yakın tarihi: bugün o günse bugün, değilse ilk gelen o gün.
  function teslimTarihi(gun, bugun) {
    const d = new Date(bugun || Date.now()); d.setHours(12, 0, 0, 0);
    const hedef = GUN_NO[gun]; if (hedef == null) return d;
    while (d.getDay() !== hedef) d.setDate(d.getDate() + 1);
    return d;
  }

  // Sayfa modeli: sol sayfa hücreleri ve sağ sayfa satırları. Önizleme bu modeli gösterir ve düzenler.
  function model(siparisler, gun, tarih, adlar, ayar, siraKoru) {
    const fl = firmalar(siparisler, adlar, ayar, siraKoru);
    // tasima: sütunun sonuna sığmayan firma bölünmeden bir sonraki sütunun başına alınır (dükkânın düzeni).
    // Bu yüzden sayfa yetmezse (firma taşarsa) firmalar eskisi gibi sütundan sütuna bölünerek yerleştirilir.
    const yerlestir = tasima => {
      const sol = {}; // "A5" -> {yazi, kalin}
      let s = 0, r = ILK; const tasan = [];
      const koy = (yazi, kalin, not, karar, durum, bakiyeSatiri) => {
        if (r > SON + (bakiyeSatiri ? 1 : 0)) { s++; r = ILK; }
        if (s >= SUTUN.length) { tasan.push(yazi); return; }
        const h = { yazi, kalin }; if (not) h.not = not; if (karar) h.karar = true; if (durum) h.durum = durum;
        sol[SUTUN[s] + r] = h; r++;
      };
      fl.forEach((f, i) => {
        if (i > 0 && r !== ILK) { r++; if (r > SON) { s++; r = ILK; } }
        if (r > SON - 1) { s++; r = ILK; } // firma adı sütunun en altında tek başına kalmasın
        const boy = f.satirlar.length + 2; // firma adı + satırlar + bakiye satırı
        // Sütunun sonuna sığmıyorsa: en fazla 3 satır taşıyorsa bölünür (taşan satırlar sonraki sütunun başına), daha fazla
        // taşıyorsa firma bölünmeden sonraki sütunun başına alınır.
        const tasacak = boy - (SON + 2 - r);
        if (tasima && r !== ILK && tasacak > TASMA_SINIR && boy <= SON + 2 - ILK) { s++; r = ILK; }
        koy(f.ad, true);
        const adRef = s < SUTUN.length ? SUTUN[s] + (r - 1) : null;
        if (adRef) sol[adRef].parca = yuvarla(f.kalemler.reduce((a, k) => a + (k.tur === 'adet' ? k.q : 1), 0) + Object.values(f.otlar).filter(q => q > 0).length);
        f.satirlar.forEach(y => {
          // Ot satırı dar bir sütuna (D, E) düştüyse ve sığmıyorsa "Ku" yerine "K" yazılır
          const sut = SUTUN[r > SON ? s + 1 : s];
          koy(y.kisa && sut && !sigar(y.yazi, sut) ? y.kisa : y.yazi, false, y.not, y.karar, y.durum);
        });
        koy('', true, '', false, '', true); // bakiye satırı: dükkânın düzeninde firmanın altına kalın yazılan tutar için boş bırakılır
        if (r > ILK && s < SUTUN.length) sol[SUTUN[s] + (r - 1)].bakiye = f.ad; // panel bakiye kutusunu bu hücreye bağlar
      });
      return { sol, tasan };
    };
    let yer = yerlestir(true);
    if (yer.tasan.length) yer = yerlestir(false);
    const { sol, tasan } = yer;
    const sag = toplamlar(siparisler, adlar, ayar, siraKoru).slice(0, SON - ILK + 1);
    // Toplam parça: her kasa/çuval kendi sayısı kadar, kilo/adet/paket/demet ile istenen her satır 1, ot satırındaki her ot 1.
    const parca = fl.reduce((t, f) => t + f.kalemler.reduce((a, k) => a + (k.tur === 'adet' ? k.q : 1), 0)
      + Object.values(f.otlar).filter(q => q > 0).length, 0);
    if (parca > 0) {
      const satir = Math.min(SON + 1, Math.max(SON, ILK + sag.length + 1)); // listenin altında bir satır boşluk, en geç 45. satır
      while (sag.length < satir - ILK) sag.push({ ad: '', deger: '' });
      sag.push({ ad: '', deger: Math.round(parca * 100) / 100, toplam: true });
    }
    return { baslik: tarihBaslik(tarih, gun), sol, sag, parca, firmaSayisi: fl.length, tasan, ayarlar: fl.map(f => ({ firma: f.ad, liste: f.ayarlar })) };
  }

  // O gün sipariş vermeyen müşterilerin bakiyeleri ("ASP 5.125,02"): dükkânın düzenindeki gibi E sütununun en altına,
  // alt alta yazılır. E'nin altı doluysa altı boş olan başka bir sütun (sağdan sola) kullanılır. Hiçbir sütuna tek başına
  // sığmıyorsa boş yerlere sağdan sola bölünerek yazılır; kalan olursa taşanlara eklenir.
  function ekBakiye(m, liste) {
    const l = (liste || []).map(x => ({ ad: String(x.ad || '').trim(), bakiye: String(x.bakiye || '').trim() })).filter(x => x.ad && x.bakiye);
    if (!l.length) return m;
    const n = l.length;
    for (let si = SUTUN.length - 1; si >= 0; si--) {
      const c = SUTUN[si];
      let enAlt = 0; for (let r = ILK; r <= SON + 1; r++) if (m.sol[c + r]) enAlt = r;
      const ilkBos = enAlt ? enAlt + 2 : ILK; // dolu sütunda araya bir boş satır
      if (SON - ilkBos + 1 >= n) {
        l.forEach((x, i) => { m.sol[c + (SON - n + 1 + i)] = { yazi: `${x.ad} ${x.bakiye}`, kalin: false, ekBakiye: true }; });
        return m;
      }
    }
    let kalan = l;
    for (let si = SUTUN.length - 1; si >= 0 && kalan.length; si--) {
      const c = SUTUN[si];
      let enAlt = 0; for (let r = ILK; r <= SON + 1; r++) if (m.sol[c + r]) enAlt = r;
      const k = Math.min(kalan.length, Math.max(0, SON - (enAlt ? enAlt + 2 : ILK) + 1));
      kalan.slice(0, k).forEach((x, i) => { m.sol[c + (SON - k + 1 + i)] = { yazi: `${x.ad} ${x.bakiye}`, kalin: false, ekBakiye: true }; });
      kalan = kalan.slice(k);
    }
    kalan.forEach(x => m.tasan.push(`${x.ad} ${x.bakiye}`));
    return m;
  }

  const xmlKac = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Şablondaki boş hücreye yazı koyar; hücrenin biçimi (kenarlık, punto) aynen kalır, yalnızca kalınlık seçilir.
  function hucre(xml, ref, deger, stil) {
    const re = new RegExp('<c r="' + ref + '" s="(\\d+)"(?: t="\\w+")?(?:/>|>.*?</c>)');
    const m = xml.match(re);
    if (!m) throw new Error('Şablonda hücre yok: ' + ref);
    const s = stil != null ? stil : m[1];
    let yeni;
    if (deger === '' || deger == null) yeni = `<c r="${ref}" s="${s}"/>`;
    else if (typeof deger === 'number') yeni = `<c r="${ref}" s="${s}"><v>${deger}</v></c>`;
    else yeni = `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xmlKac(deger)}</t></is></c>`;
    return xml.replace(re, yeni);
  }

  // Firma adı + parça sayısı: tek hücrede iki farklı yazı biçimi (ad kalın, parantez ince ve küçük)
  function adHucre(xml, ref, v) {
    const b = adBicim(v.yazi, v.parca, ref[0]), sy = yaziSayi(v.parca);
    const rp = (kalin, punto) => `<rPr>${kalin ? '<b/>' : ''}<sz val="${punto}"/><rFont val="Arial"/><family val="2"/><charset val="162"/></rPr>`;
    const r = (t, kalin, punto) => `<r>${rp(kalin, punto)}<t xml:space="preserve">${xmlKac(t)}</t></r>`;
    const ic = b.basta ? r(`(${sy}) `, false, PARCA_PUNTO) + r(v.yazi, true, b.punto) : r(v.yazi, true, b.punto) + r(` (${sy})`, false, PARCA_PUNTO);
    return hucre(xml, ref, '', STIL.kalin).replace(`<c r="${ref}" s="${STIL.kalin}"/>`, () => `<c r="${ref}" s="${STIL.kalin}" t="inlineStr"><is>${ic}</is></c>`);
  }

  const STIL = { kalin: '5', duz: '6' };

  async function yaz(m, sablon, JSZip, cikti) {
    const zip = await JSZip.loadAsync(sablon);
    const yol = 'xl/worksheets/sheet1.xml';
    let xml = await zip.file(yol).async('string');
    xml = hucre(xml, 'A1', m.baslik.sol);
    xml = hucre(xml, 'G1', m.baslik.sag);
    for (const [ref, v] of Object.entries(m.sol)) xml = v.kalin && v.yazi && v.parca > 0 ? adHucre(xml, ref, v) : hucre(xml, ref, v.yazi, v.kalin ? STIL.kalin : STIL.duz);
    m.sag.forEach((x, i) => {
      const r = ILK + i;
      xml = hucre(xml, 'H' + r, x.ad);
      const d = typeof x.deger === 'number' || /^\d+$/.test(String(x.deger)) ? Number(x.deger) : x.deger;
      xml = hucre(xml, 'I' + r, d);
    });
    zip.file(yol, xml);
    return zip.generateAsync({ type: cikti || 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }

  const api = { model, yaz, teslimTarihi, firmalar, toplamlar, cevir, adBul, ekBakiye, adBicim, satirParca, firmaParca, ekSigar, ILK, SON, SUTUN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.ExcelSablon = api;
})(typeof window !== 'undefined' ? window : globalThis);
