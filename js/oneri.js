// Öneri kuralı: ekrandan bağımsız. Eksik veri hiçbir zaman "sorun yok" sayılmaz.
import { AYAR, YONLER } from './ayar.js';

export const yon16 = d => YONLER[((Math.round(d / 22.5) % 16) + 16) % 16];

const zamanMs = (s, gunSonu) =>
  Date.parse(/^\d{4}-\d\d-\d\d$/.test(s) ? `${s}T${gunSonu ? '23:59:59.999' : '00:00:00'}+03:00` : s);

// Okunamayan tarih yasağı kaldırmaz.
export function duyuruAktif(d, simdi) {
  const bas = zamanMs(d.baslangic, false), son = zamanMs(d.bitis, true);
  if (bas > simdi.getTime()) return false;
  return !(son < simdi.getTime());
}

const SIRA = { kapali: 0, yari: 1, acik: 2 };
function aciklik(yer, yon, elle) {
  if (elle?.[yon] in SIRA) return SIRA[elle[yon]];
  const km = yer.f?.[yon];
  if (!Number.isFinite(km)) return 2;
  return km >= AYAR.acikKm ? 2 : km >= AYAR.kapaliKm ? 1 : 0;
}

const GEREKLI = ['ruzgar', 'ruzgarYon', 'hamle', 'dalga', 'dalgaYon', 'olu', 'oluYon', 'zaman'];
const km = (y, k) => Math.hypot((y.enlem - k.enlem) * 111, (y.boylam - k.boylam) * 83);

export const yayinda = y => y.durum === 'onerilir' || y.durum === 'uyarili' || (y.durum === 'dogrulanmamis' && y.aday === true);

export function degerlendir(yerler, hava, duyurular, simdi, konum) {
  const bos = (durum, neden) => ({ durum, neden, ripUyarisi: false, liste: [] });
  if (!hava || GEREKLI.some(a => !Number.isFinite(hava[a]))) return bos('veri_yok', 'Güncel rüzgâr ve dalga bilgisi eksik.');

  // Kararlar kaynakların en yüksek tahminine ve bütün yönlerine göre verilir.
  const en = a => (Number.isFinite(hava[`${a}Max`]) ? hava[`${a}Max`] : hava[a]);
  const yonler = a => (hava[`${a}Yonlar`]?.length ? hava[`${a}Yonlar`] : [hava[`${a}Yon`]]).map(yon16);
  const ruzgar = en('ruzgar'), hamle = en('hamle'), olu = en('olu'), dalga = en('dalga'), enDalga = Math.max(dalga, olu);
  const dur = [
    ruzgar >= AYAR.ruzgarDur && `rüzgâr ${Math.round(ruzgar)} km/sa`,
    hamle >= AYAR.hamleDur && `ani rüzgâr ${Math.round(hamle)} km/sa`,
    enDalga >= AYAR.dalgaDur && `dalga ${enDalga.toFixed(1).replace('.', ',')} m`,
  ].filter(Boolean);
  if (dur.length) return bos('kiyida_kal', dur.join(', '));

  const ry = yonler('ruzgar'), oy = yonler('olu');
  const kuzeyden = yonler('dalga').some(y => ['KB', 'KKB', 'K', 'KKD', 'KD'].includes(y));
  const rip = dalga >= AYAR.ripDalga && kuzeyden;
  const yasakli = new Set(duyurular.filter(d => duyuruAktif(d, simdi)).flatMap(d => d.kapsam));
  const liste = [];
  for (const yer of yerler) {
    if (!yayinda(yer) || yasakli.has(yer.id)) continue;
    let seviye = 0;
    const notlar = [];
    if (ruzgar >= AYAR.ruzgarHafif) {
      const a = Math.max(...ry.map(y => aciklik(yer, y, yer.ruzgar_elle)));
      if (a === 2) continue;
      seviye = a;
    }
    if (olu >= AYAR.oluSinir) {
      const a = Math.max(...oy.map(y => aciklik(yer, y, yer.dalga_elle)));
      if (a === 2) continue;
      if (a === 1) { seviye = 1; notlar.push('Ölü dalga bir miktar girebilir.'); }
    }
    if (rip && yer.kuzey) notlar.push('Kuzeyden dalga var: rip akıntısı riski.');
    liste.push({ yer, seviye, notlar });
  }
  const tarih = x => x.yer.dogrulama_tarihi || '';
  liste.sort((a, b) => a.seviye - b.seviye || tarih(b).localeCompare(tarih(a)) || (konum ? km(a.yer, konum) - km(b.yer, konum) : 0));
  return { durum: 'oneri', neden: null, ripUyarisi: rip && yerler.some(y => y.kuzey), liste };
}
