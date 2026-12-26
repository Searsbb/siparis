// Panel: "İlk kez sipariş verenler", "Tanınan müşteriler" ve "Güvenlik" sayfaları (şüpheli siparişler, gece yedeği), ana sayfadaki uyarı bandı.
// Bekleyen siparişler listeye ve Excel'e girmez; kabul edilince normal siparişe döner. Engellenen kişiye engellendiği söylenmez.
(() => {
const P = window.PANEL, { esc, gonder, girildi, bekle, iki } = P, $ = id => document.getElementById(id);
const SEBEP = { bot: 'Bot kontrolünü geçmedi', firma: 'Aynı firmadan bir saatte çok sipariş', yogun: 'Kısa sürede çok fazla sipariş geldi', telefon: 'Aynı telefondan bir saatte çok sipariş', engelli: 'Engellediğiniz kişiden',
  ilk: 'İlk kez sipariş veriyor', yeniTel: 'Tanıdığınız firma adı, yeni bir telefondan' };
const ilkMi = s => s.sebep === 'ilk' || s.sebep === 'yeniTel', ilkler = () => G ? G.supheli.filter(ilkMi) : [], supheliler = () => G ? G.supheli.filter(s => !ilkMi(s)) : [], uyari = () => supheliler().filter(s => s.sebep !== 'engelli');
let G = null, cizilen = '';
const saat = t => t ? new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const yedekEski = () => !G.yedek || !G.yedek.ok || Date.now() - Date.parse(G.yedek.tarih) > 50 * 3600e3;
function al(v) {
  if (!v || !v.ok || !Array.isArray(v.supheli)) return false;
  G = v; P.sakla('guvenlik', v); if (!Array.isArray(v.engelli)) v.engelli = []; if (!Array.isArray(v.tanidik)) v.tanidik = [];
  [['guvAc', 'guvSay', uyari().length], ['ilkAc', 'ilkSay', ilkler().length]].forEach(([a, b, n]) => { $(b).hidden = !n; $(b).textContent = n || ''; });
  bant(); excelUyari(); document.dispatchEvent(new CustomEvent('ilk-siparis', { detail: ilkler().map(s => s.no) })); return true;
}
const yukle = async () => { if (!girildi()) return false; try { return al(await gonder({ islem: 'panelGuvenlik' })); } catch (e) { return false; } };
function bant() {
  const n = uyari().length, i = ilkler(), t = P.talepler().length, y = [];
  if (i.length) y.push(['ilk', `👋 ${i.length} kişi ilk kez sipariş verdi, onayınızı bekliyor`, `${esc(i.slice(0, 3).map(s => s.firma || 'Adsız').join(', '))}${i.length > 3 ? ' ve diğerleri' : ''}. Kabul etmeden listeye ve Excel'e girmez.`, 'Bak']);
  if (n) y.push(['guvenlik', `🛡 ${n} şüpheli sipariş bekliyor`, 'Listeye girmediler. Gerçek müşteri olabilir, bakın.', 'Bak']);
  if (t) y.push(['uyeler', `🔑 ${t} müşteri şifre talebinde bulundu`, 'Geçici şifreyi WhatsApp\'tan gönderin.', 'Aç']);
  if (G && G.anahtarHata) y.push(['guvenlik', '⚠️ Bot kontrolü çalışmıyor', 'Cloudflare anahtarı hatalı.', 'Bak']);
  if (G && yedekEski()) y.push(['guvenlik', '⚠️ Yedek alınamadı', 'Son iki gecedir yeni yedek yok.', 'Bak']);
  $('guvBant').hidden = !y.length;
  $('guvBant').innerHTML = y.map(([a, b, c, d]) => `<div class="ttalep"><span><b>${b}</b><br><span class="meta">${c}</span></span><button type="button" class="btn" data-guv="${a}">${d}</button></div>`).join('');
}
// Excel açılınca o gün için bekleyen sipariş varsa hatırlatılır, eksik liste yazdırılmasın.
let xlGun = '';
function excelUyari() {
  const g = xlGun.split('-').reverse().join('.'), l = xlGun ? [...ilkler(), ...uyari()].filter(s => String(s.gun).includes(g)) : [];
  $('xlBekleyen').hidden = !l.length; $('xlBekleyen').textContent = l.length ? `⚠️ Bu gün için ${l.length} sipariş onayınızı bekliyor, bu listede yok: ${l.slice(0, 4).map(s => s.firma || 'Adsız').join(', ')}${l.length > 4 ? '…' : ''}. Almak için Excel'i kapatıp sipariş sayfasındaki turuncu kutudan “Bak”a basın.` : '';
}
document.addEventListener('excel-acildi', e => { xlGun = e.detail || ''; excelUyari(); yukle(); });
$('guvBant').addEventListener('click', e => { const b = e.target.closest('[data-guv]'); if (b) P.git(b.dataset.guv); });
document.addEventListener('uyeler-geldi', bant);
// Cevap gelmezse bir dakika beklenmez, kısa aralıkla iki kez daha denenir.
const baslat = async () => { for (const s of [4000, 12000]) { if (await yukle() || !girildi()) return; await new Promise(r => setTimeout(r, s)); } yukle(); };
document.addEventListener('panel-acildi', baslat); setInterval(() => { if (!document.hidden && !P.acik('guvenlik') && !P.acik('ilk') && !P.acik('tanidik')) yukle(); }, 60000);
document.addEventListener('panel-kapandi', () => { G = null; cizilen = ''; $('guvBant').hidden = true; $('guvenlikDI').innerHTML = $('ilkDI').innerHTML = $('tanDI').innerHTML = ''; tanAra = ''; excelUyari(); });
const sayfa = (ad, id, baslik, dugme, cizer) => {
  P.sayfaEkle(ad, id, baslik, dugme, async () => {
    const ic = $(id + 'I'); if (G) cizer(); else ic.innerHTML = P.iskelet;
    P.durum(ad, 'Güncelleniyor…'); const ok = await yukle(); if (ok) P.guncel(ad); else P.durum(ad, 'Güncellenemedi');
    if (!P.acik(ad)) return; if (G) { if (JSON.stringify(G) !== cizilen) cizer(); } else ic.innerHTML = '<p class="uyari">Bağlantı kurulamadı, sayfayı yenileyin.</p>';
  });
  $(dugme).addEventListener('click', () => P.git(ad));
};
sayfa('ilk', 'ilkD', 'İlk kez sipariş verenler', 'ilkAc', m => cizIlk(m)); sayfa('guvenlik', 'guvenlikD', 'Güvenlik', 'guvAc', m => ciz(m)); sayfa('tanidik', 'tanD', 'Tanınan müşteriler', 'tanAc', m => cizTan(m));
const kart = (s, onay) => `<article class="gsip"><div class="gust"><span><b>${esc(s.firma || 'Firma adı yok')}</b><br><span class="meta">${esc(s.gun)} · geldi: ${saat(s.tarih)}<br>${esc(SEBEP[s.sebep] || '')}${s.uye === 'Bekliyor' ? ' · üye oldu, onayınızı bekliyor' : s.uye === 'Onaylı' ? ' · onaylı üye' : ''}</span></span></div>${s.adres ? `<p class="meta">Adres: ${esc(s.adres)}</p>` : ''}<ul>${s.urunler.slice(0, 40).map(u => `<li>${esc(u.ad)} <b>${esc(u.miktar)}</b></li>`).join('')}</ul>${s.not ? `<p class="meta">Not: ${esc(s.not)}</p>` : ''}<div class="satir"><button type="button" class="btn dolu" data-gonay="${esc(s.no)}">${onay}</button>${s.sebep === 'engelli' ? '' : `<button type="button" class="btn" data-gengel="${esc(s.no)}">Engelle</button>`}<button type="button" class="btn kalici" data-gsil="${esc(s.no)}">Sil</button></div></article>`;
let tanAra = '';
function cizTan(mesaj) {
  cizilen = JSON.stringify(G); const t = G.tanidik.slice().sort((a, b) => a.firma.localeCompare(b.firma, 'tr'));
  $('tanDI').innerHTML = `<p class="uiyi" data-iyi role="status">${mesaj || ''}</p>
    <p class="meta">Bu firmaların siparişleri onay beklemeden panele düşer. Kabul ettiğiniz ve elle sipariş eklediğiniz firmalar buraya kendiliğinden yazılır; cari hesabı olanlar burada görünmese de tanınır. “Listeden kaldır” derseniz engellenmez, sonraki siparişi yeniden onayınızı bekler.</p>
    ${t.length > 8 ? `<input class="t" id="tanAra" type="search" placeholder="Firma ara" aria-label="Firma ara" value="${esc(tanAra)}">` : ''}
    ${t.length ? `<div class="gtan">${t.map(x => `<div class="gust" data-ad="${esc(x.firma.toLocaleLowerCase('tr'))}"><span>${esc(x.firma)}</span><span class="gikili"><button type="button" class="btn" data-gtsil="${esc(x.no)}">Listeden kaldır</button><button type="button" class="btn sade" data-gtan="${esc(x.no)}">Engelle</button></span></div>`).join('')}<p class="meta" id="tanYok" hidden>Bu adla firma yok.</p></div>` : '<p class="meta">Henüz tanınan müşteri yok.</p>'}`;
  if (t.length > 8) tanSuz(); else tanAra = '';
}
function tanSuz() {
  const q = tanAra.trim().toLocaleLowerCase('tr'); let n = 0;
  $('tanDI').querySelectorAll('.gust').forEach(x => { const v = x.dataset.ad.includes(q); x.hidden = !v; if (v) n++; }); $('tanYok').hidden = n > 0;
}
$('tanDI').addEventListener('input', e => { if (e.target.id === 'tanAra') { tanAra = e.target.value; tanSuz(); } });
function cizIlk(mesaj) {
  cizilen = JSON.stringify(G); const l = ilkler(), e = G.engelli, TUR = { cihaz: 'telefonu', uye: 'üyeliği', firma: 'firma adı' };
  $('ilkDI').innerHTML = `<p class="uiyi" data-iyi role="status">${mesaj || ''}</p>
    <p class="meta">Üye olmayan ya da üyeliğini henüz onaylamadığınız kişinin ilk siparişi burada bekler, listeye ve Excel'e girmez. “Kabul et” derseniz sipariş listeye geçer, o kişinin sonraki siparişleri doğrudan panele düşer.</p>
    ${l.length > 1 ? '<div><button type="button" class="btn kalici" data-ghepsi="ilk">Hepsini sil</button></div>' : ''}
    <div class="uliste">${l.map(s => kart(s, '✓ Kabul et')).join('') || '<p class="meta">Şu an bekleyen yeni müşteri yok.</p>'}</div>
    <h3>Engellenenler${e.length ? ` (${e.length})` : ''}</h3>
    <p class="meta">Engellediğiniz kişinin siparişi panele düşmez, Güvenlik sayfasındaki kutuda kalır. Kendisine engellendiği söylenmez.</p>
    <div class="uliste">${e.map(x => `<div class="gsip gust"><span><b>${esc(x.firma || 'Adsız')}</b><br><span class="meta">${saat(x.tarih)} · ${x.tur.map(y => TUR[y] || '').filter(Boolean).join(' ve ')} engelli</span></span><button type="button" class="btn" data-gkaldir="${esc(x.no)}">Engeli kaldır</button></div>`).join('') || '<p class="meta">Engellediğiniz kimse yok.</p>'}</div>`;
}
function ciz(mesaj) {
  cizilen = JSON.stringify(G); const l = supheliler(), y = G.yedek;
  $('guvenlikDI').innerHTML = `<p class="uiyi" id="gvIyi" data-iyi role="status">${mesaj || ''}</p>
    <h3>Şüpheli siparişler${l.length ? ` (${l.length})` : ''}</h3>
    <p class="meta">Bot kontrolünü geçmeyen ya da kısa sürede çok sayıda gelen siparişler burada bekler, listeye ve Excel'e girmez. Müşteriden WhatsApp mesajı geldiyse “Gerçek sipariş”e basın. 30 gün sonra kendiliğinden silinirler.</p>
    ${G.yazilmayan ? `<p class="uyari">Son saatlerde çok yoğun bir saldırı oldu: ${G.yazilmayan} sipariş isteği buraya da yazılmadı. O sırada sipariş veren müşterilerin WhatsApp mesajlarına bakın.</p>` : ''}
    ${l.length > 1 ? '<div><button type="button" class="btn kalici" data-ghepsi="sup">Hepsini sil</button></div>' : ''}
    <div class="uliste">${l.map(s => kart(s, '✓ Gerçek sipariş, listeye al')).join('') || '<p class="meta">Şu an bekleyen şüpheli sipariş yok.</p>'}</div>
    <div class="ukutu"><b>Bot kontrolü ${G.bot ? G.anahtarHata ? 'hatalı' : 'açık' : 'kapalı'}</b><p class="meta">${G.bot ? G.anahtarHata ? 'Cloudflare gizli anahtarı kabul etmiyor. Komut dosyası özelliklerindeki gvGizliAnahtar değerini kontrol edin.' : 'Cloudflare, sipariş verirken, üye olurken ve şifre yenilerken çalışır. 5 yanlış şifreden sonra girişte de sorulur.' : 'Cloudflare anahtarları yazılınca kendiliğinden açılır. O zamana kadar deneme ve hız sınırları çalışır.'}</p></div>
    <div class="ukutu"><div class="satir" style="justify-content:space-between"><b>${yedekEski() ? '⚠️ Yedek' : '✓ Yedek'}</b><button type="button" class="btn" id="gvYedek">Şimdi yedekle</button></div>
    <p class="meta">${y && y.tarih ? `Son yedek: ${saat(y.tarih)}, ${y.sayfa} sayfa ve ${y.satir} kayıt. ${y.ok ? 'Aslıyla karşılaştırıldı, aynı.' : ''}` : 'Henüz yedek yok.'} Her gece 03.00 ile 04.00 arasında Google Drive'a kopyalanır, son 30 yedek durur (şu an ${G.yedekSayisi}).</p>${y && !y.ok ? `<p class="uyari">Son deneme başarısız${y.farkli && y.farkli.length ? `: şu sayfalar tutmadı: ${esc(y.farkli.join(', '))}` : ''}. “Şimdi yedekle”ye basın.</p>` : ''}${y && /^https:\/\/docs\.google\.com\//.test(y.adres || '') ? `<div><a class="btn sade" style="display:inline-grid;place-items:center;text-decoration:none" href="${esc(y.adres)}" target="_blank" rel="noopener">Son yedeği aç</a></div>` : ''}</div>`;
}
const HATA = { taninan: 'Bu firma tanıdığınız bir müşteri, başkası adını yazmış olabilir. Engellemek yerine siparişi silin. Firmanın kendisini engellemek için “Tanınan müşteriler” sayfasını kullanın.', bulunamadi: 'Bu kayıt artık yok, liste yenilendi.' };
[['ilkDI', m => cizIlk(m), ilkler], ['guvenlikDI', m => ciz(m), supheliler], ['tanDI', m => cizTan(m), () => []]].forEach(([id, cizer, liste]) => $(id).addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  let [g, soru, iyi] = d.gonay ? [{ islem: 'panelSupheliOnay', no: d.gonay }, '', '✓ Sipariş listeye alındı.'] : d.gsil ? [{ islem: 'panelSupheliSil', nolar: [d.gsil] }, 'Emin misiniz?', '✓ Silindi.']
    : d.ghepsi ? [{ islem: 'panelSupheliSil', nolar: liste().map(x => x.no) }, `${liste().length} sipariş silinecek, emin misiniz?`, '✓ Silindi.'] : d.gengel ? [{ islem: 'panelEngelle', no: d.gengel }, 'Engellensin mi?', '✓ Engellendi. Bekleyen siparişleri de kaldırıldı.']
    : d.gtsil ? [{ islem: 'panelTaniSil', tno: d.gtsil }, 'Kaldırılsın mı?', '✓ Listeden kaldırıldı. Sonraki siparişi yeniden onayınızı bekleyecek.']
    : d.gtan ? [{ islem: 'panelEngelle', tno: d.gtan }, 'Engellensin mi?', '✓ Engellendi. Engeli “İlk kez sipariş verenler” sayfasından kaldırabilirsiniz.'] : d.gkaldir ? [{ islem: 'panelEngelKaldir', tno: d.gkaldir }, '', '✓ Engel kaldırıldı.'] : b.id === 'gvYedek' ? [{ islem: 'panelYedekle' }, '', ''] : [];
  if (!g || soru && !iki(b, soru)) return;
  let v = await bekle(b, () => gonder(g)); const ok = al(v);
  if (ok) { if (v.yine) iyi = `✓ Listeden kaldırıldı. Ama ${v.yine === 'cari' ? 'cari hesabı' : 'onaylı üyeliği'} olduğu için siparişleri yine doğrudan panele düşer.`; cizer(iyi || (v.yedek && v.yedek.ok ? '✓ Yedek alındı.' : '')); if (d.gonay) $('yenile').click(); return; }
  if (v && v.hata === 'bulunamadi' && await yukle()) cizer();
  const m = $(id).querySelector('[data-iyi]'); m.innerHTML = `<span class="uyari">${HATA[v && v.hata] || 'İşlem yapılamadı, tekrar deneyin.'}</span>`; m.scrollIntoView({ block: 'center' });
}));
// Oturum açıksa panel bu dosyadan önce açılır, 'panel-acildi' kaçırılmış olur.
if (girildi()) { al(P.saklanan('guvenlik')); baslat(); }
})();
