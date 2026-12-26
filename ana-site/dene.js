// Canlıya yazmadan, açık sayfada yeni düzeni dener.
window.dene = (doc, css, nasil) => {
  const st = doc.createElement('style'); st.id = 'dene'; st.textContent = css; doc.head.append(st);
  const bar = doc.querySelector('.kategori-bar'), store = bar.parentElement, ana = bar.previousElementSibling;
  ana.innerHTML = nasil; ana.style.maxWidth = 'none';
  const alan = doc.createElement('div'); alan.className = 'wp-block-group cs-alan';
  const seb = doc.getElementById('sebzeler'), parca = seb.nextElementSibling;
  const K = [['cs-s', parca], ['cs-o', doc.getElementById('ot')], ['cs-m', doc.getElementById('meyve')]].map(([c, b]) => [c, b, b.nextElementSibling]);
  ana.before(alan); alan.append(ana, bar, seb);
  const bul = ad => [...doc.querySelectorAll('.urun-izgara li')].find(l => l.textContent.trim().startsWith(ad))?.querySelector('img');
  const R = { 'cs-s': ['Domates (Salkım', 'Havuç', 'Patlıcan'], 'cs-o': ['Maydanoz', 'Nane', 'Dereotu'], 'cs-m': ['Limon', 'Portakal', 'Elma'] };
  const yok = [];
  for (const [c, b, q] of K) { const g = doc.createElement('div'); g.className = 'wp-block-group cs-kat ' + c; g.append(b, q); alan.append(g);
    const em = g.querySelector('.em'); em.textContent = ''; for (const a of R[c]) { const i = bul(a); if (!i) { yok.push(a); continue; } const n = doc.createElement('img'); n.src = i.src; n.alt = ''; em.append(n); } }
  return yok.join() || 'tamam';
};
