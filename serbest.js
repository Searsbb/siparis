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
})();
