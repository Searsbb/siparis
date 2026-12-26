// Hesap sayfaları (Cari hesap, Faturalar, Üyeler): pencere değil, kendi adresi olan tam sayfalar (#cari, #faturalar, #uyeler).
// İçerikleri uyeler.js ve takip.js'te. Eldeki bilgi hemen gösterilir, yenisi arkadan alınır.
(() => {
const P = window.PANEL, $ = id => document.getElementById(id), ham = P.gonder;

// ---- Sunucuyla konuşma ----
// Aynı anda sorulan aynı soru bir kez gider. Okuma sürerken kayıt yapıldıysa cevap eskimiş olabilir: atılır, yeniden okunur.
const OKUR = new Set(['panelUyeler', 'cariListe', 'cariHareketler', 'panelTakip', 'panelGelen', 'panelGuvenlik']), giden = new Map(); let yazim = 0, yazan = 0;
const borcDegisti = () => document.dispatchEvent(new Event('borc-degisti'));
P.gonder = async g => {
  if (!OKUR.has(g.islem)) {
    yazim++; yazan++; if (g.islem === 'panelTeslim') borcDegisti();
    try { return await ham(g); } finally { yazim++; yazan--; if (g.islem === 'panelTeslim') borcDegisti(); }
  }
  const k = JSON.stringify(g); if (giden.has(k)) return giden.get(k);
  const s = (async () => { for (let i = 0; i < 6; i++) { const n = yazim, v = await ham(g); if (n === yazim && !yazan) return v; } throw new Error('eski'); })();
  giden.set(k, s); try { return await s; } finally { giden.delete(k); }
};

// Son görülen bilgi yalnız bu sekmede durur; sekme kapanınca ya da çıkış yapılınca silinir.
const ON = 'csm-hesap-';
P.sakla = (ad, v) => { if (v != null && !P.girildi()) return; try { v == null ? sessionStorage.removeItem(ON + ad) : sessionStorage.setItem(ON + ad, JSON.stringify(v)); } catch (e) {} };
P.saklanan = ad => { try { return JSON.parse(sessionStorage.getItem(ON + ad)); } catch (e) { return null; } };
P.iskelet = '<div class="iskelet" role="status" aria-label="Yükleniyor"><i></i><i></i><i></i><i></i></div>';

// ---- Sayfalar ----
const S = {}, kay = {}; let simdi = '', alt = '';
try { history.scrollRestoration = 'manual'; } catch (e) {}
P.sayfaEkle = (ad, id, baslik, dugme, ac) => {
  document.querySelector('.icerik').insertAdjacentHTML('beforeend', `<section class="hsyf up" id="${id}" aria-labelledby="${id}B" hidden><div class="wrap"><header class="sbas"><h1 id="${id}B" tabindex="-1">${baslik}</h1><span class="meta" id="${id}S" role="status"></span></header><div class="ic" id="${id}I"></div></div></section>`);
  S[ad] = { id, baslik, dugme, ac };
};
P.acik = ad => simdi === ad;
P.durum = (ad, yazi) => { $(S[ad].id + 'S').textContent = yazi; };
P.guncel = ad => P.durum(ad, 'Güncel · ' + new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
const yol = (ad, a) => ad ? `#${ad}${a ? '/' + a : ''}` : '';
const adres = () => { const [ad, a = ''] = location.hash.slice(1).split('/'); return S[ad] ? [ad, /^\w+$/.test(a) ? a : ''] : ['', '']; };
// Adresi değiştirir, sayfayı çizmez (sayfa içinde bir firmaya ya da üyeye girerken).
P.yer = (ad, a = '') => { if (ad === simdi && a === alt) return; kay[yol(simdi, alt)] = scrollY; simdi = ad; alt = a; try { history.pushState(null, '', yol(ad, a) || location.pathname + location.search); } catch (e) {} };
function goster(y) {
  document.body.classList.toggle('hesapta', !!simdi);
  Object.keys(S).forEach(ad => { $(S[ad].id).hidden = ad !== simdi; });
  const d = simdi ? S[simdi].dugme : 'navSip';
  document.querySelectorAll('#yan .yb1, #altbar [data-git]').forEach(b => { if ((b.dataset.git || b.id) === d) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.title = `${simdi ? S[simdi].baslik : 'Sipariş paneli'} – Çiçek Sebze Meyve`;
  if (simdi) S[simdi].ac(alt);
  scrollTo(0, y || 0);
}
// Yeni açılan sayfa baştan başlar; siparişlere ve listelere dönünce kalınan yere gelinir.
P.git = (ad, a = '', geri) => { P.yer(ad, a); goster(geri || !ad ? kay[yol(ad, a)] : 0); if (ad) $(S[ad].id + 'B').focus({ preventScroll: true }); };
P.basla = () => { [simdi, alt] = adres(); if (P.girildi()) goster(0); };
addEventListener('popstate', () => { kay[yol(simdi, alt)] = scrollY; [simdi, alt] = adres(); if (P.girildi()) goster(kay[yol(simdi, alt)]); });
document.addEventListener('panel-acildi', P.basla);
document.addEventListener('panel-kapandi', () => Object.keys(sessionStorage).filter(k => k.startsWith(ON)).forEach(k => sessionStorage.removeItem(k)));
})();
