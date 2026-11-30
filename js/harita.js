// Harita: MapLibre + OpenFreeMap; yüklenemezse kıyı çizimi.
const KUTU = { merkez: [35.035, 41.975, 35.225, 42.068], il: [34.20, 41.66, 35.44, 42.14] };

export function cizimHarita(kiyi, isaretler, secili, kutu) {
  const [a, b, c, d] = KUTU[kutu] ?? KUTU.merkez, W = 360, H = kutu === 'il' ? 220 : 260;
  const k = Math.cos((b + d) / 2 * Math.PI / 180), s = Math.min(W / ((c - a) * k), H / (d - b));
  const ox = (W - (c - a) * k * s) / 2, oy = (H - (d - b) * s) / 2;
  const P = (x, y) => [+(ox + (x - a) * k * s).toFixed(1), +(oy + (d - y) * s).toFixed(1)];
  const pts = kiyi.map(q => P(...q).join()), son = kiyi[kiyi.length - 1];
  const kara = [...pts, P(36.2, son[1]), P(36.2, 40.5), P(33.4, 40.5), P(33.4, kiyi[0][1])].join(' L');
  let o = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plaj haritası" style="background:#62c4d4"><path d="M${kara}Z" fill="#ffe9c9"/><path d="M${pts.join(' L')}" fill="none" stroke="#0005" stroke-width="1.5"/>`;
  const dolu = [];
  const sirali = [...isaretler].sort((u, v) => (u.tur === 'oneri') - (v.tur === 'oneri') || (u.id === secili) - (v.id === secili));
  for (const m of sirali) {
    const [gx, gy] = P(m.lo, m.la);
    if (m.tur === 'yasak') {
      o += `<g class="yasak" data-yer="${m.id}"><circle cx="${gx}" cy="${gy}" r="8" fill="#fff" stroke="#c0271b" stroke-width="3"/><path d="M${gx - 4} ${gy}h8" stroke="#c0271b" stroke-width="3"/></g>`;
      continue;
    }
    let x = gx, y = gy;
    for (let t = 0; t < 24 && dolu.some(q => Math.hypot(q[0] - x, q[1] - y) < 21); t++) {
      const g = t * 1.3, u = 14 + t * 1.5; x = +(gx + Math.cos(g) * u).toFixed(1); y = +(gy + Math.sin(g) * u + 8).toFixed(1);
    }
    dolu.push([x, y]);
    o += `<g data-yer="${m.id}"><path d="M${gx} ${gy}L${x} ${y}" stroke="#12303c"/><circle cx="${gx}" cy="${gy}" r="2.5" fill="#12303c"/><circle cx="${x}" cy="${y}" r="${m.id === secili ? 14 : 11}" fill="${m.renk}" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${m.no ?? ''}</text></g>`;
  }
  return o + `<text x="${W - 5}" y="${H - 5}" text-anchor="end" font-size="9" fill="#12303c">© OpenStreetMap katkıcıları</text></svg>`;
}

let kitaplik;
function maplibreYukle() {
  kitaplik ??= new Promise((tamam, hata) => {
    const c = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'vendor/maplibre-gl.css' });
    const s = Object.assign(document.createElement('script'), { src: 'vendor/maplibre-gl.js' });
    s.onload = () => tamam(window.maplibregl); s.onerror = hata;
    document.head.append(c, s);
  }).catch(e => { kitaplik = null; throw e; });
  return kitaplik;
}

export function haritaKur(el, { kiyi, isaretler, secili, kutu, sec }) {
  el.innerHTML = cizimHarita(kiyi, isaretler, secili, kutu);
  const tik = e => { const g = e.target.closest('[data-yer]'); if (g) sec(g.dataset.yer); };
  el.addEventListener('click', tik);
  let harita, bitti = false, sure;
  const vazgec = () => { harita?.remove(); harita = null; el.querySelector('.canli')?.remove(); };
  maplibreYukle().then(gl => {
    if (bitti || !navigator.onLine) return;
    const kap = Object.assign(document.createElement('div'), { className: 'canli' });
    el.append(kap);
    const [a, b, c, d] = KUTU[kutu] ?? KUTU.merkez;
    harita = new gl.Map({ container: kap, style: 'https://tiles.openfreemap.org/styles/liberty', bounds: [[a, b], [c, d]], attributionControl: { compact: false }, dragRotate: false });
    harita.touchZoomRotate.disableRotation(); // harita dönmesin: rüzgâr okları kuzeye göre
    harita.keyboard.disableRotation();
    sure = setTimeout(vazgec, 8000);
    harita.once('load', () => {
      clearTimeout(sure);
      if (harita.getLayer('background')) harita.setPaintProperty('background', 'background-color', '#ffe9c9');
      if (harita.getLayer('water')) harita.setPaintProperty('water', 'fill-color', '#62c4d4');
      kap.classList.add('hazir');
      el.querySelector(':scope > svg')?.remove();
    });
    for (const m of [...isaretler].sort((u, v) => (u.tur === 'oneri') - (v.tur === 'oneri'))) {
      const dg = document.createElement('button');
      dg.className = `igne ${m.tur}${m.id === secili ? ' secili' : ''}`;
      dg.style.background = m.tur === 'yasak' ? '#fff' : m.renk;
      dg.textContent = m.tur === 'yasak' ? '−' : m.no;
      dg.setAttribute('aria-label', m.ad ?? m.id);
      dg.onclick = e => { e.stopPropagation(); sec(m.id); };
      new gl.Marker({ element: dg }).setLngLat([m.lo, m.la]).addTo(harita);
    }
  }).catch(() => { /* çizim kalır */ });
  return { kaldir() { bitti = true; clearTimeout(sure); el.removeEventListener('click', tik); vazgec(); } };
}
