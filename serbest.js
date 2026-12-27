// Sınırsız sipariş girişi hesabında firma adı yazılırken kayıtlı firmalar önerilir: aynı müşteri her seferinde aynı adla yazılsın.
(() => {
const C = window.CSM; if (!C) return;
const $ = id => document.getElementById(id), f = $('firma'), o = $('firmaOneri');
function ciz() {
  const q = C.adAnahtar(f.value.trim()), l = C.serbest() ? C.firmalar() : [], bas = l.filter(x => q && (' ' + C.adAnahtar(x)).includes(' ' + q));
  const bulunan = (q ? bas.concat(l.filter(x => q.length > 2 && !bas.includes(x) && C.adAnahtar(x).includes(q))) : l).slice(0, 6);
  o.hidden = !bulunan.length || bulunan.some(x => x === f.value.trim()); if (o.hidden) return;
  o.replaceChildren(...bulunan.map(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; return b; }));
}
o.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f.value = b.textContent; f.dispatchEvent(new Event('input', { bubbles: true })); f.blur(); });
f.addEventListener('input', ciz);
document.addEventListener('sepet-cizildi', () => { if (document.activeElement !== f) ciz(); });
document.addEventListener('csm-uye', ciz); ciz();

// "Müşteri listesinden seç": arama, son girilenler ve bütün müşteriler (A-Z). Adına dokununca Firma adı dolar;
// "Geçen sipariş" o müşteriye en son girilen siparişi tekrarlama penceresinde açar.
// Üyenin "Firma bilgileri · Değiştir" satırı gibi: seçili müşteri tek satırda durur, satıra dokununca liste açılır.
const ac = document.createElement('button'); ac.type = 'button'; ac.id = 'musAc'; ac.className = 'kimlik musKart';
ac.innerHTML = '<div><span class="mk">Müşteri <b class="zorunlu" aria-hidden="true">*</b></span><b id="musAd"></b></div><span class="ulink" id="musDeg"></span>';
f.closest('label').before(ac);
function kart() {
  const ad = f.value.trim(); $('musAd').textContent = ad || 'Müşteri seçin'; ac.classList.toggle('bos', !ad);
  $('musDeg').textContent = ad ? 'Değiştir' : `Listeden seç (${C.firmalar().length})`;
  if (ad) ac.classList.remove('hatali');
}
f.addEventListener('input', kart); document.addEventListener('sepet-cizildi', kart);
document.addEventListener('kimlik-ac', () => { if (!C.serbest()) return; ac.classList.add('hatali'); ac.scrollIntoView && ac.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
const D = document.createElement('dialog'); D.id = 'musD'; D.className = 'ozel musD'; D.setAttribute('aria-labelledby', 'musB');
D.innerHTML = '<div class="mbas"><b id="musB">Müşteri seç</b><button type="button" class="mkap" data-mkap aria-label="Kapat">✕</button></div><input id="musAra" type="search" placeholder="Müşteri adı ara" autocomplete="off" aria-label="Müşteri ara"><div id="musL" class="musL"></div>';
document.body.append(D);
const esc = C.esc, tr = (a, b) => a.localeCompare(b, 'tr', { sensitivity: 'base' });
const sonSiparis = () => { const m = new Map(); C.gecmis().forEach(s => { const k = s.firma && C.adAnahtar(s.firma); if (k && !m.has(k)) m.set(k, s); }); return m; };
function sayiYaz() { ac.hidden = !C.serbest(); $('firmaHata').textContent = C.serbest() ? 'Lütfen müşteriyi seçin.' : 'Lütfen firma adınızı giriniz.'; kart(); }
function satir(ad, son) {
  return `<div class="mrow"><button type="button" class="mad" data-mf="${esc(ad)}">${esc(ad)}</button>${son ? `<button type="button" class="mtk" data-mtk="${esc(son.no)}" data-mf="${esc(ad)}">↻ Geçen sipariş<small>${esc((son.gun || '').split(' ').slice(0, 2).join(' '))} · ${son.urunler.length} ürün</small></button>` : ''}</div>`;
}
function liste() {
  const q = C.adAnahtar($('musAra').value.trim()), l = C.firmalar(), son = sonSiparis(), k = x => son.get(C.adAnahtar(x));
  let h = '';
  if (q) {
    const bas = l.filter(x => (' ' + C.adAnahtar(x)).includes(' ' + q)), ic = l.filter(x => !bas.includes(x) && C.adAnahtar(x).includes(q));
    const b = [...bas, ...ic];
    h = b.map(x => satir(x, k(x))).join('') || '<p class="mbos">Bu adla kayıtlı müşteri yok.</p>';
    if (!l.some(x => C.adAnahtar(x) === q)) h += `<button type="button" class="myeni" data-mf="${esc($('musAra').value.trim())}">+ “${esc($('musAra').value.trim())}” adıyla yeni müşteri</button>`;
  } else {
    const yakin = l.filter(x => k(x)).slice(0, 8);
    if (yakin.length) h += `<h3>Son girdikleriniz</h3>${yakin.map(x => satir(x, k(x))).join('')}`;
    h += `<h3>Bütün müşteriler (${l.length})</h3>` + ([...l].sort(tr).map(x => satir(x, k(x))).join('') || '<p class="mbos">Henüz kayıtlı müşteri yok. Adı yukarıya yazın.</p>');
  }
  $('musL').innerHTML = h;
}
const sec = ad => { f.value = ad; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); };
ac.addEventListener('click', () => { $('musAra').value = ''; liste(); D.showModal(); $('musL').scrollTop = 0; });
$('musAra').addEventListener('input', liste);
D.addEventListener('click', e => {
  if (e.target === D || e.target.closest('[data-mkap]')) { D.close(); return; }
  const t = e.target.closest('[data-mtk]'), b = e.target.closest('[data-mf]'); if (!b) return;
  sec(b.dataset.mf); D.close();
  if (t) C.tekrarAc(t.dataset.mtk);
});
document.addEventListener('csm-uye', sayiYaz); sayiYaz();
})();
