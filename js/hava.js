// Open-Meteo (CC BY 4.0, ticari olmayan kullanım). Telefondan doğrudan istenir.
import { AYAR } from './ayar.js';

const TZ = 'timezone=Europe%2FIstanbul&timeformat=unixtime';
export const ADRES = {
  hava: `https://api.open-meteo.com/v1/forecast?latitude=42.03&longitude=35.15&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kmh&${TZ}`,
  deniz: `https://marine-api.open-meteo.com/v1/marine?latitude=42.15&longitude=35.15&current=wave_height,wave_direction,swell_wave_height,swell_wave_direction,sea_surface_temperature&${TZ}`,
};
const ANAHTAR = 'sinop-hava';

export function cevir(f, m) {
  const a = f?.current ?? {}, b = m?.current ?? {};
  const s = v => (Number.isFinite(v) ? v : null);
  return {
    ruzgar: s(a.wind_speed_10m), ruzgarYon: s(a.wind_direction_10m), hamle: s(a.wind_gusts_10m),
    dalga: s(b.wave_height), dalgaYon: s(b.wave_direction), olu: s(b.swell_wave_height), oluYon: s(b.swell_wave_direction),
    su: s(b.sea_surface_temperature), sicaklik: s(a.temperature_2m), kod: s(a.weather_code),
    zaman: Number.isFinite(a.time) && Number.isFinite(b.time) ? Math.min(a.time, b.time) * 1000 : null,
  };
}

export function gecerli(h, simdi) {
  if (!Number.isFinite(h?.zaman)) return false;
  const yas = simdi - h.zaman;
  return yas <= AYAR.gecerliSaat * 3_600_000 && yas >= -AYAR.ileriDk * 60_000;
}

export async function havaAl({ getir, depo, simdi }) {
  let kayit = null;
  try { kayit = JSON.parse(depo.getItem(ANAHTAR)); } catch { /* bozuk ya da kapalı depo */ }
  const taze = kayit && simdi - kayit.alindi < AYAR.onbellekDk * 60_000 && gecerli(kayit.hava, simdi);
  if (taze) return { hava: kayit.hava, kaynak: 'onbellek' };
  try {
    const [f, m] = await Promise.all([ADRES.hava, ADRES.deniz].map(async u => {
      const y = await getir(u);
      if (!y.ok) throw new Error('hava servisi yanıt vermedi');
      return y.json();
    }));
    const hava = cevir(f, m);
    if (!gecerli(hava, simdi)) throw new Error('hava verisi eski ya da zamansız');
    try { depo.setItem(ANAHTAR, JSON.stringify({ alindi: simdi, hava })); } catch { /* depo yazılamıyor */ }
    return { hava, kaynak: 'ag' };
  } catch {
    return kayit && gecerli(kayit.hava, simdi) ? { hava: kayit.hava, kaynak: 'onbellek' } : { hava: null, kaynak: 'yok' };
  }
}
