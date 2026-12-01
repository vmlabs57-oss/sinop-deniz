// Ekranlar: durum -> HTML. DOM'a dokunmaz. Kullanıcıya giden veri metni kacir() ile yazılır.
import { AYAR } from './ayar.js';
import { degerlendir, duyuruAktif, merkezeKm } from './oneri.js';
import { uzaklik, PLAN_PAYI } from './hava.js';

export const AD = { K: 'Yıldız', KD: 'Poyraz', D: 'Gündoğusu', GD: 'Keşişleme', G: 'Kıble', GB: 'Lodos', B: 'Günbatısı', KB: 'Karayel' };
const SEKIZ = Object.keys(AD);
const yonAdi = d => AD[SEKIZ[((Math.round(d / 45) % 8) + 8) % 8]];
const PUSULA = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
const yonAdi8 = d => PUSULA[((Math.round(d / 45) % 8) + 8) % 8];

export const kacir = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bil = s => (s ? kacir(s) : 'bilinmiyor');
const sayi = (v, b = 0) => (Number.isFinite(v) ? v.toFixed(b).replace('.', ',') : '?');
const saat = t => new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(t);
const ik = n => `<img class="ik" src="img/${n}.svg" alt="">`;

export function sezonda(simdi) {
  const ag = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', month: '2-digit', day: '2-digit' }).format(simdi);
  return ag >= AYAR.sezon[0] && ag <= AYAR.sezon[1];
}
export function kontrolEski(duyurular, simdi) {
  if (!sezonda(simdi)) return false;
  const t = Date.parse(duyurular.son_kontrol);
  return !(simdi.getTime() - t <= AYAR.kontrolSaat * 3_600_000);
}

const UY = `<div class="uy">Dalmadan önce bir bak: bugün yasak var mı, cankurtaran bayrağı ne renk? Rüzgâr almıyor diye tehlikesiz sanma. Acil <a href="tel:112">112</a>, Sahil Güvenlik <a href="tel:158">158</a>.</div>`;
const aktifler = d => d.veri.duyurular.duyurular.filter(x => duyuruAktif(x, d.simdi));
const yerBul = (d, id) => d.veri.yerler.find(y => y.id === id);

const KODLAR = [[[0], 'Açık', 'sun'], [[1, 2], 'Parçalı bulutlu', 'sun_behind_cloud'], [[3], 'Bulutlu', 'cloud'], [[45, 48], 'Sisli', 'fog'],
  [[51, 53, 55, 56, 57], 'Çiseli', 'cloud_with_rain'], [[61, 63, 65, 66, 67], 'Yağmurlu', 'cloud_with_rain'], [[71, 73, 75, 77, 85, 86], 'Karlı', 'cloud_with_snow'],
  [[80, 81, 82], 'Sağanak', 'cloud_with_rain'], [[95, 96, 99], 'Fırtınalı', 'cloud_with_lightning_and_rain']];
export function havaKodu(kod, gece) {
  const k = KODLAR.find(x => x[0].includes(kod));
  return k ? [k[1], kod === 0 && gece ? 'crescent_moon' : k[2]] : null;
}

const KONU_ADI = { deniz: 'Deniz', hava: 'Hava raporu', su: 'Su kesintisi', elektrik: 'Elektrik', yol: 'Yol', etkinlik: 'Etkinlik', spor: 'Spor' };
const RESMI = /^https:\/\/www\.sinop\.(gov|bel)\.tr\//;
// Yalnız ilgilendiğimiz konular; eski taramadan kalan başka sınıflar gösterilmez.
const akisOgeleri = d => (d.akis?.ogeler ?? []).filter(x => RESMI.test(x.url))
  .map(x => ({ ...x, tur: x.tur.filter(t => Object.hasOwn(KONU_ADI, t)) })).filter(x => x.tur.length);
const yeni = (d, x, gun) => x.tarih && d.simdi.getTime() - Date.parse(`${x.tarih}T00:00:00+03:00`) <= gun * 86_400_000;
const KONU_SIMGE = { deniz: 'water_wave', hava: 'sun_behind_cloud', su: 'droplet', elektrik: 'elektrik', yol: 'yol', etkinlik: 'admission_tickets', spor: 'spor' };
const duyuruKarti = x => `<a class="duyuru" href="${kacir(x.url)}" target="_blank" rel="noopener"><span class="balonik k-${kacir(x.tur[0])}">${ik(KONU_SIMGE[x.tur[0]] ?? 'duyuru')}</span><span><b>${kacir(x.baslik)}</b><small>${[x.tur.map(t => KONU_ADI[t] ?? t).join(', '), x.kaynak, x.tarih?.split('-').reverse().slice(0, 2).join('.')].filter(Boolean).map(kacir).join(' · ')}</small></span></a>`;
function anaDuyuru(d) {
  const L = akisOgeleri(d).filter(x => yeni(d, x, 14) && !x.tur.includes('deniz')).slice(0, 3);
  return `${L.length ? `<h3>Sinop’ta neler oluyor?</h3>${L.map(duyuruKarti).join('')}` : ''}<button class="hap-btn" data-git="duyuru">${ik('duyuru')}Tüm duyurulara bak</button>`;
}

export function serit(d) {
  const o = [], hap = [];
  for (const x of akisOgeleri(d).filter(x => x.tur.includes('deniz') && yeni(d, x, AYAR.akisUyariGun)).slice(0, 2)) o.push(`<div class="serit kirmizi">Resmî duyuru: <a href="${kacir(x.url)}" target="_blank" rel="noopener">${kacir(x.baslik)}</a></div>`);
  if (d.ornek) o.push('<div class="serit kirmizi">ÖRNEK HAVA: gerçek değil, yalnız ekranları denemek için.</div>');
  if (d.veri.deneme) hap.push('<span>Deneme sürümü, yerler doğrulanmadı</span>');
  for (const x of aktifler(d)) o.push(`<div class="serit kirmizi">Yasak: ${x.kapsam.map(i => kacir(yerBul(d, i)?.ad ?? i)).join(', ')}. ${kacir(x.gerekce)}</div>`);
  if (kontrolEski(d.veri.duyurular, d.simdi)) o.push('<div class="serit kirmizi">Yasak listesi güncel olmayabilir. Resmî duyuruya bak.</div>');
  if (!sezonda(d.simdi)) hap.push('<span>Yüzme sezonu dışında, cankurtaran yok</span>');
  return o.join('') + (hap.length ? `<div class="haplar">${hap.join('')}</div>` : '');
}

