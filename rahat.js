// Sepette firma bilgileri doluysa tek satır özet gösterilir; "Değiştir" ile açılır. Teslimat günü önce gelir.
(() => {
const $ = id => document.getElementById(id), sepet = $('sheet');
function ozet(kapali) {
  if (window.CSM && CSM.serbest()) kapali = false; // başkası adına girende firma her siparişte değişir
  $('kimAlan').hidden = kapali; $('kimOzet').hidden = !kapali; if (!kapali) return;
  $('kimFirma').textContent = $('firma').value.trim(); $('kimAlt').textContent = [$('adres').value.trim(), $('vergi').value.trim()].filter(Boolean).join(' · ');
}
new MutationObserver(() => { if (!sepet.hidden) ozet(!!$('firma').value.trim()); }).observe(sepet, { attributes: true, attributeFilter: ['hidden'] });
$('kimAc').addEventListener('click', () => { ozet(false); $('firma').focus(); });
document.addEventListener('kimlik-ac', () => ozet(false));
})();
