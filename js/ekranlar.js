// Ekranlar: durum -> HTML. DOM'a dokunmaz. Kullanıcıya giden veri metni kacir() ile yazılır.
import { AYAR } from './ayar.js';
import { degerlendir, duyuruAktif } from './oneri.js';

export const AD = { K: 'Yıldız', KD: 'Poyraz', D: 'Gündoğusu', GD: 'Keşişleme', G: 'Kıble', GB: 'Lodos', B: 'Günbatısı', KB: 'Karayel' };
const SEKIZ = Object.keys(AD);
const yonAdi = d => AD[SEKIZ[((Math.round(d / 45) % 8) + 8) % 8]];

export const kacir = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bil = s => (s ? kacir(s) : 'bilinmiyor');
const sayi = (v, b = 0) => (Number.isFinite(v) ? v.toFixed(b).replace('.', ',') : '?');
const saat = t => new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t);
const ik = n => `<img class="ik" src="img/${n}.png" alt="">`;

export function sezonda(simdi) {
  const ag = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', month: '2-digit', day: '2-digit' }).format(simdi);
  return ag >= AYAR.sezon[0] && ag <= AYAR.sezon[1];
}
export function kontrolEski(duyurular, simdi) {
  if (!sezonda(simdi)) return false;
  const t = Date.parse(duyurular.son_kontrol);
  return !(simdi.getTime() - t <= AYAR.kontrolSaat * 3_600_000);
}

export function denemeHavasi(hava, yon, simdi) {
  const a = SEKIZ.indexOf(yon) * 45;
  if (!hava) return { ruzgar: 20, ruzgarYon: a, hamle: 20, dalga: 0, dalgaYon: a, olu: 0, oluYon: a, su: null, zaman: simdi.getTime() };
  return { ...hava, ruzgarYon: a, ruzgar: hava.ruzgar >= AYAR.ruzgarHafif ? hava.ruzgar : 20 };
}

const UY = `<div class="uy">Dalmadan önce bir bak: bugün yasak var mı, cankurtaran bayrağı ne renk? Rüzgâr almıyor diye tehlikesiz sanma. Acil <a href="tel:112">112</a>, Sahil Güvenlik <a href="tel:158">158</a>.</div>`;
const aktifler = d => d.veri.duyurular.duyurular.filter(x => duyuruAktif(x, d.simdi));
const yerBul = (d, id) => d.veri.yerler.find(y => y.id === id);

export function serit(d) {
  const o = [];
  if (d.ornek) o.push('<div class="serit kirmizi">ÖRNEK HAVA: gerçek değil, yalnız ekranları denemek için.</div>');
  if (d.veri.deneme) o.push('<div class="serit">Deneme sürümü: yerler yerinde doğrulanmadı.</div>');
  for (const x of aktifler(d)) o.push(`<div class="serit kirmizi">Yasak: ${x.kapsam.map(i => kacir(yerBul(d, i)?.ad ?? i)).join(', ')}. ${kacir(x.gerekce)}</div>`);
  if (kontrolEski(d.veri.duyurular, d.simdi)) o.push('<div class="serit kirmizi">Yasak listesi güncel olmayabilir. Resmî duyuruya bak.</div>');
  if (!sezonda(d.simdi)) o.push('<div class="serit">Yüzme sezonu dışında (15 Haziran - 15 Eylül): cankurtaran bekleme.</div>');
  return o.join('');
}

function havaSerit(d) {
  const h = d.hava;
  if (!h) return '<div class="hava yok">Güncel hava gelmedi.</div>';
  const kutu = (b, k) => `<span><b>${b}</b><small>${k}</small></span>`;
  return `<div class="hava">${kutu(Number.isFinite(h.ruzgarYon) ? yonAdi(h.ruzgarYon) : '?', `${sayi(h.ruzgar)} km/sa`)}${kutu(`${sayi(h.olu, 1)} m`, 'ölü dalga')}${kutu(`${sayi(h.dalga, 1)} m`, 'dalga')}${kutu(`${sayi(h.su)}°`, 'su')}</div><div class="not">${saat(h.zaman)} verisi${Number.isFinite(h.sicaklik) ? `, hava ${sayi(h.sicaklik)}°` : ''}. Open-Meteo</div>`;
}

const kiyidaKal = s => `<div class="kart"><img class="ik dev" src="img/dolphin.png" alt=""><h2>${s.durum === 'kiyida_kal' ? 'Bugün kıyıda kal!' : 'Hava bilgisi yok'}</h2><p>${s.durum === 'kiyida_kal' ? `Deniz sert: ${kacir(s.neden)}.` : 'Güncel rüzgâr ve dalga gelmeden yer önermiyorum.'}</p></div>`;