function havaKarti(d) {
  const h = d.hava, b = d.bilgi;
  const kod = havaKodu(b?.gunKod ?? b?.kod ?? h?.kod, b?.gece);
  const sicak = b?.sicaklik ?? h?.sicaklik;
  const cip = (resim, ana, alt) => `<span>${ik(resim)}<b>${ana}</b><small>${alt}</small></span>`;
  const cipler = [
    h ? cip('leaf_fluttering_in_wind', Number.isFinite(h.ruzgarYon) ? yonAdi(h.ruzgarYon) : '?', `${sayi(h.ruzgar)} km/sa`) : '',
    Number.isFinite(sicak) ? cip('thermometer', `${sayi(sicak)}°`, 'hava') : '',
    Number.isFinite(b?.nem) ? cip('droplet', `%${sayi(b.nem)}`, 'nem') : '',
  ].join('');
  // Deniz verileri: ortalama büyük, kararda kullanılan en yüksek tahmin altında.
  const dalgaCip = (resim, ad, v, yon, enb) => cip(resim, `${sayi(v, 1)} m`, [ad, Number.isFinite(yon) ? yonAdi(yon) : '', Number.isFinite(enb) && enb - v >= 0.05 ? `en çok ${sayi(enb, 1)}` : ''].filter(Boolean).join('<br>'));
  const deniz = h ? [
    dalgaCip('water_wave', 'ölü dalga', h.olu, h.oluYon, h.oluMax),
    dalgaCip('dalga', 'dalga', h.dalga, h.dalgaYon, h.dalgaMax),
    cip('thermometer', Number.isFinite(h.su) ? `${sayi(h.su)}°` : '?', 'su'),
    cip('wind_face', Number.isFinite(h.hamle) ? `${sayi(h.hamle)} km/sa` : '?', ['ani rüzgâr', Number.isFinite(h.hamleMax) && h.hamleMax - h.hamle >= 1 ? `en çok ${sayi(h.hamleMax)}` : ''].filter(Boolean).join('<br>')),
  ].join('') : '';
  const aralikGun = Number.isFinite(b?.enk) && Number.isFinite(b?.enb) ? `<small>bugün ${sayi(b.enk)}°–${sayi(b.enb)}°</small>` : '';
  const R = h?.kaynaklar?.ruzgar ?? [], D = h?.kaynaklar?.dalga ?? [];
  const aralik = (L, a, n = 0) => { const v = L.map(x => x[a]).filter(Number.isFinite); return v.length ? `${sayi(Math.min(...v), n)}–${sayi(Math.max(...v), n)}` : '?'; };
  const knm = '42.030';
  const ayrinti = h ? `<details><summary>Kaynaklar ve ayrıntı${h.ayrisma ? ' (tahminler ayrışıyor)' : ''}</summary>
<p>${saat(h.zaman)} verisi${R.length ? `, ${R.length} rüzgâr ve ${D.length} dalga kaynağının ortalaması` : ''}.${h.ayrisma ? ` Kaynaklar ayrışıyor: rüzgâr ${aralik(R, 'hiz')} km/sa, dalga ${aralik(D, 'dalga', 1)} m. Kararı en yüksek tahmine göre veriyorum.` : ''}</p>
<ul>${R.map(x => `<li>${kacir(x.ad)}: rüzgâr ${sayi(x.hiz)} km/sa${Number.isFinite(x.hamle) ? `, ani ${sayi(x.hamle)}` : ''}</li>`).join('')}${D.map(x => `<li>${kacir(x.ad)} dalga: ${sayi(x.dalga, 1)} m</li>`).join('')}</ul>
<div class="iki">${dis(`https://www.windy.com/${knm}/35.150?${knm},35.150,10`, 'world_map', 'Windy’de aç')}${dis(`https://www.windguru.cz/map/?lat=${knm}&lon=35.150&zoom=10`, 'sailboat', 'Windguru’da bak')}</div></details>` : '';
  return `<div class="gun"><div class="gun-ust">${ik(kod?.[1] ?? 'sun_behind_cloud')}<div><b>${kod?.[0] ?? 'Hava'}</b>${aralikGun}</div></div>${h ? '' : '<p>Güncel rüzgâr ve dalga gelmedi.</p>'}<div class="cipler">${cipler}</div>${deniz ? `<div class="cipler deniz">${deniz}</div>` : ''}${ayrinti}</div>`;
}

// Günün saatlerine göre uygun plaj ve koylar (öneri kuralının aynısı, o saatin tahminiyle).
function gunPlani(d) {
  const L = d.hava ? (d.plan ?? []).filter(x => x.t >= d.simdi.getTime() - PLAN_PAYI) : [];
  if (!L.length) return '';
  let dogrulanmamis = false, sari = false;
  const ZAMAN = { 9: ['sabah', 'sun_horizon'], 13: ['ogle', 'sun'], 17: ['aksam', 'sun_horizon'] };
  const kartlar = L.map(x => {
    const h = x.hava, [sinif, resim] = ZAMAN[x.saat] ?? ZAMAN[13];
    let ic = '<p class="soz">Bu saat için tahmin alınamadı.</p>', kosul = '';
    if (h) {
      kosul = `<div class="kosul"><span>${yonAdi(h.ruzgarYon)} ${sayi(h.ruzgar)} km/sa</span><span>dalga ${sayi(h.dalga, 1)} m</span><span>ölü dalga ${sayi(h.olu, 1)} m</span></div>`;
      const s = degerlendir(d.veri.yerler, h, d.veri.duyurular.duyurular, new Date(x.t));
      if (s.durum === 'kiyida_kal') ic = `<p class="soz sert">Deniz huysuz (${kacir(s.neden)}), bu saatte yüzme yok.</p>`;
      else if (!s.liste.length) ic = '<p class="soz">Bu saatte içimize sinen bir yer çıkmadı.</p>';
      else {
        const ilk = s.liste.slice(0, 6);
        dogrulanmamis ||= ilk.some(i => i.yer.durum === 'dogrulanmamis'); sari ||= ilk.some(i => i.seviye);
        ic = `<div class="yerhap">${ilk.map(i => `<button class="${i.seviye ? 'sari' : ''}" data-yer="${kacir(i.yer.id)}">${kacir(i.yer.ad)}${i.yer.durum === 'dogrulanmamis' ? ' *' : ''}</button>`).join('')}</div>${s.liste.length > 6 ? `<p><small>ve ${s.liste.length - 6} yer daha</small></p>` : ''}${s.ripUyarisi ? '<p class="soz sert">Kuzey kıyıda rip akıntısı riski.</p>' : ''}`;
      }
    }
    return `<div class="dilim ${sinif}"><div class="dilim-bas"><span class="balonik">${ik(resim)}</span><b>${x.ad}</b><time>${String(x.saat).padStart(2, '0')}:00</time></div>${ic}${kosul}</div>`;
  }).join('');
  return `<section class="plan"><h3>${L[0].gun} saat saat nereye?</h3>${kartlar}<p class="not">Tahmin bu, yola çıkmadan bir daha bak.${dogrulanmamis ? ' * henüz doğrulanmadı.' : ''}${sari ? ' Sarı: biraz rüzgâr ya da dalga alabilir.' : ''}</p></section>`;
}

