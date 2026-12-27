// Üyelik, geçmiş siparişler ("sık aldıklarım", "geçen siparişi tekrarla"), hatırlatma ve hesap durumu.
// Geçmiş siparişler üyeliksiz de çalışır (bu tarayıcıda durur). Üyelik düğmesi yalnız sunucuda üyelik kuruluysa görünür.
(() => {
const C = window.CSM; if (!C) return;
const { esc, qn } = C, $ = id => document.getElementById(id);
const oku = (k, y) => { try { return JSON.parse(localStorage.getItem(k)) ?? y; } catch (e) { return y; } };
const yaz = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const GK = 'csm-gecmis-v1', OK = 'csm-oturum-v1', UK = 'csm-uye-v1';
const GUNLER = ['Pazartesi', 'Çarşamba', 'Cuma'];
let oturum = oku(OK, null), veri = oturum ? oku(UK, null) : null, bildirimAnahtari = '', sekme = 'siparis', cariSuz = 'hepsi';

async function post(g) {
  const v = await (await fetch(C.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(g) })).json();
  if (v && v.hata === 'oturum') { cikisYap(); }
  return v || {};
}
const serbestMi = () => !!(oturum && veri && veri.uye.yetki === true);
const HATA = { cokKayit: 'Bu telefondan şu an yeni üyelik açılamıyor. Üye olmadan sipariş verebilir ya da WhatsApp\'tan yazabilirsiniz.', giris: 'Telefon numarası ya da şifre yanlış.', telefon: 'Cep telefonunuzu 05xx xxx xx xx şeklinde yazın.', telefonVar: 'Bu telefonla üyelik var. “Giriş yap” bölümünden girin; şifrenizi unuttuysanız “Şifremi unuttum”a dokunun.',
  zayifSifre: 'Şifre en az 6 karakter olsun ve 123456 gibi kolay bir şifre olmasın.', ad: 'Adınızı ve soyadınızı yazın.', firma: 'Firma adınızı yazın.', eposta: 'E-posta adresini kontrol edin ya da boş bırakın.',
  aydinlatma: 'Devam etmek için bilgilendirme metnini okuyup kutuyu işaretleyin.', cokDeneme: 'Çok fazla yanlış deneme oldu. 15 dakika sonra tekrar deneyin. ', dogrula: 'Bot kontrolü tamamlanmadı. Kutu görünüyorsa işaretleyip yeniden deneyin.',
  epostaYaz: 'E-posta adresinizi yazın. E-postanız yoksa aşağıdan şifre talebi oluşturun.', epostaYok: 'Şu an e-posta gönderemiyoruz. Aşağıdan şifre talebi oluşturabilirsiniz.', cokIstek: 'Bu numara için çok fazla istek oldu. Bir saat sonra tekrar deneyin ya da bizi arayın.', kod: 'Kod yanlış ya da süresi dolmuş.', kodSure: 'Kod çok kez yanlış yazıldı. Geri dönüp yeni kod isteyin.', kapali: 'Üyeliğiniz kapalı. Lütfen bize yazın.', yogun: 'Şu an çok yoğun, biraz sonra tekrar deneyin.',
  gun: 'En az bir gün seçin.', oturum: 'Oturumunuz kapanmış, lütfen yeniden giriş yapın.' };
const hataYazi = v => HATA[v && v.hata] || 'Bağlantı kurulamadı, lütfen tekrar deneyin.';
// Kuruştan yazıya: hesap yapılmadan, tam sayıyla.
const tl = k => { const a = Math.abs(k); return (k < 0 ? '−' : '') + Math.floor(a / 100).toLocaleString('tr-TR') + ',' + String(a % 100).padStart(2, '0') + ' TL'; };
const tarihYaz = t => /^\d{4}-\d\d-\d\d/.test(t) ? t.slice(8, 10) + '.' + t.slice(5, 7) + '.' + t.slice(0, 4) : '';

// ---- Geçmiş siparişler ----
function gecmis() {
  const l = new Map();
  oku(GK, []).filter(s => s && Array.isArray(s.urunler)).forEach(s => l.set(s.no, s));
  ((veri && veri.siparisler) || []).forEach(s => l.set(s.no, s));
  return [...l.values()].sort((a, b) => a.tarih < b.tarih ? 1 : -1);
}
// Eski siparişteki ürünü bugünkü listede bul; kaldırılmışsa null.
function bul(u) {
  let p = C.byId[u.id];
  if (!p || p.ozel) p = C.P.find(x => C.adAnahtar(x.n) === C.adAnahtar(u.ad)) || (/^x/.test(u.id) ? { ozel: true, n: u.ad } : null);
  if (!p || p.gizli) return null;
  if (p.ozel) return C.BIRIMLER.includes(u.u) ? p : null;
  return (p.ub || [p.u]).includes(u.u) ? p : null;
}
const sepetteki = (p, u) => p.ozel ? C.state.cart.find(x => C.byId[x.id].ozel && C.norm(C.byId[x.id].n) === C.norm(u.ad) && C.byId[x.id].u === u.u) : C.inCart(p.id);
function sepeteKoy(u) {
  const p = bul(u); if (!p || sepetteki(p, u)) return null;
  const q = C.fix(u.q, u.u); if (!q) return null;
  let id = p.id;
  if (p.ozel) { id = 'x' + Date.now().toString(36) + C.state.cart.length; const x = { id, q, ad: u.ad, u: u.u }; C.ozelKaydet(x); C.state.cart.push(x); }
  else C.state.cart.push((p.ub || []).length > 1 ? { id, q, u: u.u } : { id, q });
  return id;
}
// Son 20 siparişte en az iki kez alınanlar; miktar olarak en son alınan miktar gelir.
function siklar() {
  const m = new Map();
  gecmis().slice(0, 20).forEach(s => { const g = new Set(); s.urunler.forEach(u => { const p = bul(u); if (!p) return; const k = p.ozel ? C.norm(u.ad) : p.id; if (g.has(k)) return; g.add(k); const e = m.get(k); if (e) e.n++; else m.set(k, { n: 1, u, p }); }); });
  return [...m.values()].filter(x => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 15);
}
function gecmisCiz() {
  const l = serbestMi() ? [] : gecmis(), k = $('gecmisKutu'); // herkesin siparişi karışık durur, "geçen siparişiniz" yanıltır k.hidden = !l.length;
  if (!l.length) { k.innerHTML = ''; return; }
  const s = l[0], sk = siklar(), kay = k.querySelector('.sikserit'), yer = kay ? kay.scrollLeft : 0;
  k.innerHTML = `<div class="tekrar"><div><b>Geçen siparişiniz</b><span>${esc(s.gun || tarihYaz(s.tarih))} · ${s.urunler.length} ürün</span></div><button type="button" class="ubtn" data-tekrar="${esc(s.no)}">↻ Geçen siparişi tekrarla</button></div>` +
    (sk.length ? `<div class="sik"><h3>⭐ Sık aldıklarınız</h3><div class="sikserit">${sk.map(({ u, p }, i) => { const v = sepetteki(p, u); return `<button type="button" data-sik="${i}" class="${v ? 'in' : ''}" aria-label="${esc(u.ad)} ${v ? 'sepette' : `${qn(u.q)} ${u.u} ekle`}">${p.img ? `<img src="${esc(p.img)}"${p.yedek ? ` data-yedek="${esc(p.yedek)}"` : ''} alt="" loading="lazy">` : `<span class="fy">${p.ozel ? '✍️' : C.SIMGE[p.c][0]}</span>`}<span class="sa">${esc(u.ad)}</span><span class="se">${v ? `✓ ${qn(v.q)} ${esc(C.birimi(v))}` : `+ ${qn(u.q)} ${esc(u.u)}`}</span></button>`; }).join('')}</div></div>` : '');
  const y = k.querySelector('.sikserit'); if (y) y.scrollLeft = yer;
}
$('gecmisKutu').addEventListener('click', e => {
  const t = e.target.closest('[data-tekrar]'), b = e.target.closest('[data-sik]');
  if (t) tekrarAc(t.dataset.tekrar);
  if (b) { const x = siklar()[+b.dataset.sik]; if (!x) return; if (sepetteki(x.p, x.u)) { C.sepetiAc(); return; } const id = sepeteKoy(x.u); if (id) { C.ciz(); C.bildir(id, true); } }
});
function tekrarAc(no) {
  const s = gecmis().find(x => x.no === no); if (!s) return;
  const l = s.urunler.map((u, i) => { const p = bul(u), v = p && sepetteki(p, u); return `<label class="tk${p && !v ? '' : ' yok'}"><input type="checkbox" value="${i}"${p && !v ? ' checked' : ' disabled'}><span>${esc(u.ad)}${!p ? '<br><small>Şu an listemizde yok</small>' : v ? `<br><small>Sepetinizde zaten var: ${qn(v.q)} ${esc(C.birimi(v))}</small>` : ''}</span><span class="m">${qn(u.q)} ${esc(u.u)}</span></label>`; }).join('');
  ac('Siparişi tekrarla', `<p class="usoluk">${serbestMi() && s.firma ? `<b>${esc(s.firma)}</b> · ${esc(s.gun || tarihYaz(s.tarih))} siparişi` : `${esc(s.gun || tarihYaz(s.tarih))} siparişiniz`}. İstemediklerinizin işaretini kaldırın; miktarları sepette değiştirebilirsiniz.</p><div id="tkListe">${l}</div><div class="ualt"><button type="button" class="ubtn bos" data-kapat>Vazgeç</button><button type="button" class="ubtn" id="tkEkle"></button></div>`);
  const say = () => { const n = $('tkListe').querySelectorAll('input:checked').length; $('tkEkle').textContent = `Sepete ekle (${n})`; $('tkEkle').disabled = !n; }; say();
  $('tkListe').addEventListener('change', say);
  $('tkEkle').addEventListener('click', () => {
    const n = [...$('tkListe').querySelectorAll('input:checked')].filter(i => sepeteKoy(s.urunler[+i.value])).length;
    if (serbestMi() && s.firma && !(C.state.form.firma || '').trim()) { C.state.form.firma = s.firma; C.bilgiYaz(); }
    kapat(); C.ciz(); C.bildirYaz(`<b>${n} ürün</b> sepete eklendi`); C.sepetiAc();
  });
}
document.addEventListener('siparis-gonderildi', e => {
  const s = { ...e.detail, tarih: new Date().toISOString() }, l = oku(GK, []).filter(x => x.no !== s.no);
  if (oturum) s.bekleyen = true;
  if (serbestMi() && s.firma) { veri.firmalar = [s.firma, ...(veri.firmalar || []).filter(f => C.adAnahtar(f) !== C.adAnahtar(s.firma))]; sakla(); }
  yaz(GK, [s, ...l].slice(0, serbestMi() ? 60 : 30)); bekleyenGonder();
});
// Sipariş üyeliğe işlenemediyse (internet kesildi) sonraki açılışta yeniden denenir.
async function bekleyenGonder() {
  if (!oturum) return;
  for (const s of oku(GK, []).filter(x => x.bekleyen)) {
    try {
      const v = await (await fetch(C.API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ islem: 'uyeSiparis', oturum, no: s.no, gun: s.gun, urunler: s.urunler }) })).json();
      if (v.ok) yaz(GK, oku(GK, []).map(x => x.no === s.no ? { ...x, bekleyen: undefined, uye: true } : x));
    } catch (e) { return; }
  }
}
// Sepet değişince şeritteki "sepette" işaretleri de değişsin.
new MutationObserver(() => { clearTimeout(gecmisCiz.z); gecmisCiz.z = setTimeout(gecmisCiz, 30); }).observe($('items'), { childList: true });