const kotra = g => `<svg viewBox="0 0 250 190" width="${g}" aria-hidden="true"><path d="M124 12V128" stroke="#7a4a24" stroke-width="5"/><path d="M118 20L40 118H118Z" fill="#fffaf0" stroke="#1d3f8f" stroke-width="3"/><path d="M132 34L200 118H132Z" fill="#fffaf0" stroke="#1d3f8f" stroke-width="3"/><path d="M124 12l34 8-34 10Z" fill="#d7263d"/><path d="M22 128H228L196 166H58Z" fill="#a8642f"/><path d="M22 128H228L220 138H31Z" fill="#d7263d"/><path d="M31 138H220L212 147H39Z" fill="#fffaf0"/><path d="M0 168q16-12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0" fill="none" stroke="#1d3f8f" stroke-width="5" stroke-linecap="round"/></svg>`;

function sahne(d) {
  const dalga = (y, c, f) => `<path d="M0 ${y}${`q${f} -24 ${2 * f} 0t${2 * f} 0`.repeat(5)}V400H0Z" fill="${c}" class="kagit-dalga"/>`;
  const L = d.sonuc.durum === 'oneri' ? d.sonuc.liste.slice(0, 2) : [];
  const baslik = { oneri: L.length ? 'Günaydın<br>Sinop!' : 'Bugün kıyıda<br>çay keyfi!', kiyida_kal: 'Deniz bugün<br>pek coşkulu', veri_yok: 'Merhaba<br>Sinop!' }[d.sonuc.durum];
  return `<div class="sahne"><svg viewBox="0 0 360 292" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="290" cy="58" r="40" fill="#ffcf4a"/><path d="M0 150C50 70 110 118 160 96S280 40 360 120V292H0Z" fill="#3f8f63"/><rect x="226" y="62" width="17" height="48" fill="#fff"/><rect x="226" y="76" width="17" height="11" fill="#d94b3d"/><path d="M222 62h25l-12-16Z" fill="#d94b3d"/>${dalga(146, '#62c4d4', 30)}${dalga(196, '#2ea3c2', 44)}${dalga(262, '#1b7aa6', 36)}</svg><h1>${baslik}</h1>${L.map((x, i) => `<button class="tekne t${i}" data-yer="${kacir(x.yer.id)}">${kotra(i ? 86 : 104)}<span>${kacir(x.yer.ad)}</span></button>`).join('')}</div>`;
}

const manzara = '<svg viewBox="0 0 340 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="340" height="180" fill="#ffc9a3"/><circle cx="230" cy="40" r="24" fill="#fff3b0"/><path d="M0 76Q70 18 170 61T340 50V108H0Z" fill="#2f7d5b"/><rect y="83" width="340" height="97" fill="#1593b4"/><path d="M30 100h60M190 112h60" stroke="#a7e3ee" stroke-width="4" stroke-linecap="round"/><path d="M0 130Q130 104 340 155V180H0Z" fill="#e9c894"/></svg>';
const foto = y => y.fotograflar?.length
  ? `<div class="foto"><img src="${kacir(y.fotograflar[0])}" alt="${kacir(y.ad)}"><div><b>${kacir(y.ad)}</b></div></div>`
  : `<div class="foto">${manzara}<em>Temsili çizim</em><div><b>${kacir(y.ad)}</b></div></div>`;

const SEVIYE = [['Rüzgâr almıyor gibi', '#17935c'], ['Biraz alır', '#b87600']];