const CAY = '<svg class="cay" viewBox="0 0 120 110" aria-hidden="true"><path d="M46 8q-9 9 0 18t0 16M64 4q-9 10 0 20t0 18M82 10q-8 8 0 16t0 14" fill="none" stroke="#f3b184" stroke-width="4" stroke-linecap="round"/><ellipse cx="62" cy="96" rx="46" ry="9" fill="#fff" stroke="#d2452f" stroke-width="3"/><path d="M42 48h40q2 12-7 20t0 24H49q9-16 0-24t-7-20Z" fill="#fff" stroke="#b9603f" stroke-width="3" stroke-linejoin="round"/><path d="M45 57h34q-2 6-7 11t1 21H51q6-16 1-21t-7-11Z" fill="#c8452b"/></svg>';
// Fırtınada samimi ama net: yüzme yok. Veri yoksa süs değil, bilgi.
const merkezden = L => [...L].sort((a, b) => merkezeKm(a) - merkezeKm(b));
const kiyidaKal = s => (s.durum === 'kiyida_kal'
  ? `<div class="kart kiyida">${CAY}<h2>Bugün kıyıda kal!</h2><p>Deniz biraz huysuz: ${kacir(s.neden)} bekleniyor. Yüzmeyi başka güne bırakalım, çayın demi hazır.</p><div class="iki"><button class="hap-btn" data-git="liste">${ik('beach_with_umbrella')}Kuytu köşeler</button><button class="hap-btn" data-git="yemek">${ik('fork_and_knife_with_plate')}Ne yesek?</button></div></div>`
  : `<div class="kart kiyida"><h2>Hava bilgisi yok</h2><p>Güncel rüzgâr ve dalga gelmeden yer önermiyorum. Birazdan yeniden bakalım.</p></div>`);

const kotra = g => `<svg viewBox="0 0 250 190" width="${g}" aria-hidden="true"><path d="M124 12V128" stroke="#7a4a24" stroke-width="5"/><path d="M118 20L40 118H118Z" fill="#fffaf0" stroke="#1d3f8f" stroke-width="3"/><path d="M132 34L200 118H132Z" fill="#fffaf0" stroke="#1d3f8f" stroke-width="3"/><path d="M124 12l34 8-34 10Z" fill="#d7263d"/><path d="M22 128H228L196 166H58Z" fill="#a8642f"/><path d="M22 128H228L220 138H31Z" fill="#d7263d"/><path d="M31 138H220L212 147H39Z" fill="#fffaf0"/><path d="M0 168q16-12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0" fill="none" stroke="#1d3f8f" stroke-width="5" stroke-linecap="round"/></svg>`;

function sahne(d) {
  const dalga = (y, c, f) => `<path d="M0 ${y}${`q${f} -24 ${2 * f} 0t${2 * f} 0`.repeat(5)}V400H0Z" fill="${c}" class="kagit-dalga"/>`;
  const L = d.sonuc.durum === 'oneri' ? d.sonuc.liste.slice(0, 2) : [];
  const baslik = { oneri: L.length ? 'Günaydın<br>Sinop!' : 'Bugün kıyıda<br>çay keyfi!', kiyida_kal: 'Deniz bugün<br>pek coşkulu', veri_yok: 'Merhaba<br>Sinop!' }[d.sonuc.durum];
  return `<div class="sahne"><svg viewBox="0 0 360 292" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="290" cy="58" r="40" fill="#ffcf4a"/><path d="M0 150C50 70 110 118 160 96S280 40 360 120V292H0Z" fill="#3f8f63"/><rect x="226" y="62" width="17" height="48" fill="#fff"/><rect x="226" y="76" width="17" height="11" fill="#d94b3d"/><path d="M222 62h25l-12-16Z" fill="#d94b3d"/>${dalga(146, '#62c4d4', 30)}${dalga(196, '#2ea3c2', 44)}${dalga(262, '#1b7aa6', 36)}</svg><h1>${baslik}</h1>${L.map((x, i) => `<button class="tekne t${i}" data-yer="${kacir(x.yer.id)}">${kotra(i ? 86 : 104)}<span>${kacir(x.yer.ad)}</span></button>`).join('')}</div>`;
}