// ---- Pencere ----
document.body.insertAdjacentHTML('beforeend', '<dialog class="ozel uye" id="uyeD" aria-labelledby="uyeBaslik"><div class="uic"><div class="ust"><h2 id="uyeBaslik"></h2><button type="button" class="x" data-kapat aria-label="Kapat">✕</button></div><div id="uyeIc" class="uform"></div></div></dialog>');
const D = $('uyeD');
function ac(baslik, html) { $('uyeBaslik').textContent = baslik; $('uyeIc').innerHTML = html; if (!D.open) D.showModal(); D.querySelector('.uic').scrollTop = 0; }
function kapat() { D.close(); }
D.addEventListener('click', e => { if (e.target === D || e.target.closest('[data-kapat]')) kapat(); const y = e.target.closest('[data-tekrar]'); if (y) tekrarAc(y.dataset.tekrar); });
document.addEventListener('click', e => { const b = e.target.closest('[data-goster]'); if (!b) return; e.preventDefault(); const i = b.previousElementSibling, a = i.type === 'password'; i.type = a ? 'text' : 'password'; b.textContent = a ? 'Gizle' : 'Göster'; b.setAttribute('aria-label', a ? 'Şifreyi gizle' : 'Şifreyi göster'); });
const mesaj = (id, yazi, iyi) => { const e = $(id); if (!e) return; e.className = iyi ? 'uiyi' : 'uhata'; e.textContent = yazi; e.hidden = !yazi; if (yazi) e.scrollIntoView({ block: 'nearest' }); };
// bk: bot kontrolü kutusu (varsa); jetonu bekler, isteğe ekler, sonra yeniler. Hata yazısını kendisi gösterir.
async function yolla(form, hataId, g, bk, dugme) {
  const b = dugme || form.querySelector('[type=submit]'), y = b.textContent; b.disabled = true; b.textContent = 'Bekleyin…'; mesaj(hataId, '');
  try {
    if (bk) { g.bot = await bk.al(20000); if (!g.bot) { mesaj(hataId, HATA.dogrula); return { hata: 'dogrula' }; } }
    const v = await post(g); if (bk) bk.yenile(); if (v.bot) CSMBot.ayarla(v.bot); if (!v.ok) mesaj(hataId, hataYazi(v)); return v;
  } catch (e) { mesaj(hataId, hataYazi()); return {}; } finally { b.disabled = false; b.textContent = y; }
}

