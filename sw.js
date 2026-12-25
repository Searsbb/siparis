// Yalnız telefon bildirimlerini gösterir; sayfayı önbelleğe almaz.
// Bildirim boş gelir, yazısı sunucudan alınır: böylece müşterinin bilgisi bildirim şirketlerinin sunucusuna gitmez.
const API = 'https://script.google.com/macros/s/AKfycbzB_LjhL2nPdre7zWmt6xDL5wwgZduubQP3X1mzgaeAFEKWjVCce_TebdmwP8kLYpV0/exec';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function yaziAl() {
  try {
    const s = await self.registration.pushManager.getSubscription();
    const v = s && await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ islem: 'bildirimAl', adres: s.endpoint }), signal: AbortSignal.timeout(20000) })).json();
    if (v && v.ok) return v;
  } catch (x) {}
  return { baslik: 'Çiçek Sebze Meyve', yazi: 'Yeni bir bildiriminiz var, görmek için dokunun.' }; // tarayıcı her bildirimde bir yazı gösterilmesini ister
}
self.addEventListener('push', e => {
  e.waitUntil(yaziAl().then(v => self.registration.showNotification(v.baslik, { body: v.yazi, icon: 'ikon-192.png', badge: 'ikon-192.png', tag: v.baslik, lang: 'tr' })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow('./'); }));
});
