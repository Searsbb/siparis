// Elle yazılan ürün adını listedeki ürünlerle karşılaştırır. Sipariş sayfası ("Ürünü kendim yazayım") ve panel ("listede yok") kullanır.
(() => {
// Ürünün adı dışında tanınan adlar: halk arasındaki adlar. Excel'deki kısa ad (Hıyar, Kır Biber…) ayrıca eklenir.
const EK = window.ARAMA_EK = { 'Biber (Cappy)': 'kapya kırmızı biber', "Aysberk (Kasa 6-9'lu)": 'iceberg marul', "Kıvırcık (Kasa 6'lı)": 'marul',
  "Kırmızı Kıvırcık (Kasa 8'li)": 'marul', 'Domates (Kokteyl)': 'çeri cherry', 'Salatalık': 'hıyar', 'Biber (Sivri)': 'acı biber' };
const duz = s => String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
// Tek başına ürünü anlatmayan sözler: "kırmızı elma" yazana Kırmızı Lahana önerilmez.
const SIFAT = new Set('kirmizi siyah yesil beyaz sari mor pembe taze kuru buyuk kucuk ince kalin yerli ithal organik soyulmus kirik paket file sandik eksi aci tatli bal ii'.split(' '));
const BIRIM = new Set('kg kilo gr gram g adet tane kasa paket demet bag cuval koli ve icin lu li'.split(' '));
const sozler = s => duz(s).split(' ').filter(k => k.length > 1 && !/^\d/.test(k));
const bitisik = s => sozler(s).filter(k => !BIRIM.has(k)).join(''); // "dere otu" ile "Dereotu" aynıdır
// İki söz arasındaki harf farkı (yan yana yer değiştirme bir fark sayılır).
function uzak(a, b) {
  const m = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
function puan(yazilan, urun) {
  if (yazilan === urun) return 4;
  if (urun.startsWith(yazilan)) return 2.5;
  if (urun.length > 3 && yazilan.startsWith(urun) && yazilan.length - urun.length < 5) return 3; // domatesler, biberi
  const n = Math.min(yazilan.length, urun.length);
  return n > 3 && yazilan[0] === urun[0] && uzak(yazilan, urun) <= (n > 8 ? 2 : 1) ? 2 : 0; // yazım yanlışı
}
// Dönen her satır: { u: ürün, tam: adı birebir aynı, hepsi: yazılan her söz bu üründe geçiyor }. En yakın olan başta, en çok 6.
window.BENZER = (yazi, liste) => {
  const bas = duz(yazi);
  if (/^[a-z]$/.test(bas)) return liste.filter(u => duz(u.n)[0] === bas).slice(0, 6).map(u => ({ u, tam: false, hepsi: false })); // ilk harfte o harfle başlayanlar
  let q = sozler(yazi); const oz = q.filter(k => !BIRIM.has(k)); if (oz.length) q = oz; if (!q.length) return [];
  return liste.map((u, i) => {
    const h = [...new Set(sozler(`${u.n} ${((window.EXCEL_ADLARI || {})[u.n] || [])[0] || ''} ${EK[u.n] || ''}`))].filter(k => !BIRIM.has(k));
    const p = q.map(k => Math.max(0, ...h.map(x => puan(k, x)))), hepsi = p.every(Boolean), asil = q.some((k, j) => p[j] > 2.5 && !SIFAT.has(k)), ayni = bitisik(u.n) === q.join('');
    return { u, i, tam: ayni, hepsi: hepsi || ayni, p: p.reduce((a, b) => a + b, 0) + (ayni ? 9 : 0) + (duz(u.n).startsWith(bas) ? 1 : 0), var_: hepsi || asil || ayni };
  }).filter(x => x.var_).sort((a, b) => b.hepsi - a.hepsi || b.p - a.p || a.i - b.i).slice(0, 6).map(({ u, tam, hepsi }) => ({ u, tam, hepsi }));
};
})();
