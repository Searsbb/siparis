// Panel yerleşimi: solda menü (telefonda altta kısa yollar, gerisi "Menü" içinde). İşlevler index.html, uyeler.js ve takip.js'te.
(() => {
const P = window.PANEL, $ = id => document.getElementById(id), yan = $('yan'), menu = $('menuAc');
function menuDur(acik) { yan.classList.toggle('acik', acik); $('yanOrtu').hidden = !acik; menu.setAttribute('aria-expanded', String(acik)); if (acik) $('yanKapat').focus(); }
menu.addEventListener('click', () => menuDur(!yan.classList.contains('acik')));
$('yanOrtu').addEventListener('click', () => menuDur(false));
$('yanKapat').addEventListener('click', () => { menuDur(false); menu.focus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && yan.classList.contains('acik')) { menuDur(false); menu.focus(); } });
yan.addEventListener('click', e => { const b = e.target.closest('.yb1'); if (b && b.id !== 'sesBtn') menuDur(false); });
$('navSip').addEventListener('click', () => P.acik('') ? scrollTo({ top: 0, behavior: 'smooth' }) : P.git(''));
$('topluAc').addEventListener('click', () => { if (!P.acik('')) P.git(''); }); // toplu silme siparişler sayfasında yapılır
$('altbar').addEventListener('click', e => { const b = e.target.closest('[data-git]'); if (b) $(b.dataset.git).click(); });

// Kısa yollar menüdeki düğmeleri izler: üyelik kurulu değilse yerlerine Listeler ve Ürünler gelir.
function esle() {
  const hesap = !$('cariAc').hidden;
  $('altbar').querySelectorAll('[data-git]').forEach(b => { const a = b.dataset.git; b.hidden = a === 'listelerAc' || a === 'urunlerAc' ? hesap : $(a).hidden; });
  const bos = ['cariAc', 'fatAc', 'uyelerAc'].every(a => $(a).hidden), g = $('ygHesap'); if (g.hidden !== bos) g.hidden = bos; // aynı değeri yazmak izleyiciyi yeniden tetikler
  const n = ['yuSay', 'ilkSay', 'guvSay', ...(hesap ? [] : ['uyeSay'])].reduce((t, a) => t + ($(a).hidden ? 0 : Number($(a).textContent) || 0), 0), u = $('altbar').querySelector('[data-git="uyelerAc"]');
  $('menuSay').hidden = !n; $('menuSay').textContent = n || '';
  u.querySelectorAll('.rsay').forEach(x => x.remove()); if (!$('uyeSay').hidden) u.insertAdjacentHTML('beforeend', `<b class="rsay">${$('uyeSay').textContent}</b>`);
}
new MutationObserver(esle).observe(yan.querySelector('nav'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] }); esle();
P.basla(); // adreste bir hesap sayfası varsa onunla açılır
})();
