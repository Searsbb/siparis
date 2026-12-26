// Panel: üyeler ve cari hesap. Sunucuda üyelik kurulu değilse düğmeler görünmez.
(() => {
const P = window.PANEL, { esc, gonder, girildi } = P, $ = id => document.getElementById(id);
const HATA = { ad: 'Ad soyad boş olamaz.', firma: 'Firma adı boş olamaz.', telefon: 'Telefon 05xx xxx xx xx şeklinde olmalı.', telefonVar: 'Bu telefon başka bir üyede kayıtlı.', eposta: 'E-posta adresi hatalı.', firmaVar: 'Bu adla bir cari zaten var.', sifre: 'Panel şifresi değişmiş, çıkıp yeniden girin.',
  tutar: 'Tutar geçersiz.', tarih: 'Tarih geçersiz ya da ileri bir tarih.', bulunamadi: 'Kayıt bulunamadı, sayfayı yenileyin.', defter: 'Tabloda elle değiştirilmiş kayıt var; düzeltilmeden yeni kayıt yapılmaz.', dogrulanamadi: 'Kayıt yazıldı ama bakiye beklenenle uyuşmadı. Yeni kayıt girmeden önce hareketleri kontrol edin.', irsaliyeli: 'Bu borç bir siparişin irsaliyesinden geldi. Siparişteki “Teslim ve irsaliye”den düzeltin, burası kendiliğinden değişir.', degismez: 'Bu kayıt düzeltilemez, yeni kayıt girin.', ikiKez: 'Aynı firma iki kez yazılmış.', iptalinIptali: 'İptal kaydı yeniden iptal edilemez; doğru tutarı yeni kayıt olarak girin.' };
const hata = v => HATA[v && v.hata] || 'Bağlantı kurulamadı, tekrar deneyin.';
const tl = k => { const a = Math.abs(k); return (k < 0 ? '−' : '') + Math.floor(a / 100).toLocaleString('tr-TR') + ',' + String(a % 100).padStart(2, '0') + ' TL'; };
const tarihYaz = t => /^\d{4}-\d\d-\d\d/.test(t || '') ? `${t.slice(8, 10)}.${t.slice(5, 7)}.${t.slice(0, 4)}` : '';
const bugun = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const norm = s => String(s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[^a-z0-9çğöşü]+/g, ' ').trim(); // sunucudaki uyNorm ile aynı
const kod = on => on + Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(5)), x => (x % 36).toString(36)).join('');
// "1.250,50", "1250,5", "1.250", "1250.50" kabul edilir; başka her yazılış reddedilir. Sonuç kuruş (tam sayı) ya da null.
function kurus(s) {
  s = String(s).replace(/\s|TL|₺/gi, '');
  const m = s.match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/) || s.match(/^(\d+)\.(\d{1,2})$/);
  if (!m) return null;
  const k = Number(m[1].replace(/\./g, '')) * 100 + Number((m[2] || '0').padEnd(2, '0'));
  return Number.isSafeInteger(k) && k > 0 && k <= 1000000000 ? k : null;
}
const bekle = async (b, is) => { const y = b.textContent; b.disabled = true; b.textContent = 'Bekleyin…'; try { return await is(); } catch (e) { return {}; } finally { b.disabled = false; b.textContent = y; } };
const iki = (b, yazi) => { if (b.classList.contains('emin')) return true; const y = b.textContent; b.classList.add('emin'); b.textContent = yazi; setTimeout(() => { b.classList.remove('emin'); if (b.textContent === yazi) b.textContent = y; }, 5000); return false; };

Object.assign(window.PANEL, { kurus, tl, tarihYaz, bugun, norm, bekle, iki }); // takip.js kullanır
// "0" da olabilen, başına − konabilen tutar (bakiye ayarlamak için). Sonuç kuruş ya da null.
function bakiyeOku(s) { s = String(s).trim(); const eksi = /^[-−]/.test(s), y = s.replace(/^[-−]\s*/, ''); if (/^0+(,0{1,2})?$/.test(y)) return 0; const k = kurus(y); return k == null ? null : eksi ? -k : k; }
const bakYaz = k => tl(k).replace(' TL', '');

