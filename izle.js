// Kullanım videosu: dosya yalnız düğmeye basılınca iner, pencere kapanınca durur.
(() => {
  const d = document.getElementById('izle'), v = d.querySelector('video'), b = document.getElementById('izleBtn'), h = d.querySelector('.izhata');
  if (!d.showModal) { b.addEventListener('click', () => { location.href = v.dataset.src; }); return; }
  const kapat = () => d.close();
  b.addEventListener('click', () => {
    h.hidden = true;
    if (!v.src || v.error) v.src = v.dataset.src;
    d.showModal();
    const p = v.play(); if (p) p.catch(() => {}); // kendiliğinden başlamazsa oynat düğmesi görünür
  });
  document.getElementById('izleKapat').addEventListener('click', kapat);
  d.addEventListener('click', e => { if (e.target === d) kapat(); }); // pencerenin dışına dokununca
  d.addEventListener('close', () => v.pause());
  v.addEventListener('ended', () => { v.currentTime = 0; v.pause(); });
  v.addEventListener('error', () => { h.hidden = false; });
})();