const manzara = '<svg viewBox="0 0 340 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="340" height="180" fill="#ffc9a3"/><circle cx="230" cy="40" r="24" fill="#fff3b0"/><path d="M0 76Q70 18 170 61T340 50V108H0Z" fill="#2f7d5b"/><rect y="83" width="340" height="97" fill="#1593b4"/><path d="M30 100h60M190 112h60" stroke="#a7e3ee" stroke-width="4" stroke-linecap="round"/><path d="M0 130Q130 104 340 155V180H0Z" fill="#e9c894"/></svg>';
// Görsel üstü rüzgâr pusulası: yön KUZEYE göredir (fotoğrafın bakış yönü bilinmez).
function esinti(d, y) {
  const n = d.noktalar?.[y.id], yon = n?.yon ?? d.hava?.ruzgarYon, hiz = n?.ruzgar ?? d.hava?.ruzgar;
  if (!Number.isFinite(yon)) return '';
  const ok = x => `<path d="M${x} -7l6 8h-3.5v9h-5V1H${x - 6}Z"/>`;
  return `<span class="esinti" style="--aci:${Math.round(yon + 180) % 360}deg"><span class="pusula"><i>K</i><svg viewBox="-24 -24 48 48" aria-hidden="true"><g class="don"><g class="akis">${ok(0).replace('-7l', '-14l')}${ok(0).replace('-7l', '8l')}</g></g></svg></span><b>${yonAdi(yon)}${Number.isFinite(hiz) ? ` ${sayi(hiz)}` : ''}</b></span>`;
}
// Fotoğrafı olmayan yer: kendi koordinatının güncel uydu görüntüsü (EOxCloudless, CC BY-NC-SA 4.0: görünür kaynak şart,
// yalnız ticari olmayan kullanım). Yüklenemezse alttaki çizim görünür.
export function uyduAdresi(y, genKm, en, boy) {
  const dx = genKm / 2 / (111.32 * Math.cos(y.enlem * Math.PI / 180)), dy = genKm * boy / en / 2 / 111.2;
  const kutu = [y.boylam - dx, y.enlem - dy, y.boylam + dx, y.enlem + dy].map(v => v.toFixed(5)).join(',');
  return `https://tiles.maps.eox.at/wms?service=WMS&version=1.1.1&request=GetMap&layers=s2cloudless-2025&styles=&srs=EPSG:4326&bbox=${kutu}&width=${en}&height=${boy}&format=image/jpeg`;
}
const UYDU_KAYNAK = '<a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless</a>, EOX (Copernicus Sentinel 2025)';
const uydu = (y, genKm, en, boy) => `<img class="uydu" src="${kacir(uyduAdresi(y, genKm, en, boy))}" alt="" loading="lazy">`;
// Görsel penceresi: 1. gerçek fotoğraf (varsa), 2. uydu görüntüsü. Fotoğraf yoksa yalnız uydu.
const foto = (d, y) => {
  const f = d.veri.fotograflar?.[y.id];
  const ad = `<div><b>${kacir(y.ad)}</b></div>`;
  const uyduKare = ek => `<div class="foto">${manzara}${uydu(y, 2.4, 720, 360)}<i class="burada" aria-hidden="true"></i><em>Uydu: ${UYDU_KAYNAK}</em>${ek}</div>`;
  if (!f) return uyduKare(`${esinti(d, y)}${ad}`);
  return `<div class="serit-gorsel" tabindex="0" aria-label="${kacir(y.ad)} görselleri"><div class="foto"><img src="${kacir(f.dosya)}" alt="${kacir(y.ad)}">${esinti(d, y)}${ad}</div>${uyduKare(ad)}</div><p class="kaydir">Kaydır: fotoğraf, sonra uydudan bak</p>`;
};

const SEVIYE = [['Rüzgâr almıyor gibi', '#17935c'], ['Biraz alır', '#b87600']];

// Rüzgâr gülü göstergesi: o anki hâkim rüzgâr.
function gul(h) {
  if (!h || !Number.isFinite(h.ruzgarYon)) return '<div class="gul"><span><b>Rüzgâr bilgisi yok</b></span></div>';
  const sira = ((Math.round(h.ruzgarYon / 45) % 8) + 8) % 8;
  const P = (r, a) => `${(60 + r * Math.sin(a * Math.PI / 180)).toFixed(1)},${(60 - r * Math.cos(a * Math.PI / 180)).toFixed(1)}`;
  const kollar = SEKIZ.map((k, i) => `<path d="M60 60L${P(14, i * 45 - 45)}L${P(i === sira ? 58 : i % 2 ? 36 : 48, i * 45)}L${P(14, i * 45 + 45)}Z" fill="${i === sira ? '#e8503f' : i % 2 ? '#9fded6' : '#ffd36e'}"/>`).join('');
  return `<div class="gul"><svg viewBox="0 0 120 120" aria-hidden="true">${kollar}<circle cx="60" cy="60" r="9" fill="#fff"/></svg><span><small>Şu an hâkim rüzgâr</small><b>${AD[SEKIZ[sira]]}</b><small>${sayi(h.ruzgar)} km/sa</small></span></div>`;
}

// Harita üstü rüzgâr okları: ok, rüzgârın GİTTİĞİ yönü gösterir.
function ruzgarOklari(d) {
  const gelis = d.hava?.ruzgarYon;
  if (!Number.isFinite(gelis)) return '';
  const ok = '<svg viewBox="0 0 24 40" aria-hidden="true"><path d="M12 2l9 13h-5.500v22h-7V15H3z"/></svg>';
  return `<div class="oklar" style="--aci:${Math.round(gelis + 180) % 360}deg">${[0, 1, 2, 3, 4, 5].map(i => `<span class="ok o${i}">${ok}</span>`).join('')}<b>Rüzgâr: ${yonAdi(gelis)}, ${sayi(d.hava.ruzgar)} km/sa</b></div>`;
}

// Listede gösterilecek sonuç; fırtınada rüzgârdan korunan yerler.
export function listeSonucu(d) {
  if (d.sonuc.durum !== 'kiyida_kal') return d.sonuc;
  // Yüzme önerisi değil: yalnız rüzgârın yönüne göre korunan yerler.
  const a = d.hava.ruzgarYon;
  const yonler = d.hava.ruzgarYonlar?.length ? d.hava.ruzgarYonlar : [a];
  const sakin = { ruzgar: 20, ruzgarYon: a, ruzgarYonlar: yonler, hamle: 20, dalga: 0, dalgaYon: a, olu: 0, oluYon: a, zaman: d.simdi.getTime() };
  const s = degerlendir(d.veri.yerler, sakin, d.veri.duyurular.duyurular, d.simdi);
  return { ...s, durum: 'korunak', neden: d.sonuc.neden };
}
// Şehir içi kıyı: DSİ'den Karakum'a, Boztepe dahil. Hiçbir kayıt atlanmaz.
const SEHIR = { guney: 41.995, kuzey: 42.045, bati: 35.095, dogu: 35.2 };
export const merkezPlajlari = yerler => yerler.filter(y => y.enlem >= SEHIR.guney && y.enlem <= SEHIR.kuzey && y.boylam >= SEHIR.bati && y.boylam <= SEHIR.dogu)
  .sort((a, b) => merkezeKm(a) - merkezeKm(b) || a.ad.localeCompare(b.ad, 'tr'));
