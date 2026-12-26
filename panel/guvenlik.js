// Panel: güvenlik sayfası (şüpheli siparişler, gece yedeği) ve ana sayfadaki uyarı bandı.
// Şüpheli siparişler listeye ve Excel'e girmez; "Gerçek sipariş" denince normal siparişe döner. Sunucuda Guvenlik.gs yoksa görünmez.
(() => {
const P = window.PANEL, { esc, gonder, girildi, bekle, iki } = P, $ = id => document.getElementById(id);
const SEBEP = { bot: 'Bot kontrolünü geçmedi', firma: 'Aynı firmadan bir saatte çok sipariş', yogun: 'Kısa sürede çok fazla sipariş geldi' };
let G = null, cizilen = '';
const saat = t => t ? new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
const yedekEski = () => !G.yedek || !G.yedek.ok || Date.now() - Date.parse(G.yedek.tarih) > 50 * 3600e3;
function al(v) {
  if (!v || !v.ok || !Array.isArray(v.supheli)) return false;
  G = v; const n = v.supheli.length; $('guvAc').hidden = false; $('guvSay').hidden = !n; $('guvSay').textContent = n; bant(); return true;
}
const yukle = async () => { if (!girildi()) return false; try { return al(await gonder({ islem: 'panelGuvenlik' })); } catch (e) { return false; } };
function bant() {
  const n = G ? G.supheli.length : 0, t = P.talepler().length, y = [];
  if (n) y.push(['guvenlik', `🛡 ${n} şüpheli sipariş bekliyor`, 'Listeye girmediler. Gerçek müşteri olabilir, bakın.', 'Bak']);
  if (t) y.push(['uyeler', `🔑 ${t} müşteri şifre talebinde bulundu`, 'Geçici şifreyi WhatsApp\'tan gönderin.', 'Aç']);
  if (G && G.anahtarHata) y.push(['guvenlik', '⚠️ Bot kontrolü çalışmıyor', 'Cloudflare anahtarı hatalı.', 'Bak']);
  if (G && yedekEski()) y.push(['guvenlik', '⚠️ Yedek alınamadı', 'Son iki gecedir yeni yedek yok.', 'Bak']);
  $('guvBant').hidden = !y.length;
  $('guvBant').innerHTML = y.map(([a, b, c, d]) => `<div class="ttalep"><span><b>${b}</b><br><span class="meta">${c}</span></span><button type="button" class="btn" data-guv="${a}">${d}</button></div>`).join('');
}
$('guvBant').addEventListener('click', e => { const b = e.target.closest('[data-guv]'); if (b) P.git(b.dataset.guv); });
document.addEventListener('uyeler-geldi', bant);
document.addEventListener('panel-acildi', yukle); setInterval(() => { if (!document.hidden && !P.acik('guvenlik')) yukle(); }, 120000);
document.addEventListener('panel-kapandi', () => { G = null; cizilen = ''; $('guvBant').hidden = true; $('guvenlikDI').innerHTML = ''; });
P.sayfaEkle('guvenlik', 'guvenlikD', 'Güvenlik', 'guvAc', async () => {
  if (G) ciz(); else $('guvenlikDI').innerHTML = P.iskelet;
  P.durum('guvenlik', 'Güncelleniyor…'); const ok = await yukle(); if (ok) P.guncel('guvenlik'); else P.durum('guvenlik', 'Güncellenemedi');
  if (!P.acik('guvenlik')) return; if (G) { if (JSON.stringify(G) !== cizilen) ciz(); } else $('guvenlikDI').innerHTML = '<p class="uyari">Bağlantı kurulamadı, sayfayı yenileyin.</p>';
});
$('guvAc').addEventListener('click', () => P.git('guvenlik'));
function ciz(mesaj) {
  cizilen = JSON.stringify(G); const l = G.supheli, y = G.yedek;
  $('guvenlikDI').innerHTML = `<p class="uiyi" id="gvIyi" role="status">${mesaj || ''}</p>
    <h3>Şüpheli siparişler${l.length ? ` (${l.length})` : ''}</h3>
    <p class="meta">Bot kontrolünü geçmeyen ya da kısa sürede çok sayıda gelen siparişler burada bekler, listeye ve Excel'e girmez. Müşteriden WhatsApp mesajı geldiyse “Gerçek sipariş”e basın. 30 gün sonra kendiliğinden silinirler.</p>
    ${G.yazilmayan ? `<p class="uyari">Son saatlerde çok yoğun bir saldırı oldu: ${G.yazilmayan} sipariş isteği buraya da yazılmadı. O sırada sipariş veren müşterilerin WhatsApp mesajlarına bakın.</p>` : ''}
    ${l.length > 1 ? '<div><button type="button" class="btn kalici" id="gvHepsi">Hepsini sil</button></div>' : ''}
    <div class="uliste">${l.map(s => `<article class="gsip"><div class="gust"><span><b>${esc(s.firma || 'Firma adı yok')}</b><br><span class="meta">${esc(s.gun)} · geldi: ${saat(s.tarih)} · ${esc(SEBEP[s.sebep] || '')}</span></span></div><ul>${s.urunler.slice(0, 40).map(u => `<li>${esc(u.ad)} <b>${esc(u.miktar)}</b></li>`).join('')}</ul>${s.not ? `<p class="meta">Not: ${esc(s.not)}</p>` : ''}<div class="satir"><button type="button" class="btn dolu" data-gonay="${esc(s.no)}">✓ Gerçek sipariş, listeye al</button><button type="button" class="btn kalici" data-gsil="${esc(s.no)}">Sil</button></div></article>`).join('') || '<p class="meta">Şu an bekleyen şüpheli sipariş yok.</p>'}</div>
    <div class="ukutu"><b>Bot kontrolü ${G.bot ? G.anahtarHata ? 'hatalı' : 'açık' : 'kapalı'}</b><p class="meta">${G.bot ? G.anahtarHata ? 'Cloudflare gizli anahtarı kabul etmiyor. Komut dosyası özelliklerindeki gvGizliAnahtar değerini kontrol edin.' : 'Cloudflare, sipariş verirken, üye olurken ve şifre yenilerken çalışır. 5 yanlış şifreden sonra girişte de sorulur.' : 'Cloudflare anahtarları yazılınca kendiliğinden açılır. O zamana kadar deneme ve hız sınırları çalışır.'}</p></div>
    <div class="ukutu"><div class="satir" style="justify-content:space-between"><b>${yedekEski() ? '⚠️ Yedek' : '✓ Yedek'}</b><button type="button" class="btn" id="gvYedek">Şimdi yedekle</button></div>
    <p class="meta">${y && y.tarih ? `Son yedek: ${saat(y.tarih)}, ${y.sayfa} sayfa ve ${y.satir} kayıt. ${y.ok ? 'Aslıyla karşılaştırıldı, aynı.' : ''}` : 'Henüz yedek yok.'} Her gece 03.00 ile 04.00 arasında Google Drive'a kopyalanır, son 30 yedek durur (şu an ${G.yedekSayisi}).</p>${y && !y.ok ? `<p class="uyari">Son deneme başarısız${y.farkli && y.farkli.length ? `: şu sayfalar tutmadı: ${esc(y.farkli.join(', '))}` : ''}. “Şimdi yedekle”ye basın.</p>` : ''}${y && /^https:\/\/docs\.google\.com\//.test(y.adres || '') ? `<div><a class="btn sade" style="display:inline-grid;place-items:center;text-decoration:none" href="${esc(y.adres)}" target="_blank" rel="noopener">Son yedeği aç</a></div>` : ''}</div>`;
}
$('guvenlikDI').addEventListener('click', async e => {
  const o = e.target.closest('[data-gonay]'), s = e.target.closest('[data-gsil]'), h = e.target.closest('#gvHepsi'), y = e.target.closest('#gvYedek'), b = o || s || h || y; if (!b) return;
  if ((s || h) && !iki(b, h ? `${G.supheli.length} sipariş silinecek, emin misiniz?` : 'Emin misiniz?')) return;
  const v = await bekle(b, () => gonder(o ? { islem: 'panelSupheliOnay', no: o.dataset.gonay } : y ? { islem: 'panelYedekle' } : { islem: 'panelSupheliSil', nolar: s ? [s.dataset.gsil] : G.supheli.map(x => x.no) }));
  if (al(v)) { ciz(o ? '✓ Sipariş listeye alındı.' : y ? (v.yedek && v.yedek.ok ? '✓ Yedek alındı.' : '') : '✓ Silindi.'); if (o) $('yenile').click(); }
  else { $('gvIyi').innerHTML = '<span class="uyari">İşlem yapılamadı, tekrar deneyin.</span>'; $('gvIyi').scrollIntoView({ block: 'center' }); }
});
})();
