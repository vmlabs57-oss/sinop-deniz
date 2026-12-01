// Durum, gezinme ve olaylar.
import { yukle } from './veri.js';
import { havaAl, gecerli, noktaAl, dilimler } from './hava.js';
import { degerlendir } from './oneri.js';
import { ekranlar, isaretler } from './ekranlar.js';
import { haritaKur } from './harita.js';
import { AYAR } from './ayar.js';

const ana = document.getElementById('m'), alt = document.getElementById('n');
const NAV = [['ana', 'dolphin', 'Başlangıç'], ['liste', 'world_map', 'Harita'], ['etkinlik', 'admission_tickets', 'Etkinlik'], ['yemek', 'fork_and_knife_with_plate', 'Ye-iç'], ['daha', 'daha', 'Daha']];
const DAHA = ['tekne', 'yat', 'taksi', 'yaz', 'hakkinda', 'duyuru'];
// "merkez" ekranı harita sekmesine bağlıdır.
const d = {
  veri: null, hava: null, sonHava: null, bilgi: null, plan: [], akis: null, yasakGoster: false, ekran: 'ana', yerId: null, bolge: 'merkez', sira: 0, onay: false, konum: null, noktalar: {},
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
};
let harita = null;
// Yalnız geliştirme bilgisayarında: ?ornek ile sakin bir örnek hava.
d.ornek = ['127.0.0.1', 'localhost'].includes(location.hostname) && new URLSearchParams(location.search).has('ornek');
const ornekHava = () => ({ ruzgar: 20, ruzgarYon: 315, hamle: 28, dalga: 0.3, dalgaYon: 315, olu: 0.2, oluYon: 10, su: 23, sicaklik: 25, kod: 0, zaman: Date.now() });

function ciz(basa = false) {
  if (!d.veri) return;
  d.simdi = new Date();
  d.hava = d.sonHava && gecerli(d.sonHava, d.simdi.getTime()) ? d.sonHava : null; // açık kalan sayfada veri eskir
  d.sonuc = degerlendir(d.veri.yerler, d.hava, d.veri.duyurular.duyurular, d.simdi);
  const kay = ana.scrollTop, acik = [...ana.querySelectorAll('details')].map(x => x.open);
  harita?.kaldir(); harita = null;
  ana.innerHTML = ekranlar[d.ekran](d);
  if (!basa) ana.querySelectorAll('details').forEach((x, i) => { x.open = !!acik[i]; });
  const el = ana.querySelector('#harita');
  if (el) harita = haritaKur(el, { kiyi: d.veri.kiyi, isaretler: isaretler(d), secili: null, kutu: d.bolge, sec: id => git('koy', id) });
  ana.scrollTop = basa ? 0 : kay;
  noktaGetir(ana.querySelector('[data-nokta]')?.dataset.nokta);
  alt.innerHTML = NAV.map(([e, i, t]) => `<button data-git="${e}" ${e === d.ekran || (e === 'liste' && d.ekran === 'merkez') || (e === 'daha' && DAHA.includes(d.ekran)) ? 'aria-current="page"' : ''}><img src="img/${i}.svg" alt="">${t}</button>`).join('');
}

const depo = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const getir = u => fetch(u, { signal: AbortSignal.timeout(10000) });
const bekleyen = new Set();
// Seçilen yerin kendi havası: ekranda not açılınca bir kez istenir.
async function noktaGetir(id) {
  const eski = d.noktalar[id];
  if (!id || bekleyen.has(id) || eski === null || (eski && gecerli(eski, Date.now()))) return;
  const yer = d.veri.yerler.find(y => y.id === id);
  if (!yer) return;
  bekleyen.add(id);
  d.noktalar[id] = d.ornek ? { ruzgar: 14, yon: 315, hamle: 22, sicaklik: 25, su: 23, dalga: 0.3, zaman: Date.now() } : await noktaAl({ getir, depo, simdi: Date.now(), yer });
  bekleyen.delete(id);
  ciz();
}