const yerDurumu = (d, y) => (y.durum === 'yasak' || aktifler(d).some(a => a.kapsam.includes(y.id)) ? ['Yasak kaydı', 'yasak'] : y.durum === 'dogrulanmamis' ? ['Doğrulanmadı', 'n'] : y.durum === 'uyarili' ? ['Uyarılı', 'sari'] : ['Resmî listede', 'yesil']);

export function isaretler(d) {
  if (d.ekran === 'merkez') return merkezPlajlari(d.veri.yerler).map((y, i) => ({ id: y.id, ad: y.ad, la: y.enlem, lo: y.boylam, no: i + 1, ...(yerDurumu(d, y)[1] === 'yasak' ? { tur: 'yasak' } : { tur: 'oneri', renk: '#3a7ca5' }) }));
  const s = listeSonucu(d), yasakli = new Set(aktifler(d).flatMap(x => x.kapsam));
  const m = (y, ek) => ({ id: y.id, ad: y.ad, la: y.enlem, lo: y.boylam, ...ek });
  return [...s.liste.map((x, i) => m(x.yer, { no: i + 1, tur: 'oneri', renk: s.durum === 'korunak' ? '#3a7ca5' : SEVIYE[x.seviye][1] })),
    ...(d.yasakGoster ? d.veri.yerler.filter(y => y.durum === 'yasak' || yasakli.has(y.id)).map(y => m(y, { tur: 'yasak' })) : [])];
}

const dg = (git, i, yazi, ek = '', sinif = '') => `<button class="btn ${sinif}" data-git="${git}">${ik(i)}<span>${yazi}${ek ? `<small>${ek}</small>` : ''}</span></button>`;
const dis = (url, i, yazi, sinif = '') => `<a class="btn ${sinif}" href="${url}" target="_blank" rel="noopener">${ik(i)}<span>${yazi}</span></a>`;
const yolAdresi = (y, ios) => (ios ? `https://maps.apple.com/?daddr=${y.enlem},${y.boylam}` : `https://www.google.com/maps/dir/?api=1&destination=${y.enlem},${y.boylam}`);

function isletmeEkrani(d, tur, baslik, resim, bos, eylem) {
  const L = d.veri.isletmeler.filter(x => x.tur === tur && x.izin_tarihi);
  return `<h2>${baslik}</h2>${tur !== 'taksi' ? `<div class="sekme"><button data-git="tekne" aria-pressed="${tur === 'tekne'}">Tekne kirala</button><button data-git="yat" aria-pressed="${tur === 'yat'}">Özel yat turu</button></div>` : ''}${L.length
    ? L.map(x => `<div class="kart sol"><h3>${kacir(x.ad)}</h3><p>${[x.kalkis_yeri ?? x.durak_konumu, x.rota, x.sure, x.kisi && `${x.kisi} kişi`, x.fiyat, x.saatler].filter(Boolean).map(kacir).join(', ')}</p><a class="btn ana" href="tel:${String(x.telefon).replace(/[^\d+]/g, '')}">${ik(resim)}<span>${eylem}<small>${kacir(x.telefon)}</small></span></a></div>`).join('')
    : `<div class="kart">${`<img class="ik dev" src="img/${resim}.svg" alt="">`}<p>${bos}</p></div><button class="btn ana" disabled>${ik(resim)}<span>${eylem}<small>Daha kayıt yok</small></span></button>`}`;
}

// Seçilen noktanın kısa koşul kartı: küçük rüzgâr grafiği ve dört değer.
function yerNotu(d, y) {
  const u = d.konum && uzaklik(d.konum, y);
  const uzak = u ? `<p class="uzak"><b>Sana ${sayi(u.km, 1)} km</b>, ${yonAdi8(u.derece)} yönünde (kuş uçuşu)</p>` : '<button class="bag" data-konum="1">Sana uzaklığını göster</button>';
  const n = d.noktalar?.[y.id];
  let ic;
  if (n === undefined) ic = '<p>Bu noktanın havası alınıyor…</p>';
  else if (n === null) ic = '<p>Bu nokta için hava alınamadı.</p>';
  else {
    const yonVar = Number.isFinite(n.yon);
    const grafik = `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#fff" stroke="#f0cdb4" stroke-width="2"/><text x="30" y="12" text-anchor="middle" font-size="9" font-weight="800" fill="#9c6a52">K</text>${yonVar ? `<path class="yonok" transform="rotate(${Math.round(n.yon + 180) % 360} 30 30)" d="M30 11l10 15h-6v22h-8V26h-6Z" fill="#e8503f"/>` : ''}</svg>`;
    const kutu = (resim, deger, ad) => `<span>${ik(resim)}<b>${deger}</b><small>${ad}</small></span>`;
    const derece = v => (Number.isFinite(v) ? `${sayi(v)}°` : '?');
    ic = `<div class="ruz">${grafik}<span><b>${yonVar ? yonAdi(n.yon) : 'Yön bilinmiyor'}</b><small>${sayi(n.ruzgar)} km/sa${Number.isFinite(n.hamle) ? `, ani ${sayi(n.hamle)}` : ''}</small></span></div>
<div class="dortlu">${kutu('thermometer', derece(n.sicaklik), 'hava')}${kutu('droplet', derece(n.su), 'su')}${kutu('water_wave', Number.isFinite(n.dalga) ? `${sayi(n.dalga, 1)} m` : '?', Number.isFinite(n.dalga) ? 'dalga' : 'dalga bilinmiyor')}</div>
<p class="vakit">${saat(n.zaman)} tahmini; yakın noktalar aynı değeri gösterebilir.</p>`;
  }
  return `<div class="yernotu" data-nokta="${kacir(y.id)}">${ic}${uzak}</div>`;
}
const miniUyari = s => (s.durum === 'kiyida_kal' ? `<div class="mini-uy">${ik('water_wave')}<span><b>Deniz huysuz, yüzme yok.</b> ${kacir(s.neden)}</span></div>` : '');

const YEMEK_ARA = [['restoran Sinop', 'Restoran ara'], ['Sinop mantısı', 'Mantıcı ara'], ['nokul fırın Sinop', 'Nokulcu ara'], ['market Sinop', 'Market ara']];