// ---- Üyeler ----
let U = { uyeler: [], cariler: [], hatirlatma: null }, uVar = false, uYer = '', ara = '';
function uyeAl(v) { if (!v || !v.ok) return false; U = v; uVar = true; P.sakla('uye', v); const n = v.uyeler.filter(u => u.durum === 'Bekliyor').length + (v.talepler || []).length + baglanacak(v).length; $('uyeSay').hidden = !n; $('uyeSay').textContent = n; document.dispatchEvent(new Event('uyeler-geldi')); return true; }
P.talepler = () => U.talepler || [];
// Siparişi teslim edilmiş ama hesap durumunu göremeyen onaylı üyeler. Sunucu emin olamadığında bağlamayı Ömer'e bırakır.
function baglanacak(v) { return v.uyeler.filter(u => u.oneri && v.cariler.some(c => c.no === u.oneri)); }
P.uyeTazele = () => onHazirla();
const uyeYukle = async () => { if (!girildi()) return false; try { return uyeAl(await gonder({ islem: 'panelUyeler' })); } catch (e) { return false; } };
// Panel açılır açılmaz üyeler ve cariler arkadan alınır; sayfalarına girildiğinde hazır olurlar.
const onHazirla = async () => { if (await uyeYukle()) listeAl(); };
document.addEventListener('panel-acildi', onHazirla); setInterval(() => { if (!document.hidden && !P.acik('uyeler') && !P.acik('cari')) onHazirla(); }, 300000);
const TAG = { Bekliyor: ['bek', 'Onay bekliyor'], 'Onaylı': ['', 'Onaylı'], 'Kapalı': ['kap', 'Kapalı'] }, tag = d => `<span class="utag ${TAG[d][0]}">${TAG[d][1]}</span>`;
P.sayfaEkle('uyeler', 'uyelerD', 'Üyeler', 'uyelerAc', async no => {
  uYer = no; const ciz = () => no ? uyeAc(no) : uyeListe(); if (uVar) ciz(); else $('uyelerDI').innerHTML = P.iskelet;
  const once = JSON.stringify(U), vardi = uVar; P.durum('uyeler', 'Güncelleniyor…');
  if (!await uyeYukle()) { P.durum('uyeler', vardi ? 'Güncellenemedi, eski bilgi görünüyor' : ''); if (!vardi && P.acik('uyeler')) { $('uyelerDI').innerHTML = `<p class="uyari">${hata()}</p><div><button type="button" class="btn" id="uTekrar">Tekrar dene</button></div>`; $('uTekrar').addEventListener('click', () => P.git('uyeler', no)); } return; }
  P.guncel('uyeler'); if (!P.acik('uyeler') || uYer !== no) return;
  if (!vardi) ciz(); else if (!no && JSON.stringify(U) !== once) yerinde('uAra', uyeListe);
});
// Yeniden çizerken arama kutusundaki imleci korur.
function yerinde(id, ciz) { const a = $(id), o = a && document.activeElement === a ? a.selectionStart : null; ciz(); if (o != null && $(id)) { $(id).focus({ preventScroll: true }); $(id).setSelectionRange(o, o); } }
$('uyelerAc').addEventListener('click', () => { ara = ''; P.git('uyeler'); });
function uyeListe() {
  const h = U.hatirlatma || {}, y = h.yarin;
  $('uyelerDI').innerHTML = `${talepKutu()}${baglaKutu()}<div class="ukutu"><div class="satir" style="justify-content:space-between"><b>🔔 Sipariş hatırlatması ${h.kapali ? 'durduruldu' : 'çalışıyor'}</b><button type="button" class="btn" id="hatDur">${h.kapali ? 'Yeniden başlat' : 'Durdur'}</button></div>
    <p class="meta">${y ? `Yarın ${esc(y.gun)} teslimatı var. Hatırlatması açık olup henüz sipariş vermeyenler: ${h.siparissiz.length ? h.siparissiz.map(x => `<b>${esc(x.firma)}</b>`).join(', ') : 'yok'}.` : 'Yarın teslimat yok, bugün hatırlatma gitmez.'} ${h.son && h.son.tarih ? `Son gönderim: ${esc(h.son.gun)} ${esc(h.son.tarih)} için ${h.son.gonderilen} üyeye.` : ''} Bayram ya da izin günlerinde durdurabilirsiniz.</p></div>
    <input class="t" id="uAra" type="search" placeholder="Ad, firma ya da telefon ara" aria-label="Üye ara" value="${esc(ara)}"><div class="uliste" id="uListe"></div>
    <div class="ukutu"><div class="satir" style="justify-content:space-between"><b>⭐ Sınırsız sipariş hesabı</b><button type="button" class="btn" id="ozAc" aria-expanded="false">+ Hesap aç</button></div>
      <p class="meta">Sistemi kullanmayan müşterilerin siparişini kendi telefonundan giren kişi için. İstediği kadar sipariş girer; sınır, bot kontrolü ve bekleme kutusu uygulanmaz, siparişler doğrudan listeye düşer.</p>
      <form class="ic" id="ozForm" style="padding:0;max-height:none" novalidate hidden><div class="iki2"><label class="f">Ad soyad<input class="t" name="ad" maxlength="80" autocomplete="off"></label><label class="f">Cep telefonu<input class="t" name="telefon" inputmode="tel" autocomplete="off" placeholder="05xx xxx xx xx"></label></div><p class="uyari" id="ozHata" role="alert" hidden></p><div class="satir"><button type="submit" class="btn dolu">Hesabı aç</button></div></form></div>`;
  uyeSatirlar();
  $('ozAc').addEventListener('click', e => { const f = $('ozForm'); f.hidden = !f.hidden; e.currentTarget.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) f.elements.ad.focus(); });
  $('ozForm').addEventListener('submit', async e => {
    e.preventDefault(); const x = e.target.elements, v = await bekle(e.target.querySelector('[type=submit]'), () => gonder({ islem: 'panelOzelHesap', ad: x.ad.value.trim(), telefon: x.telefon.value.trim() }));
    if (!uyeAl(v)) { $('ozHata').hidden = false; $('ozHata').textContent = v.hata === 'telefonVar' ? 'Bu telefonla zaten üyelik var. Listeden o üyeyi açıp “Sınırsız sipariş hesabı” kutusunu işaretleyin.' : hata(v); return; }
    uyeAc(v.no, '✓ Hesap açıldı. Aşağıdaki şifreyi gönderin.'); $('uSonuc').innerHTML = sifreYaz(v); $('uSonuc').scrollIntoView({ block: 'center' });
  });
  $('uAra').addEventListener('input', e => { ara = e.target.value; uyeSatirlar(); });
  $('hatDur').addEventListener('click', async e => { const v = await bekle(e.target, () => gonder({ islem: 'panelHatirlatma', kapali: !h.kapali })); if (v.ok) { U.hatirlatma = v.hatirlatma; uyeListe(); } });
}
// Şifresini unutup talep oluşturan müşteriler: "Şifre ver" üyenin sayfasını açar, geçici şifre oradan WhatsApp'la gönderilir.
function talepKutu() {
  const l = P.talepler(); if (!l.length) return '';
  return `<div class="ukutu talep"><b>🔑 Şifre talepleri (${l.length})</b>${l.map(t => `<div class="ttalep"><span><b>${esc(t.firma || 'Bu numarayla üye yok')}</b><br><span class="meta">${t.ad ? esc(t.ad) + ' · ' : ''}${esc(t.telefon)} · ${tarihYaz(t.tarih)}${t.uye ? '' : ' · Numarasını yanlış yazmış olabilir'}</span></span><span class="satir">${t.uye ? `<button type="button" class="btn dolu" data-tver="${esc(t.uye)}">Şifre ver</button>` : ''}<button type="button" class="btn sade" data-tsil="${esc(t.no)}">Kapat</button></span></div>`).join('')}</div>`;
}
$('uyelerDI').addEventListener('click', async e => {
  const v = e.target.closest('[data-tver]'), s = e.target.closest('[data-tsil]');
  if (v) { uyeAc(v.dataset.tver); $('uSifre').scrollIntoView({ block: 'center' }); $('uSifre').focus({ preventScroll: true }); }
  if (s) { if (!iki(s, 'Emin misiniz?')) return; if (uyeAl(await bekle(s, () => gonder({ islem: 'panelTalepSil', no: s.dataset.tsil })))) uyeListe(); }
});
function baglaKutu() {
  const l = baglanacak(U); if (!l.length) return '';
  return `<div class="ukutu talep"><b>💰 Hesap durumunu göremeyen üyeler (${l.length})</b><p class="meta">Siparişleri teslim edildi, borçları yazıldı. Doğru firmaysa bağlayın, müşteri borcunu ve ödemelerini telefonunda görsün.</p>${l.map(u => `<div class="ttalep"><span><b>${esc(u.firma)}</b><br><span class="meta">${esc(u.ad)} · ${esc(u.telefon)}<br>Göreceği hesap: ${esc(U.cariler.find(c => c.no === u.oneri).firma)}</span></span><span class="satir"><button type="button" class="btn dolu" data-bagla="${esc(u.no)}">Hesabını göster</button><button type="button" class="btn sade" data-uye="${esc(u.no)}">Üyeye bak</button></span></div>`).join('')}<p class="uyari" id="bagHata" hidden></p></div>`;
}
$('uyelerDI').addEventListener('click', async e => {
  const b = e.target.closest('[data-bagla]'); if (!b || !iki(b, 'Emin misiniz?')) return;
  const u = U.uyeler.find(x => x.no === b.dataset.bagla), v = await bekle(b, () => gonder({ islem: 'panelUyeCari', no: u.no, cari: u.oneri }));
  if (uyeAl(v)) { uyeListe(); P.bant(`✓ ${u.firma} artık hesap durumunu görüyor.`); listeAl(); } else { $('bagHata').hidden = false; $('bagHata').textContent = v.hata === 'cari' ? 'Bu arada kayıt değişmiş, sayfayı yenileyin.' : hata(v); }
});
function uyeSatirlar() {
  const q = norm(ara), sira = { Bekliyor: 0, 'Onaylı': 1, 'Kapalı': 2 };
  const l = U.uyeler.filter(u => !q || norm(`${u.ad} ${u.firma} ${u.telefon}`).includes(q)).sort((a, b) => sira[a.durum] - sira[b.durum]);
  $('uListe').innerHTML = l.map(u => `<button type="button" class="usatir" data-uye="${esc(u.no)}"><b>${esc(u.yetki ? u.ad : u.firma)}</b>${u.yetki && u.durum === 'Onaylı' ? '<span class="utag">⭐ Sınırsız hesap</span>' : tag(u.durum)}<span class="meta">${esc(u.yetki ? u.firma : u.ad)} · ${esc(u.telefon)} · ${u.siparis} sipariş${u.hatirlatma ? ' · 🔔' : ''}</span><span class="meta">${u.cari === 'yok' ? 'Hesap durumu gösterilmiyor' : u.cari ? '💰 Hesabını görüyor' : ''}</span></button>`).join('') || `<p class="meta">${q ? 'Bu aramaya uyan üye yok.' : 'Henüz üye yok. Müşteriler sipariş sayfasındaki “Üye girişi” düğmesinden üye olur.'}</p>`;
}
$('uyelerDI').addEventListener('click', e => { const b = e.target.closest('[data-uye]'); if (b) { uyeAc(b.dataset.uye); scrollTo(0, 0); } });
const sifreYaz = v => `<p>Geçici şifre: <b style="font-size:22px;letter-spacing:1px">${esc(v.sifre)}</b></p><p class="meta">Bir daha gösterilmez. Girince kendi şifresini belirler.</p><a class="btn dolu" style="display:inline-grid;place-items:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/9${esc(v.telefon)}?text=${encodeURIComponent(`Merhaba, sipariş sayfası için geçici şifreniz: ${v.sifre}\nGirdikten sonra kendi şifrenizi belirleyebilirsiniz: https://siparis.ciceksebzemeyve.com`)}">WhatsApp'tan gönder</a>`;
function uyeAc(no, mesaj) {
  const u = U.uyeler.find(x => x.no === no); if (!u) { uYer = ''; P.yer('uyeler'); return uyeListe(); }
  uYer = no; P.yer('uyeler', no);
  const uygun = !u.cari && U.cariler.find(c => norm(c.firma) === norm(u.firma));
  $('uyelerDI').innerHTML = `<div><button type="button" class="btn sade" id="uGeri">← Tüm üyeler</button></div>
    <div class="satir" style="justify-content:space-between"><h3>${esc(u.firma)}</h3>${tag(u.durum)}</div>
    ${u.durum === 'Bekliyor' ? `<p class="uyari">Onaylamadan önce: müşteri WhatsApp'tan <b>${esc(u.kod)}</b> kodunu, buradaki telefon numarasından (<b>${esc(u.telefon)}</b>) göndermiş olmalı. Böylece başkası bu firmanın hesabını göremez.</p>` : ''}
    <form class="ic" style="padding:0;max-height:none" id="uForm" novalidate><div class="iki2">
      <label class="f">Ad soyad<input class="t" name="ad" maxlength="80" value="${esc(u.ad)}"></label><label class="f">Firma adı<input class="t" name="firma" maxlength="120" value="${esc(u.firma)}"></label>
      <label class="f">Telefon<input class="t" name="telefon" inputmode="tel" value="${esc(u.telefon)}"></label><label class="f">E-posta<input class="t" name="eposta" type="email" maxlength="120" value="${esc(u.eposta)}"></label>
      <label class="f">Adres<input class="t" name="adres" maxlength="300" value="${esc(u.adres)}"></label><label class="f">Vergi dairesi / no<input class="t" name="vergi" maxlength="120" value="${esc(u.vergi)}"></label>
      <label class="f">Durum<select class="t" name="durum">${['Bekliyor', 'Onaylı', 'Kapalı'].map(d => `<option value="${d}"${d === u.durum ? ' selected' : ''}>${TAG[d][1]}</option>`).join('')}</select></label>
      <label class="f">Göreceği cari hesap<select class="t" name="cari"><option value="">Teslim edilince kendiliğinden bağlanır</option><option value="yok"${u.cari === 'yok' ? ' selected' : ''}>Gösterme (müşteri bakiye görmez)</option>${U.cariler.slice().sort((a, b) => a.firma.localeCompare(b.firma, 'tr')).map(c => `<option value="${esc(c.no)}"${c.no === u.cari ? ' selected' : ''}>${esc(c.firma)}</option>`).join('')}</select></label></div>
      ${uygun ? `<p class="meta">Aynı adla bir cari var: <button type="button" class="duz" id="uUygun">“${esc(uygun.firma)}” carisini seç</button></p>` : ''}
      <label class="f">Kendinize not (müşteri görmez)<input class="t" name="not" maxlength="300" value="${esc(u.not)}"></label>
      <label class="uyetki"><input type="checkbox" name="yetki"${u.yetki ? ' checked' : ''}><span><b>⭐ Sınırsız sipariş hesabı</b><br><span class="meta">Başka müşterilerin adına istediği kadar sipariş girer. Yalnız güvendiğiniz kişiye verin: bütün firma adlarını görür.</span></span></label>
      <p class="uyari" id="uHata" hidden></p><p class="uiyi" id="uIyi" role="status">${mesaj || ''}</p>
      <div class="satir"><button type="submit" class="btn dolu">${u.durum === 'Bekliyor' ? 'Kaydet' : 'Değişiklikleri kaydet'}</button>${u.durum === 'Bekliyor' ? '<button type="button" class="btn dolu" id="uOnay">✓ Onayla ve kaydet</button>' : ''}</div></form>
    <div class="ukutu"><p class="meta">Üyelik: ${tarihYaz(u.tarih)} · Son giriş: ${tarihYaz(u.giris)} · ${u.siparis} sipariş${u.sonSiparis ? ` (son: ${tarihYaz(u.sonSiparis)})` : ''} · Hatırlatma: ${u.hatirlatma ? `açık (${esc(u.gunler.join(', '))})${u.bildirim ? ', telefona bildirim' : u.eposta ? ', e-posta' : ''}` : 'kapalı'}</p>
      <div class="satir"><button type="button" class="btn" id="uSifre">🔑 Şifresini unuttu, geçici şifre ver</button><button type="button" class="btn kalici" id="uSil">Üyeliği sil</button></div><div id="uSonuc" role="status"></div></div>`;
  const f = $('uForm'), x = f.elements;
  $('uGeri').addEventListener('click', () => P.git('uyeler', '', true));
  if ($('uUygun')) $('uUygun').addEventListener('click', () => { x.cari.value = uygun.no; });
  const kaydet = async b => { $('uHata').hidden = true; $('uIyi').textContent = ''; const v = await bekle(b, () => gonder({ islem: 'panelUyeKaydet', no, yetki: x.yetki.checked, ...Object.fromEntries(['ad', 'firma', 'telefon', 'eposta', 'adres', 'vergi', 'durum', 'cari', 'not'].map(k => [k, x[k].value.trim()])) })); if (uyeAl(v)) { uyeAc(no, '✓ Kaydedildi.'); listeAl(); } else { $('uHata').hidden = false; $('uHata').textContent = hata(v); } };
  f.addEventListener('submit', e => { e.preventDefault(); kaydet(f.querySelector('[type=submit]')); });
  if ($('uOnay')) $('uOnay').addEventListener('click', e => { x.durum.value = 'Onaylı'; kaydet(e.target); });
  $('uSifre').addEventListener('click', async e => {
    if (!iki(e.target, 'Eski şifresi iptal olacak, emin misiniz?')) return;
    const v = await bekle(e.target, () => gonder({ islem: 'panelUyeSifre', no }));
    if (v.ok) uyeAl({ ...U, ok: true, talepler: P.talepler().filter(t => t.uye !== no) });
    $('uSonuc').innerHTML = v.ok ? sifreYaz(v) : `<p class="uyari">${hata(v)}</p>`;
  });
  $('uSil').addEventListener('click', async e => {
    if (!iki(e.target, 'Bilgileri tamamen silinecek, emin misiniz?')) return;
    const v = await bekle(e.target, () => gonder({ islem: 'panelUyeSil', no })); if (uyeAl(v)) { listeAl(); P.git('uyeler', '', true); } else $('uSonuc').innerHTML = `<p class="uyari">${hata(v)}</p>`;
  });
}

// ---- Cari hesap ----
// CL: son alınan cari listesi. eski: borç değişti, yenisi gelene kadar CL'deki rakamlar gösterilmez.
let CL = P.saklanan('cari'), H = {}, eski = false, cYer = '', cSira = 0, cAra = '', cKapali = false, cSec = null, // cSec: "Cari sil"e basılınca seçilen cari numaraları
   alSaat = 0;
const clAl = v => { CL = v; P.sakla('cari', v); U.cariler = v.cariler; document.dispatchEvent(new Event('cari-geldi')); return v; };
async function listeAl() { if (!girildi()) return {}; let v = {}; try { v = await gonder({ islem: 'cariListe' }); } catch (e) {} if (v.ok) { eski = false; clAl(v); } return v; }
// Excel ekranı firmaların bakiyesini buradan alır. eski: borç az önce değişti, elde güncel rakam yok.
P.cariElde = () => ({ cariler: CL && !eski ? CL.cariler : null, saglam: !CL || !CL.hatalar.length, uyeler: U.uyeler });
P.cariTazele = listeAl;
document.addEventListener('borc-degisti', () => { eski = true; H = {}; P.sakla('cari', null); clearTimeout(alSaat); alSaat = setTimeout(listeAl, 1500); });
document.addEventListener('panel-kapandi', () => { CL = null; H = {}; uVar = false; U = { uyeler: [], cariler: [], hatirlatma: null }; ['uyelerDI', 'cariDI'].forEach(i => { $(i).innerHTML = ''; }); });
const TUR = { devir: 'Devir', borc: 'Teslimat', odeme: 'Ödeme', iade: 'İade', iptal: 'İptal', duzeltme: 'Düzeltme' };
const bak = k => `<span class="cbak ${k > 0 ? 'bo' : k < 0 ? 'al' : ''}">${tl(Math.abs(k))}<br><small class="meta">${k > 0 ? 'bize borçlu' : k < 0 ? 'alacaklı' : 'borcu yok'}</small></span>`;
P.sayfaEkle('cari', 'cariD', 'Cari hesap', 'cariAc', a => a === 'toplu' ? topluAc() : a ? cariAc(a) : cariYukle());
$('cariAc').addEventListener('click', () => { cAra = ''; cSec = null; P.git('cari'); });
const cariHata = (v, yine) => { $('cariDI').innerHTML = `<p class="uyari">${hata(v)}</p><div><button type="button" class="btn" id="cTekrar">Tekrar dene</button></div>`; $('cTekrar').addEventListener('click', yine); };
// Eldeki liste hemen çizilir; yenisi gelince yalnız rakamlar ve satırlar değişir, yazılan yazı bozulmaz.
async function cariYukle() {
  cYer = ''; const bu = ++cSira, hazir = CL && !eski; if (hazir) cariListe(); else $('cariDI').innerHTML = P.iskelet;
  P.durum('cari', 'Güncelleniyor…'); const v = await listeAl(); if (v.ok) P.guncel('cari'); else P.durum('cari', hazir ? 'Güncellenemedi, eski bilgi görünüyor' : '');
  if (bu !== cSira) return; if (v.ok) hazir ? cariSatirlar() : cariListe(); else if (!hazir) cariHata(v, cariYukle);
}
async function topluAc() {
  cYer = 'toplu'; const bu = ++cSira; if (CL && !eski) return topluBorc(); $('cariDI').innerHTML = P.iskelet; P.durum('cari', 'Güncelleniyor…'); const v = await listeAl(); if (v.ok) P.guncel('cari'); else P.durum('cari', '');
  if (bu === cSira) v.ok ? topluBorc() : cariHata(v, topluAc);
}
const bozuk = l => l && l.length ? `<div class="uyari"><b>⚠️ Google tablosunda elle değiştirilmiş kayıt var.</b> Bakiyeler yanlış olabilir, bu yüzden yeni kayıt kapatıldı ve müşterilere rakam gösterilmiyor. Tabloyu açıp Dosya > Sürüm geçmişi'nden değişiklikten önceki hâline dönün.<ul class="chatlar">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
function cariListe() {
  $('cariDI').innerHTML = `<div id="cBoz"></div><div class="cbuyuk"><span>Toplam alacağımız</span><span id="cTop"></span></div>
    <div class="satir"><input class="t" id="cAra" type="search" placeholder="Firma ara" aria-label="Firma ara" style="flex:1;min-width:180px" value="${esc(cAra)}"><button type="button" class="btn dolu" id="cYeni">+ Yeni cari</button><button type="button" class="btn" id="cToplu">Borçları toplu gir</button><button type="button" class="btn" id="cSil" aria-pressed="false">🗑 Cari sil</button></div><div id="cSilK"></div>
    <form class="ukutu" id="cYeniF" hidden novalidate><label class="f">Firma adı<input class="t" id="cFirma" maxlength="120" autocomplete="off"></label><p class="meta">Borcu varsa açtıktan sonra “Borcu düzenle” ile yazın.</p><p class="uyari" id="cYeniH" hidden></p><div class="satir"><button type="submit" class="btn dolu">Cariyi aç</button></div></form>
    <div class="uliste" id="cListe"></div><label class="meta" id="cKapK"><input type="checkbox" id="cKap"${cKapali ? ' checked' : ''}> Kapalı carileri de göster</label><div id="cSilinen"></div>`;
  cariSatirlar();
  $('cAra').addEventListener('input', e => { cAra = e.target.value; cariSatirlar(); });
  $('cKap').addEventListener('change', e => { cKapali = e.target.checked; cariSatirlar(); });
  $('cSil').addEventListener('click', () => { cSec = cSec ? null : new Set(); cSor = false; cariSatirlar(); });
  $('cToplu').addEventListener('click', () => P.git('cari', 'toplu'));
  $('cYeni').addEventListener('click', () => { $('cYeniF').hidden = false; $('cFirma').focus(); });
  const id = kod('C').slice(0, 19);
  $('cYeniF').addEventListener('submit', async e => { e.preventDefault(); $('cYeniH').hidden = true; const v = await bekle(e.target.querySelector('[type=submit]'), () => gonder({ islem: 'cariEkle', id, firma: $('cFirma').value })); if (v.ok) { clAl(v); cariAc(id); } else { $('cYeniH').hidden = false; $('cYeniH').textContent = hata(v); } });
}
// İlk borçlar: bütün cariler ve siparişlerde adı geçip carisi olmayan firmalar tek ekranda; yalnız değişenler gönderilir.
function topluBorc() {
  const l = CL.cariler.filter(c => c.durum !== 'Kapalı').map(c => ({ cari: c.no, firma: c.firma, bakiye: c.bakiye })), var_ = new Set(CL.cariler.map(c => norm(c.firma)));
  window.PANEL.siparisler().forEach(s => { const k = norm(s.firma || ''); if (k && !var_.has(k)) { var_.add(k); l.push({ firma: s.firma.trim(), bakiye: 0, yeni: true }); } });
  l.sort((a, b) => a.firma.localeCompare(b.firma, 'tr'));
  $('cariDI').innerHTML = `<div><button type="button" class="btn sade" id="bGeri">← Tüm cariler</button></div><h3>Borçları toplu gir</h3><p class="meta">Her firmanın bugünkü toplam borcunu yazın. Boş bıraktıklarınız değişmez. Müşteri sizden alacaklıysa başına eksi koyun: -500. “Cari açılacak” yazanlar siparişlerden bulundu; tutar yazarsanız carisi açılır.</p>
    <form id="bForm" novalidate><div id="bL"></div><div class="satir" style="margin-top:10px"><button type="button" class="btn" id="bEk">+ Başka firma</button></div><p class="uyari" id="bH" hidden></p><div id="bO"></div><div class="satir" style="margin-top:12px"><button type="submit" class="btn dolu">Devam</button></div></form>`;
  const satir = (c, i) => `<div class="btop" data-i="${i}"><span>${c.elle ? '<input class="t" style="text-align:left" data-firma placeholder="Firma adı" maxlength="120" aria-label="Firma adı">' : `<b>${esc(c.firma)}</b>`}<small class="meta">${c.yeni ? 'cari açılacak' : `şu an ${tl(c.bakiye)}`}</small></span><input class="t" inputmode="text" data-tut placeholder="${bakYaz(c.bakiye)}" aria-label="${esc(c.firma || 'Yeni firma')} borcu" autocomplete="off"></div>`;
  $('bL').innerHTML = l.map(satir).join('') || '<p class="meta">Henüz firma yok, “Başka firma” ile ekleyin.</p>';
  $('bGeri').addEventListener('click', () => P.git('cari', '', true));
  $('bEk').addEventListener('click', () => { l.push({ firma: '', bakiye: 0, yeni: true, elle: true }); $('bL').insertAdjacentHTML('beforeend', satir(l[l.length - 1], l.length - 1)); $('bL').lastElementChild.querySelector('input').focus(); });
  const goster = m => { $('bH').hidden = !m; $('bH').textContent = m || ''; };
  $('bL').addEventListener('input', e => { const r = e.target.closest('.btop'), t = r.querySelector('[data-tut]').value.trim(); r.classList.toggle('deg', !!t && bakiyeOku(t) != null); $('bO').innerHTML = ''; goster(''); });
  let g = null;
  $('bForm').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('bForm').querySelector('[type=submit]');
    if (!$('bO').innerHTML) {
      g = []; for (const r of $('bL').querySelectorAll('.btop')) { const c = l[+r.dataset.i], t = r.querySelector('[data-tut]').value.trim(), ad = c.elle ? r.querySelector('[data-firma]').value.trim() : c.firma; if (!t) continue; const h = bakiyeOku(t); if (!ad) return goster('Tutar yazdığınız satırda firma adı eksik.'); if (h == null) return goster(`${ad}: tutarı 1250 ya da 1.250,50 şeklinde yazın.`); if (h !== c.bakiye || c.yeni) g.push({ ...(c.cari ? { cari: c.cari } : {}), firma: ad, hedef: h, beklenen: c.bakiye }); }
      if (!g.length) return goster('Değişen borç yok.');
      $('bO').innerHTML = `<div class="conay"><b>${g.length} firmanın borcu değişecek</b><div class="eskiyeni">${g.map(x => `<span>${esc(x.firma)}</span><b>${tl(x.beklenen)} yerine ${tl(x.hedef)}</b>`).join('')}</div></div>`; b.textContent = '✓ Doğru, kaydet'; $('bO').scrollIntoView({ block: 'end' }); return;
    }
    const v = await bekle(b, () => gonder({ islem: 'cariBakiye', satirlar: g, aciklama: '' }));
    if (v.ok) { clAl(v); H = {}; cYer = ''; cSira++; P.yer('cari'); cariListe(); scrollTo(0, 0); $('cariDI').insertAdjacentHTML('afterbegin', `<p class="uiyi" role="status">✓ ${v.yazilan} firmanın borcu kaydedildi.</p>`); return; }
    $('bO').innerHTML = ''; b.textContent = 'Devam';
    if (v.hata === 'bakiyeDegisti') { clAl({ ...v, ok: true }); goster(`Bu sırada bakiyesi değişen firma var: ${v.firmalar.join(', ')}. Hiçbiri kaydedilmedi; listeyi yeniden açıp tekrar girin.`); } else goster((v.firma ? v.firma + ': ' : '') + hata(v));
  });
}
// "Cari sil": satırlar seçilebilir olur, seçilenler borçlarıyla birlikte bir kez daha gösterilip silinir. Silinen cari geri alınabilir.
let cSor = false;
function silKutu(mesaj) {
  const k = $('cSilK'), l = cSec ? CL.cariler.filter(c => cSec.has(c.no)) : []; $('cSil').textContent = cSec ? 'Vazgeç' : '🗑 Cari sil'; $('cSil').setAttribute('aria-pressed', String(!!cSec)); $('cSil').hidden = !CL.cariler.length;
  if (!cSec) { k.innerHTML = mesaj ? `<p class="uiyi" role="status">${mesaj}</p>` : ''; return; }
  k.innerHTML = `<div class="conay csil">${mesaj ? `<p class="uyari" style="margin:0">${mesaj}</p>` : ''}${!l.length ? '<b>Silinecek carileri aşağıdan seçin.</b>' : !cSor ? `<div class="satir"><button type="button" class="btn kalici" data-csor>Seçilenleri sil (${l.length})</button></div>` :
    `<b>${l.length === 1 ? 'Bu cari silinsin mi?' : `Bu ${l.length} cari silinsin mi?`}</b><div class="eskiyeni">${l.map(c => `<span>${esc(c.firma)}${c.uyeler.length ? '<br><small class="meta">Üye artık hesap durumunu göremez</small>' : ''}</span><b>${c.bakiye ? `${tl(Math.abs(c.bakiye))} ${c.bakiye > 0 ? 'borcu var' : 'alacağı var'}` : 'borcu yok'}</b>`).join('')}</div><p class="meta">Toplam alacağınızdan çıkar, teslimatları Faturalar'da görünmez. En alttaki “Silinen cariler”den geri alabilirsiniz.</p><div class="satir"><button type="button" class="btn kalici" data-csil>Evet, sil</button><button type="button" class="btn sade" data-cvaz>Vazgeç</button></div>`}</div>`;
}
$('cariDI').addEventListener('change', e => { const b = e.target.closest('[data-csec]'); if (!b || !cSec) return; b.checked ? cSec.add(b.dataset.csec) : cSec.delete(b.dataset.csec); cSor = false; silKutu(); });
$('cariDI').addEventListener('click', async e => {
  const b = e.target.closest('[data-csor],[data-csil],[data-cvaz],[data-cgeri]'); if (!b) return;
  if ('csor' in b.dataset) { cSor = true; silKutu(); return $('cSilK').scrollIntoView({ block: 'center' }); }
  if ('cvaz' in b.dataset) { cSec = null; cSor = false; return cariSatirlar(); }
  if (b.dataset.cgeri) {
    const v = await bekle(b, () => gonder({ islem: 'cariGeriAl', no: b.dataset.cgeri }));
    if (v.ok) { clAl(v); cariSatirlar('✓ Cari geri alındı.'); P.cariDegisti(); $('cSilK').scrollIntoView({ block: 'center' }); } else { const p = $('cSilinen').querySelector('[data-h]'); p.hidden = false; p.textContent = v.hata === 'firmaVar' ? 'Aynı adla yeni bir cari açılmış. Önce onun adını değiştirin ya da silin.' : hata(v); } return;
  }
  const l = CL.cariler.filter(c => cSec.has(c.no)), v = await bekle(b, () => gonder({ islem: 'cariSil', cariler: l.map(c => ({ no: c.no, beklenen: c.bakiye })) }));
  if (v.ok) { clAl(v); H = {}; cSec = null; cSor = false; cariSatirlar(`✓ ${l.length === 1 ? esc(l[0].firma) + ' silindi.' : l.length + ' cari silindi.'}`); P.cariDegisti(); return; }
  cSor = false; if (v.hata === 'bakiyeDegisti') { clAl({ ...v, ok: true }); cariSatirlar(); silKutu('Bu sırada borcu değişen cari var, hiçbiri silinmedi. Rakamlara yeniden bakın.'); } else silKutu(hata(v));
});
// Silinen ya da geri alınan cari üyeleri, teslimatları ve faturaları da etkiler.
P.cariDegisti = () => { uyeYukle(); document.dispatchEvent(new Event('cari-degisti')); };
function cariSatirlar(mesaj) {
  if (!$('cListe')) return; $('cBoz').innerHTML = bozuk(CL.hatalar); $('cBoz').hidden = !CL.hatalar.length; $('cTop').innerHTML = bak(CL.toplam); $('cKapK').hidden = !CL.cariler.some(c => c.durum === 'Kapalı');
  const q = norm(cAra), l = CL.cariler.filter(c => (cKapali || c.durum !== 'Kapalı' || c.bakiye) && (!q || norm(c.firma).includes(q))).sort((a, b) => b.bakiye - a.bakiye || a.firma.localeCompare(b.firma, 'tr'));
  if (cSec) [...cSec].forEach(n => { if (!CL.cariler.some(c => c.no === n)) cSec.delete(n); }); silKutu(mesaj);
  const sl = CL.silinen || []; $('cSilinen').innerHTML = sl.length ? `<details class="ukutu"><summary><b>Silinen cariler (${sl.length})</b></summary><p class="uyari" data-h hidden></p>${sl.map(c => `<div class="ttalep"><span><b>${esc(c.firma)}</b><br><span class="meta">${c.bakiye ? `${tl(Math.abs(c.bakiye))} ${c.bakiye > 0 ? 'borcu vardı' : 'alacağı vardı'}` : 'borcu yoktu'}</span></span><button type="button" class="btn" data-cgeri="${esc(c.no)}">Geri al</button></div>`).join('')}</details>` : '';
  $('cListe').innerHTML = l.map(c => `${cSec ? `<label class="usatir csecim"><input type="checkbox" data-csec="${esc(c.no)}"${cSec.has(c.no) ? ' checked' : ''}>` : `<button type="button" class="usatir" data-cari="${esc(c.no)}">`}<span><b>${esc(c.firma)}</b>${c.durum === 'Kapalı' ? ' <span class="utag kap">Kapalı</span>' : ''}<br><span class="meta">${c.sonOdeme ? `Son ödeme ${tarihYaz(c.sonOdeme)}` : 'Ödeme kaydı yok'}${c.uyeler.length ? ` · 👥 ${esc(c.uyeler.join(', '))}` : ''}</span></span>${bak(c.bakiye)}${cSec ? '</label>' : '</button>'}`).join('') || `<p class="meta">${q ? 'Bu aramaya uyan cari yok.' : 'Henüz cari yok. “Yeni cari” ile ilk firmayı açın.'}</p>`;
}
$('cariDI').addEventListener('click', e => { const b = e.target.closest('[data-cari]'); if (b) cariAc(b.dataset.cari); });
// Firma adı ve borcu listeden hemen gelir, yeni kayıt girilebilir; hareketler arkadan eklenir.
async function cariAc(no, mesaj) {
  P.yer('cari', no); cYer = no; const ben = ++cSira;
  const satir = () => CL.cariler.find(x => x.no === no);
  if (!CL || eski || !satir()) { $('cariDI').innerHTML = P.iskelet; const v = await listeAl(); if (ben !== cSira) return; if (!v.ok || !satir()) return cariHata(v.ok ? { hata: 'bulunamadi' } : v, () => v.ok ? P.git('cari') : cariAc(no, mesaj)); }
  const s = satir(), elde = H[no] && H[no].bakiye === s.bakiye && H[no].firma === s.firma ? H[no] : { ok: true, no, firma: s.firma, bakiye: s.bakiye, saglam: !CL.hatalar.length, hareketler: null };
  const taze = cariCiz({ ...elde }, mesaj), bu = cSira; if (P.acik('cari')) scrollTo(0, 0);
  P.durum('cari', 'Güncelleniyor…'); let v = {}; try { v = await gonder({ islem: 'cariHareketler', no }); } catch (e) {}
  if (v.ok) { H[no] = v; P.guncel('cari'); } else P.durum('cari', '');
  if (bu !== cSira) return; if (v.ok) taze(v); else { $('cHar').innerHTML = `<p class="uyari">${hata(v)}</p><div><button type="button" class="btn" id="cTekrar">Tekrar dene</button></div>`; $('cTekrar').addEventListener('click', () => cariAc(no)); }
}
// Kayıt yapıldı: listedeki borç da hemen değişir, ayrıntısı arkadan tazelenir.
function cariYazildi(v, mesaj) {
  H[v.no] = v; const s = CL.cariler.find(x => x.no === v.no); if (s) { CL.toplam += v.bakiye - s.bakiye; s.bakiye = v.bakiye; P.sakla('cari', CL); } listeAl(); if (cYer === v.no) { cariCiz(v, mesaj); if (P.acik('cari')) scrollTo(0, 0); }
}
function cariCiz(c, mesaj) {
  cSira++;
  const bilgi = CL.cariler.find(x => x.no === c.no) || { durum: 'Açık' };
  let tur = '', bekleyen = null, duzelt = null;
  $('cariDI').innerHTML = `<div><button type="button" class="btn sade" id="cGeri">← Tüm cariler</button></div>${c.saglam ? '' : bozuk(CL.hatalar.length ? CL.hatalar : ['Ayrıntı için carilerin listesine dönün'])}
    <div class="cbuyuk"><h3>${esc(c.firma)}</h3><span id="cBak">${bak(c.bakiye)}</span></div><p class="uiyi" id="cIyi" role="status">${mesaj || ''}</p>
    <div class="cduzen"><div class="ukutu" id="cGir"${c.saglam ? '' : ' hidden'}><b>Yeni kayıt</b><div class="turler" id="cTur" role="group" aria-label="Kayıt türü">${[['odeme', 'Ödeme aldım', 'borçtan düşer'], ['borc', 'Teslimat', 'borca ekler'], ['iade', 'İade / indirim', 'borçtan düşer'], ['hedef', 'Borcu düzenle', 'toplamı elle yaz'], ['devir', 'Devir', 'önceki hesap']].map(([k, a, n]) => `<button type="button" class="turd" data-tur="${k}" aria-pressed="false"><b>${a}</b><small>${n}</small></button>`).join('')}</div>
      <form id="cForm" class="ic" style="padding:0;max-height:none" novalidate hidden><div class="iki2"><label class="f"><span id="cTutarA">Tutar (TL)</span><input class="t" id="cTutar" inputmode="decimal" autocomplete="off" placeholder="Örnek: 1.250,50"></label><label class="f">Tarih<input class="t" id="cTarih" type="date" max="${bugun()}" value="${bugun()}"></label></div><div class="cokunan" id="cOkunan" aria-live="polite"></div>
      <label id="cAlacakK" hidden><input type="checkbox" id="cAlacak"> Müşteri bizden alacaklı (borçlu değil)</label>
      <label class="f">Açıklama (müşteri de görür)<input class="t" id="cAcik" maxlength="200" placeholder="Örnek: İrsaliye 1042, elden, havale"></label><p class="uyari" id="cHata" hidden></p><div class="satir"><button type="submit" class="btn dolu">Devam</button></div></form><div id="cOnay"></div></div>
    <section class="chat" aria-label="Hareketler"><h3>Hareketler</h3><div id="cHar"></div></section>
    <details class="ukutu cayar" id="cAyar"><summary><b>Cari ayarları</b></summary><form id="cDuz" class="ic" style="padding:10px 0 0;max-height:none" novalidate><label class="f">Firma adı<input class="t" id="cDuzAd" maxlength="120" value="${esc(c.firma)}"></label><label><input type="checkbox" id="cDuzKap"${bilgi.durum === 'Kapalı' ? ' checked' : ''}> Artık çalışmıyoruz (listede gizle)</label><p class="uyari" id="cDuzH" hidden></p><div class="satir"><button type="submit" class="btn">Kaydet</button></div></form></details></div>`;
  const goster = m => { $('cHata').hidden = !m; $('cHata').textContent = m || ''; };
  $('cGeri').addEventListener('click', () => P.git('cari', '', true));
  $('cTur').addEventListener('click', e => { const b = e.target.closest('[data-tur]'); if (!b) return; tur = b.dataset.tur; bekleyen = null; $('cOnay').innerHTML = ''; $('cTur').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('cForm').hidden = false; duzelt = null; $('cAlacakK').hidden = tur !== 'devir'; $('cTarih').closest('label').hidden = tur === 'hedef'; $('cTutarA').textContent = tur === 'hedef' ? 'Bugünkü toplam borcu (TL); alacaklıysa başına eksi' : 'Tutar (TL)'; $('cTutar').inputMode = tur === 'hedef' ? 'text' : 'decimal'; $('cTutar').value = tur === 'hedef' ? bakYaz(c.bakiye) : ''; $('cOkunan').textContent = ''; goster(''); $('cTutar').focus(); });
  $('cTutar').addEventListener('input', () => { const k = kurus($('cTutar').value); $('cOkunan').textContent = k ? '= ' + tl(k) : ''; });
  $('cForm').addEventListener('submit', e => {
    e.preventDefault(); const k = kurus($('cTutar').value), t = $('cTarih').value;
    if (tur === 'hedef') { const h = bakiyeOku($('cTutar').value); if (h == null) return goster('Tutarı 1250 ya da 1.250,50 şeklinde yazın.'); if (h === c.bakiye) return goster('Yazdığınız tutar şu anki borçla aynı.'); goster(''); bekleyen = { hedef: h, islem: 'cariBakiye', tur: 'duzeltme', tarih: bugun(), aciklama: $('cAcik').value.trim() }; return onayla(c.bakiye); }
    if (!k) return goster('Tutarı 1250 ya da 1.250,50 şeklinde yazın.');
    if (!t || t > bugun()) return goster(HATA.tarih);
    goster(''); if (duzelt) { bekleyen = { islem: 'cariDegistir', id: kod('H'), kayit: duzelt.no, tur: duzelt.tur, tutar: k, tarih: t, aciklama: $('cAcik').value.trim(), alacak: tur === 'devir' && $('cAlacak').checked, eskiEtki: duzelt.etki }; return onayla(c.bakiye); }
    bekleyen = { islem: 'cariKayit', id: kod('H'), cari: c.no, tur, tutar: k, tarih: t, aciklama: $('cAcik').value.trim(), alacak: tur === 'devir' && $('cAlacak').checked };
    onayla(c.bakiye);
  });
  function onayla(bakiye, uyari, yineDe) {
    const g = bekleyen; g.beklenen = bakiye; if (yineDe) g.yineDe = true;
    const etki = g.islem === 'cariBakiye' ? g.hedef - bakiye : (g.islem === 'cariDegistir' ? -g.eskiEtki : 0) + (g.tur === 'borc' || (g.tur === 'devir' && !g.alacak) ? g.tutar : -g.tutar);
    $('cForm').hidden = true;
    $('cOnay').innerHTML = `<div class="conay">${uyari ? `<p class="uyari" style="margin:0">${uyari}</p>` : ''}<span><b>${esc(c.firma)}</b> · ${TUR[g.tur]} · ${tarihYaz(g.tarih)}</span><div class="eskiyeni"><span>Şu anki borcu</span><b>${tl(bakiye)}</b><span>${etki > 0 ? 'Eklenecek' : 'Düşülecek'}</span><b>${etki > 0 ? '+' : ''}${tl(etki)}</b><span>Yeni borcu</span><b class="cbak" style="font-size:24px">${tl(bakiye + etki)}</b></div><div class="satir"><button type="button" class="btn dolu" id="cEvet">✓ Doğru, kaydet</button><button type="button" class="btn sade" id="cHayir">Düzelt</button></div></div>`;
    $('cHayir').addEventListener('click', () => { bekleyen = null; $('cOnay').innerHTML = ''; $('cForm').hidden = false; });
    $('cEvet').addEventListener('click', async e => {
      let v = await bekle(e.target, () => gonder(g.islem === 'cariBakiye' ? { islem: g.islem, satirlar: [{ cari: c.no, firma: c.firma, hedef: g.hedef, beklenen: g.beklenen }], aciklama: g.aciklama } : g));
      if (g.islem === 'cariBakiye') { const n = v.cariler && v.cariler.find(x => x.no === c.no); if (v.ok) { clAl(v); return cYer === c.no && cariAc(c.no, `✓ Kaydedildi. Yeni borcu: ${tl(n.bakiye)}`); } if (n) v.bakiye = n.bakiye; }
      if (v.ok) { cariYazildi(v, `✓ Kaydedildi. Yeni borcu: ${tl(v.bakiye)}`); return; }
      if (cYer !== c.no || !$('cOnay')) return;
      if (v.hata === 'bakiyeDegisti') return onayla(v.bakiye, 'Bu sırada başka bir kayıt girilmiş, bakiye değişti. Yeni rakamları kontrol edin.');
      if (v.hata === 'benzer') return onayla(bakiye, 'Bu firmaya aynı gün aynı tutarda bir kayıt zaten var. İkinci kez girmek istediğinizden emin misiniz?', true);
      if (v.hata === 'devirVar') return onayla(bakiye, 'Bu firmanın devir kaydı zaten var. İkinci bir devir eklemek istediğinizden emin misiniz?', true);
      // Cevap gelmediyse kayıt yazılmış olabilir; aynı numarayla tekrar gönderilir, sunucu ikinci kez yazmaz.
      onayla(bakiye, v.hata ? hata(v) : 'Cevap alınamadı. “Kaydet”e yeniden basın; ilk seferde yazıldıysa ikinci kez yazılmaz.', g.yineDe);
    });
  }
  function harCiz() {
    if (!c.hareketler) { $('cHar').innerHTML = P.iskelet; return; }
    $('cHar').innerHTML = c.hareketler.length ? `<table class="ctablo"><thead><tr><th>Tarih</th><th>Kayıt</th><th class="s">Tutar</th><th class="s">Kalan</th><th></th></tr></thead><tbody>${c.hareketler.map(h => `<tr class="${h.iptalEdildi ? 'ipt' : ''}"><td>${tarihYaz(h.tarih)}</td><td>${TUR[h.tur]}${h.aciklama ? `<br><span class="meta">${esc(h.aciklama)}</span>` : ''}</td><td class="s">${h.etki > 0 ? '+' : ''}${tl(h.etki)}</td><td class="s k">${tl(h.kalan)}</td><td class="d s">${h.iptal ? '' : h.iptalEdildi ? '<span class="meta">iptal edildi</span>' : c.saglam ? `${/^Hi[0-9a-f]{12}n/.test(h.no) ? '<span class="meta">irsaliyeden</span>' : `${h.tur === 'duzeltme' ? '' : `<button type="button" class="duz" data-kduz="${esc(h.no)}">Düzelt</button>`}<button type="button" class="duz" data-iptal="${esc(h.no)}">İptal et</button>`}` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="meta">Henüz kayıt yok.</p>';
    $('cHar').querySelectorAll('[data-iptal]').forEach(b => { const id = kod('H'); b.addEventListener('click', async () => { if (!iki(b, 'Emin misiniz? İptal et')) return; const v = await bekle(b, () => gonder({ islem: 'cariIptal', id, kayit: b.dataset.iptal })); if (v.ok) cariYazildi(v, `✓ Kayıt iptal edildi. Yeni borcu: ${tl(v.bakiye)}`); else { $('cIyi').innerHTML = `<span class="uyari">${hata(v)}</span>`; scrollTo(0, 0); } }); });
    $('cHar').querySelectorAll('[data-kduz]').forEach(b => b.addEventListener('click', () => {
      const h = c.hareketler.find(x => x.no === b.dataset.kduz); $('cTur').querySelector(`[data-tur="${h.tur}"]`).click(); duzelt = h;
      $('cTutar').value = bakYaz(Math.abs(h.etki)); $('cTutar').dispatchEvent(new Event('input')); $('cTarih').value = h.tarih; $('cAcik').value = h.aciklama; $('cAlacak').checked = h.tur === 'devir' && h.etki < 0; $('cGir').scrollIntoView({ block: 'start' }); goster(`${tarihYaz(h.tarih)} tarihli ${tl(Math.abs(h.etki))} ${TUR[h.tur].toLocaleLowerCase('tr')} kaydını düzeltiyorsunuz.`);
    }));
  }
  harCiz();
  $('cDuz').addEventListener('submit', async e => { e.preventDefault(); $('cDuzH').hidden = true; const v = await bekle(e.target.querySelector('[type=submit]'), () => gonder({ islem: 'cariDuzenle', no: c.no, firma: $('cDuzAd').value, durum: $('cDuzKap').checked ? 'Kapalı' : 'Açık' })); if (v.ok) { clAl(v); if (cYer === c.no) cariAc(c.no, '✓ Kaydedildi.'); } else { $('cDuzH').hidden = false; $('cDuzH').textContent = hata(v); } });
  // Sunucudan gelen son hâl. Kayıt girilirken ekran baştan çizilmez, yalnız borç ve hareketler değişir.
  return v => {
    const ayni = v.bakiye === c.bakiye && v.firma === c.firma && v.saglam === c.saglam, mesgul = !$('cForm').hidden || bekleyen || $('cAyar').open;
    if (!ayni && (!mesgul || !v.saglam)) { cariCiz(v, mesaj); return; }
    const tablo = JSON.stringify(v.hareketler) !== JSON.stringify(c.hareketler); Object.assign(c, v); $('cBak').innerHTML = bak(c.bakiye); if (tablo) harCiz();
  };
}
CL && (U.cariler = CL.cariler);
const eskiU = P.saklanan('uye'); if (eskiU) uyeAl(eskiU);
if (girildi()) onHazirla();
})();
