// Günlük sipariş Excel'i: siparişleri dükkânın kendi Excel düzenine yerleştirir.
// Şablon (sablon.xlsx) dükkânın 18.12.2026 Cuma dosyasından alındı: yazı tipi, punto, kenarlık, sütun genişliği ve
// yazdırma ayarları olduğu gibi duruyor; bu dosya yalnızca hücrelerin içine yazı koyar.
(function (kok) {
  const OTLAR = { M: 'Maydanoz', D: 'Dereotu', N: 'Nane', R: 'Roka', Re: 'Reyhan', T: 'Tere', Ku: 'Kuzu Kulak' };
  const OT_SIRA = ['Re', 'N', 'Ku', 'T', 'D', 'R', 'M'];
  // Sağ sayfadaki toplam listesinin sırası (dükkânın son bir aylık dosyalarından çıkarıldı).
  const SIRA = ['Domates', 'Pembe Domates', 'Salkım Domates', 'Domates II', 'Kokteyl', 'Aysberk', 'Kıvırcık', 'Kır Kıvırcık', 'Semizotu', 'Radika',
    'Karpuz Turp', 'Biberiye', 'Kır Soğan', 'Havuç', 'Kırık Havuç', 'Pırasa', 'Ispanak', 'Kereviz', 'K.Lahana', 'Pancar', 'Fesleğen', 'K.Bahar', 'Brokoli', 'Kişniş',
    'Enginar', 'T.Soğan', 'Bal Kabak', 'Kumpir', 'Sarımsak', 'Soğan', 'Kır Havuç', 'Soy Sarımsak', 'Patates', 'Muz', 'İthal Muz', 'Kivi', 'Limon File',
    'Portakal', 'Portakal II', 'Greyfurt', 'Avakado', 'Nar', 'Mandalina', 'Çilek', 'Karpuz', 'Kavun', 'Ananas', 'Siyah Üzüm', 'Kardinal', 'Kara Dut',
    'Ekşi Elma', 'Elma', 'İstiridye Mantar', 'Mantar', 'Hıyar', 'Fasulye', 'Dolma', 'Kabak', 'Kıl Biber', 'Çarliston', 'Patlıcan', 'Köy', 'Kır Biber'];
  const OT_TOPLAM_SIRA = ['Maydanoz', 'Dereotu', 'Nane', 'Roka', 'Reyhan', 'Tere', 'Kuzu Kulak'];
  const OZET_AD = { 'Limon': 'Limon File' };
  const GUN_AD = { 'Pazartesi': 'PAZARTESİ', 'Çarşamba': 'ÇARŞAMBA', 'Cuma': 'CUMA' };
  const GUN_NO = { 'Pazartesi': 1, 'Çarşamba': 3, 'Cuma': 5 };
  const SUTUN = ['A', 'B', 'C', 'D', 'E'];
  const ILK = 2, SON = 44; // sol sayfada kullanılan satırlar (dükkânın dosyalarında 2–44. satırlar dolduruluyor)

  const sayi = t => { const m = String(t).replace(',', '.').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : 0; };
  const yaziSayi = n => { const r = Math.round(n * 100) / 100; return String(r).replace('.', ','); };
  const trBuyuk = s => String(s).toLocaleUpperCase('tr-TR');

  // Kasa ile gelen ürünler: 7 kilonun üstündeki siparişler kasaya çevrilir (1 kasa = 12,5 kg: 10→1, 15→1, 25→2, 30→2, 40→3 kasa).
  const KASA_ESIK = 7, KASA_KG = 12.5;
  function kasaya(x, kasaKg) {
    if (!kasaKg || x.q <= KASA_ESIK) return x;
    return { tur: 'adet', ad: x.ad, q: Math.max(1, Math.round(x.q / kasaKg)), kg: x.q };
  }

  // Bir sipariş satırını Excel'deki yazıma çevirir.
  function cevir(u, adlar) {
    const harita = adlar[u.ad];
    const q = sayi(u.miktar);
    const birim = String(u.miktar).replace(/^[\s\d.,]+/, '').trim().toLocaleLowerCase('tr-TR');
    if (harita) {
      const [kisa, tur] = harita;
      if (tur === 'ot') return { tur: 'ot', kod: kisa, q };
      // Miktarda başka bir birim açıkça yazılmışsa (elle eklenen siparişlerde olabilir) onu kullan.
      if (/^(bğ|bag|bağ|demet)/.test(birim) && tur !== 'adet') return { tur: 'bag', ad: kisa, q };
      if (/^(pk|paket)/.test(birim)) return { tur: 'pk', ad: kisa, q };
      if (/^(kasa|sandık|sandik)/.test(birim)) return { tur: 'adet', ad: kisa, q };
      if (/^(adt|adet|tane)/.test(birim) && tur === 'kg') return { tur: 'adt', ad: kisa, q };
      if (/^(kg|kilo)/.test(birim) && tur !== 'pk') return { tur: 'kg', ad: kisa, q, kasaKg: harita[2] == null ? KASA_KG : harita[2] };
      return tur === 'kg' ? { tur, ad: kisa, q, kasaKg: harita[2] == null ? KASA_KG : harita[2] } : { tur, ad: kisa, q };
    }
    // Listede olmayan, elle yazılmış ürün
    let tur = 'adet';
    if (/^(kg|kilo)/.test(birim)) tur = 'kg';
    else if (/^(pk|paket)/.test(birim)) tur = 'pk';
    else if (/^(bğ|bag|bağ|demet)/.test(birim)) tur = 'bag';
    else if (/^(adt|adet|tane)/.test(birim)) tur = 'adt';
    return { tur, ad: u.ad, q };
  }

  function satirYazi(x) {
    if (x.tur === 'kg') return `${yaziSayi(x.q)} kg ${x.ad}`;
    if (x.tur === 'pk') return `${yaziSayi(x.q)} Pk ${x.ad}`;
    if (x.tur === 'bag') return `${yaziSayi(x.q)} Bğ ${x.ad}`;
    if (x.tur === 'adt') return `${yaziSayi(x.q)} Adt ${x.ad}`;
    return `${yaziSayi(x.q)} ${x.ad}`;
  }

  function otKodu(otlar) {
    const k = Object.entries(otlar).filter(([, q]) => q > 0)
      .sort((a, b) => a[1] - b[1] || OT_SIRA.indexOf(a[0]) - OT_SIRA.indexOf(b[0]));
    if (!k.length) return '';
    if (k.length === 1) return `${yaziSayi(k[0][1])}/${k[0][0]}`;
    return k.map(([kod, q]) => yaziSayi(q) + kod).join('/');
  }

  // Siparişleri firmaya göre birleştirir (aynı gün aynı firmadan gelen siparişler tek blok olur).
  function firmalar(siparisler, adlar) {
    const liste = [];
    siparisler.slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih))).forEach(s => {
      const ad = (s.firma || '').trim() || 'FİRMA ADI YOK';
      const anahtar = trBuyuk(ad);
      let f = liste.find(x => x.anahtar === anahtar);
      if (!f) { f = { anahtar, ad: trBuyuk(ad), kalemler: [], otlar: {} }; liste.push(f); }
      s.urunler.forEach(u => {
        const x = cevir(u, adlar);
        if (!x.q) return;
        if (x.tur === 'ot') { f.otlar[x.kod] = (f.otlar[x.kod] || 0) + x.q; return; }
        const v = f.kalemler.find(k => k.ad === x.ad && k.tur === x.tur);
        if (v) v.q += x.q; else f.kalemler.push({ ...x });
      });
    });
    liste.forEach(f => {
      f.kalemler = f.kalemler.map(k => k.tur === 'kg' && k.kasaKg ? kasaya(k, k.kasaKg) : k);
      // Dükkânın düzeni: önce birimsiz (kasa/adet) olanlar küçükten büyüğe, sonra kg/Pk olanlar küçükten büyüğe.
      const birimsiz = f.kalemler.filter(k => k.tur === 'adet').sort((a, b) => a.q - b.q);
      const digeri = f.kalemler.filter(k => k.tur !== 'adet').sort((a, b) => a.q - b.q);
      f.satirlar = birimsiz.concat(digeri).map(k => ({ yazi: satirYazi(k), not: k.kg ? `müşteri ${yaziSayi(k.kg)} kg yazdı` : '' }));
      const kod = otKodu(f.otlar);
      if (kod) f.satirlar.push({ yazi: kod, not: '' });
    });
    return liste;
  }

  // Sağ sayfadaki ürün toplamları
  function toplamlar(siparisler, adlar) {
    const t = {};
    const ekle = (ad, tur, q) => { const k = OZET_AD[ad] || ad; (t[k] = t[k] || { U: [], K: [], A: [], P: [], B: [], O: [] })[tur].push(q); };
    // Aynı firmanın aynı gün verdiği siparişler toplanmış haliyle sayılır (dükkânın listesinde her firma bir kez geçer).
    firmalar(siparisler, adlar).forEach(f => {
      f.kalemler.forEach(x => ekle(x.ad, { adet: 'U', kg: 'K', adt: 'A', pk: 'P', bag: 'B' }[x.tur], x.q));
      Object.entries(f.otlar).forEach(([kod, q]) => { if (q > 0) ekle(OTLAR[kod] || kod, 'O', q); });
    });
    const sira = ad => { const i = SIRA.indexOf(ad); if (i > -1) return i; const j = OT_TOPLAM_SIRA.indexOf(ad); return j > -1 ? 1000 + j : 900; };
    return Object.keys(t).sort((a, b) => sira(a) - sira(b) || a.localeCompare(b, 'tr')).map(ad => {
      const g = t[ad]; const art = a => a.slice().sort((x, y) => x - y);
      let deger;
      if (g.O.length) deger = g.O.length === 1 ? g.O[0] : art(g.O).map(yaziSayi).join('+');
      else {
        const U = g.U.reduce((a, b) => a + b, 0);
        const ic = [];
        if (g.K.length) ic.push(...art(g.K).map(yaziSayi));
        if (g.A.length) ic.push(...art(g.A).map(q => yaziSayi(q) + ' Adt'));
        if (g.B.length) ic.push(...art(g.B).map(q => yaziSayi(q) + ' Bğ'));
        const pk = art(g.P).map(q => yaziSayi(q) + 'Pk');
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
      return { ad, deger };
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
  function model(siparisler, gun, tarih, adlar) {
    const fl = firmalar(siparisler, adlar);
    const sol = {}; // "A5" -> {yazi, kalin}
    let s = 0, r = ILK, tasan = [];
    const koy = (yazi, kalin, not) => {
      if (r > SON) { s++; r = ILK; }
      if (s >= SUTUN.length) { tasan.push(yazi); return; }
      sol[SUTUN[s] + r] = not ? { yazi, kalin, not } : { yazi, kalin }; r++;
    };
    fl.forEach((f, i) => {
      if (i > 0 && r !== ILK) { r++; if (r > SON) { s++; r = ILK; } }
      if (r > SON - 1) { s++; r = ILK; } // firma adı sütunun en altında tek başına kalmasın
      koy(f.ad, true);
      f.satirlar.forEach(y => koy(y.yazi, false, y.not));
      koy('', true); // bakiye satırı: dükkânın düzeninde firmanın altına kalın yazılan tutar için boş bırakılır
      if (r > ILK && s < SUTUN.length) sol[SUTUN[s] + (r - 1)].bakiye = f.ad; // panel bakiye kutusunu bu hücreye bağlar
    });
    const sag = toplamlar(siparisler, adlar).slice(0, SON - ILK + 1);
    return { baslik: tarihBaslik(tarih, gun), sol, sag, firmaSayisi: fl.length, tasan };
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

  const STIL = { kalin: '5', duz: '6' };

  async function yaz(m, sablon, JSZip, cikti) {
    const zip = await JSZip.loadAsync(sablon);
    const yol = 'xl/worksheets/sheet1.xml';
    let xml = await zip.file(yol).async('string');
    xml = hucre(xml, 'A1', m.baslik.sol);
    xml = hucre(xml, 'G1', m.baslik.sag);
    for (const [ref, v] of Object.entries(m.sol)) xml = hucre(xml, ref, v.yazi, v.kalin ? STIL.kalin : STIL.duz);
    m.sag.forEach((x, i) => {
      const r = ILK + i;
      xml = hucre(xml, 'H' + r, x.ad);
      const d = typeof x.deger === 'number' || /^\d+$/.test(String(x.deger)) ? Number(x.deger) : x.deger;
      xml = hucre(xml, 'I' + r, d);
    });
    zip.file(yol, xml);
    return zip.generateAsync({ type: cikti || 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }

  const api = { model, yaz, teslimTarihi, firmalar, toplamlar, cevir, ILK, SON, SUTUN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.ExcelSablon = api;
})(typeof window !== 'undefined' ? window : globalThis);
