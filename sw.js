// Çevrimdışı çalışma. Veri dosyaları önce ağdan; hava ve harita döşemeleri buradan geçmez.
const SURUM = 'sinop-v16';
const KABUK = [
  './', 'index.html', 'app.css', 'manifest.webmanifest',
  'js/app.js', 'js/ayar.js', 'js/ekranlar.js', 'js/harita.js', 'js/hava.js', 'js/oneri.js', 'js/veri.js',
  'data/yerler.json', 'data/duyurular.json', 'data/isletmeler.json', 'data/kiyi.json', 'data/etkinlikler.json', 'data/yemek.json', 'data/fotograflar.json', 'data/konumsuz.json',
  'fonts/baloo.ttf', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css',
  'img/dolphin.svg', 'img/beach_with_umbrella.svg', 'img/compass.svg', 'img/spiral_shell.svg', 'img/motor_boat.svg', 'img/sailboat.svg', 'img/taxi.svg', 'img/world_map.svg', 'img/love_letter.svg', 'img/admission_tickets.svg', 'img/fork_and_knife_with_plate.svg', 'img/sun.svg', 'img/sun_behind_cloud.svg', 'img/cloud.svg', 'img/fog.svg', 'img/cloud_with_rain.svg', 'img/cloud_with_snow.svg', 'img/cloud_with_lightning_and_rain.svg', 'img/crescent_moon.svg', 'img/droplet.svg', 'img/thermometer.svg', 'img/water_wave.svg', 'img/leaf_fluttering_in_wind.svg', 'img/wind_face.svg', 'img/dalga.svg', 'img/daha.svg', 'img/duyuru.svg', 'img/sun_horizon.svg', 'img/elektrik.svg', 'img/yol.svg', 'img/spor.svg', 'img/ikon-180.png', 'img/ikon-192.png', 'img/ikon-512.png',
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
    if (/\/(img|fonts|vendor|foto)\//.test(u.pathname)) return (await c.match(e.request)) ?? agdan();
    try {
      const y = await agdan();
      if (y.ok) return y;
      return (await c.match(e.request, { ignoreSearch: true })) ?? y;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
