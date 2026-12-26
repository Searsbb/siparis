// Verilen sipariş kutusu: "Siparişiniz iletildi", ürünler, saat sınırlı "Sepetimi düzenle", teslimden sonra "Ürün bulunamadı".
// Üyelik gerekmez: sipariş verilirken telefonda üretilen anahtar siparişe bağlanır, düzenlemeyi yalnız o telefon (ya da üye) yapar.
// Sunucuda sipariş takibi kurulu değilse kutu hiç çıkmaz, sayfa eskisi gibi çalışır. Saati sunucu da denetler.
(() => {
const C = window.CSM; if (!C) return;
const { esc, qn } = C, $ = id => document.getElementById(id), VK = 'csm-verilen-v1', TK = 'csm-takip-acik', KK = 'csm-verilen-kapali', HK2 = 'csm-verilen-hepsi';
const oku = (k, y) => { try { return JSON.parse(localStorage.getItem(k)) ?? y; } catch (e) { return y; } };
const yaz = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const kutu = document.createElement('section'); kutu.id = 'verilen'; kutu.className = 'verilen'; kutu.setAttribute('aria-label', 'Verdiğiniz siparişler'); kutu.hidden = true;
document.querySelector('main').prepend(kutu);
let uye = [], acik = {}, kapanis = oku(TK, null);
const post = async g => (await fetch(C.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(g) })).json();
const iki = n => String(n).padStart(2, '0'), gunIso = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
const teslimat = g => { const m = String(g || '').match(/(\d{2})\.(\d{2})\.(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const saat = () => `${iki(kapanis)}.00`, serbest = () => C.serbest(); // serbest: başkaları adına sipariş giren hesap
const waYaz = s => `https://wa.me/${C.TEL}?text=${encodeURIComponent(`Merhaba, ${s.gun} teslimatım için acil bir ekleme yapmak istiyorum:\n`)}`;

// Bu telefondan verilenler ile üyenin hesabındaki siparişler birleştirilir; teslimden bir gün sonrasına kadar kutuda durur.
function liste() {
  const dun = gunIso(new Date(Date.now() - 864e5)), m = new Map();
  oku(VK, []).forEach(s => m.set(s.no, { ...(s.son || { no: s.no, gun: s.gun, teslimat: teslimat(s.gun), urunler: s.urunler, durum: s.hata || 'bekliyor', duzenlenir: false }), firma: s.firma, verildi: s.tarih }));
  uye.filter(s => s.durum).forEach(s => m.set(s.no, { ...s, firma: s.firma || (m.get(s.no) || {}).firma, verildi: s.tarih }));
  const l = [...m.values()].filter(s => s.teslimat >= dun && s.durum !== 'iptal');
  return serbest() ? l.sort((a, b) => a.verildi < b.verildi ? 1 : -1) : l.sort((a, b) => a.teslimat < b.teslimat ? -1 : a.teslimat > b.teslimat ? 1 : a.verildi < b.verildi ? 1 : -1).slice(0, 4);
}
// Başlıktaki okla gizlenen siparişler; sayfa yeniden açılınca da kapalı kalır.
let kapali = oku(KK, []); if (!Array.isArray(kapali)) kapali = [];
const gizliMi = no => serbest() ? !kapali.includes('+' + no) : kapali.includes(no); // çok sipariş giren hesapta kartlar kapalı gelir
function gizle(yer) { const no = serbest() ? '+' + yer : yer; kapali = kapali.includes(no) ? kapali.filter(x => x !== no) : [no, ...kapali].slice(0, 30); yaz(KK, kapali); ciz(); const b = [...kutu.querySelectorAll('[data-vgiz]')].find(x => x.dataset.vgiz === yer); if (b) b.focus({ preventScroll: true }); }
const duzenlenir = s => s.duzenlenir && Date.now() < Date.parse(s.son);
// Teslim edilene kadar başlık saate göre ilerler: düzenleme kapanınca "işlendi", teslim günü 02.00'de (hale gidiş) "hazırlanıyor".
const evre = (s, d) => d || !s.son || Date.now() < Date.parse(s.son) ? '✓ Siparişiniz iletildi' : s.teslimat && Date.now() >= Date.parse(s.teslimat + 'T02:00:00+03:00') ? '🧺 Siparişiniz hazırlanıyor' : '✓ Siparişiniz işlendi';
function sonYazi(s) {
  const d = new Date(s.son), b = new Date();
  if (serbest()) return `Teslim sabahı saat ${iki(d.getHours())}.${iki(d.getMinutes())}'a kadar değiştirebilirsiniz.`;
  return `${gunIso(d) === gunIso(b) ? 'Bugün' : ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][d.getDay()]} saat ${saat()}'ye kadar değiştirebilirsiniz.`;
}
function ciz() {
  const l = kapanis ? liste() : []; document.body.classList.toggle('takipli', !!kapanis); document.body.classList.toggle('verilenli', !!l.length); kutu.hidden = !l.length;
  const hepsiAcik = oku(HK2, false) === true;
  kutu.innerHTML = (serbest() && l.length ? `<button type="button" class="vhep" data-vhep aria-expanded="${hepsiAcik}"><b>Girdiğiniz siparişler</b><span>${l.length}</span><svg class="vok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>` : '') + (serbest() && !hepsiAcik ? [] : l).map(s => {
    const d = duzenlenir(s), gec = Date.now() - Date.parse(s.verildi) > 10 * 60e3, n = s.urunler.length, hepsi = acik[s.no] || n <= 6, yokVar = s.urunler.some(u => u.yok);
    const [sinif, bas] = s.durum === 'teslim' ? ['ok', '✓ Teslim edildi' + (s.fatura ? '<small class="vf">🧾 Faturanız kesildi</small>' : '')] : s.durum === 'iletildi' ? ['ok', serbest() ? '✓ Listede' : evre(s, d)] : s.durum === 'yok' ? ['dur', serbest() ? 'Listeden kaldırılmış' : 'Siparişiniz'] : serbest() ? ['ok', '✓ Gönderildi'] : gec ? ['dur', 'Siparişinizi henüz göremedik'] : ['bek', 'Siparişiniz iletiliyor…'];
    const alt = serbest() ? (d ? `<button type="button" class="ubtn" data-vduz="${esc(s.no)}">✏️ Siparişi düzenle</button><span>${sonYazi(s)}</span>` : s.durum === 'iletildi' ? '<span>Düzenleme süresi doldu. Panelden değiştirilebilir.</span>' : '') : s.durum === 'teslim' ? (yokVar ? '<span>“Ürün bulunamadı” yazanlar gelmedi, irsaliyenize ve faturanıza işlenmedi.</span>' : '') :
      d ? `<button type="button" class="ubtn" data-vduz="${esc(s.no)}">✏️ Sepetimi düzenle</button><span>${sonYazi(s)}</span>` :
      s.durum === 'iletildi' || s.durum === 'yok' ? `<span>${s.durum === 'yok' ? 'Bu sipariş artık buradan düzenlenemiyor.' : 'Düzenleme süresi doldu.'} Acil bir ihtiyacınız olursa <a href="${esc(waYaz(s))}" target="_blank" rel="noopener">WhatsApp'tan yazın</a>.</span>` :
      gec ? `<span>WhatsApp mesajını gönderdiyseniz siparişiniz bize ulaşmıştır. Emin değilseniz <a href="https://wa.me/${C.TEL}" target="_blank" rel="noopener">WhatsApp'tan sorun</a>.</span>` : '<span>WhatsApp mesajınızı göndermeyi unutmayın.</span>';
    const gizli = gizliMi(s.no), baslik = serbest() && s.firma;
    return `<article class="vs${gizli ? ' kapali' : ''}"><button type="button" class="vb" data-vgiz="${esc(s.no)}" aria-expanded="${!gizli}"><b class="vd ${baslik ? '' : sinif}">${baslik ? esc(s.firma) : bas}</b><span>${baslik ? `${bas} · ${n} ürün<br>` : ''}${esc(s.gun)}${s.duzenlendi && s.durum === 'iletildi' ? ' · güncellendi' : ''}</span><svg class="vok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button>${gizli ? '</article>' : `
      <ul>${s.urunler.slice(0, hepsi ? n : 5).map(u => `<li${u.yok ? ' class="yok"' : ''}><span>${esc(u.ad)}</span>${u.yok ? '<em>Ürün bulunamadı</em>' : `<b>${esc(u.miktar)}</b>`}</li>`).join('')}</ul>${hepsi ? '' : `<button type="button" class="ulink" data-vac="${esc(s.no)}">${n - 5} ürün daha göster</button>`}
      ${alt ? `<div class="va">${alt}</div>` : ''}</article>`}`;
  }).join('');
  document.dispatchEvent(new Event('siparisler-cizildi'));
}
kutu.addEventListener('click', e => { const a = e.target.closest('[data-vac]'), b = e.target.closest('[data-vduz]'), g = e.target.closest('[data-vgiz]'); if (e.target.closest('[data-vhep]')) { yaz(HK2, oku(HK2, false) !== true); ciz(); kutu.querySelector('[data-vhep]').focus({ preventScroll: true }); } if (g) gizle(g.dataset.vgiz); if (a) { acik[a.dataset.vac] = 1; ciz(); } if (b) duzenleAc(b.dataset.vduz); });

// ---- Siparişi sunucudaki kaydına bağla ----
const urunYaz = l => l.map(u => ({ ad: u.ad, q: u.q, u: u.u, miktar: `${qn(u.q)} ${u.u}` }));
document.addEventListener('siparis-gonderildi', e => {
  if (!kapanis) return;
  const s = e.detail, l = oku(VK, []).filter(x => x.no !== s.no), a = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => iki(x.toString(16))).join('');
  yaz(VK, [{ no: s.no, gun: s.gun, anahtar: (oku(VK, []).find(x => x.no === s.no) || {}).anahtar || a, firma: s.firma || C.state.form.firma || '', tarih: new Date().toISOString(), urunler: urunYaz(s.urunler) }, ...l].slice(0, serbest() ? 60 : 10));
  ciz(); [2500, 6000, 12000, 25000, 60000].forEach(t => setTimeout(yenile, t));
});
const sakla = (no, g) => yaz(VK, oku(VK, []).map(x => x.no === no ? { ...x, ...g } : x));
let calisiyor = false;
async function yenile() {
  if (!kapanis || calisiyor) return; calisiyor = true;
  try {
    const sinir = gunIso(new Date(Date.now() - 3 * 864e5)), l = oku(VK, []); if (l.some(x => teslimat(x.gun) < sinir)) yaz(VK, l.filter(x => teslimat(x.gun) >= sinir));
    const oturum = C.oturum ? C.oturum() : null;
    for (const s of oku(VK, []).filter(x => !x.son || oturum && x.uye !== true)) {
      const v = await post({ islem: 'siparisBagla', no: s.no, anahtar: s.anahtar, ...(oturum ? { oturum } : {}) });
      if (v.ok) {
        sakla(s.no, { son: v.siparis, uye: !!oturum });
        if (!serbest() && !s.son && v.siparis.durum === 'iletildi' && Date.now() - Date.parse(s.tarih) < 36e5) document.dispatchEvent(new CustomEvent('siparis-iletildi', { detail: { gun: s.gun, adet: v.siparis.urunler.length, not: duzenlenir(v.siparis) ? sonYazi(v.siparis) : '' } }));
      }
    }
    const bagli = oku(VK, []).filter(x => x.son);
    if (bagli.length) {
      const v = await post({ islem: 'siparisDurum', ...(serbest() ? { oturum } : {}), liste: bagli.map(x => ({ no: x.no, anahtar: x.anahtar })) });
      if (v.ok) v.siparisler.forEach(x => { if (x.urunler) sakla(x.no, { son: x }); else if (x.hata === 'yok') sakla(x.no, { son: { ...oku(VK, []).find(y => y.no === x.no).son, durum: 'yok', duzenlenir: false } }); });
    }
  } catch (e) {} finally { calisiyor = false; }
  ciz();
}
document.addEventListener('csm-sunucu', e => { kapanis = e.detail.kapanis || null; yaz(TK, kapanis); ciz(); yenile(); });
document.addEventListener('csm-uye', e => { uye = e.detail || []; ciz(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) yenile(); });
setInterval(() => { if (!document.hidden && !D.open) ciz(); }, 30000);

// ---- Sepetimi düzenle ----
document.body.insertAdjacentHTML('beforeend', '<dialog class="ozel uye" id="duzD" aria-labelledby="duzB"><div class="uic"><div class="ust"><h2 id="duzB">Sepetimi düzenle</h2><button type="button" class="x" data-dkapat aria-label="Kapat">✕</button></div><div id="duzI" class="uform"></div></div></dialog>');
const D = $('duzD'); let ds = null, dl = [], ilk = '';
const birimler = (ad, u) => { const p = C.P.find(x => C.adAnahtar(x.n) === C.adAnahtar(ad)), l = p ? p.ub || [p.u] : C.BIRIMLER; return l.includes(u) ? l : [u, ...l]; };
const iz = () => JSON.stringify(dl.map(x => [x.ad, x.q, x.u]));
const HATA = { kapandi: 'Düzenleme süresi doldu, değişiklik kaydedilmedi. Acil ise WhatsApp\'tan yazın.', degisti: 'Siparişiniz bu sırada değişmiş. Güncel hâli aşağıda, değişikliğinizi yeniden yapın.', yok: 'Bu sipariş artık buradan düzenlenemiyor. Lütfen WhatsApp\'tan yazın.', yetki: 'Bu sipariş bu telefondan düzenlenemiyor. Lütfen WhatsApp\'tan yazın.', urun: 'Bir üründe miktar hatalı görünüyor, lütfen kontrol edin.', yogun: 'Çok sık değişiklik yapıldı, biraz sonra tekrar deneyin.' };
function duzenleAc(no) {
  ds = liste().find(s => s.no === no); if (!ds || !duzenlenir(ds)) { ciz(); return; }
  dl = ds.urunler.map(u => ({ ...u })); ilk = iz();
  $('duzB').textContent = serbest() ? 'Siparişi düzenle' : 'Sepetimi düzenle';
  $('duzI').innerHTML = `<p class="usoluk"><b>${serbest() && ds.firma ? esc(ds.firma) + ', ' : ''}${esc(ds.gun)}</b> ${serbest() ? 'teslimatı' : 'teslimatınız'}. ${sonYazi(ds)}</p><div id="duzL"></div>
    <div class="dara"><label class="f">Ürün ekle<input id="duzA" type="search" autocomplete="off" maxlength="60" placeholder="Ürün adı yazın: domates, limon…"></label><div id="duzO"></div></div>
    <div class="dalt"><p id="duzH" hidden role="alert"></p><div class="ualt"><button type="button" class="ubtn bos" data-dkapat>Vazgeç</button><button type="button" class="ubtn" id="duzK">Değişiklikleri gönder</button></div></div>`;
  satirlar(); D.showModal(); D.querySelector('.uic').scrollTop = 0;
}
function satirlar() {
  $('duzL').innerHTML = dl.map((x, i) => `<div class="ds${x.gelen ? ' gelen' : ''}" data-i="${i}"><span class="da">${esc(x.ad)}</span>${x.q || x.yeni ? `<div class="qty"><button type="button" data-d="-1" aria-label="${esc(x.ad)} azalt">−</button><input inputmode="${x.u === 'kg' ? 'decimal' : 'numeric'}" value="${esc(qn(x.q))}" aria-label="${esc(x.ad)} miktarı"><button type="button" data-d="1" aria-label="${esc(x.ad)} artır">+</button></div>${(b => b.length > 1 ? `<select aria-label="${esc(x.ad)} birimi">${b.map(u => `<option${u === x.u ? ' selected' : ''}>${esc(u)}</option>`).join('')}</select>` : `<span class="du">${esc(x.u)}</span>`)(birimler(x.ad, x.u))}` : `<span class="du dm">${esc(x.miktar)}</span>`}<button type="button" class="rm" data-dsil aria-label="${esc(x.ad)} çıkar">Çıkar</button></div>`).join('') || '<p class="usoluk">Sepetinizde ürün kalmadı. Siparişi tamamen iptal etmek isterseniz WhatsApp\'tan yazın.</p>';
  durum();
}
function durum(mesaj) { const k = $('duzK'); k.disabled = !dl.length || iz() === ilk; $('duzH').hidden = !mesaj; $('duzH').className = 'uhata'; $('duzH').textContent = mesaj || ''; }
const kapat = () => { if (iz() !== ilk && !D.dataset.emin) { D.dataset.emin = 1; durum('Değişiklikleriniz gönderilmedi. Vazgeçmek için bir daha dokunun.'); setTimeout(() => delete D.dataset.emin, 5000); return; } delete D.dataset.emin; D.close(); };
D.addEventListener('cancel', e => { if (iz() !== ilk) { e.preventDefault(); kapat(); } });
D.addEventListener('click', e => {
  if (e.target === D || e.target.closest('[data-dkapat]')) return kapat();
  const s = e.target.closest('.ds'), b = e.target.closest('button'); if (!b) return;
  if (s) { const x = dl[+s.dataset.i]; if (b.dataset.d) { x.q = Math.max(1, Math.round((x.q + Number(b.dataset.d)) * 100) / 100); s.querySelector('input').value = qn(x.q); durum(); } else if ('dsil' in b.dataset) { dl.splice(+s.dataset.i, 1); satirlar(); } return; }
  if (b.dataset.oneri != null) { ekle(b.dataset.oneri, b.dataset.u); return; }
  if (b.id === 'duzK') gonder(b);
});
D.addEventListener('change', e => { const s = e.target.closest('.ds'); if (!s) return; const x = dl[+s.dataset.i]; if (e.target.matches('select')) x.u = e.target.value; const g = s.querySelector('input'), q = C.fix(g.value, x.u); x.q = q || x.q; g.value = qn(x.q); durum(); });
D.addEventListener('input', e => { const s = e.target.closest('.ds'); if (s && e.target.matches('input')) { const x = dl[+s.dataset.i], q = C.fix(e.target.value, x.u); if (q) { x.q = q; durum(); } } if (e.target.id === 'duzA') oneri(); });
D.addEventListener('focusin', e => { if (e.target.matches('.qty input')) setTimeout(() => e.target.select(), 0); });
function oneri() {
  const yazi = $('duzA').value.replace(/\s+/g, ' ').trim(), q = C.norm(yazi).split(' ').filter(Boolean), var_ = new Set(dl.map(x => C.adAnahtar(x.ad)));
  if (!yazi) { $('duzO').innerHTML = ''; return; }
  const acik = C.P.filter(x => !x.gizli), tam = acik.filter(x => (h => q.every(k => h.includes(' ' + k)))(' ' + C.norm(x.n).replace(/[()'’\-/]/g, ' '))).slice(0, 6);
  const l = tam.length ? tam : BENZER(yazi, acik).slice(0, 4).map(x => x.u), ad = yazi.charAt(0).toLocaleUpperCase('tr-TR') + yazi.slice(1);
  $('duzO').innerHTML = l.map(x => var_.has(C.adAnahtar(x.n)) ? `<div class="do"><span>${esc(x.n)}</span><small>Sepetinizde var</small></div>` : `<button type="button" class="do" data-oneri="${esc(x.n)}" data-u="${esc(x.u)}"><span>${esc(x.n)}</span><b>+ Ekle</b></button>`).join('') + (tam.length || yazi.length < 2 ? '' : `<button type="button" class="do" data-oneri="${esc(ad)}" data-u="kg"><span>Listede yok: “${esc(ad)}”</span><b>+ Yine de ekle</b></button>`);
  // Öneriler ekranın altında ya da klavyenin arkasında kalmasın diye arama kutusu yukarı alınır.
  const u = $('duzA').closest('.dara'), alt = (window.visualViewport ? visualViewport.height : innerHeight) - (D.querySelector('.dalt').offsetHeight || 0);
  if ($('duzO').getBoundingClientRect().bottom > alt) u.scrollIntoView({ block: 'start' });
}
function ekle(ad, u) {
  if (dl.some(x => C.adAnahtar(x.ad) === C.adAnahtar(ad))) return;
  dl.push({ ad, q: 1, u, yeni: true }); $('duzA').value = ''; $('duzO').innerHTML = ''; satirlar();
  const s = $('duzL').lastElementChild; s.classList.add('yeni'); s.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
async function gonder(b) {
  const y = b.textContent, oturum = C.oturum ? C.oturum() : null, yer = oku(VK, []).find(x => x.no === ds.no); b.disabled = true; b.textContent = 'Gönderiliyor…'; let v = {};
  try { v = await post({ islem: 'siparisDuzenle', no: ds.no, anahtar: yer ? yer.anahtar : '', ...(oturum ? { oturum } : {}), eski: ds.urunler.map(u => ({ ad: u.ad, miktar: u.miktar })), urunler: dl.map(x => { const a = ds.urunler.find(u => u.ad === x.ad && u.q === x.q && u.u === x.u); return a ? { ad: a.ad, miktar: a.miktar } : { ad: x.ad, q: x.q, u: x.u }; }) }); } catch (e) {}
  b.textContent = y; b.disabled = false;
  if (v.siparis) { sakla(ds.no, { son: v.siparis }); uye = uye.map(s => s.no === ds.no ? { ...s, ...v.siparis } : s); ciz(); }
  if (v.ok) { document.dispatchEvent(new CustomEvent('siparis-duzenlendi', { detail: v.siparis })); ilk = iz(); D.close(); C.bildirYaz(serbest() && ds.firma ? `<b>${esc(ds.firma)}</b> siparişi güncellendi` : 'Siparişiniz <b>güncellendi</b>'); return; }
  if (v.hata === 'degisti') { ds = v.siparis; dl = ds.urunler.map(u => ({ ...u })); ilk = iz(); satirlar(); }
  durum(HATA[v.hata] || 'Bağlantı kurulamadı, değişiklik gönderilmedi. Tekrar deneyin.');
}

// ---- Verilmiş sipariş varken yeni sepet ----
// Düzenlenebilen siparişi olan müşteriye yeni sepetin ilk ürününde BİR KEZ sorulur ve seçimi hatırlanır.
// "Siparişime ekle" derse sonraki ürünler sorulmadan sepette birikir, hepsi tek seferde siparişine taşınır.
// Başka gün için yeni sipariş serbest; aynı güne ikinci sipariş gönderilmez, ürünler verilen siparişe eklenir.
document.body.insertAdjacentHTML('beforeend', '<dialog class="ozel onay" id="varD" aria-labelledby="varB"><div class="onayIc"><h2 id="varB">Verdiğiniz bir sipariş var</h2><p class="aciklama" id="varM"></p><div class="onayDugme" id="varDg"></div></div></dialog>');
$('items').insertAdjacentHTML('beforebegin', '<div class="hedef" id="hedef" hidden><span id="hedefM"></span><button type="button" class="ulink" id="hedefYeni">Bunun yerine yeni sipariş ver</button></div>');
const V = $('varD'), HK = 'csm-ekleme-secimi-v1', sepet = () => C.state.cart, acikSiparis = () => (kapanis && !serbest() ? liste() : []).filter(duzenlenir), gunAdi = s => esc(s.gun.split(' ')[0]);
const secim = () => { const h = oku(HK, null); return h && Date.now() - h.t < 7 * 864e5 ? h : null; }, sec = h => yaz(HK, h && { ...h, t: Date.now() });
const hedef = () => { const h = secim(); return h && h.no ? acikSiparis().find(s => s.no === h.no) || null : null; };
let onceki = sepet().length, aktarilan = null;
function varAc(l, gonderme) {
  $('varM').innerHTML = `${l.map(s => `<b class="yesil">${esc(s.gun)}</b>`).join(' ve ')} teslimatınız için siparişiniz bizde. ${gonderme ? 'Aynı güne ikinci sipariş gerekmez, sepetinizdeki ürünleri bu siparişe ekleyelim.' : `Seçeceğiniz ürünler ${l.length > 1 ? 'bu siparişlerden birine' : 'bu siparişe'} eklensin mi? Ürün seçmeye devam edin, hepsi birlikte eklenir.`}`;
  $('varDg').innerHTML = `${l.map(s => `<button type="button" class="gonder" data-ekle="${esc(s.no)}"${gonderme ? ' data-hemen' : ''}>${l.length > 1 ? `${gunAdi(s)} siparişime ekle` : 'Siparişime ekle'}</button>`).join('')}<button type="button" class="vazgec" data-yeni="${gonderme ? 'gun' : ''}">${gonderme ? 'Başka gün seçeceğim' : 'Başka gün için yeni sipariş'}</button>`;
  if (!V.open) V.showModal(); $('varDg').firstElementChild.focus();
}
// Ürünler verilmiş siparişe ekleniyorsa sepette gün ve firma sorulmaz, düğme WhatsApp yerine siparişi açar.
function hedefBoya() {
  const n = sepet().length, s = n ? hedef() : null, vardi = document.body.classList.contains('eklemeli');
  document.body.classList.toggle('eklemeli', !!s); $('hedef').hidden = !s;
  if (s) { $('hedefM').innerHTML = `Bu ürünler <b class="yesil">${esc(s.gun)}</b> siparişinize eklenecek.`; $('walabel').textContent = `Siparişime ekle (${n} ürün)`; $('wa').href = '#'; }
  else if (vardi) C.ciz();
}
document.addEventListener('sepet-cizildi', () => {
  const n = sepet().length, ilkUrun = !onceki && n; onceki = n; hedefBoya(); if (!ilkUrun) return;
  const s = hedef(), h = secim(), l = acikSiparis();
  if (s) setTimeout(() => C.bildirYaz(`Seçtikleriniz <b>${gunAdi(s)}</b> siparişinize eklenecek`), 0);
  else if (l.length && !(h && h.yeni)) varAc(l, false);
});
document.addEventListener('siparis-gonderildi', () => sec(null));
document.addEventListener('siparisler-cizildi', hedefBoya); // saat 22.00'de sipariş kapanırsa sepet eski hâline döner
$('hedefYeni').addEventListener('click', () => { sec({ yeni: 1 }); C.ciz(); });
V.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; V.close();
  if (b.dataset.ekle) {
    sec({ no: b.dataset.ekle }); C.ciz();
    if ('hemen' in b.dataset) aktar(b.dataset.ekle); else { const s = hedef(); if (s) C.bildirYaz(`Seçtikleriniz <b>${gunAdi(s)}</b> siparişinize eklenecek`); }
  } else { sec({ yeni: 1 }); if (b.dataset.yeni) $('gunler').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
});
// Gönderme düğmesinden önce çalışır (capture): ürünler siparişe ekleniyorsa ya da seçilen güne sipariş varsa ikinci sipariş gitmez.
document.addEventListener('click', e => {
  if (!e.target.closest('#wa') || !sepet().length) return;
  const h = hedef(); if (h) { e.preventDefault(); e.stopImmediatePropagation(); aktar(h.no); return; }
  const f = C.state.form, t = teslimat(C.gunTam(f.gun)), s = t && acikSiparis().find(x => x.teslimat === t), firma = s && (oku(VK, []).find(x => x.no === s.no) || {}).firma;
  if (!s || firma && (f.firma || '').trim() && C.norm(firma.trim()) !== C.norm(f.firma.trim())) return; // aynı telefondan başka işletme için sipariş serbest
  e.preventDefault(); e.stopImmediatePropagation(); varAc([s], true);
}, true);
// Sepetteki ürünler siparişin düzenleme ekranına taşınır; aynı ürün ve birim varsa miktarlar toplanır. Sepet ancak değişiklik gönderilince boşalır.
function aktar(no) {
  C.sepetiKapat(); duzenleAc(no); if (!D.open) return;
  aktarilan = { no, l: sepet().map(y => ({ ...y })) };
  sepet().forEach(y => {
    const p = C.byId[y.id], u = C.birimi(y), v = dl.find(x => C.adAnahtar(x.ad) === C.adAnahtar(p.n) && x.u === u && x.q);
    if (v) { v.q = Math.round((v.q + y.q) * 100) / 100; v.gelen = true; } else dl.push({ ad: p.n, q: y.q, u, yeni: true, gelen: true });
  });
  satirlar();
  $('duzI').querySelector('.usoluk').insertAdjacentHTML('beforeend', ' <b class="yesil">Yeşil satırlar sepetinizden eklendi;</b> bitirmek için “Değişiklikleri gönder”e basın.');
  const s = $('duzL').querySelector('.gelen'); if (s) s.scrollIntoView({ block: 'center' });
}
D.addEventListener('close', () => { setTimeout(() => { aktarilan = null; }, 0); });
document.addEventListener('siparis-duzenlendi', e => {
  const a = aktarilan; if (!a || !e.detail || e.detail.no !== a.no) return; aktarilan = null;
  C.state.cart = C.state.cart.filter(y => !a.l.some(z => z.id === y.id && z.q === y.q)); C.ciz();
});
ciz();
})();
