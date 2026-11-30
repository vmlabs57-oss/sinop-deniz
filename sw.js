// Çevrimdışı çalışma. Veri dosyaları önce ağdan; hava ve harita döşemeleri buradan geçmez.
const SURUM = 'sinop-v3';
const KABUK = [
  './', 'index.html', 'app.css', 'manifest.webmanifest',
  'js/app.js', 'js/ayar.js', 'js/ekranlar.js', 'js/harita.js', 'js/hava.js', 'js/oneri.js', 'js/veri.js',
  'data/yerler.json', 'data/duyurular.json', 'data/isletmeler.json', 'data/kiyi.json', 'data/etkinlikler.json', 'data/yemek.json',
  'img/admission_tickets.png',
  'img/sun.png', 'img/sun_behind_cloud.png', 'img/cloud.png', 'img/fog.png', 'img/cloud_with_rain.png', 'img/cloud_with_snow.png',
  'img/cloud_with_lightning_and_rain.png', 'img/crescent_moon.png', 'img/droplet.png', 'img/thermometer.png', 'img/water_wave.png', 'img/leaf_fluttering_in_wind.png', 'img/fork_and_knife_with_plate.png',
  'fonts/baloo.ttf', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'img/dolphin.png', 'img/beach_with_umbrella.png', 'img/compass.png', 'img/spiral_shell.png', 'img/motor_boat.png',
  'img/sailboat.png', 'img/taxi.png', 'img/world_map.png', 'img/love_letter.png', 'img/ikon-180.png', 'img/ikon-192.png', 'img/ikon-512.png',
];

self.addEventListener('install', e => e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(a => Promise.all(a.filter(k => k !== SURUM).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(SURUM);
    const agdan = async () => {
      // Yanıt gelmeyen zayıf bağlantıda uygulama takılmasın: 4 sn sonra önbelleğe düşülür.
      const y = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
      if (y.ok) await c.put(e.request, y.clone());
      return y;
    };
    // Kod ve veri: önce ağ (güncelleme hemen ulaşsın), yoksa önbellek. Resim, yazı tipi, kitaplık: önce önbellek.
    if (/\/(img|fonts|vendor)\//.test(u.pathname)) return (await c.match(e.request)) ?? agdan();
    try {
      const y = await agdan();
      if (y.ok) return y;
      return (await c.match(e.request, { ignoreSearch: true })) ?? y;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
