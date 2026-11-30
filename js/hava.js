// Open-Meteo (ECMWF, ICON, GFS, Météo-France, DWD; CC BY 4.0, ticari olmayan) ve MET Norway (CC BY 4.0).
// Telefondan doğrudan istenir.
import { AYAR } from './ayar.js';

const TZ = 'timeformat=unixtime';
const KARA = 'latitude=42.03&longitude=35.15', DENIZ = 'latitude=42.15&longitude=35.15';
const RUZGAR_ALAN = 'current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m';
const SAATLIK = 'forecast_days=2';
const om = m => `https://api.open-meteo.com/v1/forecast?${KARA}&${RUZGAR_ALAN}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&${SAATLIK}&models=${m}&${TZ}`;
const DALGA_ALAN = 'wave_height,wave_direction,swell_wave_height,swell_wave_direction';
const dz = m => `https://marine-api.open-meteo.com/v1/marine?${DENIZ}&current=${DALGA_ALAN}&hourly=${DALGA_ALAN}&${SAATLIK}&models=${m}&${TZ}`;
export const KAYNAKLAR = {
  ruzgar: [['ECMWF', om('ecmwf_ifs025')], ['ICON', om('icon_seamless')], ['GFS', om('gfs_seamless')], ['Météo-France', om('meteofrance_seamless')],
    ['met.no', 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=42.03&lon=35.15']],
  dalga: [['ECMWF', dz('ecmwf_wam025')], ['Météo-France', dz('meteofrance_wave')], ['DWD', dz('dwd_gwam')]],
  su: `https://marine-api.open-meteo.com/v1/marine?${DENIZ}&current=sea_surface_temperature&${TZ}`,
  // Yalnız ekrandaki hava kartı için; öneri kuralına girmez.
  bilgi: `https://api.open-meteo.com/v1/forecast?${KARA}&current=temperature_2m,relative_humidity_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=Europe%2FIstanbul&${TZ}`,
};
const ANAHTAR = 'sinop-hava-3';
const s = v => (Number.isFinite(v) ? v : null);
const sn = v => (Number.isFinite(v) ? v * 1000 : null);

export function openMeteoRuzgar(j, ad) {
  const a = j?.current ?? {};
  return { ad, hiz: s(a.wind_speed_10m), yon: s(a.wind_direction_10m), hamle: s(a.wind_gusts_10m), sicaklik: s(a.temperature_2m), kod: s(a.weather_code), zaman: sn(a.time) };
}
export function metnoRuzgar(j, simdi) {
  const t = (j?.properties?.timeseries ?? []).filter(x => Date.parse(x.time) <= simdi + AYAR.ileriDk * 60_000).at(-1);
  if (!t || simdi - Date.parse(t.time) > AYAR.metnoDk * 60_000) return null;
  const a = t.data?.instant?.details ?? {};
  return { ad: 'met.no', hiz: Number.isFinite(a.wind_speed) ? Math.round(a.wind_speed * 36) / 10 : null, yon: s(a.wind_from_direction), hamle: null, sicaklik: s(a.air_temperature), kod: null, zaman: Date.parse(t.time) };
}
export function denizKaynak(j, ad) {
  const b = j?.current ?? {};
  return { ad, dalga: s(b.wave_height), dalgaYon: s(b.wave_direction), olu: s(b.swell_wave_height), oluYon: s(b.swell_wave_direction), zaman: sn(b.time) };
}

// Saatlik tahminden tek bir saati "o anki ölçüm" biçimine çevirir.
function saatte(j, t) {
  const i = j?.hourly?.time?.indexOf(t / 1000) ?? -1;
  return i < 0 ? null : { current: { time: t / 1000, ...Object.fromEntries(Object.entries(j.hourly).filter(([k]) => k !== 'time').map(([k, v]) => [k, v[i]])) } };
}
function metnoSaatte(j, t) {
  const x = (j?.properties?.timeseries ?? []).find(x => Date.parse(x.time) === t);
  return x ? metnoRuzgar({ properties: { timeseries: [x] } }, t) : null;
}

// Günün plan saatleri (Türkiye saati). Hepsi geçtiyse yarınınkiler.
const PLAN = [['Sabah', 9], ['Öğle', 13], ['Akşamüstü', 17]];
export const PLAN_PAYI = 2 * 3_600_000; // saati bu kadar geçen dilim artık gösterilmez
export function dilimler(simdi) {
  for (const [gun, ek] of [['Bugün', 0], ['Yarın', 1]]) {
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(simdi + ek * 86_400_000);
    const L = PLAN.map(([ad, saat]) => ({ ad, gun, saat, t: Date.parse(`${ymd}T${String(saat).padStart(2, '0')}:00:00+03:00`) })).filter(x => x.t >= simdi - PLAN_PAYI);
    if (L.length) return L;
  }
  return [];
}

const sayilar = (L, a) => L.map(x => x[a]).filter(Number.isFinite);
const ort = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const enb = a => (a.length ? Math.max(...a) : null);
function yonOrt(a) {
  if (!a.length) return null;
  const r = Math.PI / 180, x = ort(a.map(d => Math.cos(d * r))), y = ort(a.map(d => Math.sin(d * r)));
  return (Math.atan2(y, x) / r + 360) % 360;
}

function gunlukBilgi(j, simdi) {
  const a = j?.current, g = j?.daily ?? {};
  if (!a || !gecerli({ zaman: sn(a.time) }, simdi)) return null;
  return { sicaklik: s(a.temperature_2m), nem: s(a.relative_humidity_2m), kod: s(a.weather_code), gece: a.is_day === 0, gunKod: s(g.weather_code?.[0]), enb: s(g.temperature_2m_max?.[0]), enk: s(g.temperature_2m_min?.[0]) };
}

export function birlestir(ruzgarlar, dalgalar, su, simdi) {
  const R = ruzgarlar.filter(x => x && Number.isFinite(x.hiz) && Number.isFinite(x.yon) && gecerli(x, simdi));
  // 0,0 dalga: model hücresi karaya denk gelmiş, geçersiz
  const D = dalgalar.filter(x => x && x.dalga > 0 && Number.isFinite(x.dalgaYon) && gecerli(x, simdi));
  const O = D.filter(x => Number.isFinite(x.olu) && Number.isFinite(x.oluYon));
  if (R.length < AYAR.minKaynak || D.length < AYAR.minKaynak || !O.length || !sayilar(R, 'hamle').length) return null;
  const hiz = sayilar(R, 'hiz'), dalga = sayilar(D, 'dalga');
  const fark = a => Math.max(...a) - Math.min(...a);
  return {
    ruzgar: ort(hiz), ruzgarMax: enb(hiz), ruzgarYon: yonOrt(sayilar(R, 'yon')),
    ruzgarYonlar: R.filter(x => x.hiz >= AYAR.ruzgarHafif).map(x => x.yon),
    hamle: ort(sayilar(R, 'hamle')), hamleMax: enb(sayilar(R, 'hamle')),
    dalga: ort(dalga), dalgaMax: enb(dalga), dalgaYon: yonOrt(sayilar(D, 'dalgaYon')), dalgaYonlar: sayilar(D, 'dalgaYon'),
    olu: ort(sayilar(O, 'olu')), oluMax: enb(sayilar(O, 'olu')), oluYon: yonOrt(sayilar(O, 'oluYon')),
    oluYonlar: O.filter(x => x.olu >= AYAR.oluSinir).map(x => x.oluYon),
    su: s(su), sicaklik: ort(sayilar(R, 'sicaklik')), kod: sayilar(R, 'kod')[0] ?? null,
    zaman: Math.min(...[...R, ...D].map(x => x.zaman)),
    kaynaklar: { ruzgar: R.map(({ ad, hiz, yon, hamle }) => ({ ad, hiz, yon, hamle })), dalga: D.map(({ ad, dalga, olu }) => ({ ad, dalga, olu })) },
    ayrisma: fark(hiz) >= AYAR.ayrisRuzgar || fark(dalga) >= AYAR.ayrisDalga,
  };
}

export function gecerli(h, simdi) {
  if (!Number.isFinite(h?.zaman)) return false;
  const yas = simdi - h.zaman;
  return yas <= AYAR.gecerliSaat * 3_600_000 && yas >= -AYAR.ileriDk * 60_000;
}

const oku = (depo, k) => { try { return JSON.parse(depo.getItem(k)); } catch { return null; } };
const yaz = (depo, k, v) => { try { depo.setItem(k, JSON.stringify(v)); } catch { /* depo yazılamıyor */ } };
const cek = async (getir, u) => {
  const y = await getir(u);
  if (!y.ok) throw new Error('hava servisi yanıt vermedi');
  return y.json();
};
const taze = (kayit, v, simdi) => kayit && simdi - kayit.alindi < AYAR.onbellekDk * 60_000 && gecerli(v, simdi);

export async function havaAl({ getir, depo, simdi }) {
  const kayit = oku(depo, ANAHTAR);
  if (taze(kayit, kayit?.hava, simdi)) return { hava: kayit.hava, bilgi: kayit.bilgi ?? null, plan: kayit.plan ?? [], kaynak: 'onbellek' };
  const dene = (u, f) => cek(getir, u).then(f).catch(() => null); // bir kaynak çökerse ötekiler yeter
  const [Rj, Dj, su, bilgi] = await Promise.all([
    Promise.all(KAYNAKLAR.ruzgar.map(([, u]) => dene(u, j => j))),
    Promise.all(KAYNAKLAR.dalga.map(([, u]) => dene(u, j => j))),
    dene(KAYNAKLAR.su, j => j?.current?.sea_surface_temperature),
    dene(KAYNAKLAR.bilgi, j => gunlukBilgi(j, simdi)),
  ]);
  const ruzgarlar = f => KAYNAKLAR.ruzgar.map(([ad], i) => Rj[i] && f(Rj[i], ad));
  const dalgalar = f => KAYNAKLAR.dalga.map(([ad], i) => Dj[i] && f(Dj[i], ad));
  const hava = birlestir(
    ruzgarlar((j, ad) => (ad === 'met.no' ? metnoRuzgar(j, simdi) : openMeteoRuzgar(j, ad))),
    dalgalar((j, ad) => denizKaynak(j, ad)), su, simdi);
  const plan = dilimler(simdi).map(d => ({ ...d, hava: birlestir(
    ruzgarlar((j, ad) => (ad === 'met.no' ? metnoSaatte(j, d.t) : saatte(j, d.t) && openMeteoRuzgar(saatte(j, d.t), ad))),
    dalgalar((j, ad) => saatte(j, d.t) && denizKaynak(saatte(j, d.t), ad)), su, d.t) }));
  if (hava) { yaz(depo, ANAHTAR, { alindi: simdi, hava, bilgi, plan }); return { hava, bilgi, plan, kaynak: 'ag' }; }
  return kayit && gecerli(kayit.hava, simdi) ? { hava: kayit.hava, bilgi: bilgi ?? kayit.bilgi ?? null, plan: kayit.plan ?? [], kaynak: 'onbellek' } : { hava: null, bilgi, plan: [], kaynak: 'yok' };
}

// Seçilen yerin kendi koordinatındaki tahmin (bilgi notu; öneri kuralına girmez).
export async function noktaAl({ getir, depo, simdi, yer }) {
  const k = `sinop-nokta-${yer.id}`, kayit = oku(depo, k);
  if (taze(kayit, kayit?.n, simdi)) return kayit.n;
  const yeri = `latitude=${yer.enlem.toFixed(4)}&longitude=${yer.boylam.toFixed(4)}`;
  const [a, b] = await Promise.all([
    `https://api.open-meteo.com/v1/forecast?${yeri}&${RUZGAR_ALAN}&${TZ}`,
    `https://marine-api.open-meteo.com/v1/marine?${yeri}&current=wave_height,sea_surface_temperature&${TZ}`,
  ].map(u => cek(getir, u).catch(() => null)));
  const r = openMeteoRuzgar(a, 'nokta');
  if (r.hiz !== null && gecerli(r, simdi)) {
    const n = { ruzgar: r.hiz, yon: r.yon, hamle: r.hamle, sicaklik: r.sicaklik, su: s(b?.current?.sea_surface_temperature), dalga: s(b?.current?.wave_height), zaman: r.zaman };
    yaz(depo, k, { alindi: simdi, n });
    return n;
  }
  return kayit && gecerli(kayit.n, simdi) ? kayit.n : null;
}

export function uzaklik(a, b) {
  const kuzey = (b.enlem - a.enlem) * 111.2, dogu = (b.boylam - a.boylam) * 111.2 * Math.cos((a.enlem + b.enlem) / 2 * Math.PI / 180);
  return { km: Math.hypot(kuzey, dogu), derece: (Math.atan2(dogu, kuzey) * 180 / Math.PI + 360) % 360 };
}