// ---- Giriş ve üye olma ----
function girisAc(uyeOl) {
  // Karşılama ekranında giriş kutuları zaten var: pencere kapanır, oraya dönülür.
  const kars = G.open; if (kars && !uyeOl) { if (D.open) kapat(); $('gF').elements.telefon.focus(); return; }
  const f = C.state.form;
  ac(uyeOl ? 'Üye olun' : 'Üye girişi', (kars ? '' : `<div class="sekme" role="tablist"><button type="button" role="tab" id="sGiris" aria-selected="${!uyeOl}">Giriş yap</button><button type="button" role="tab" id="sUye" aria-selected="${!!uyeOl}">Üye ol</button></div>`) + (uyeOl ? `
    <ul class="avantaj"><li>Geçen siparişinizi tek dokunuşla tekrarlarsınız.</li><li>Sipariş vermeyi unutursanız akşam hatırlatırız; isterseniz kapatırsınız.</li><li>Borcunuzu, irsaliyelerinizi ve ödemelerinizi buradan görürsünüz.</li><li>Faturanız kesilince telefonunuza haber gelir.</li><li>Firma adınız, adresiniz ve vergi numaranız her siparişte kendiliğinden gelir.</li></ul>
    <form class="uform" id="uyeOlF" novalidate>
      <label class="f">Ad soyad<input name="ad" autocomplete="name" maxlength="80"></label>
      <label class="f">Firma adı<input name="firma" autocomplete="organization" maxlength="120" value="${esc(f.firma || '')}"></label>
      <label class="f">Cep telefonu<input name="telefon" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx"></label>
      <label class="f">Şifre (en az 6 karakter)<span class="sfr"><input name="sifre" type="password" autocomplete="new-password" maxlength="72"><button type="button" data-goster aria-label="Şifreyi göster">Göster</button></span></label>
      <h3>İsterseniz bunları da yazın</h3>
      <p class="usoluk">Sonraki siparişlerinizde kendiliğinden gelir. Siz yalnız sepetinizi hazırlayıp teslimat gününü seçersiniz.</p>
      <label class="f"><span>Adres</span><input name="adres" autocomplete="street-address" maxlength="300" value="${esc(f.adres || '')}"></label>
      <label class="f"><span>Vergi dairesi ve numarası</span><input name="vergi" maxlength="120" value="${esc(f.vergi || '')}"></label>
      <label class="f"><span>E-posta <small>(hatırlatma ve şifre yenileme için)</small></span><input name="eposta" type="email" autocomplete="email" maxlength="120"></label>
      <label class="uonay"><input type="checkbox" name="aydinlatma"><span><a class="ulink" href="aydinlatma.html" target="_blank" rel="noopener">Kişisel verilerle ilgili bilgilendirme metnini</a> okudum ve anladım.</span></label>
      <p class="usoluk">🔔 Sipariş hatırlatması açık gelir; telefonunuz bildirim izni sorarsa izin verin. İstemezseniz Hesabım bölümünden kapatırsınız.</p>
      <p id="uh" hidden></p><button type="submit" class="ubtn">Üye ol</button>${kars ? '<button type="button" class="ulink" id="uyeyim">Zaten üyeyim, giriş yap</button>' : ''}</form>` : `
    <form class="uform" id="girisF" novalidate>
      <label class="f">Cep telefonu<input name="telefon" type="tel" inputmode="tel" autocomplete="username" placeholder="05xx xxx xx xx"></label>
      <label class="f">Şifre<span class="sfr"><input name="sifre" type="password" autocomplete="current-password" maxlength="72"><button type="button" data-goster aria-label="Şifreyi göster">Göster</button></span></label>
      <p class="usoluk">Bu cihazda girişiniz açık kalır, her seferinde şifre yazmazsınız.</p>
      <p id="uh" hidden></p><button type="submit" class="ubtn">Giriş yap</button>
      <button type="button" class="ulink" id="unuttum">Şifremi unuttum</button></form>`));
  if (kars) $('uyeyim').addEventListener('click', () => girisAc(false));
  else { $('sGiris').addEventListener('click', () => girisAc(false)); $('sUye').addEventListener('click', () => girisAc(true)); }
  if (!uyeOl) $('unuttum').addEventListener('click', () => unuttum($('girisF').elements.telefon.value));
  gonderBagla($(uyeOl ? 'uyeOlF' : 'girisF'), 'uh', uyeOl);
}
// Forma "bot musunuz" kutusu ekler; dönen al() jetonu verir, kontrol kapalıysa ''.
function botEkle(form, eylem, gizli) {
  if (!CSMBot.acik) return null;
  const y = document.createElement('div'); y.className = 'botk'; form.querySelector('[type=submit]').before(y);
  return CSMBot.kutu(y, eylem, gizli);
}
function gonderBagla(form, hataId, uyeOl) {
  let bk = uyeOl ? botEkle(form, 'kayit', true) : null;
  form.addEventListener('submit', async e => {
    e.preventDefault(); const x = form.elements;
    // İzin sorusu dokunuşun hemen ardından sorulmalı; sunucu cevabı beklenirse tarayıcı soruyu göstermez.
    let izin = null; if (uyeOl && x.aydinlatma.checked && bildirimVar() && bildirimAnahtari && Notification.permission !== 'denied') try { izin = Notification.requestPermission(); } catch (h) {}
    if (uyeOl && !bk) bk = botEkle(form, 'kayit', true);
    const v = await yolla(form, hataId, uyeOl ? { islem: 'uyeKayit', cihaz: C.cihaz(), ad: x.ad.value, firma: x.firma.value, telefon: x.telefon.value, sifre: x.sifre.value, eposta: x.eposta.value.trim(), adres: x.adres.value, vergi: x.vergi.value, aydinlatma: x.aydinlatma.checked } : { islem: 'uyeGiris', telefon: x.telefon.value, sifre: x.sifre.value }, bk);
    if (!v.ok) {
      if (v.dogrula && !uyeOl) { bk = bk || botEkle(form, 'giris'); mesaj(hataId, 'Şifre 5 kez yanlış yazıldı. Aşağıdaki kontrolü geçip yeniden deneyin. '); }
      if (!uyeOl && (v.dogrula || v.hata === 'cokDeneme')) { const u = document.createElement('button'); u.type = 'button'; u.className = 'ulink'; u.textContent = 'Şifrenizi unuttuysanız e\u2060-\u2060postanızdan yenileyebilirsiniz'; u.addEventListener('click', () => unuttum(x.telefon.value)); $(hataId).append(u); }
      return;
    }
    if (bk) { bk.kaldir(); bk = null; form.querySelector('.botk').remove(); }
    await girildi(v, uyeOl, izin);
  });
}
async function girildi(v, uyeOl, izin) {
  oturum = v.oturum; yaz(OK, oturum); delete v.oturum; veriAl(v); doldur();
  sekme = v.uye.gecici ? 'bilgi' : 'siparis';
  // Karşılama ekranından giren müşteri doğrudan ürünlere geçer; yeni üyeye ve geçici şifreliye hesabı açılır.
  if (G.open && !uyeOl && !v.uye.gecici) { yaz('csm-uye-oldu', true); if (D.open) kapat(); C.bildirYaz(`Hoş geldiniz, <b>${esc(v.uye.yetki ? v.uye.ad : v.uye.firma)}</b>`); } else hesapAc();
  G.close(); $('gF').reset();
  if (izin) try { if (await izin === 'granted') await aboneOl(); } catch (h) {}
}
// İki yol var: üyelikte e-posta kayıtlıysa kod gelir, müşteri şifresini kendisi yeniler; yoksa talep panele düşer, geçici şifre WhatsApp'tan gönderilir.
function unuttum(tel, eposta) {
  ac('Şifremi unuttum', `<form class="uform" id="unutF" novalidate>
    <label class="f">Üye olduğunuz cep telefonu<input name="telefon" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx" value="${esc(tel || '')}"></label>
    <div class="unutyol"><h3>E-postanız kayıtlıysa</h3><p class="usoluk">Size 6 haneli bir kod göndeririz, yeni şifrenizi hemen belirlersiniz.</p>
    <label class="f">E-posta<input name="eposta" type="email" autocomplete="email" maxlength="120" value="${esc(eposta || '')}"></label><button type="submit" class="ubtn">E-postama kod gönder</button></div>
    <div class="unutyol"><h3>E-postanız yoksa</h3><p class="usoluk">Talebiniz bize düşer, geçici şifrenizi WhatsApp'tan göndeririz.</p><button type="button" class="ubtn bos" id="unutTalep">Şifre talebi oluştur</button></div>
    <p id="uh" role="alert" hidden></p><button type="button" class="ulink" id="unutGeri">Girişe dön</button></form>`);
  const f = $('unutF'), x = f.elements, telVar = () => /^5\d{9}$/.test(x.telefon.value.replace(/\D/g, '').replace(/^(00)?90(?=5\d{9}$)/, '').replace(/^0/, '')) || (mesaj('uh', HATA.telefon), x.telefon.focus(), false);
  const y = document.createElement('div'); y.className = 'botk'; $('uh').before(y); const bk = CSMBot.acik ? CSMBot.kutu(y, 'sifre', true) : null;
  $('unutGeri').addEventListener('click', () => girisAc(false));
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (!telVar()) return;
    if (!x.eposta.value.trim()) { mesaj('uh', HATA.epostaYaz); x.eposta.focus(); return; }
    const t = x.telefon.value, p = x.eposta.value.trim(), v = await yolla(f, 'uh', { islem: 'sifreIste', yol: 'eposta', telefon: t, eposta: p }, bk);
    if (v.ok) kodAc(t, p);
  });
  $('unutTalep').addEventListener('click', async e => {
    if (!telVar()) return;
    const v = await yolla(f, 'uh', { islem: 'sifreIste', yol: 'talep', telefon: x.telefon.value }, bk, e.currentTarget);
    if (v.ok) { ac('Talebiniz alındı', '<div class="uform"><p>Şifre talebiniz bize ulaştı. Üye olduğunuz numaraya <b>WhatsApp\'tan geçici bir şifre</b> göndereceğiz. Onunla girip kendi şifrenizi belirlersiniz.</p><p class="usoluk">Beklerken üye girişi yapmadan da sipariş verebilirsiniz.</p><button type="button" class="ubtn" data-kapat>Tamam</button></div>'); }
  });
}
function kodAc(tel, eposta) {
  ac('Yeni şifre belirleyin', `<form class="uform" id="kodF" novalidate><p>Yazdığınız telefon ve e-posta üyeliğinizle aynıysa <b>${esc(eposta)}</b> adresine 6 haneli bir kod gönderdik. Kod 15 dakika geçerli.</p>
    <label class="f">E-postadaki kod<input name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="7" class="kodk"></label>
    <label class="f">Yeni şifre (en az 6 karakter)<span class="sfr"><input name="yeni" type="password" autocomplete="new-password" maxlength="72"><button type="button" data-goster aria-label="Şifreyi göster">Göster</button></span></label>
    <p id="uh" role="alert" hidden></p><button type="submit" class="ubtn">Şifremi değiştir ve gir</button>
    <p class="usoluk">Kod gelmediyse gereksiz (spam) klasörüne bakın. Yine yoksa geri dönüp şifre talebi oluşturun.</p><button type="button" class="ulink" id="kodGeri">Geri dön</button></form>`);
  $('kodGeri').addEventListener('click', () => unuttum(tel, eposta));
  $('kodF').addEventListener('submit', async e => {
    e.preventDefault(); const x = e.target.elements, v = await yolla(e.target, 'uh', { islem: 'sifreYenile', telefon: tel, kod: x.kod.value, yeni: x.yeni.value });
    if (v.ok) { await girildi(v); C.bildirYaz('✓ Şifreniz değişti, giriş yapıldı'); }
  });
}
// ---- Karşılama ekranı (index.html'in başında açılır) ----
const G = $('giris'), misafir = () => { yaz('csm-misafir', true); G.close(); };
gonderBagla($('gF'), 'gh', false);
$('gYardim').href = `https://wa.me/${C.TEL}?text=${encodeURIComponent('Merhaba, sipariş sayfasıyla ilgili yardım istiyorum.')}`;
G.addEventListener('cancel', e => { if (e.target === G) yaz('csm-misafir', true); });
G.addEventListener('click', e => { const b = e.target.closest('[data-giris]'); if (b) ({ uye: () => girisAc(true), unut: () => unuttum($('gF').elements.telefon.value), misafir })[b.dataset.giris](); });
C.oturum = () => oturum;
// Bu telefonun rastgele numarası: panelde kabul edilen müşterinin sonraki siparişi beklemesin, engellenen başka adla giremesin diye.
C.cihaz = () => { const K = 'csm-cihaz-v1'; let c = oku(K, null); if (!/^[0-9a-f]{32}$/.test(c || '')) { c = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''); yaz(K, c); } return c; };
const haberVer = () => document.dispatchEvent(new CustomEvent('csm-uye', { detail: (veri && veri.siparisler) || [] })); // siparisim.js
document.addEventListener('siparis-duzenlendi', e => {
  const s = e.detail, guncel = x => { if (x.no !== s.no) return x; const id = Object.fromEntries((x.urunler || []).map(u => [C.adAnahtar(u.ad), u.id])); return { ...x, ...(x.durum ? s : {}), urunler: s.urunler.filter(u => u.q).map(u => ({ ...u, id: id[C.adAnahtar(u.ad)] || (C.P.find(p => C.adAnahtar(p.n) === C.adAnahtar(u.ad)) || { id: 'x' }).id })) }; };
  yaz(GK, oku(GK, []).map(guncel)); if (veri) { veri.siparisler = veri.siparisler.map(guncel); sakla(); } gecmisCiz();
});
const sakla = () => yaz(UK, { ...veri, cari: null });
C.firmalar = () => (veri && veri.firmalar) || [];
// Sınırsız hesabın müşteri listesi (serbest.js) bir müşterinin son siparişini bulup tekrarlatır.
C.gecmis = () => gecmis(); C.tekrarAc = no => tekrarAc(no);
function veriAl(v) { veri = { uye: v.uye, siparisler: v.siparisler, hatirlatma: v.hatirlatma, cari: v.cari, firmalar: v.firmalar }; sakla(); C.serbestYap(serbestMi()); dugme(); gecmisCiz(); haberVer(); }
function doldur() { if (serbestMi()) return; const f = C.state.form; let d = false; C.BILGI.forEach(k => { if (!(f[k] || '').trim() && veri.uye[k]) { f[k] = veri.uye[k]; d = true; } }); if (d) { C.bilgiYaz(); C.ciz(); C.saveFirma(); } }
function cikisYap() { if (serbestMi()) { yaz('csm-verilen-v1', null); yaz(GK, null); } oturum = null; veri = null; C.serbestYap(false); yaz(OK, null); yaz(UK, null); yaz(GK, oku(GK, []).filter(s => !s.uye && !s.bekleyen)); dugme(); gecmisCiz(); haberVer(); if (D.open) girisAc(false); }
function dugme() { const b = $('uyeBtn'); b.textContent = veri ? '👤 Hesabım' : '👤 Üye girişi'; b.hidden = !(veri || oku('csm-uyelik-acik', false)); } // sunucuda üyelik kurulu değilse düğme hiç görünmez
$('uyeBtn').addEventListener('click', () => { if (oturum && veri) { hesapAc(); yenile(); } else girisAc(!oku('csm-uye-oldu', false)); });

