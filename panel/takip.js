// Panel: teslim ve irsaliye, "ürün bulunamadı", müşterinin düzenlediği siparişler, kesilen faturalar ve Luca'dan indirilen gelen faturalar.
// Sunucuda sipariş takibi (Takip.gs) kurulu değilse hiçbir düğme görünmez.
(() => {
const P = window.PANEL, { esc, gonder, girildi, tl, tarihYaz, bugun, norm, kurus, bekle, iki } = P, $ = id => document.getElementById(id);
document.body.insertAdjacentHTML('beforeend', [['tesD', 'Teslim ve irsaliye']].map(([id, ad]) => `<dialog class="ed up" id="${id}" aria-labelledby="${id}B"><div class="eb"><h2 id="${id}B">${ad}</h2><button type="button" class="btn sade" data-kapat aria-label="Kapat">✕</button></div><div class="ic" id="${id}I"></div></dialog>`).join(''));
$('tesD').addEventListener('click', e => { if (e.target.closest('[data-kapat]')) $('tesD').close(); });
const HATA = { fiyat: 'Gelen her ürünün fiyatını yazın ya da hiçbirine yazmayıp yalnız toplamı girin.', miktarYazi: 'Fiyatı olan üründe miktarı “7,8 kg” gibi yazın; binlik nokta koymayın.', hesap: 'Toplam tutmadı. Sayfayı yenileyip yeniden deneyin.', tutar: 'Tutarı 1250 ya da 1.250,50 şeklinde yazın.', tarih: 'Tarih geçersiz ya da ileri bir tarih.', miktar: 'Gelen miktarı boş bırakmayın; gelmediyse “Bulunamadı”yı işaretleyin.', hepsiYok: 'Hiçbir ürün gelmediyse tutar yazılmaz.', irsVar: 'Bu irsaliye numarası başka bir siparişte var.', cari: 'Borcun yazılacağı cariyi seçin.', firma: 'Siparişte firma adı yok, önce “Düzenle”den yazın.', faturali: 'Bu siparişin faturası kesildi olarak işaretli. Değiştirmek için önce Faturalar bölümünden işareti kaldırın.',
  bulunamadi: 'Sipariş bulunamadı, sayfayı yenileyin.', teslimDegil: 'Teslim edilmemiş sipariş faturalanamaz.', ayriFirma: 'Farklı firmaların teslimatlarını ayrı ayrı işaretleyin.', defter: 'Cari tablosunda elle değiştirilmiş kayıt var; düzeltilmeden borç yazılmaz.', dogrulanamadi: 'Borç yazıldı ama bakiye beklenenle uyuşmadı. Cari hareketlerini kontrol edin.', sifre: 'Panel şifresi değişmiş, çıkıp yeniden girin.', fatura: 'Fatura bilgisi eksik ya da bozuk.' };
const hata = v => HATA[v && v.hata] || 'Bağlantı kurulamadı, tekrar deneyin.';
let K = null, gorulen = {}; try { gorulen = JSON.parse(localStorage.getItem('csm-panel-duzen') || '{}') || {}; } catch (e) {}
const gunK = k => `${['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][new Date(k + 'T12:00:00').getDay()]} ${k.slice(8)}.${k.slice(5, 7)}.${k.slice(0, 4)}`;
function al(v) { if (!v || !v.ok || !v.takip) return false; K = v; P.sakla('takip', v); susle(); fatTaze(); return true; }
P.takipElde = () => K ? K.takip : {};
let kurulu = true; // sunucu bu işlemi tanımıyorsa her dakika boşuna sorulmaz
async function yukle() { if (!girildi() || !kurulu) return false; try { const v = await gonder({ islem: 'panelTakip' }); if (al(v)) return true; if (!K && v && !v.hata) kurulu = false; } catch (e) {} return false; }
// Açılışta siparişler beklenmeden istenir; siparişler gelince yalnız o istek başarısızsa yenilenir.
let acilis = null; const baslat = () => { acilis = yukle(); }; document.addEventListener('panel-acildi', baslat);
document.addEventListener('siparisler-yuklendi', async () => { const a = acilis; acilis = null; if (!a || !await a) yukle(); }); document.addEventListener('siparisler-cizildi', susle);

// ---- Sipariş kartlarına eklenenler ----
const fark = (once, simdi) => { const a = new Map(once.map(x => [norm(x.ad), x])), b = new Map(simdi.map(x => [norm(x.ad), x])), l = []; b.forEach((x, k) => { if (!a.has(k)) l.push(`<li class="ek">+ ${esc(x.ad)} ${esc(x.miktar)}</li>`); else if (a.get(k).miktar !== x.miktar) l.push(`<li class="deg">${esc(x.ad)}: ${esc(a.get(k).miktar)} yerine ${esc(x.miktar)}</li>`); }); a.forEach((x, k) => { if (!b.has(k)) l.push(`<li class="cik">− ${esc(x.ad)} çıkarıldı</li>`); }); return l; };
function susle() {
  if (!K) return; const sip = new Map(P.siparisler().map(s => [s.no, s])), gunler = {}; let yeniDuzen = 0;
  document.querySelectorAll('#liste .kart').forEach(k => {
    k.querySelectorAll('.tkek').forEach(x => x.remove()); const s = sip.get(k.dataset.no), t = K.takip[k.dataset.no]; if (!s) return;
    if (t && (t.teslim || t.irsTarih)) k.querySelectorAll('.benzer').forEach(x => x.remove());
    const yok = new Set((t ? t.kalem : []).filter(x => x.yok).map(x => norm(x.ad)));
    k.querySelectorAll('ul.urun li').forEach((li, i) => { const y = s.urunler[i] && yok.has(norm(s.urunler[i].ad)); li.classList.toggle('yoktu', !!y); if (y) li.lastElementChild.insertAdjacentHTML('afterend', '<em class="tkek">bulunamadı</em>'); });
    const roz = !t ? [] : [t.duzen && !t.teslim ? `<span class="rozet cift">✏️ müşteri ${new Date(t.duzen).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'de düzenledi</span>` : '', t.teslim ? '<span class="rozet tes">✓ teslim edildi</span>' : t.irsTarih && (t.irsNo || t.tutar) ? '<span class="rozet">🧾 irsaliye hazır</span>' : '', t.fatTarih ? '<span class="rozet tes">🧾 faturası kesildi</span>' : ''].filter(Boolean);
    if (roz.length) k.querySelector('.bilgi').insertAdjacentHTML('beforebegin', `<div class="tkek">${roz.join(' ')}</div>`);
    if (t && t.duzen && !t.teslim) { const f = fark(t.onceki, s.urunler); if (f.length) k.querySelector('ul.urun').insertAdjacentHTML('afterend', `<div class="tkek tkfark"><b>İlk gönderdiğine göre değişenler</b><ul class="fark">${f.join('')}</ul></div>`); }
    if (t && t.teslim && (t.irsNo || t.tutar)) k.querySelector('ul.urun').insertAdjacentHTML('afterend', `<div class="tkek meta">İrsaliye ${esc(t.irsNo)} · ${tarihYaz(t.irsTarih)}${t.tutar ? ' · ' + tl(t.tutar) : ''}</div>`);
    k.querySelector('.alt').insertAdjacentHTML('beforeend', `<button type="button" class="btn tkek tesbtn${!(t && t.teslim) && P.teslim(s) && P.teslim(s) <= bugun() ? ' dolu' : ''}" data-teslim="${esc(s.no)}"><svg class="ik" aria-hidden="true"><use href="#i-kamyon"/></svg>Teslim ve irsaliye</button>`);
    k.dataset.hal = !t ? '' : t.fatTarih ? 'fatura' : t.teslim ? 'teslim' : t.irsTarih && (t.irsNo || t.tutar) ? 'irsaliye' : '';
  });
  // Gün başlığında o günün kaçı bitti yazar.
  document.querySelectorAll('#liste .gunb').forEach(h => { const l = P.siparisler().filter(s => P.teslim(s) === h.dataset.gun), n = l.filter(s => K.takip[s.no] && K.takip[s.no].teslim).length; h.querySelectorAll('.tkek').forEach(x => x.remove()); if (n) h.insertAdjacentHTML('beforeend', `<small class="tkek bitti">${n === l.length ? '✓ hepsi teslim edildi' : `${n} teslim edildi`}</small>`); });
  // Aynı gün irsaliyesi girilmiş, henüz teslim denmemiş siparişler tek dokunuşla teslim edilir.
  P.siparisler().forEach(s => { const t = K.takip[s.no], g = P.teslim(s); if (t && !t.teslim && t.irsTarih && g && g <= bugun()) (gunler[g] = gunler[g] || []).push(s.no); });
  const b = $('tesBant'), l = Object.keys(gunler).sort(); b.hidden = !l.length;
  b.innerHTML = l.map(g => `<div class="satir"><span><b>${gunK(g)}</b>: ${gunler[g].length} siparişin irsaliyesi hazır, müşteriler henüz görmüyor.</span><button type="button" class="btn dolu" data-teslimgun="${g}">✓ Hepsi teslim edildi</button></div>`).join('');
  Object.keys(K.takip).forEach(no => { const t = K.takip[no]; if (t.duzen && sip.has(no) && gorulen[no] !== t.duzen) { if (susle.ilk) yeniDuzen++; gorulen[no] = t.duzen; } }); susle.ilk = true;
  Object.keys(gorulen).forEach(no => { if (!sip.has(no)) delete gorulen[no]; }); try { localStorage.setItem('csm-panel-duzen', JSON.stringify(gorulen)); } catch (e) {}
  if (yeniDuzen) { P.zil(); P.bant(`✏️ ${yeniDuzen} müşteri siparişini düzenledi. Değişiklik kartta yazıyor.`); }
}
document.querySelector('#liste').insertAdjacentHTML('beforebegin', '<div class="ukutu" id="tesBant" hidden></div>');
$('tesBant').addEventListener('click', async e => {
  const b = e.target.closest('[data-teslimgun]'); if (!b || !iki(b, 'Emin misiniz? Borçlar yazılacak')) return;
  const l = P.siparisler().filter(s => { const t = K.takip[s.no]; return t && !t.teslim && t.irsTarih && P.teslim(s) === b.dataset.teslimgun; }); let n = 0; const olmayan = []; b.disabled = true;
  // Teker teker gönderilir: sunucu uzun süre meşgul kalıp yeni siparişleri bekletmesin.
  for (const s of l) { b.textContent = `Yazılıyor… ${++n} / ${l.length}`; const t = K.takip[s.no]; let v = {}; try { v = await gonder({ islem: 'panelTeslim', no: s.no, kalemler: t.kalem, teslim: true, irsNo: t.irsNo, irsTarih: t.irsTarih, tutar: t.tutar, cari: t.cari || cariBul(s.firma) || 'yeni', yineDe: true }); } catch (x) {} if (v.ok) K = v; else olmayan.push(`${s.firma}: ${hata(v)}`); }
  P.uyeTazele(); susle(); P.bant(olmayan.length ? `⚠️ ${olmayan.join(' ')}` : `✓ ${l.length} sipariş teslim edildi, borçlar yazıldı.`);
});
// Teslim ya da fatura işaretinden sonra müşterinin hesabını telefonunda görüp görmediği.
const uyeYaz = v => { if (v.uye) P.uyeTazele(); return v.uye === 'bagli' ? ' Müşteri hesabını telefonunda görüyor.' : v.uye === 'sor' ? ' Müşteri hesabını henüz göremiyor, Üyeler sayfasından bağlayın.' : ''; };
const cariBul = firma => { const c = K.cariler.find(x => norm(x.firma) === norm(firma)); return c ? c.no : ''; };

// ---- Teslim ve irsaliye penceresi ----
// Sunucudaki tkBinde ile aynı kural: "7,855 kg" 7855 (binde bir). Elle yazılan "1.250" belirsiz olduğu için kabul edilmez.
const birimli = s => { const m = String(s || '').trim().match(/^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?\s*([a-zçğıöşü]+)$/i); return m ? { b: Number(m[1].replace(/\./g, '')) * 1000 + Number((m[2] || '').padEnd(3, '0')), u: m[3] } : null; };
function binde(miktar, istenen) {
  const s = String(miktar || '').trim(), i = birimli(istenen); if (i && i.b && s === String(istenen).trim()) return i;
  const m = s.match(/^(\d{1,6})(?:,(\d{1,3}))?\s*([a-zçğıöşü]*)$/i) || s.match(/^(\d{1,6})\.(\d{1,2})\s*([a-zçğıöşü]*)$/i), b = m ? Number(m[1]) * 1000 + Number((m[2] || '').padEnd(3, '0')) : 0;
  return b ? { b, u: m[3] || (i ? i.u : '') } : null;
}
// Enter bir alttaki ürünün aynı kutusuna geçer.
$('tesD').addEventListener('keydown', e => { const r = e.key === 'Enter' && e.target.matches('.ts input.t') && e.target.closest('.ts'); if (!r) return; e.preventDefault(); const q = 'fy' in e.target.dataset ? '[data-fy]' : 'input.t'; let n = r.nextElementSibling; while (n && n.classList.contains('yok')) n = n.nextElementSibling; const h = n && n.classList.contains('ts') ? n.querySelector(q) : $('tNo'); h.focus(); if (h.select) h.select(); });
$('liste').addEventListener('click', e => { const b = e.target.closest('[data-teslim]'); if (b) teslimAc(b.dataset.teslim); });
async function teslimAc(no) {
  $('tesDI').innerHTML = '<p class="meta">Yükleniyor…</p>'; $('tesD').showModal();
  let v = {}; try { v = await gonder({ islem: 'panelTakip' }); } catch (e) {}
  const s = P.siparisler().find(x => x.no === no); if (!al(v) || !s) { $('tesDI').innerHTML = `<p class="uyari">${hata(v)}</p>`; return; }
  const t = K.takip[no] || { kalem: [], tutar: 0 }, kalemBul = (ad, ist) => { const a = t.kalem.filter(x => norm(x.ad) === norm(ad)); return a.find(x => x.istenen === ist) || (a.length === 1 && s.urunler.filter(x => norm(x.ad) === norm(ad)).length === 1 ? a[0] : null); }, gun = P.teslim(s), kilit = !!t.fatTarih;
  const l = s.urunler.map(u => { const k = kalemBul(u.ad, u.miktar); return { ad: u.ad, istenen: u.miktar, miktar: k && !k.yok && k.istenen === u.miktar ? k.miktar : u.miktar, yok: !!(k && k.yok) }; });
  l.forEach(x => { const k = kalemBul(x.ad, x.istenen); x.fiyat = k && !k.yok && k.fiyat != null ? k.fiyat : null; x.fy = x.fiyat == null ? '' : tl(x.fiyat).replace(' TL', ''); });
  const cari = t.cari || cariBul(s.firma) || 'yeni';
  $('tesDB').textContent = s.firma || 'Sipariş';
  $('tesDI').innerHTML = `<p class="meta">${gun ? gunK(gun) + ' teslimatı' : ''}</p>${kilit ? `<p class="uyari">${HATA.faturali}</p>` : ''}
    <div><div class="tsb"><span>Ürün</span><span>Gelen miktar</span><span>Birim fiyat (KDV hariç)</span><span>Tutar</span><span>Bulunamadı</span></div>${l.map((x, i) => `<div class="ts${x.yok ? ' yok' : ''}" data-i="${i}"><span><b>${esc(x.ad)}</b><small class="meta">istenen ${esc(x.istenen)}</small></span><input class="t" maxlength="30" aria-label="${esc(x.ad)} gelen miktar" value="${x.yok ? '' : esc(x.miktar)}"${x.yok ? ' disabled' : ''}><span class="tsf"><input class="t" data-fy inputmode="decimal" autocomplete="off" placeholder="fiyat" aria-label="${esc(x.ad)} birim fiyatı, KDV hariç" value="${esc(x.fy)}"${x.yok ? ' disabled' : ''}><small class="meta" data-br></small></span><b class="tst"></b><label class="tsy"><input type="checkbox"${x.yok ? ' checked' : ''} aria-label="${esc(x.ad)} bulunamadı"></label></div>`).join('')}<div class="tsh" id="tHes" hidden></div></div>
    <details class="ipucu"><summary>Nasıl doldurulur?</summary><p class="meta">“Bulunamadı” dediğiniz ürün müşterinin siparişinde “Ürün bulunamadı” diye görünür, irsaliyeye ve toplama girmez. Fiyat yazarsanız toplam ve %1 KDV kendiliğinden hesaplanır, müşteri de ürün ürün görür. Enter tuşu alttaki ürüne geçer.</p></details>
    <form id="tesF" class="ukutu" novalidate><b>İrsaliye</b><div class="iki2"><label class="f">İrsaliye no<input class="t" id="tNo" maxlength="40" autocomplete="off" value="${esc(t.irsNo || '')}"></label><label class="f">Tarih<input class="t" id="tTar" type="date" max="${bugun()}" value="${esc(t.irsTarih || (gun && gun <= bugun() ? gun : bugun()))}"></label>
      <label class="f" id="tTutK">Toplam tutar (TL, KDV dahil)<input class="t" id="tTut" inputmode="decimal" autocomplete="off" placeholder="Örnek: 1.250,50" value="${t.tutar ? tl(t.tutar).replace(' TL', '') : ''}"></label>
      <label class="f">Borcun yazılacağı cari<select class="t" id="tCari"><option value="yeni"${cari === 'yeni' ? ' selected' : ''}>+ Yeni cari aç: ${esc(s.firma || 'firma adı yok')}</option>${K.cariler.slice().sort((a, b) => a.firma.localeCompare(b.firma, 'tr')).map(c => `<option value="${esc(c.no)}"${c.no === cari ? ' selected' : ''}>${esc(c.firma)}</option>`).join('')}</select></label></div>
      <label class="tste"><input type="checkbox" id="tTes"${t.teslim ? ' checked' : ''}><span><b>Teslim edildi</b><small class="meta">İşaretlenince tutar borcuna yazılır ve müşteri irsaliyeyi siparişiyle birlikte görür. Teslimattan önce yalnız irsaliyeyi girip kaydedebilirsiniz.</small></span></label>
      <div class="kaydetbar"><p class="uyari" id="tHata" hidden></p><button type="submit" class="btn dolu" id="tKay"${kilit ? ' disabled' : ''}></button></div></form>`;
  // Fiyat yazıldıysa toplam ürünlerden bulunur ve elle toplam kutusu gizlenir. Aynı hesabı sunucu da yapar.
  const fiyatli = () => l.some(x => !x.yok && x.fy), hesapla = () => {
    let ara = 0, eksik = '';
    l.forEach((x, i) => { const r = $('tesDI').querySelector(`.ts[data-i="${i}"]`), m = x.yok ? null : binde(x.miktar, x.istenen); x.fiyat = x.yok || !x.fy ? null : /^0+([.,]0{1,2})?$/.test(x.fy) ? 0 : kurus(x.fy); const tut = m && x.fiyat != null ? Math.floor((m.b * x.fiyat + 500) / 1000) : null; r.querySelector('.tst').textContent = tut == null ? '' : tl(tut); r.querySelector('[data-br]').textContent = !x.yok && m && m.u ? `1 ${m.u} için` : ''; if (tut != null) ara += tut; else if (!x.yok && !eksik) eksik = x.fy && x.fiyat == null ? `${x.ad}: fiyatı 45 ya da 45,50 şeklinde yazın.` : !x.fy ? `${x.ad}: fiyat yazılmadı. ${HATA.fiyat}` : `${x.ad}: ${HATA.miktarYazi}`; });
    const f = fiyatli(), kdv = Math.floor((ara + 50) / 100); $('tHes').hidden = !f; $('tTutK').hidden = f; if (f) $('tHes').innerHTML = `<span>Ara toplam</span><b>${tl(ara)}</b><span>KDV (%1)</span><b>${tl(kdv)}</b><span>Toplam${eksik ? ' (eksik fiyat var)' : ''}</span><b>${tl(ara + kdv)}</b>`;
    return f ? { top: ara + kdv, eksik } : null;
  };
  const yaz = () => { const hs = hesapla(), k = hs ? hs.top : kurus($('tTut').value), tes = $('tTes').checked; $('tKay').textContent = tes ? (k ? `✓ Kaydet, ${tl(k)} borcuna yaz` : '✓ Teslim edildi olarak kaydet') : 'Kaydet'; }; yaz();
  let yineDe = false; const goster = m => { $('tHata').hidden = !m; $('tHata').textContent = m || ''; };
  $('tesDI').oninput = e => { const r = e.target.closest('.ts'); if (r) { const x = l[+r.dataset.i], m = r.querySelector('input.t'); if (e.target.type === 'checkbox') { x.yok = e.target.checked; r.classList.toggle('yok', x.yok); f = r.querySelector('[data-fy]'); m.disabled = f.disabled = x.yok; if (!x.yok && !x.miktar) x.miktar = x.istenen; m.value = x.yok ? '' : x.miktar; f.value = x.yok ? '' : x.fy; } else if ('fy' in e.target.dataset) x.fy = e.target.value.trim(); else x.miktar = m.value.trim(); } yineDe = false; goster(''); yaz(); };
  $('tesF').addEventListener('submit', async e => {
    e.preventDefault(); const hs = hesapla(); if (hs && hs.eksik) return goster(hs.eksik); const ham = hs ? '' : $('tTut').value.trim(), k = hs ? hs.top : ham ? kurus(ham) : 0; if (ham && !k) return goster(HATA.tutar);
    if (l.every(x => x.yok) && k) return goster(HATA.hepsiYok);
    const v = await bekle($('tKay'), () => gonder({ islem: 'panelTeslim', no, kalemler: l.map(({ ad, istenen, miktar, yok, fiyat }) => ({ ad, istenen, miktar, yok, fiyat })), teslim: $('tTes').checked, irsNo: $('tNo').value.trim(), irsTarih: $('tTar').value, tutar: k, cari: $('tCari').value, yineDe })); yaz();
    if (al(v)) { $('tesD').close(); P.bant(`✓ Kaydedildi.${v.bakiye != null && K.takip[no].teslim ? ` ${v.firma} toplam borcu: ${tl(v.bakiye)}.` : ''}${uyeYaz(v)}`); return; }
    if (v.hata === 'irsVar') { yineDe = true; return goster(HATA.irsVar + ' Yine de kaydetmek için düğmeye bir daha basın.'); }
    goster(v.hata ? hata(v) : 'Cevap alınamadı. Bir daha basın; ilk seferde yazıldıysa ikinci kez yazılmaz.');
  });
}

// ---- Faturalar ----
let sekme = 'kes', G = null, fAra = '';
P.sayfaEkle('faturalar', 'fatD', 'Faturalar', 'fatAc', async () => {
  if (K) fatCiz(); else $('fatDI').innerHTML = P.iskelet;
  P.durum('faturalar', 'Güncelleniyor…'); gelenAl(); const v = await yukle();
  if (v) return P.guncel('faturalar'); P.durum('faturalar', K ? 'Güncellenemedi, eski bilgi görünüyor' : '');
  if (!K && P.acik('faturalar')) { $('fatDI').innerHTML = `<p class="uyari">${hata()}</p><div><button type="button" class="btn" id="fTekrar">Tekrar dene</button></div>`; $('fTekrar').addEventListener('click', () => P.git('faturalar')); }
});
$('fatAc').addEventListener('click', () => P.git('faturalar'));
document.addEventListener('panel-kapandi', () => { K = G = null; $('fatDI').innerHTML = ''; });
// Yeni bilgi gelince sayfa yalnız değişiklik varsa ve o sırada seçim yapılmıyorsa yeniden çizilir.
function fatTaze() { if (P.acik('faturalar') && sekme !== 'gelen' && fatCiz.son !== JSON.stringify(K) && !$('fatDI').querySelector('.fsat input:checked')) fatCiz(); }
// Gelen faturalar sayfa açılırken alınır, sekmesine geçince hazır olur.
const gelenAl = async () => { if (G) return { ok: true }; let v = {}; try { v = await gonder({ islem: 'panelGelen' }); } catch (e) {} if (v.ok && !G) G = v.faturalar; return v; };
$('fatDI').addEventListener('click', e => { const b = e.target.closest('[data-fsek]'); if (b) { sekme = b.dataset.fsek; fatCiz(); } });
// silik: carisi silinmiş. gizli: bu listeden silinmiş, istenirse geri alınır.
const teslimler = () => Object.entries(K.takip).filter(([, t]) => t.teslim && !t.silik).map(([no, t]) => ({ no, ...t, gunK: (m => m ? `${m[3]}-${m[2]}-${m[1]}` : t.irsTarih)(t.gun.match(/(\d\d)\.(\d\d)\.(\d{4})/)), anahtar: t.cari || norm(t.firma), ad: (K.cariler.find(c => c.no === t.cari) || t).firma }));
function fatCiz(mesaj) {
  if (!K) return; fatCiz.son = JSON.stringify(K); const hep = teslimler(), l = hep.filter(t => !t.gizli), sil = hep.filter(t => t.gizli), acik = l.filter(t => !t.fatTarih), kesik = l.filter(t => t.fatTarih);
  $('fatDI').innerHTML = `<div class="satir" role="group" aria-label="Fatura bölümleri">${[['kes', `Faturası kesilecekler (${acik.length})`], ['kesik', `Kesilenler (${kesik.length})`], ['gelen', 'Bize kesilenler (Luca)']].map(([k, a]) => `<button type="button" class="chip" data-fsek="${k}" aria-pressed="${k === sekme}">${a}</button>`).join('')}</div><p class="uiyi" id="fIyi" role="status">${mesaj || ''}</p><div id="fIc" class="uliste"></div>`;
  if (sekme === 'gelen') return gelenCiz();
  const m = new Map(); (sekme === 'kes' ? acik : kesik).sort((a, b) => a.gunK < b.gunK ? -1 : 1).forEach(t => { const k = sekme === 'kes' ? t.anahtar : `${t.anahtar}|${t.fatNo}|${t.fatTarih}`; m.set(k, [...(m.get(k) || []), t]); });
  const gr = [...m.values()].sort((a, b) => sekme === 'kes' ? a[0].ad.localeCompare(b[0].ad, 'tr') : a[0].fatTarih < b[0].fatTarih ? 1 : -1);
  $('fIc').innerHTML = gr.map((g, i) => sekme === 'kes' ? `<form class="ukutu fgr" data-i="${i}" novalidate><label class="fbas"><input type="checkbox" data-hepsi><b>${esc(g[0].ad)}</b><span class="meta">${g.length} teslimat</span></label>
      ${g.map(t => `<label class="fsat"><input type="checkbox" value="${esc(t.no)}"><span>${gunK(t.gunK)}<small class="meta">${t.irsNo ? 'İrsaliye ' + esc(t.irsNo) : 'irsaliye no yok'}</small></span><b>${t.tutar ? tl(t.tutar) : '-'}</b></label>`).join('')}
      <div class="fkes" hidden><div class="cbuyuk"><span>Seçilenlerin toplamı</span><b class="cbak" data-top></b></div><div class="iki2"><label class="f">Fatura no (isteğe bağlı)<input class="t" name="no" maxlength="40" autocomplete="off"></label><label class="f">Fatura tarihi<input class="t" name="tarih" type="date" max="${bugun()}" value="${bugun()}"></label></div>
      <label class="fhab"><input type="checkbox" name="haber" checked> Müşteriye “Faturanız kesildi” bildirimi gönder</label>${uyeVar(g[0]) ? '' : '<p class="meta">Bu müşteri üye değil, bildirim gitmez; yalnız sizde işaretlenir.</p>'}<p class="uyari" data-h hidden></p><div class="satir"><button type="submit" class="btn dolu">✓ Faturası kesildi</button><button type="button" class="btn kalici" data-fsil>🗑 Listeden sil</button></div><p class="meta" data-fsn hidden>Yalnız bu listeden kalkar, borcu değişmez.</p></div></form>`
    : `<div class="ukutu"><div class="satir" style="justify-content:space-between"><b>${esc(g[0].ad)}</b><b>${tl(g.reduce((a, t) => a + t.tutar, 0))}</b></div><span class="meta">Fatura ${esc(g[0].fatNo)} · ${tarihYaz(g[0].fatTarih)} · ${g.map(t => gunK(t.gunK)).join(', ')}</span><div><button type="button" class="duz" data-geri="${esc(g.map(t => t.no).join('|'))}">İşareti kaldır</button> <button type="button" class="duz" data-fsil="${esc(g.map(t => t.no).join('|'))}">Listeden sil</button></div></div>`).join('') || `<p class="meta">${sekme === 'kes' ? 'Faturası kesilmemiş teslimat yok. Siparişte “Teslim edildi”yi işaretledikçe burada birikir.' : 'Henüz faturası kesildi diye işaretlenen teslimat yok.'}</p>`;
  if (sil.length) $('fIc').insertAdjacentHTML('beforeend', `<details class="ukutu"><summary><b>Listeden silinenler (${sil.length})</b></summary>${sil.map(t => `<div class="ttalep"><span><b>${esc(t.ad)}</b><br><span class="meta">${gunK(t.gunK)} · ${t.irsNo ? 'İrsaliye ' + esc(t.irsNo) : 'irsaliye no yok'} · ${tl(t.tutar)}</span></span><button type="button" class="btn" data-fgeri="${esc(t.no)}">Geri al</button></div>`).join('')}</details>`);
  $('fIc').querySelectorAll('.fgr').forEach(f => {
    const g = gr[+f.dataset.i], sec = () => [...f.querySelectorAll('.fsat input:checked')].map(x => x.value);
    f.addEventListener('change', e => { if ('hepsi' in e.target.dataset) f.querySelectorAll('.fsat input').forEach(x => { x.checked = e.target.checked; }); const s = sec(); f.querySelector('[data-hepsi]').checked = s.length === g.length; f.querySelector('.fkes').hidden = !s.length; f.querySelector('[data-top]').textContent = tl(g.filter(t => s.includes(t.no)).reduce((a, t) => a + t.tutar, 0)); });
    f.addEventListener('submit', async e => { e.preventDefault(); const v = await bekle(f.querySelector('[type=submit]'), () => gonder({ islem: 'panelFatura', nolar: sec(), fatNo: f.elements.no.value.trim(), tarih: f.elements.tarih.value, haber: f.elements.haber.checked })), h = v.haber || {};
      if (al(v)) fatCiz(`✓ İşaretlendi. ${h.telefon ? 'Müşterinin telefonuna bildirim gitti.' : h.eposta ? 'Telefon bildirimi açık değil, e-posta gitti.' : h.uye ? 'Müşteriye ulaşılamadı: bildirimi kapalı, e-postası yok. Hesabında görecek.' : ''}${uyeYaz(v)}`); else { const p = f.querySelector('[data-h]'); p.hidden = false; p.textContent = hata(v); } });
  });
}
$('fatDI').addEventListener('click', async e => {
  const s = e.target.closest('[data-fsil]'), g = e.target.closest('[data-fgeri]'), b = s || g; if (!b) return;
  const f = b.closest('.fgr'), nolar = g ? [g.dataset.fgeri] : f ? [...f.querySelectorAll('.fsat input:checked')].map(x => x.value) : s.dataset.fsil.split('|'); if (!nolar.length) return;
  if (s && f) f.querySelector('[data-fsn]').hidden = false;
  if (s && !iki(s, `Emin misiniz? ${nolar.length} teslimatı sil`)) return;
  const v = await bekle(b, () => gonder({ islem: 'panelFaturaSil', nolar, geriAl: !!g }));
  if (al(v)) fatCiz(g ? '✓ Listeye geri alındı.' : `✓ ${nolar.length} teslimat listeden silindi. Borcu değişmedi.`); else $('fIyi').innerHTML = `<span class="uyari">${hata(v)}</span>`;
});
document.addEventListener('cari-degisti', () => yukle());
const uyeVar = t => !!t.uye || K.cariler.some(c => c.no === t.cari && c.uyeli);
$('fatDI').addEventListener('click', async e => {
  const b = e.target.closest('[data-geri]'); if (b && iki(b, 'Emin misiniz? Kaldır')) { const v = await bekle(b, () => gonder({ islem: 'panelFaturaGeri', nolar: b.dataset.geri.split('|') })); if (al(v)) fatCiz('✓ İşaret kaldırıldı.'); else $('fIyi').innerHTML = `<span class="uyari">${hata(v)}</span>`; }
});

// ---- Bize kesilen faturalar: e-fatura XML'i (UBL-TR) ----
const DEFLATE = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
// ZIP içindeki XML'ler; iç içe ZIP de açılır (Luca toplu indirmede fatura başına ZIP verebilir).
async function zipAc(buf, derin = 0) {
  const d = new DataView(buf), u = new Uint8Array(buf), l = []; let s = buf.byteLength - 22;
  while (s >= 0 && d.getUint32(s, true) !== 0x06054b50) s--; if (s < 0 || derin > 2) return l;
  let p = d.getUint32(s + 16, true);
  for (let i = d.getUint16(s + 10, true); i > 0 && d.getUint32(p, true) === 0x02014b50; i--) {
    const yontem = d.getUint16(p + 10, true), boy = d.getUint32(p + 20, true), acikBoy = d.getUint32(p + 24, true), an = d.getUint16(p + 28, true), yer = d.getUint32(p + 42, true), ad = new TextDecoder().decode(u.subarray(p + 46, p + 46 + an));
    if (/\.(xml|zip)$/i.test(ad) && acikBoy < 3e7) { const b = yer + 30 + d.getUint16(yer + 26, true) + d.getUint16(yer + 28, true), ham = u.slice(b, b + boy), ic = yontem === 8 ? await DEFLATE(ham) : ham.buffer; if (/\.zip$/i.test(ad)) l.push(...await zipAc(ic, derin + 1)); else l.push({ ad, ic }); }
    p += 46 + an + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return l;
}
// "12345.60" yazısını hesap yapmadan kuruşa çevirir.
function ublKurus(s) { const m = String(s || '').trim().match(/^(\d+)(?:\.(\d+))?$/); if (!m) return null; const o = (m[2] || '').padEnd(3, '0'); return Number(m[1]) * 100 + Number(o.slice(0, 2)) + (o[2] >= '5' ? 1 : 0); }
const BIRIM = { KGM: 'kg', C62: 'adet', NIU: 'adet', PA: 'paket', BX: 'kutu', CS: 'kasa', CT: 'koli', GRM: 'g', LTR: 'lt', TNE: 'ton', BG: 'poşet', BE: 'demet', SET: 'set' };
function ublOku(buf) {
  const x = new DOMParser().parseFromString(new TextDecoder(/encoding=["'](?:iso-8859-9|windows-1254)/i.test(new TextDecoder('latin1').decode(buf.slice(0, 200))) ? 'windows-1254' : 'utf-8').decode(buf), 'application/xml');
  if (x.querySelector('parsererror')) return null; const k = [...x.getElementsByTagNameNS('*', 'Invoice')][0]; if (!k) return null;
  const cocuk = (e, ad) => e ? [...e.children].filter(c => c.localName === ad) : [], in_ = (e, ...y) => y.reduce((a, ad) => cocuk(a, ad)[0], e), yazi = (e, ...y) => { const r = in_(e, ...y); return r ? r.textContent.trim() : ''; };
  const parti = in_(k, 'AccountingSupplierParty', 'Party'), t = in_(k, 'LegalMonetaryTotal', 'PayableAmount');
  const kimlik = cocuk(parti, 'PartyIdentification').map(p => cocuk(p, 'ID')[0]).find(i => i && /^(VKN|TCKN)$/.test(i.getAttribute('schemeID')));
  return { uuid: yazi(k, 'UUID'), no: yazi(k, 'ID'), tarih: yazi(k, 'IssueDate').slice(0, 10), satici: yazi(parti, 'PartyName', 'Name') || [yazi(parti, 'Person', 'FirstName'), yazi(parti, 'Person', 'FamilyName')].filter(Boolean).join(' '), vkn: kimlik ? kimlik.textContent.trim() : '',
    tutar: t ? ublKurus(t.textContent) : null, para: t ? t.getAttribute('currencyID') || 'TRY' : 'TRY', tur: yazi(k, 'InvoiceTypeCode'),
    kalem: cocuk(k, 'InvoiceLine').map(s => { const q = in_(s, 'InvoicedQuantity'), n = q ? Number(q.textContent) : 0, a = ublKurus(yazi(s, 'LineExtensionAmount')); return { ad: yazi(s, 'Item', 'Name'), miktar: q ? `${n.toLocaleString('tr-TR', { maximumFractionDigits: 3 })} ${BIRIM[q.getAttribute('unitCode')] || q.getAttribute('unitCode') || ''}`.trim() : '', tutar: a == null ? '' : tl(a) }; }) };
}
const para = f => f.para && f.para !== 'TRY' ? tl(f.tutar).replace('TL', f.para) : tl(f.tutar), iadeMi = f => f.tur === 'IADE';
async function gelenCiz(mesaj) {
  if (!G) { $('fIc').innerHTML = P.iskelet; const v = await gelenAl(); if (sekme !== 'gelen') return; if (!v.ok) { $('fIc').innerHTML = `<p class="uyari">${hata(v)}</p>`; return; } }
  const q = norm(fAra), l = G.filter(f => !q || norm(`${f.satici} ${f.no} ${f.kalem.map(k => k.ad).join(' ')}`).includes(q)), acik = G.filter(f => !f.odendi && f.para === 'TRY').reduce((a, f) => a + (iadeMi(f) ? -f.tutar : f.tutar), 0);
  $('fIc').innerHTML = `<div class="ukutu"><b>Luca'dan indirdiğiniz faturaları seçin</b><p class="meta">Luca'da gelen e-faturaları XML ya da ZIP olarak bilgisayara ya da telefona indirip buradan seçin. Birden çok dosya birlikte seçilebilir, aynı fatura ikinci kez eklenmez. Luca şifreniz hiçbir yere yazılmaz.</p><div class="satir"><label class="btn dolu dosya">📥 XML ya da ZIP seç<input type="file" id="gDos" accept=".xml,.zip" multiple></label></div><p id="gMes" role="status">${mesaj || ''}</p></div>
    ${G.length ? `<div class="cbuyuk"><span>Ödenmemiş gelen faturalar</span><b class="cbak">${tl(acik)}</b></div><input class="t" id="gAra" type="search" placeholder="Satıcı, ürün ya da fatura no ara" aria-label="Gelen fatura ara" value="${esc(fAra)}">` : ''}
    ${l.map(f => `<details class="ukutu"><summary class="gsum"><span><b>${esc(f.satici)}</b><small class="meta">${tarihYaz(f.tarih)} · ${esc(f.no)}${iadeMi(f) ? ' · iade' : ''}</small></span><span class="cbak">${para(f)}<small class="${f.odendi ? 'uiyi' : 'meta'}">${f.odendi ? `✓ ödendi ${tarihYaz(f.odendi)}` : 'ödenmedi'}</small></span></summary>
      <table class="ctablo gkal"><thead><tr><th>Ürün</th><th class="s">Miktar</th><th class="s">Tutar (KDV hariç)</th></tr></thead><tbody>${f.kalem.map(k => `<tr><td>${esc(k.ad)}</td><td class="s">${esc(k.miktar)}</td><td class="s">${esc(k.tutar)}</td></tr>`).join('')}</tbody></table>
      <div class="satir">${f.odendi ? `<button type="button" class="btn" data-gode="${esc(f.uuid)}" data-d="">Ödenmedi yap</button>` : `<button type="button" class="btn dolu" data-gode="${esc(f.uuid)}" data-d="${bugun()}">✓ Ödendi olarak işaretle</button>`}<button type="button" class="btn kalici" data-gsil="${esc(f.uuid)}">Listeden sil</button></div></details>`).join('') || (G.length ? '<p class="meta">Bu aramaya uyan fatura yok.</p>' : '')}`;
  $('gDos').addEventListener('change', async e => {
    const dosya = [...e.target.files], iyi = [], kotu = []; $('gMes').textContent = 'Okunuyor…';
    for (const f of dosya) try { const b = await f.arrayBuffer(), l = /\.zip$/i.test(f.name) ? await zipAc(b) : [{ ad: f.name, ic: b }]; if (!l.length) kotu.push(f.name); l.forEach(x => { const o = ublOku(x.ic); if (o && o.uuid && o.no && o.satici && o.tutar != null) iyi.push(o); else kotu.push(x.ad); }); } catch (x) { kotu.push(f.name); }
    let ek = 0, tek = 0, h = ''; for (let i = 0; i < iyi.length; i += 50) { let v = {}; try { v = await gonder({ islem: 'panelGelenEkle', faturalar: iyi.slice(i, i + 50) }); } catch (x) {} if (!v.ok) { h = hata(v); break; } G = v.faturalar; ek += v.eklenen; tek += v.tekrar; }
    gelenCiz(`<span class="uiyi">${ek ? `✓ ${ek} fatura eklendi.` : ''}${tek ? ` ${tek} fatura zaten vardı.` : ''}</span>${kotu.length ? `<span class="uyari" style="display:block">Okunamayan dosya: ${esc(kotu.slice(0, 5).join(', '))}${kotu.length > 5 ? ` ve ${kotu.length - 5} dosya daha` : ''}. E-fatura XML'i olduğundan emin olun.</span>` : ''}${h ? `<span class="uyari" style="display:block">${h}</span>` : ''}`);
  });
  if ($('gAra')) $('gAra').addEventListener('input', e => { fAra = e.target.value; clearTimeout(gelenCiz.z); gelenCiz.z = setTimeout(async () => { await gelenCiz(); const a = $('gAra'); if (a) { a.focus(); a.setSelectionRange(fAra.length, fAra.length); } }, 250); });
}
$('fatDI').addEventListener('click', async e => {
  const o = e.target.closest('[data-gode]'), s = e.target.closest('[data-gsil]'); if (!o && !s) return; if (s && !iki(s, 'Emin misiniz? Sil')) return;
  const v = await bekle(o || s, () => gonder(o ? { islem: 'panelGelenOdendi', uuid: o.dataset.gode, odendi: o.dataset.d } : { islem: 'panelGelenSil', uuid: s.dataset.gsil })); if (v.ok) { G = v.faturalar; gelenCiz(); } else { $('gMes').className = 'uyari'; $('gMes').textContent = hata(v); }
});
if (girildi()) { al(P.saklanan('takip')); baslat(); }
})();
