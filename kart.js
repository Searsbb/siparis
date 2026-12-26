// Sipariş sunucuya ulaşınca (siparisim.js haber verir) kartvizitin arka yüzüyle "Siparişiniz iletildi" ekranı bir kez gösterilir.
(() => {
  let bekleyen = null;
  const goster = () => {
    if (!bekleyen || document.hidden || document.querySelector('dialog[open]')) return;
    const { gun, adet, not } = bekleyen; bekleyen = null;
    let d = document.getElementById('iletildi');
    if (!d) {
      document.body.insertAdjacentHTML('beforeend', `<dialog id="iletildi" aria-labelledby="ilB"><img src="img/kart-arka-720.webp" srcset="img/kart-arka-720.webp 720w, img/kart-arka-1200.webp 1200w" sizes="(min-width:600px) 430px, 100vw" alt="" width="720" height="1146"><div class="ilic"><h2 id="ilB" tabindex="-1" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1f7a3d"/><path d="m7 12.4 3.4 3.4L17.2 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Siparişiniz iletildi</h2><p><b></b></p><p></p><button type="button">Tamam</button></div></dialog>`);
      d = document.getElementById('iletildi'); d.querySelector('button').addEventListener('click', () => d.close());
    }
    const [a, b] = d.querySelectorAll('p'); a.firstChild.textContent = `${gun} · ${adet} ürün`; b.textContent = not; b.hidden = !not;
    const t = document.getElementById('tesekkur'); if (t) t.hidden = true;
    d.showModal();
  };
  document.addEventListener('siparis-iletildi', e => { bekleyen = e.detail; goster(); });
  document.addEventListener('visibilitychange', () => setTimeout(goster, 300));
  document.addEventListener('close', () => setTimeout(goster, 200), true);
})();
