/* Karşılama ekranının zemini: ürünlerin kendi renginde çizgi ikonları, aralarında logo. Ada, panele ve yapraklara değen yere ikon konmaz. */
(() => {
  const IKON = [[["M24 15c-4-4-15-3-15 9 0 10 7 18 11 18 2 0 2-1 4-1s2 1 4 1c4 0 11-8 11-18 0-12-11-13-15-9Z","#d23b34",1],["M24 15c0-4 1-7 4-9","#7a5a3c",0],["M27 9c3-4 8-4 10-3-1 4-6 6-10 3","#3f8f3a",1]],[["M32 14c6 6 2 12-3 17-6 6-14 12-20 8-5-5 1-13 6-17 6-5 11-13 17-8Z","#5b3a86",1],["M32 14l5-7","#3f8f3a",0],["M32 14c-4-2-7-1-9 1","#3f8f3a",0],["M32 14c3 3 3 6 1 9","#3f8f3a",0]],[["M31 17c4 4 1 9-4 13L9 41c-1 1-3-1-2-2l11-18c4-5 9-8 13-4Z","#ee7d1c",1],["M31 17c-1-5 1-8 4-11","#3f8f3a",0],["M31 17c5 1 8-1 11-4","#3f8f3a",0],["M31 17l8-8","#3f8f3a",0],["M21 21l4 4","#ee7d1c",0],["M16 28l4 4","#ee7d1c",0]],[["M24 8c-1 3-1 5 0 8","#7a5a3c",0],["M24 12c4-5 9-5 12-3-2 4-8 6-12 3","#3f8f3a",1],["M15 20a4.5 4.5 0 1 0 .1 0","#7b4a9e",1],["M24 20a4.5 4.5 0 1 0 .1 0","#7b4a9e",1],["M33 20a4.5 4.5 0 1 0 .1 0","#7b4a9e",1],["M19.5 28a4.5 4.5 0 1 0 .1 0","#7b4a9e",1],["M28.5 28a4.5 4.5 0 1 0 .1 0","#7b4a9e",1],["M24 36a4.5 4.5 0 1 0 .1 0","#7b4a9e",1]],[["M8 24c4-11 13-13 22-10 3 1 5 3 7 6l4 3c1 1 1 2 0 3l-4 2c-3 5-8 8-15 8S11 32 8 24Z","#dba400",1],["M15 22c2-4 5-5 9-5","#dba400",0]],[["M24 15c9-3 17 2 17 12 0 9-8 14-17 14S7 36 7 27c0-10 8-15 17-12Z","#e0452f",1],["M24 15l-7-4","#3f8f3a",0],["M24 15l7-4","#3f8f3a",0],["M24 15l-5 6","#3f8f3a",0],["M24 15l5 6","#3f8f3a",0],["M24 15V7","#3f8f3a",0]],[["M10 40c2-3 5-7 9-11","#3f8f3a",0],["M19 29c-7-11 3-21 20-21 1 17-9 28-20 21Z","#3f8f3a",1],["M19 29c5-6 9-10 14-14","#3f8f3a",0]],[["M16 28a7 7 0 1 0 .1 0","#c4243c",1],["M33 25a7 7 0 1 0 .1 0","#c4243c",1],["M16 28c1-9 6-16 14-20 3 6 4 11 3 17","#3f8f3a",0],["M30 8c5-3 9-2 11 1-4 3-8 3-11-1","#3f8f3a",1]],[["M24 14c-3-3-13-3-14 7-1 9 4 20 9 20 2 0 3-1 5-1s3 1 5 1c5 0 10-11 9-20-1-10-11-10-14-7Z","#2f9a48",1],["M24 14c0-4 0-6 4-8","#7a5a3c",0],["M19 21c-2 5-1 10 1 14","#2f9a48",0],["M29 21c2 5 1 10-1 14","#2f9a48",0]],[["M7 24c0-10 8-15 17-15s17 5 17 15c0 3-34 3-34 0Z","#a9805a",1],["M19 26c1 5 0 9-2 13 2 3 12 3 14 0-2-4-3-8-2-13","#a9805a",0]]];
  const d = document.getElementById('giris'), kap = document.getElementById('gzemin');
  if (!d || !kap) return;
  let son = '';
  function ciz() {
    const W = d.clientWidth, H = d.clientHeight;
    if (!d.open || !W) return;
    const dar = W < 600, k = dar ? 64 : 76, bos = [];
    d.querySelectorAll('.glogo,#girisB,.gkart,.gnane').forEach(e => { const r = e.getBoundingClientRect(); if (r.width) bos.push([r.left - 6, r.top - 4, r.right + 6, r.bottom + 4]); });
    const anahtar = [W, H, ...bos.flat().map(Math.round)].join();
    if (anahtar === son) return;
    son = anahtar;
    // Panelin kenarı ikonu örter (yarım görünmesi doğal); ad ve yaprak ise ikona hiç değmez.
    const kart = d.querySelector('.gkart').getBoundingClientRect();
    const ad = d.querySelector('#girisB').getBoundingClientRect(), logo = d.querySelector('.glogo').getBoundingClientRect();
    bos.push([Math.min(ad.left, logo.left) - 6, ad.top, ad.right + 6, kart.top + 48]); // adla panel arasında ikon ucu görünmesin
    let g = '', im = '';
    for (let j = 0; j * k < H; j++) for (let i = -1; i * k < W; i++) {
      const x = i * k + (j % 2) * k / 2 + (dar ? 11 : 4), y = j * k + 6;
      if (x > kart.left && x + 48 < kart.right && y > kart.top && y + 48 < kart.bottom) continue;
      if (bos.some(([a, b, c, e], n) => (a !== kart.left - 6 || b !== kart.top - 4) && x + 46 > a && x + 2 < c && y + 46 > b && y + 2 < e)) continue;
      const s = (i * 3 + j * 4 + (dar ? 4 : 60)) % 11;
      if (!s) { im += `<img src="logo.webp" alt="" style="left:${x + 8}px;top:${y + 5}px">`; continue; }
      g += `<g transform="translate(${x} ${y}) rotate(${(((i * 37 + j * 53) % 7) - 3) * 7} 24 24)">` + IKON[s - 1].map(([p, c, f]) => `<path d="${p}" stroke="${c}"${f ? ` fill="${c}"` : ''}/>`).join('') + '</g>';
    }
    kap.innerHTML = `<svg width="${W}" height="${H}">${g}</svg>${im}`;
  }
  new MutationObserver(ciz).observe(d, { attributes: true, attributeFilter: ['open'] });
  if (window.ResizeObserver) { const o = new ResizeObserver(ciz); o.observe(d); o.observe(d.querySelector('.gic')); } else addEventListener('resize', ciz);
  if (document.fonts) document.fonts.ready.then(ciz);
  ciz();
})();
