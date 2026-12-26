// Sipariş sunucuya ulaşınca (siparisim.js haber verir) üstte kısa bir "Siparişiniz iletildi" bildirimi ve onay sesi, bir kez.
(() => {
  let bekleyen = false, yazi = '', ses = null, z;
  // Tarayıcı sesi ancak dokunuştan sonra açar: ilk dokunuşta hazırlanır, açılamazsa bildirim sessiz gösterilir.
  const hazirla = () => { try { ses ||= new (window.AudioContext || window.webkitAudioContext)(); if (ses.state !== 'running') ses.resume().catch(() => {}); } catch (e) {} };
  ['pointerup', 'keydown'].forEach(o => addEventListener(o, hazirla, { passive: true }));
  const nota = (t, hz, sure) => [[1, .22], [2, .05], [4, .025]].forEach(([kat, guc]) => {
    const o = ses.createOscillator(), g = ses.createGain(); o.frequency.value = hz * kat;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + sure / Math.sqrt(kat));
    o.connect(g).connect(ses.destination); o.start(t); o.stop(t + sure);
  });
  const cal = async () => {
    if (!ses) return;
    try {
      if (ses.state !== 'running') await Promise.race([ses.resume(), new Promise(r => setTimeout(r, 400))]);
      if (ses.state !== 'running') return;
      const t = ses.currentTime + .03; nota(t, 783.99, .4); nota(t + .13, 1174.66, .8);
    } catch (e) {}
  };
  const goster = () => {
    if (!bekleyen || document.hidden || document.querySelector('dialog[open]')) return;
    bekleyen = false;
    let d = document.getElementById('iletildi');
    if (!d) {
      document.body.insertAdjacentHTML('beforeend', '<div id="iletildi" role="status"></div>'); d = document.getElementById('iletildi'); d.offsetWidth;
    }
    d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#fff"/><path d="m7 12.4 3.4 3.4L17.2 9" fill="none" stroke="#1f7a3d" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; d.append(yazi);
    const t = document.getElementById('tesekkur'); if (t) t.hidden = true;
    d.classList.add('ac'); clearTimeout(z); z = setTimeout(() => d.classList.remove('ac'), 4500); cal();
  };
  document.addEventListener('siparis-iletildi', e => { const f = e.detail && e.detail.firma; yazi = f ? f + ' siparişi listeye girdi' : 'Siparişiniz iletildi'; bekleyen = true; goster(); });
  document.addEventListener('visibilitychange', () => setTimeout(goster, 300));
  document.addEventListener('close', () => setTimeout(goster, 200), true);
})();
