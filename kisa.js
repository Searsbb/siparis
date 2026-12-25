// Dar ekranda bilgi kutularının yerini kısayol düğmeleri alır; düğmeler sayfadaki mevcut düğmeleri çalıştırır.
(() => {
  const $ = i => document.getElementById(i), kutu = $('gecmisKutu'), s = document.createElement('div');
  s.className = 'kisayol'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Kısayollar'); kutu.before(s);
  const bas = sec => { const b = document.querySelector(sec); if (b) b.click(); };
  function ciz() {
    const gecmisVar = !!kutu.querySelector('.tekrar'), sikVar = !!kutu.querySelector('.sik');
    document.body.classList.toggle('gecmisli', gecmisVar);
    if (!sikVar) kutu.classList.remove('acik');
    s.innerHTML = (gecmisVar ? '<button type="button" class="bir" data-k="tekrar">↻ Geçen siparişi tekrarla</button>' : '') +
      (sikVar ? `<button type="button" data-k="sik" aria-expanded="${kutu.classList.contains('acik')}">⭐ Sık aldıklarım</button>` : '') +
      '<button type="button" class="ek" data-k="ekle">➕ Verdiğim siparişe ekle</button><button type="button" data-k="ozel">✍️ Listede yok mu?</button>';
  }
  s.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k === 'tekrar') bas('#gecmisKutu [data-tekrar]');
    if (k === 'ozel') bas('main>.bulamadin [data-ozel]');
    if (k === 'ekle') $('ekleNasil').click(); // sipariş takibi açıksa bu düğme gizlidir (siparisim.css)
    if (k === 'sik') b.setAttribute('aria-expanded', kutu.classList.toggle('acik'));
  });
  new MutationObserver(ciz).observe(kutu, { childList: true }); ciz();
})();