function adresten() {
  const [e, id] = location.hash.slice(1).split('/');
  d.ekran = Object.hasOwn(ekranlar, e) ? e : 'ana';
  d.yerId = id ?? null;
  ciz(true);
}
function git(ekran, id) {
  if (ekran === 'oner') { if (d.ekran === 'ana') d.sira++; ekran = 'git'; } else if (ekran === 'git') d.sira = 0;
  d.onay = false;
  const h = `#${ekran}${id ? `/${id}` : ''}`;
  if (location.hash === h) adresten(); else location.hash = h;
}

function tikla(e) {
  if (e.target.closest('a') || e.target.closest('#harita')) return;
  const t = e.target.closest('[data-git],[data-yer],[data-bolge],[data-sonraki],[data-onay],[data-konum],[data-yasak],[data-kopyala]');
  if (!t) return;
  const v = t.dataset;
  if (v.git) return git(v.git);
  if (v.yer) return git('koy', v.yer);
  if (v.bolge) d.bolge = v.bolge;
  if (v.sonraki) { d.sira++; d.onay = false; }
  if (v.onay) d.onay = true;
  if (v.yasak) d.yasakGoster = !d.yasakGoster;
  if (v.kopyala) return navigator.clipboard?.writeText(v.kopyala).then(() => { t.textContent = 'Kopyalandı'; }, () => { t.textContent = 'Kopyalanamadı'; });
  if (v.konum) {
    t.textContent = 'Konum soruluyor…';
    return navigator.geolocation?.getCurrentPosition(
      p => { d.konum = { enlem: p.coords.latitude, boylam: p.coords.longitude }; ciz(); },
      () => { t.textContent = 'Konum alınamadı, liste aynı kalıyor'; }, { timeout: 10000 });
  }
  ciz();
}

let sonYukleme = 0;
// Resmî duyurular yan bilgidir: alınamazsa uygulama çalışmaya devam eder.
async function akisAl() {
  for (const u of [AYAR.akisAdresi, 'data/akis.json']) {
    try {
      const y = await fetch(u, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
      const a = y.ok ? await y.json() : null;
      if (Array.isArray(a?.ogeler)) { d.akis = a; return ciz(); }
    } catch { /* sıradaki adres */ }
  }
}

async function tazele() {
  try {
    d.veri = await yukle((u, o) => fetch(u, o));
  } catch {
    if (!d.veri) {
      ana.innerHTML = '<div class="kart"><h2>Bilgiler açılamadı</h2><p>Yer ve yasak listesi yüklenemedi; eksik bilgiyle öneri vermiyorum. İnternete bağlanıp yeniden dene.</p><p>Acil <a href="tel:112">112</a>, Sahil Güvenlik <a href="tel:158">158</a>.</p></div><button class="btn ana" onclick="location.reload()"><span>Yeniden dene</span></button>';
      return;
    }
  }
  sonYukleme = Date.now();
  akisAl();
  for (const id in d.noktalar) if (d.noktalar[id] === null) delete d.noktalar[id]; // alınamayanları yeniden dene
  ciz();
  const r = d.ornek ? { hava: ornekHava(), bilgi: { sicaklik: 25, nem: 62, kod: 1, gece: false, gunKod: 1, enb: 27, enk: 19 }, plan: dilimler(Date.now()).map((x, i) => ({ ...x, hava: { ...ornekHava(), zaman: x.t, ruzgarYon: [315, 45, 200][i], dalga: [0.3, 0.5, 1.6][i] } })) } : await havaAl({ getir, depo, simdi: Date.now() });
  d.sonHava = r.hava;
  d.bilgi = r.bilgi ?? null;
  d.plan = r.plan ?? [];
  ciz();
}

document.addEventListener('click', tikla);
// Uydu görüntüsü gelmezse alttaki çizim görünsün (hata olayı yakalama aşamasında dinlenir).
document.addEventListener('error', e => { if (e.target.matches?.('img.uydu')) e.target.remove(); }, true);
addEventListener('hashchange', adresten);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - sonYukleme > 5 * 60_000) tazele(); });
addEventListener('online', tazele);
setInterval(() => { if (!document.hidden) tazele(); }, 15 * 60_000);

const [ilk, ilkId] = location.hash.slice(1).split('/');
d.ekran = Object.hasOwn(ekranlar, ilk) ? ilk : 'ana'; d.yerId = ilkId ?? null;
tazele();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