export const ekranlar = {
  merkez(d) {
    const L = merkezPlajlari(d.veri.yerler);
    return `${serit(d)}<h2>Şehir merkezi plajları</h2><p class="not">${L.length} plaj ve kıyı noktası, merkezden uzağa. Yerinde doğrulanmadı; kırmızı işaretlilerde yasak kaydı var.</p>
<div id="harita" class="harita buyuk"></div>
${L.map((y, i) => { const [yazi, sinif] = yerDurumu(d, y); const f = d.veri.fotograflar?.[y.id]; return `<button class="yer" data-yer="${kacir(y.id)}"><span class="resim">${manzara}${f ? `<img src="${kacir(f.dosya)}" alt="" loading="lazy">` : uydu(y, 1.0, 172, 156)}<span class="no" style="background:${sinif === 'yasak' ? '#c0271b' : '#3a7ca5'}">${i + 1}</span></span><span class="yazi"><b>${kacir(y.ad)}</b><small>merkeze ${sayi(merkezeKm(y), 1)} km</small><small>${y.enlem.toFixed(5)}, ${y.boylam.toFixed(5)}</small><em class="${sinif}">${yazi}</em></span><i aria-hidden="true">›</i></button>`; }).join('')}
<p class="not">Uydu görüntüleri: ${UYDU_KAYNAK}.</p>
<h3>Konumu doğrulanacak</h3>${d.veri.konumsuz.map(x => `<a class="duyuru" href="https://www.google.com/maps/search/${encodeURIComponent(`${x.ad} Sinop`)}" target="_blank" rel="noopener"><span class="balonik">${ik('world_map')}</span><span><b>${kacir(x.ad)}</b><small>${kacir(x.not || 'Haritada ara')}</small></span></a>`).join('')}
${dg('yaz', 'love_letter', 'Eksik ya da yanlış yer bildir')}${UY}`;
  },
  ana(d) {
    return `${serit(d)}${sahne(d)}${havaKarti(d)}${d.sonuc.durum === 'oneri' ? '' : kiyidaKal(d.sonuc)}${gunPlani(d)}${anaDuyuru(d)}
${dg('liste', 'beach_with_umbrella', 'Bugün nereye kaçalım?', '', 'ana')}
<div class="iki">${dg('git', 'compass', 'Beni götür')}${dg('oner', 'spiral_shell', 'Başka yer öner')}</div>
<div class="iki">${dg('etkinlik', 'admission_tickets', 'Etkinlikler')}${dg('yemek', 'fork_and_knife_with_plate', 'Nerede ne yenir')}</div>
${dg('merkez', 'beach_with_umbrella', 'Şehir merkezi plajları', 'Hepsi, harita ve konumlarıyla')}
<div class="uc">${dg('tekne', 'motor_boat', 'Tekne kirala')}${dg('yat', 'sailboat', 'Özel yat turu')}${dg('taksi', 'taxi', 'Taksi çağır')}</div>${UY}
<button class="bag" data-git="hakkinda">Hakkında ve kaynaklar</button>`;
  },
  liste(d) {
    const s = listeSonucu(d), secili = d.hava ? SEKIZ[((Math.round(d.hava.ruzgarYon / 45) % 8) + 8) % 8] : null;
    const korunak = s.durum === 'korunak';
    const uyari = korunak ? `<div class="serit kirmizi">Deniz sert (${kacir(s.neden)}): suya girme. Aşağıdakiler yalnız rüzgârdan korunan köşeler, kıyıda keyif için.</div>` : '';
    const kart = (x, i) => {
      const uzak = d.konum ? `${sayi(uzaklik(d.konum, x.yer).km, 1)} km` : '';
      const etiket = korunak ? 'Rüzgârdan korunaklı' : SEVIYE[x.seviye][0];
      return `<button class="yer${korunak ? ' korunak' : ''}" data-yer="${kacir(x.yer.id)}"><span class="resim">${manzara}${d.veri.fotograflar?.[x.yer.id] ? `<img src="${kacir(d.veri.fotograflar[x.yer.id].dosya)}" alt="" loading="lazy">` : uydu(x.yer, 1.4, 172, 156)}<span class="no" style="background:${korunak ? '#3a7ca5' : SEVIYE[x.seviye][1]}">${i + 1}</span></span><span class="yazi"><b>${kacir(x.yer.ad)}</b><small>${[kacir(x.yer.ilce), `merkeze ${sayi(merkezeKm(x.yer), merkezeKm(x.yer) < 10 ? 1 : 0)} km`, uzak && `sana ${uzak}`, x.yer.durum === 'dogrulanmamis' ? 'doğrulanmadı' : ''].filter(Boolean).join(', ')}</small><em class="${korunak ? 'mavi' : x.seviye ? 'sari' : 'yesil'}">${etiket}</em>${x.notlar.map(n => `<small class="dikkat">${kacir(n)}</small>`).join('')}</span><i aria-hidden="true">›</i></button>`;
    };
    const bos = s.durum === 'veri_yok' ? kiyidaKal(s) : '<div class="uy">Bu rüzgârda listedeki hiçbir yer korunaklı görünmüyor. Bugün kıyıda çay keyfi daha iyi.</div>';
    const baslik = !secili ? 'Bugün nereye?' : korunak ? `${AD[secili]} var, korunaklı köşeler` : `${AD[secili]} varsa buralara!`;
    return `${serit(d)}<h2>${baslik}</h2>${gul(d.hava)}${uyari}
<div class="yerler">${s.liste.length ? s.liste.map(kart).join('') : bos}</div>${s.ripUyarisi ? '<div class="serit kirmizi">Kuzeyden dalga var: kuzey kıyıda rip akıntısı riski.</div>' : ''}${UY}
<p class="not">Merkezden uzağa sıralı. Uydu görüntüleri: ${UYDU_KAYNAK}.</p>${d.konum ? '' : '<button class="bag" data-konum="1">Bana uzaklıklarını göster</button>'}
<button class="hap-btn" data-git="merkez">${ik('beach_with_umbrella')}Şehir merkezindeki tüm plajlar</button><h3>Haritada gör</h3><div class="sekme"><button data-bolge="merkez" aria-pressed="${d.bolge === 'merkez'}">Şehir merkezi</button><button data-bolge="il" aria-pressed="${d.bolge === 'il'}">Tüm il</button></div>
<div class="haritakap"><div id="harita" class="harita"></div>${ruzgarOklari(d)}</div><button class="bag" data-yasak="1">${d.yasakGoster ? 'Yasak yerleri haritadan gizle' : 'Yasak yerleri haritada göster'}</button>
<details><summary>Tüm yerler, doğrulanmadı (öneri değil)</summary>${[...new Set(merkezden(d.veri.yerler).map(y => y.ilce))].map(ilce => { const L = merkezden(d.veri.yerler).filter(y => y.ilce === ilce && y.durum === 'dogrulanmamis' && !y.aday); return L.length ? `<h3>${kacir(ilce)}</h3>${L.map(y => `<button class="sat" data-yer="${kacir(y.id)}"><span class="no n">?</span><span><b>${kacir(y.ad)}</b><small>Doğrulanmadı</small></span></button>`).join('')}` : ''; }).join('')}</details>
<details><summary>Yasak kaydı olan yerler</summary>${merkezden(d.veri.yerler).filter(y => y.durum === 'yasak').map(y => `<button class="sat" data-yer="${kacir(y.id)}"><span class="no y">−</span><span><b>${kacir(y.ad)}</b><small>${kacir(y.not_ || y.uyari)}</small></span></button>`).join('')}</details>`;
  },
  git(d) {
    const s = d.sonuc;
    if (s.durum !== 'oneri') return `${serit(d)}${kiyidaKal(s)}${UY}${dg('ana', 'dolphin', 'Başa dön')}`;
    if (!s.liste.length) return `${serit(d)}<div class="uy">Bu rüzgârda önerebileceğim kapalı bir yer yok.</div>${UY}${dg('ana', 'dolphin', 'Başa dön')}`;
    const i = d.sira % s.liste.length, x = s.liste[i], y = x.yer, onayGerek = kontrolEski(d.veri.duyurular, d.simdi) && !d.onay;
    return `${serit(d)}<h2>Atla, götüreyim!</h2>${foto(d, y)}
${onayGerek ? `<button class="btn ana" data-onay="1">${ik('compass')}<span>Yasak duyurusuna baktım, devam<small>Listemiz son 24 saatte kontrol edilmedi</small></span></button>` : dis(yolAdresi(y, d.ios), 'compass', 'Yol tarifi al', 'ana')}
${yerNotu(d, y)}<div class="uy">${SEVIYE[x.seviye][0]}. ${[...x.notlar, y.not_].filter(Boolean).map(kacir).join(' ')}</div>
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
    return `${serit(d)}${foto(d, y)}${yasak ? '<div class="serit kirmizi">Bu yer için yasak kaydı var. Yol tarifi vermiyorum.</div>' : dis(yolAdresi(y, d.ios), 'compass', 'Yol tarifi al', 'ana')}
${yerNotu(d, y)}${miniUyari(d.sonuc)}${y.durum === 'dogrulanmamis' ? '<div class="serit sari">Bu yer henüz doğrulanmadı.</div>' : ''}
<dl>${satir('Zemin', bil(y.zemin))}${satir('Deniz içi', bil(y.deniz_ici))}${satir('Derinleşme', bil(y.derinlesme))}${satir('Ulaşım', bil(y.ulasim))}${satir('Issız yer notu', bil(y.issiz_not))}${satir('Tesis', bil(y.tesis))}${satir('Cankurtaran', bil(ck && (typeof ck === 'string' ? ck : `${ck.yil} ${ck.saat}`)))}${satir('Uyarı', kacir([y.not_, y.uyari].filter(Boolean).join(' ')) || 'kayıt yok')}${satir('Su kalitesi', '<a href="https://yuzme.saglik.gov.tr/ara?cityId=57" target="_blank" rel="noopener">Sağlık Bakanlığı sayfasında bak</a>')}${satir('Konum', `${y.enlem.toFixed(5)}, ${y.boylam.toFixed(5)} <button class="bag" data-kopyala="${y.enlem}, ${y.boylam}">Kopyala</button>`)}${satir('Doğrulama', bil(y.dogrulama_tarihi))}</dl>
<a class="hap-btn" href="https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${y.ad} Sinop plaj`)}" target="_blank" rel="noopener">${ik('world_map')}İnternette fotoğraflarını gör</a>
<div class="iki">${dis(ara('market'), 'world_map', 'Yakında market')}${dis(ara('restoran'), 'world_map', 'Yakında yemek')}</div>
<details><summary>Kaynaklar</summary><ul>${y.kaynaklar.filter(k => /^https?:\/\//.test(k.url)).map(k => `<li><a href="${kacir(k.url)}" target="_blank" rel="noopener">${kacir(new URL(k.url).hostname)}</a>, okunma ${kacir(k.tarih)}</li>`).join('')}</ul></details>${UY}`;
  },
  duyuru(d) {
    const bas = '<h2>Resmî duyurular</h2>';
    const geri = dg('ana', 'dolphin', 'Başa dön');
    const site = '<p class="not">Kaynak: Sinop Valiliği ve Sinop Belediyesi siteleri. Başlıklar otomatik taranır; her şeyi yakalayamayabilir.</p>';
    if (!d.akis) return `${bas}<div class="kart"><p>Duyurular alınamadı.</p></div>${site}${geri}`;
    if (!d.akis.guncelleme) return `${bas}<div class="kart"><p>Henüz tarama yapılmadı.</p></div>${site}${geri}`;
    const eski = d.simdi.getTime() - Date.parse(d.akis.guncelleme) > AYAR.akisEskiSaat * 3_600_000;
    const L = akisOgeleri(d).sort((a, b) => b.tur.includes('deniz') - a.tur.includes('deniz')); // deniz duyurusu en üstte
    return `${bas}${eski ? '<div class="serit kirmizi">Duyuru listesi güncel olmayabilir; resmî siteye bak.</div>' : ''}<p class="not">Son tarama: ${saat(Date.parse(d.akis.guncelleme))}</p>${L.length ? L.map(duyuruKarti).join('') : '<div class="kart"><p>Son 90 günde ilgili duyuru bulunmadı.</p></div>'}${site}${geri}`;
  },
  etkinlik(d) {
    const bugun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(d.simdi);
    const L = [...d.veri.etkinlikler].filter(e => e.tarih >= bugun).sort((a, b) => `${a.tarih}${a.saat ?? ''}`.localeCompare(`${b.tarih}${b.saat ?? ''}`));
    const kart = e => `<div class="kart sol"><h3>${kacir(e.ad)}</h3><p>${[e.tarih.split('-').reverse().join('.'), e.saat, e.yer].filter(Boolean).map(kacir).join(', ')}</p>${/^https?:\/\//.test(e.kaynak) ? `<p><a href="${kacir(e.kaynak)}" target="_blank" rel="noopener">Ayrıntı</a></p>` : ''}</div>`;
    const bolum = (b, x) => (x.length ? `<h3>${b}</h3>${x.map(kart).join('')}` : '');
    return `<h2>Etkinlikler</h2>${L.length ? bolum('Bugün', L.filter(e => e.tarih === bugun)) + bolum('Yaklaşan', L.filter(e => e.tarih > bugun)) : '<div class="kart"><img class="ik dev" src="img/admission_tickets.svg" alt=""><p>Şu an kayıtlı etkinlik yok. Konser, gösteri duyduysan bize yaz.</p></div>'}${(() => { const R = akisOgeleri(d).filter(x => x.tur.includes('etkinlik')).slice(0, 10); return R.length ? `<h3>Resmî sitelerden</h3>${R.map(duyuruKarti).join('')}` : ''; })()}${dg('yaz', 'love_letter', 'Etkinlik bildir')}`;
  },
  yemek(d) {
    const { lezzetler, mekanlar } = d.veri.yemek;
    return `<h2>Nerede ne yenir?</h2>${lezzetler.map(l => `<div class="kart sol"><h3>${kacir(l.ad)}</h3><p>${kacir(l.tarif)}</p></div>`).join('')}
${mekanlar.length ? mekanlar.map(m => `<div class="kart sol"><h3>${kacir(m.ad)}</h3><p>${[m.tur, m.adres].filter(Boolean).map(kacir).join(', ')}</p>${m.telefon ? `<p><a href="tel:${String(m.telefon).replace(/[^\d+]/g, '')}">${kacir(m.telefon)}</a></p>` : ''}</div>`).join('') : '<div class="uy">Daha doğrulanmış mekân yok. Aşağıdaki düğmeler harita uygulamasında arar.</div>'}
<div class="iki">${YEMEK_ARA.map(([q, a]) => dis(`https://www.google.com/maps/search/${encodeURIComponent(q)}`, 'fork_and_knife_with_plate', a)).join('')}</div>`;
  },
  daha: () => `<h2>Daha neler var?</h2>${dg('duyuru', 'duyuru', 'Resmî duyurular')}${dg('tekne', 'motor_boat', 'Tekne kirala')}${dg('yat', 'sailboat', 'Özel yat turu')}${dg('taksi', 'taxi', 'Taksi çağır')}${dg('yaz', 'love_letter', 'Bize yaz')}${dg('hakkinda', 'dolphin', 'Hakkında ve kaynaklar')}`,
  tekne: d => isletmeEkrani(d, 'tekne', 'Tekne kirala', 'motor_boat', 'Kaptanlar, kalkış yeri ve kişi sayısı burada olacak. Daha kimseyi eklemedik.', 'Kaptanı ara'),
  yat: d => isletmeEkrani(d, 'yat', 'Özel yat turu', 'sailboat', 'Rota, süre, kalkış yeri ve telefon burada olacak. Daha kayıt toplamadık.', 'Tur için ara'),
  taksi: d => isletmeEkrani(d, 'taksi', 'Taksi çağır', 'taxi', 'Duraklar burada çıkacak, tek dokunuşla arayacaksın. Daha doğrulanmış numara yok.', 'Taksiyi ara'),
  yaz() {
    const i = AYAR.iletisim, metin = encodeURIComponent('Sinop deniz uygulaması için önerim: ');
    const url = i?.whatsapp ? `https://wa.me/${i.whatsapp}?text=${metin}` : i?.eposta ? `mailto:${i.eposta}?subject=${metin}` : null;
    return `<h2>Bize yaz</h2><div class="kart"><img class="ik dev" src="img/love_letter.svg" alt=""><p>Yanlış bir şey mi gördün, yeni bir koy mu biliyorsun? Anlat, birlikte düzeltelim.</p></div>${url ? dis(url, 'love_letter', 'Mesaj yaz', 'ana') : `<button class="btn ana" disabled>${ik('love_letter')}<span>Mesaj yaz<small>İletişim kanalı daha eklenmedi</small></span></button>`}`;
  },
  hakkinda(d) {
    return `<h2>Hakkında</h2><div class="kart sol"><p>Sinop için ücretsiz deniz yardımcısı. Öneriler rüzgâr, dalga ve kıyı şeklinden hesaplanır; yanılabilir.</p>
<p>Hava ve deniz: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> üzerinden ECMWF, ICON, GFS, Météo-France ve DWD modelleri; <a href="https://api.met.no/" target="_blank" rel="noopener">MET Norway</a> (CC BY 4.0). Ekranda ortalama, kararda en yüksek tahmin.</p>
<p>Harita: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap katkıcıları</a> (ODbL), <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>, OpenMapTiles; <a href="vendor/maplibre-LICENSE.txt">MapLibre lisansı</a>.</p>
<p>Simgeler: <a href="img/LICENSE-phosphor.txt">Phosphor Icons (MIT)</a>. Yazı tipi: <a href="fonts/OFL-Baloo2.txt">Baloo 2 (OFL)</a>.</p>
<p>Fotoğraflar Wikimedia Commons’tan, açık lisansla; boyutları küçültüldü, ekranda renkler canlandırıldı:</p><ul>${Object.values(d.veri.fotograflar ?? {}).map(f => `<li><a href="${kacir(f.sayfa)}" target="_blank" rel="noopener">${kacir(f.yazar)}</a>, <a href="${kacir(f.lisans_url)}" target="_blank" rel="noopener">${kacir(f.lisans)}</a></li>`).join('')}</ul>
<p>Uydu görüntüleri: <a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless https://cloudless.eox.at</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2025), CC BY-NC-SA 4.0; ekranda renkler canlandırıldı.</p>
<p>Kişisel veri toplanmaz. Konumun istersen sıralama için kullanılır ve telefonundan çıkmaz. Harita ve hava servislerine telefonundan doğrudan bağlanılır.</p>
<p>Yasak listesi son kontrol: ${d.veri.duyurular.son_kontrol ? saat(Date.parse(d.veri.duyurular.son_kontrol)) : 'henüz yapılmadı'}.</p></div>${dg('ana', 'dolphin', 'Başa dön')}`;
  },
};