// ---- Hesabım ----
async function yenile() { if (!oturum) return; try { const v = await post({ islem: 'uyeBilgi', oturum }); if (v.ok) { veriAl(v); if (D.open && $('hesapIc') && !D.querySelector('form:focus-within')) hesapCiz(); } } catch (e) {} }
const IK = {'siparis': '<path d="M9 4h6v3H9zM15 5.5h3V21H6V5.5h3M9.5 12h5M9.5 16h5"/>', 'cari': '<path d="M4 7h16v13H4zM4 7l12-3v3M15 13.5h5"/>', 'hat': '<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 21h4"/>', 'bilgi': '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c0-4.5 3.5-7 7.5-7s7.5 2.5 7.5 7"/>'};
function hesapAc() {
  yaz('csm-uye-oldu', true);
  const s = [['siparis', 'Siparişlerim'], ['cari', 'Hesap durumu'], ['hat', 'Hatırlatma'], ['bilgi', 'Bilgilerim']].filter(([k]) => !serbestMi() || k === 'siparis' || k === 'bilgi');
  ac(serbestMi() ? 'Sipariş girişi hesabı' : veri.uye.firma || 'Hesabım', `<div class="sekme hs" role="tablist">${s.map(([k, a]) => `<button type="button" role="tab" data-sekme="${k}" aria-selected="${k === sekme}"><svg viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>${a}</button>`).join('')}</div><div id="hesapIc" class="uform"></div>`);
  hesapCiz();
}
D.addEventListener('click', e => { const b = e.target.closest('[data-sekme]'); if (b) { sekme = b.dataset.sekme; hesapAc(); } const c = e.target.closest('[data-csuz]'); if (c) { cariSuz = c.dataset.csuz; hesapCiz(); } });
const onayBaglanti = () => `https://wa.me/${C.TEL}?text=${encodeURIComponent(`Merhaba, sipariş sayfasına üye oldum.\nFirma: ${veri.uye.firma}\nAd: ${veri.uye.ad}\nOnay kodu: ${veri.uye.kod}`)}`;
const bekliyor = () => veri.uye.durum === 'Bekliyor' ? `<div class="bekle"><span><b>Üyeliğiniz onay bekliyor.</b> Hesap durumunuzu açabilmemiz için aşağıdaki düğmeyle bize WhatsApp'tan yazın. Sipariş vermek için beklemeniz gerekmez.</span><a class="ubtn" style="display:grid;place-items:center;text-decoration:none" href="${esc(onayBaglanti())}" target="_blank" rel="noopener">WhatsApp'tan onaylat</a></div>` : '';
// Teslimden önce sipariş, teslimden sonra irsaliyedeki gerçek miktarlar gösterilir.
// Fiyatlı irsaliye: her ürünün miktarı, birim fiyatı ve tutarı; altta KDV. Gelmeyen ürün tutarsız yazılır.
function irsTablo(s) {
  const i = s.irsaliye, h = i.hesap, yok = (s.urunler || []).filter(x => x.yok);
  return `<table class="irt"><caption><b>İrsaliye${i.no ? ' ' + esc(i.no) : ''}</b><span>${tarihYaz(i.tarih)}</span></caption><tbody>${i.kalemler.map(k => `<tr><th scope="row">${esc(k.ad)}<small>${esc(k.miktar)} × ${tl(k.fiyat)}${k.istenen && k.istenen !== k.miktar ? ` <i>(istediğiniz ${esc(k.istenen)})</i>` : ''}</small></th><td>${tl(k.tutar)}</td></tr>`).join('')}${yok.map(k => `<tr class="yok"><th scope="row"><s>${esc(k.ad)}</s></th><td>Ürün bulunamadı</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Ara toplam</th><td>${tl(h.ara)}</td></tr><tr><th scope="row">KDV (%${h.oran})</th><td>${tl(h.kdv)}</td></tr><tr class="top"><th scope="row">Toplam</th><td>${tl(i.tutar || 0)}</td></tr></tfoot></table>`;
}
function siparisIc(s) {
  if (s.irsaliye && s.irsaliye.hesap) return `<div><span class="rz">Teslim edildi</span>${s.fatura ? ' <span class="rz">🧾 Faturanız kesildi</span>' : ''}</div>${irsTablo(s)}${s.fatura ? `<p class="usoluk">Fatura ${s.fatura.no ? esc(s.fatura.no) + ' · ' : ''}${tarihYaz(s.fatura.tarih)}</p>` : ''}`;
  const i = s.irsaliye, g = i ? Object.fromEntries(i.kalemler.map(k => [C.norm(k.ad), k.miktar])) : {};
  return `${s.durum ? `<div><span class="rz">${{ iletildi: serbestMi() ? 'Listede' : 'Siparişiniz iletildi', teslim: 'Teslim edildi', iptal: 'İptal edildi' }[s.durum] || ''}</span>${s.fatura ? ' <span class="rz">🧾 Faturanız kesildi</span>' : ''}</div>` : ''}
    <ul>${s.urunler.map(x => { const m = x.miktar || `${qn(x.q)} ${x.u}`, y = g[C.norm(x.ad)]; return `<li${x.yok ? ' class="yok"' : ''}><span>${esc(x.ad)}</span>${x.yok ? '<em>Ürün bulunamadı</em>' : y && y !== m ? `<b><small>istenen ${esc(m)}, gelen</small> ${esc(y)}</b>` : `<b>${esc(m)}</b>`}</li>`; }).join('')}</ul>
    ${i ? `<div class="irs"><div><span>İrsaliye${i.no ? ' ' + esc(i.no) : ''}</span><span>${i.tutar ? tl(i.tutar) : ''}</span></div><span>${tarihYaz(i.tarih)}${s.fatura ? ` · Fatura ${s.fatura.no ? esc(s.fatura.no) + ' · ' : ''}${tarihYaz(s.fatura.tarih)}` : ''}</span></div>` : ''}`;
}
function hesapCiz() {
  const k = $('hesapIc'), u = veri.uye;
  if (sekme === 'siparis') {
    const l = gecmis();
    k.innerHTML = bekliyor() + (l.length ? l.map(s => `<div class="gs"><div class="g1"><b>${s.firma && serbestMi() ? `${esc(s.firma)}<br><small>${esc(s.gun)}</small>` : esc(s.gun || tarihYaz(s.tarih))}</b><button type="button" class="ubtn bos" data-tekrar="${esc(s.no)}">↻ Tekrarla</button></div>${siparisIc(s)}</div>`).join('') : '<p class="usoluk">Henüz siparişiniz yok. Bundan sonra verdiğiniz siparişler burada görünür.</p>');
  }
  if (sekme === 'cari') {
    const c = veri.cari, TUR = { devir: 'Önceki hesap', borc: 'Teslimat', odeme: 'Ödemeniz', iade: 'İade', iptal: 'Düzeltme', duzeltme: 'Düzeltme' };
    const suz = { hepsi: () => true, irs: h => h.tur === 'borc', ode: h => h.tur === 'odeme' }[cariSuz];
    // Yanlış girilip düzeltilen kayıtlar müşteriyi şaşırtmasın: iptal edilen ve iptali birlikte gizlenir, kalan yeniden yazılır.
    let kal = c && c.bakiye; const hl = c && !c.bakim ? c.hareketler.filter(h => !h.iptalEdildi && h.tur !== 'iptal').map(h => { const y = { ...h, kalan: kal }; kal -= h.etki; return y; }).filter(suz) : [];
    k.innerHTML = c && c.bakim ? '<p class="usoluk">Hesabınız kontrol ediliyor, kısa süre sonra yeniden bakın.</p>' : !c ? (bekliyor() || '<p class="usoluk">Hesap durumunuz henüz açılmadı. Açılınca borcunuzu ve ödemelerinizi burada göreceksiniz.</p>') :
      `<div class="bakiye${c.bakiye > 0 ? ' borc' : ''}"><span>${c.bakiye > 0 ? 'Kalan borcunuz' : c.bakiye < 0 ? 'Bizden alacağınız' : 'Borcunuz yok'}</span><b>${tl(Math.abs(c.bakiye))}</b></div><div class="hgun" role="group" aria-label="Hareketler">${[['hepsi', 'Hepsi'], ['irs', 'İrsaliyeler'], ['ode', 'Ödemeler']].map(([a, b]) => `<button type="button" data-csuz="${a}" aria-pressed="${a === cariSuz}">${b}</button>`).join('')}</div><div>${hl.length ? hl.map(h => { const s = h.tur === 'borc' && gecmis().find(x => x.irsaliye && x.irsaliye.hesap && x.irsaliye.tarih === h.tarih && x.irsaliye.tutar === h.etki && (!x.irsaliye.no || h.aciklama === 'İrsaliye ' + x.irsaliye.no)); return `<div class="hrk${h.iptalEdildi ? ' ipt' : ''}"><span>${TUR[h.tur] || ''}<br><small>${tarihYaz(h.tarih)}${h.aciklama ? ' · ' + esc(h.aciklama) : ''}</small></span><span class="sag">${h.etki > 0 ? '+' : ''}${tl(h.etki)}<br><small>Kalan ${tl(h.kalan)}</small></span>${s ? `<details class="irsd"><summary>Ürün ürün göster</summary>${irsTablo(s)}</details>` : ''}</div>`; }).join('') : '<p class="usoluk">Burada henüz kayıt yok.</p>'}</div><p class="usoluk">Artı (+) borcunuza eklenen, eksi (−) borcunuzdan düşen tutardır. Uymayan bir şey görürseniz bize yazın.</p>`;
  }
  if (sekme === 'hat') hatirlatmaCiz(k);
  if (sekme === 'bilgi') bilgiCiz(k, u);
}
function bilgiCiz(k, u) {
  k.innerHTML = `${u.gecici ? '<div class="bekle"><b>Size verilen şifre geçici.</b> Aşağıdan kendi şifrenizi belirleyin.</div>' : ''}
    <form class="uform" id="bilgiF" novalidate${u.gecici ? ' hidden' : ''}><label class="f">Ad soyad<input name="ad" maxlength="80" value="${esc(u.ad)}"></label><label class="f">Firma adı<input name="firma" maxlength="120" value="${esc(u.firma)}"></label><label class="f">Adres<input name="adres" maxlength="300" value="${esc(u.adres)}"></label><label class="f">Vergi dairesi ve numarası<input name="vergi" maxlength="120" value="${esc(u.vergi)}"></label><label class="f">E-posta<input name="eposta" type="email" maxlength="120" value="${esc(u.eposta)}"></label><p class="usoluk">Telefonunuz: ${esc(u.telefon)}. Değiştirmek için bize yazın.</p><p id="bh" hidden></p><button type="submit" class="ubtn">Kaydet</button></form>
    <form class="uform" id="sifreF" novalidate><h3>Şifre değiştir</h3><label class="f">${u.gecici ? 'Geçici şifre' : 'Şu anki şifre'}<input name="eski" type="password" autocomplete="current-password" maxlength="72"></label><label class="f">Yeni şifre<input name="yeni" type="password" autocomplete="new-password" maxlength="72"></label><p id="sh" hidden></p><button type="submit" class="ubtn bos">Şifreyi değiştir</button></form>
    <button type="button" class="ubtn bos" id="cikis">Çıkış yap</button>`;
  $('bilgiF').addEventListener('submit', async e => { e.preventDefault(); const x = e.target.elements, v = await yolla(e.target, 'bh', { islem: 'uyeGuncelle', oturum, ad: x.ad.value, firma: x.firma.value, adres: x.adres.value, vergi: x.vergi.value, eposta: x.eposta.value.trim() }); if (v.ok) { veriAl(v); if (!serbestMi()) C.BILGI.forEach(b => { C.state.form[b] = v.uye[b]; }); C.bilgiYaz(); C.ciz(); C.saveFirma(); mesaj('bh', '✓ Kaydedildi.', true); } });
  $('sifreF').addEventListener('submit', async e => { e.preventDefault(); const x = e.target.elements, v = await yolla(e.target, 'sh', { islem: 'uyeSifre', oturum, eski: x.eski.value, yeni: x.yeni.value }); if (v.ok) { veri.uye.gecici = false; x.eski.value = x.yeni.value = ''; $('bilgiF').hidden = false; mesaj('sh', '✓ Şifreniz değişti.', true); } });
  $('cikis').addEventListener('click', async () => { let a = ''; try { const s = await abonelik(); if (s) { a = s.endpoint; await s.unsubscribe(); } } catch (e) {} post({ islem: 'uyeCikis', oturum, bildirim: a }).catch(() => {}); cikisYap(); kapat(); G.showModal(); });
}

// ---- Hatırlatma ----
const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const bildirimVar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function abonelik() { if (!bildirimVar()) return null; const r = await navigator.serviceWorker.getRegistration(); return r && r.pushManager.getSubscription(); }
async function aboneOl() {
  if (!bildirimVar()) return 'yok';
  if (await Notification.requestPermission() !== 'granted') return 'izin';
  await navigator.serviceWorker.register('sw.js'); const r = await navigator.serviceWorker.ready;
  const ham = atob(bildirimAnahtari.replace(/-/g, '+').replace(/_/g, '/')), s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(ham, c => c.charCodeAt(0)) });
  const v = await post({ islem: 'uyeBildirimEkle', oturum, adres: s.endpoint }); return v.ok ? 'tamam' : 'hata';
}
async function hatirlatmaCiz(k) {
  const h = veri.hatirlatma;
  k.innerHTML = `<label class="anahtar"><span>Sipariş hatırlatması</span><input type="checkbox" role="switch" id="hatAc"${h.acik ? ' checked' : ''}></label>
    <p class="usoluk">Teslimattan bir gün önce, akşam 18.00 ile 19.00 arasında hâlâ sipariş vermediyseniz size haber veririz. Sipariş verdiyseniz haber gelmez. İstediğiniz zaman kapatabilirsiniz. Bildirime izin verdiyseniz faturanız kesilince de haber gelir.</p>
    <div${h.acik ? '' : ' hidden'} id="hatAyar" class="uform"><h3>Hangi teslimatlar için?</h3><div class="hgun">${GUNLER.map(g => `<button type="button" data-hgun="${g}" aria-pressed="${h.gunler.includes(g)}">${g}</button>`).join('')}</div><div id="hatYol" class="usoluk"></div></div><p id="hh" hidden></p>`;
  $('hatAc').addEventListener('change', async e => {
    const acik = e.target.checked; e.target.disabled = true; mesaj('hh', '');
    try { if (acik) await aboneOl(); } catch (x) {}
    await hatKaydet(acik, veri.hatirlatma.gunler.length ? veri.hatirlatma.gunler : GUNLER);
  });
  k.querySelector('.hgun').addEventListener('click', e => { const b = e.target.closest('[data-hgun]'); if (!b) return; const g = GUNLER.filter(x => x === b.dataset.hgun ? !veri.hatirlatma.gunler.includes(x) : veri.hatirlatma.gunler.includes(x)); if (!g.length) { mesaj('hh', HATA.gun); return; } hatKaydet(true, g); });
  if (!h.acik) return;
  let s = null; try { s = await abonelik(); } catch (e) {}
  const y = $('hatYol'); if (!y) return;
  if (s || veri.uye.eposta) { y.textContent = s ? '🔔 Bu telefona bildirim gelecek.' : `✉️ ${veri.uye.eposta} adresine e-posta gelecek.`; return; }
  // Ne bildirim ne e-posta varsa hatırlatma ulaşmaz; bu açıkça söylenir ve yolu gösterilir.
  const red = bildirimVar() && Notification.permission === 'denied', sor = bildirimVar() && !red;
  y.className = 'bekle';
  y.innerHTML = `<span><b>Hatırlatma açık ama size henüz ulaşamıyoruz.</b> ${sor ? 'Aşağıdaki düğmeyle bildirime izin verin' : red ? 'Tarayıcı ayarlarından bu siteye bildirim izni verin' : iphone ? 'iPhone\'da sayfayı önce ana ekrana ekleyin (Paylaş > Ana Ekrana Ekle), oradan açın' : 'Bu tarayıcı bildirim göstermiyor'}${sor || red || iphone ? ' ya da' : ';'} “Bilgilerim” bölümüne e-posta yazın.</span>${sor ? '<button type="button" class="ubtn" id="hatIzin">Bu telefona bildirim gelsin</button>' : ''}`;
  if (sor) $('hatIzin').addEventListener('click', async e => { e.target.disabled = true; let r = ''; try { r = await aboneOl(); } catch (x) {} if ($('hesapIc') && sekme === 'hat') { await hatirlatmaCiz($('hesapIc')); if (r === 'tamam') mesaj('hh', '✓ Hatırlatma bu telefona gelecek.', true); } });
}
async function hatKaydet(acik, gunler) {
  let v = {}; try { v = await post({ islem: 'uyeHatirlatma', oturum, acik, gunler }); } catch (e) {}
  if (v.ok) { veri.hatirlatma = v.hatirlatma; sakla(); if ($('hesapIc') && sekme === 'hat') await hatirlatmaCiz($('hesapIc')); mesaj('hh', acik ? '✓ Hatırlatma açık.' : 'Hatırlatma kapandı.', true); }
  else if (oturum && $('hesapIc') && sekme === 'hat') { await hatirlatmaCiz($('hesapIc')); mesaj('hh', hataYazi(v)); }
}

// ---- Başlangıç ----
gecmisCiz(); dugme(); setTimeout(haberVer, 0);
fetch(C.API + '?uyelik=1').then(r => r.json()).then(v => {
  document.dispatchEvent(new CustomEvent('csm-sunucu', { detail: v || {} }));
  yaz('csm-uyelik-acik', !!(v && v.uyelik)); dugme();
  if (!v || !v.uyelik) { G.close(); return; }
  CSMBot.ayarla(v.bot || ''); bildirimAnahtari = v.bildirimAnahtari || ''; dugme(); if (oturum) { bekleyenGonder().then(yenile); }
}).catch(() => {});
})();