function gul(secili) {
  const P = (r, a) => [(150 + r * Math.sin(a * Math.PI / 180)).toFixed(1), (118 - r * Math.cos(a * Math.PI / 180)).toFixed(1)];
  return `<svg class="gul" viewBox="-30 -14 360 264" role="group" aria-label="Rüzgâr gülü"><circle cx="150" cy="118" r="80" fill="#0f5561" stroke="#ffd66b" stroke-width="3"/>${SEKIZ.map((k, i) => {
    const a = i * 45, s = k === secili, t = P(i % 2 ? 54 : 76, a), x = P(114, a);
    return `<g data-yon="${k}" role="button" tabindex="0" aria-label="${AD[k]}" aria-pressed="${s}"><path d="M150 118L${P(16, a - 45)}L${t}L${P(16, a + 45)}Z" fill="${s ? '#ff7a59' : i % 2 ? '#7fc8c0' : '#ffd66b'}"/><rect x="${x[0] - 40}" y="${x[1] - 18}" width="80" height="36" rx="18" fill="${s ? '#c9452a' : '#0b3a43'}"/><text x="${x[0]}" y="${+x[1] + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${AD[k]}</text></g>`;
  }).join('')}<circle cx="150" cy="118" r="20" fill="#fff"/></svg>`;
}

// Listede gösterilecek sonuç: deneme yönü seçiliyse onunla, fırtınada her zaman gerçek durum.
export function listeSonucu(d) {
  if (!d.yon || d.sonuc.durum === 'kiyida_kal') return d.sonuc;
  return degerlendir(d.veri.yerler, denemeHavasi(d.hava, d.yon, d.simdi), d.veri.duyurular.duyurular, d.simdi, d.konum);
}
export function isaretler(d) {
  const s = listeSonucu(d), yasakli = new Set(aktifler(d).flatMap(x => x.kapsam));
  const m = (y, ek) => ({ id: y.id, ad: y.ad, la: y.enlem, lo: y.boylam, ...ek });
  return [...s.liste.map((x, i) => m(x.yer, { no: i + 1, tur: 'oneri', renk: SEVIYE[x.seviye][1] })),
    ...d.veri.yerler.filter(y => y.durum === 'yasak' || yasakli.has(y.id)).map(y => m(y, { tur: 'yasak' }))];
}

const dg = (git, i, yazi, ek = '', sinif = '') => `<button class="btn ${sinif}" data-git="${git}">${ik(i)}<span>${yazi}${ek ? `<small>${ek}</small>` : ''}</span></button>`;
const dis = (url, i, yazi, sinif = '') => `<a class="btn ${sinif}" href="${url}" target="_blank" rel="noopener">${ik(i)}<span>${yazi}</span></a>`;
const yolAdresi = (y, ios) => (ios ? `https://maps.apple.com/?daddr=${y.enlem},${y.boylam}` : `https://www.google.com/maps/dir/?api=1&destination=${y.enlem},${y.boylam}`);

function isletmeEkrani(d, tur, baslik, resim, bos, eylem) {
  const L = d.veri.isletmeler.filter(x => x.tur === tur && x.izin_tarihi);
  return `<h2>${baslik}</h2>${tur !== 'taksi' ? `<div class="sekme"><button data-git="tekne" aria-pressed="${tur === 'tekne'}">Tekne kirala</button><button data-git="yat" aria-pressed="${tur === 'yat'}">Özel yat turu</button></div>` : ''}${L.length
    ? L.map(x => `<div class="kart sol"><h3>${kacir(x.ad)}</h3><p>${[x.kalkis_yeri ?? x.durak_konumu, x.rota, x.sure, x.kisi && `${x.kisi} kişi`, x.fiyat, x.saatler].filter(Boolean).map(kacir).join(', ')}</p><a class="btn ana" href="tel:${String(x.telefon).replace(/[^\d+]/g, '')}">${ik(resim)}<span>${eylem}<small>${kacir(x.telefon)}</small></span></a></div>`).join('')
    : `<div class="kart">${`<img class="ik dev" src="img/${resim}.png" alt="">`}<p>${bos}</p></div><button class="btn ana" disabled>${ik(resim)}<span>${eylem}<small>Daha kayıt yok</small></span></button>`}`;
}

