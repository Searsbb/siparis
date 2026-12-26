// "Bot musunuz" kontrolü (Cloudflare Turnstile). Sipariş sayfası ve panel kullanır; kararı her zaman sunucu verir.
// Site anahtarı sunucudan gelir; gelmediyse kontrol kapalıdır ve hiçbir şey yüklenmez.
(() => {
let anahtar = '', yukleniyor = null;
try { anahtar = JSON.parse(localStorage.getItem('csm-bot')) || ''; } catch (e) {}
const yukle = () => yukleniyor = yukleniyor || new Promise((tamam, hata) => {
  if (window.turnstile) return tamam(window.turnstile);
  const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
  s.onload = () => window.turnstile ? tamam(window.turnstile) : hata(); s.onerror = () => { yukleniyor = null; s.remove(); hata(); }; document.head.append(s);
});
window.CSMBot = {
  get acik() { return !!anahtar; },
  ayarla(a) { if (typeof a !== 'string' || a === anahtar) return; anahtar = a; try { a ? localStorage.setItem('csm-bot', JSON.stringify(a)) : localStorage.removeItem('csm-bot'); } catch (e) {} },
  // yer: kutunun çizileceği öğe. eylem: sunucunun beklediği iş adı. gizli: yalnız gerekirse görünür.
  kutu(yer, eylem, gizli) {
    let jeton = '', id = null, bitti = false, bekleyen = [];
    const ver = j => { jeton = j; if (j) { bekleyen.forEach(f => f(j)); bekleyen = []; } };
    const ciz = async () => {
      if (!anahtar || id !== null || bitti) return;
      try {
        const t = await yukle(); if (bitti || id !== null) return;
        id = t.render(yer, { sitekey: anahtar, action: eylem, language: 'tr', size: 'flexible', appearance: gizli ? 'interaction-only' : 'always', callback: ver, 'expired-callback': () => ver(''), 'error-callback': () => { ver(''); return true; } });
      } catch (e) {}
    };
    ciz();
    return {
      jeton: () => jeton,
      // Kontrol bitene kadar en çok "sure" ms bekler; bitmezse '' döner.
      al: sure => jeton ? Promise.resolve(jeton) : !anahtar ? Promise.resolve('') : (ciz(), new Promise(f => { bekleyen.push(f); setTimeout(() => f(''), sure); })),
      // Jeton tek kullanımlıktır: her gönderimden sonra yenisi istenir.
      yenile() { jeton = ''; if (id !== null) try { window.turnstile.reset(id); } catch (e) {} else ciz(); },
      kaldir() { bitti = true; if (id !== null) try { window.turnstile.remove(id); } catch (e) {} }
    };
  }
};
})();
