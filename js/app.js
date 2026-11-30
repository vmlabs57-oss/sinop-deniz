// Durum, gezinme ve olaylar.
import { yukle } from './veri.js';
import { havaAl, gecerli } from './hava.js';
import { degerlendir } from './oneri.js';
import { ekranlar, isaretler } from './ekranlar.js';
import { haritaKur } from './harita.js';

const ana = document.getElementById('m'), alt = document.getElementById('n');
const NAV = [['ana', 'dolphin', 'Başlangıç'], ['liste', 'world_map', 'Harita'], ['tekne', 'motor_boat', 'Tekne'], ['yat', 'sailboat', 'Yat turu'], ['taksi', 'taxi', 'Taksi çağır'], ['yaz', 'love_letter', 'Bize yaz']];
const d = {
  veri: null, hava: null, sonHava: null, ekran: 'ana', yerId: null, yon: null, bolge: 'merkez', sira: 0, onay: false, konum: null,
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
  d.sonuc = degerlendir(d.veri.yerler, d.hava, d.veri.duyurular.duyurular, d.simdi, d.konum);
  const kay = ana.scrollTop, acik = [...ana.querySelectorAll('details')].map(x => x.open);
  harita?.kaldir(); harita = null;
  ana.innerHTML = ekranlar[d.ekran](d);
  if (!basa) ana.querySelectorAll('details').forEach((x, i) => { x.open = !!acik[i]; });
  const el = ana.querySelector('#harita');
  if (el) harita = haritaKur(el, { kiyi: d.veri.kiyi, isaretler: isaretler(d), secili: null, kutu: d.bolge, sec: id => git('koy', id) });
  ana.scrollTop = basa ? 0 : kay;
  alt.innerHTML = NAV.map(([e, i, t]) => `<button data-git="${e}" ${e === d.ekran ? 'aria-current="page"' : ''}><img src="img/${i}.png" alt="">${t}</button>`).join('');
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
  const t = e.target.closest('[data-git],[data-yer],[data-yon],[data-bolge],[data-sonraki],[data-onay],[data-konum],[data-kopyala]');
  if (!t) return;
  const v = t.dataset;
  if (v.git) return git(v.git);
  if (v.yer) return git('koy', v.yer);
  if (v.yon !== undefined) d.yon = v.yon || null;
  if (v.bolge) d.bolge = v.bolge;
  if (v.sonraki) { d.sira++; d.onay = false; }
  if (v.onay) d.onay = true;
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
  ciz();
  const r = d.ornek ? { hava: ornekHava() } : await havaAl({ getir: u => fetch(u, { signal: AbortSignal.timeout(10000) }), depo: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }, simdi: Date.now() });
  d.sonHava = r.hava;
  ciz();
}

document.addEventListener('click', tikla);
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[role=button]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
addEventListener('hashchange', adresten);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - sonYukleme > 5 * 60_000) tazele(); });
addEventListener('online', tazele);
setInterval(() => { if (!document.hidden) tazele(); }, 15 * 60_000);

const [ilk, ilkId] = location.hash.slice(1).split('/');
d.ekran = Object.hasOwn(ekranlar, ilk) ? ilk : 'ana'; d.yerId = ilkId ?? null;
tazele();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