export const ekranlar = {
  ana(d) {
    return `${serit(d)}${sahne(d)}${d.sonuc.durum === 'oneri' ? '' : kiyidaKal(d.sonuc)}${havaSerit(d)}
${dg('liste', 'beach_with_umbrella', 'Bugün nereye kaçalım?', '', 'ana')}
<div class="iki">${dg('git', 'compass', 'Beni götür')}${dg('oner', 'spiral_shell', 'Başka yer öner')}</div>
<div class="uc">${dg('tekne', 'motor_boat', 'Tekne kirala')}${dg('yat', 'sailboat', 'Özel yat turu')}${dg('taksi', 'taxi', 'Taksi çağır')}</div>${UY}
<button class="bag" data-git="hakkinda">Hakkında ve kaynaklar</button>`;
  },
  liste(d) {
    const s = listeSonucu(d), gercek = d.hava ? SEKIZ[((Math.round(d.hava.ruzgarYon / 45) % 8) + 8) % 8] : null, secili = d.yon ?? gercek;
    const deneme = d.yon ? `<div class="serit sari">Deneme: ${AD[d.yon].toLocaleLowerCase('tr')} olsaydı.${d.hava ? (d.hava.ruzgar < AYAR.ruzgarHafif ? ' Rüzgâr 20 km/sa varsayıldı.' : '') : ' Varsayım: rüzgâr 20 km/sa, dalga yok.'} <button data-yon="">Bugüne dön</button></div>` : '';
    const bos = s.durum === 'oneri' ? '<div class="uy">Bu rüzgârda listedeki hiçbir yer kapalı görünmüyor. Bugün denize girmemek daha iyi olabilir.</div>' : kiyidaKal(s);
    return `${serit(d)}<h2>${secili ? `${AD[secili]} varsa buralara!` : 'Rüzgârı seç'}</h2>${gul(secili)}${deneme}
<div class="sekme"><button data-bolge="merkez" aria-pressed="${d.bolge === 'merkez'}">Şehir merkezi</button><button data-bolge="il" aria-pressed="${d.bolge === 'il'}">Tüm il</button></div>
<div id="harita" class="harita"></div><div class="not"><i style="background:#17935c"></i>rüzgâr almıyor gibi <i style="background:#b87600"></i>biraz alır <i class="y"></i>yasak kaydı</div>
${s.ripUyarisi ? '<div class="serit kirmizi">Kuzeyden dalga var: kuzey kıyıda rip akıntısı riski.</div>' : ''}${UY}
${d.konum ? '' : '<button class="bag" data-konum="1">Bana yakın olanlar üstte olsun</button>'}
${s.liste.length ? s.liste.map((x, i) => `<button class="sat" data-yer="${kacir(x.yer.id)}"><span class="no" style="background:${SEVIYE[x.seviye][1]}">${i + 1}</span><span><b>${kacir(x.yer.ad)}</b><small>${SEVIYE[x.seviye][0]}, ${kacir(x.yer.ilce)}${x.yer.durum === 'dogrulanmamis' ? ', doğrulanmadı' : ''}</small>${x.notlar.map(n => `<small class="dikkat">${kacir(n)}</small>`).join('')}</span></button>`).join('') : bos}
<details><summary>Yasak kaydı olan yerler</summary>${d.veri.yerler.filter(y => y.durum === 'yasak').map(y => `<button class="sat" data-yer="${kacir(y.id)}"><span class="no y">−</span><span><b>${kacir(y.ad)}</b><small>${kacir(y.not_ || y.uyari)}</small></span></button>`).join('')}</details>`;
  },
  git(d) {
    const s = d.sonuc;
    if (s.durum !== 'oneri') return `${serit(d)}${kiyidaKal(s)}${UY}${dg('ana', 'dolphin', 'Başa dön')}`;
    if (!s.liste.length) return `${serit(d)}<div class="uy">Bu rüzgârda önerebileceğim kapalı bir yer yok.</div>${UY}${dg('ana', 'dolphin', 'Başa dön')}`;
    const i = d.sira % s.liste.length, x = s.liste[i], y = x.yer, onayGerek = kontrolEski(d.veri.duyurular, d.simdi) && !d.onay;
    return `${serit(d)}<h2>Atla, götüreyim!</h2>${foto(y)}<div class="uy">${SEVIYE[x.seviye][0]}. ${[...x.notlar, y.not_].filter(Boolean).map(kacir).join(' ')}</div>
${onayGerek ? `<button class="btn ana" data-onay="1">${ik('compass')}<span>Yasak duyurusuna baktım, devam<small>Listemiz son 24 saatte kontrol edilmedi</small></span></button>` : dis(yolAdresi(y, d.ios), 'compass', 'Hadi gidelim', 'ana')}
<button class="btn" data-sonraki="1">${ik('spiral_shell')}<span>Yok, başka yer<small>${i + 1}. öneri, toplam ${s.liste.length}</small></span></button>
<button class="bag" data-yer="${kacir(y.id)}">Bu yeri anlat</button>${UY}`;
  },
  koy(d) {
    const y = yerBul(d, d.yerId);
    if (!y) return `${serit(d)}<div class="kart"><p>Bu yeri bulamadım.</p></div>${dg('liste', 'world_map', 'Haritaya dön')}`;
    const yasak = y.durum === 'yasak' || aktifler(d).some(a => a.kapsam.includes(y.id));
    const satir = (a, v) => `<dt>${a}</dt><dd>${v}</dd>`;
    const ara = t => `https://www.google.com/maps/search/${t}/@${y.enlem},${y.boylam},15z`;
    const ck = y.cankurtaran;
    return `${serit(d)}${foto(y)}${yasak ? '<div class="serit kirmizi">Bu yer için yasak kaydı var. Yol tarifi vermiyorum.</div>' : ''}${y.durum === 'dogrulanmamis' ? '<div class="serit sari">Bu yer henüz doğrulanmadı.</div>' : ''}${d.sonuc.durum === 'kiyida_kal' ? kiyidaKal(d.sonuc) : ''}
<dl>${satir('Zemin', bil(y.zemin))}${satir('Deniz içi', bil(y.deniz_ici))}${satir('Derinleşme', bil(y.derinlesme))}${satir('Ulaşım', bil(y.ulasim))}${satir('Issız yer notu', bil(y.issiz_not))}${satir('Tesis', bil(y.tesis))}${satir('Cankurtaran', bil(ck && (typeof ck === 'string' ? ck : `${ck.yil} ${ck.saat}`)))}${satir('Uyarı', kacir([y.not_, y.uyari].filter(Boolean).join(' ')) || 'kayıt yok')}${satir('Su kalitesi', '<a href="https://yuzme.saglik.gov.tr/ara?cityId=57" target="_blank" rel="noopener">Sağlık Bakanlığı sayfasında bak</a>')}${satir('Konum', `${y.enlem.toFixed(5)}, ${y.boylam.toFixed(5)} <button class="bag" data-kopyala="${y.enlem}, ${y.boylam}">Kopyala</button>`)}${satir('Doğrulama', bil(y.dogrulama_tarihi))}</dl>
${yasak ? '' : dis(yolAdresi(y, d.ios), 'compass', 'Yol tarifi', 'ana')}
<div class="iki">${dis(ara('market'), 'world_map', 'Yakında market')}${dis(ara('restoran'), 'world_map', 'Yakında yemek')}</div>
<details><summary>Kaynaklar</summary><ul>${y.kaynaklar.filter(k => /^https?:\/\//.test(k.url)).map(k => `<li><a href="${kacir(k.url)}" target="_blank" rel="noopener">${kacir(new URL(k.url).hostname)}</a>, okunma ${kacir(k.tarih)}</li>`).join('')}</ul></details>${UY}`;
  },
  tekne: d => isletmeEkrani(d, 'tekne', 'Tekne kirala', 'motor_boat', 'Kaptanlar, kalkış yeri ve kişi sayısı burada olacak. Daha kimseyi eklemedik.', 'Kaptanı ara'),
  yat: d => isletmeEkrani(d, 'yat', 'Özel yat turu', 'sailboat', 'Rota, süre, kalkış yeri ve telefon burada olacak. Daha kayıt toplamadık.', 'Tur için ara'),
  taksi: d => isletmeEkrani(d, 'taksi', 'Taksi çağır', 'taxi', 'Duraklar burada çıkacak, tek dokunuşla arayacaksın. Daha doğrulanmış numara yok.', 'Taksiyi ara'),
  yaz() {
    const i = AYAR.iletisim, metin = encodeURIComponent('Sinop deniz uygulaması için önerim: ');
    const url = i?.whatsapp ? `https://wa.me/${i.whatsapp}?text=${metin}` : i?.eposta ? `mailto:${i.eposta}?subject=${metin}` : null;
    return `<h2>Bize yaz</h2><div class="kart"><img class="ik dev" src="img/love_letter.png" alt=""><p>Yanlış bir şey mi gördün, yeni bir koy mu biliyorsun? Anlat, birlikte düzeltelim.</p></div>${url ? dis(url, 'love_letter', 'Mesaj yaz', 'ana') : `<button class="btn ana" disabled>${ik('love_letter')}<span>Mesaj yaz<small>İletişim kanalı daha eklenmedi</small></span></button>`}`;
  },
  hakkinda(d) {
    return `<h2>Hakkında</h2><div class="kart sol"><p>Sinop için ücretsiz deniz yardımcısı. Öneriler rüzgâr, dalga ve kıyı şeklinden hesaplanır; yanılabilir.</p>
<p>Hava ve deniz: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0).</p>
<p>Harita: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap katkıcıları</a> (ODbL), <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, OpenMapTiles; <a href="vendor/maplibre-LICENSE.txt">MapLibre lisansı</a>.</p>
<p>Simgeler: <a href="img/LICENSE-fluentui-emoji.txt">Microsoft Fluent Emoji (MIT)</a>. Yazı tipi: <a href="fonts/OFL-Baloo2.txt">Baloo 2 (OFL)</a>.</p>
<p>Kişisel veri toplanmaz. Konumun istersen sıralama için kullanılır ve telefonundan çıkmaz. Harita ve hava servislerine telefonundan doğrudan bağlanılır.</p>
<p>Yasak listesi son kontrol: ${d.veri.duyurular.son_kontrol ? saat(Date.parse(d.veri.duyurular.son_kontrol)) : 'henüz yapılmadı'}.</p></div>${dg('ana', 'dolphin', 'Başa dön')}`;
  },
};
