// Sinop Valiliği ve Belediyesi sayfalarından uygulamayı ilgilendiren duyuruların BAŞLIK ve BAĞLANTILARINI toplar.
// Kullanım: node duyuru_topla.mjs <akis.json>. Plaj yasaklarını otomatik işlemez; onay insandadır.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const KAYNAKLAR = [
  { ad: 'Valilik haber', kaynak: 'Valilik', bicim: 'valilik-haber', url: 'https://www.sinop.gov.tr/haberler' },
  { ad: 'Valilik duyuru', kaynak: 'Valilik', bicim: 'valilik-duyuru', url: 'https://www.sinop.gov.tr/duyurular' },
  { ad: 'Belediye haber', kaynak: 'Belediye', bicim: 'belediye-haber', url: 'https://www.sinop.bel.tr/haberler/' },
  { ad: 'Belediye etkinlik', kaynak: 'Belediye', bicim: 'belediye-etkinlik', url: 'https://www.sinop.bel.tr/etkinlik-konserler/' },
];
const IZINLI = /^https:\/\/www\.sinop\.(gov|bel)\.tr\//;
const AY = { oca: 1, 'şub': 2, mar: 3, nis: 4, may: 5, haz: 6, tem: 7, 'ağu': 8, 'eyl': 9, eki: 10, kas: 11, ara: 12 };

export function tarihCoz(s) {
  let g, a, y, m = String(s ?? '').match(/\b(\d{1,2})\.(\d{1,2})\.(20\d\d)\b/);
  if (m) [, g, a, y] = m;
  else {
    m = String(s ?? '').match(/(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,})\.?\s+(20\d\d)/);
    if (!m) return null;
    g = m[1]; a = AY[m[2].toLocaleLowerCase('tr').slice(0, 3)]; y = m[3];
  }
  const t = `${y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
  return Number(a) >= 1 && Number(a) <= 12 && Number(g) >= 1 && Number(g) <= 31 ? t : null;
}

// Konular: deniz yasağı, hava raporu, su ve elektrik kesintisi, yol, etkinlik (konser, tiyatro, söyleşi…), spor turnuvası.
const KONU = {
  deniz: /denize gir|yüzme|yüzmek|plaj|boğul|sahil güvenlik/,
  hava: /meteoroloji|hava durumu|fırtına|kuvvetli (yağış|rüzgar|rüzgâr)|sağanak|kar yağışı|sel baskını|hortum|don olayı/,
  su: /su kesinti|sular(ın)? kesil|su verilemeyecek|içme suyu|su arıza|susuz kalacak/,
  elektrik: /elektrik kesinti|enerji kesinti/,
  yol: /yol (çalışma|yapım|kapa|bakım)|trafiğe kapa|ulaşıma kapa|asfalt|kilit parke|güzergah değiş/,
  spor: /turnuva|şampiyona/,
  etkinlik: /konser|festival|tiyatro|söyleşi|panel|şenlik|şöleni|dinleti|sergi(?!l)|gösteri(?!l)|sinema|etkinli[kğ]/,
};
// Tören ve yayın haberleri etkinlik sayılmaz (konser hariç).
const ETKINLIK_DEGIL = /anma (programı|töreni)|kitap olarak|yardımcı kitap|eğitim materyali/;
export const turler = baslik => {
  const s = baslik.toLocaleLowerCase('tr');
  return Object.keys(KONU).filter(k => KONU[k].test(s) && !(k === 'etkinlik' && ETKINLIK_DEGIL.test(s) && !s.includes('konser')));
};

const VARLIK = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
const coz = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(\w+);/g, (m, a) => VARLIK[a] ?? m);
const metin = s => coz(coz(String(s ?? '').replace(/<[^>]*>/g, ' '))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const al1 = (s, re) => s.match(re)?.[1];

export function ayristir(bicim, html, taban) {
  const adres = h => { try { return new URL(coz(h), taban).href.replace(/^http:/, 'https:'); } catch { return ''; } };
  const kart = (re, f) => [...html.matchAll(re)].map(f).filter(x => x && x.baslik && IZINLI.test(x.url));
  const sinif = c => new RegExp(`class="${c}[^"]*"[^>]*>([\\s\\S]*?)</`);
  if (bicim === 'valilik-duyuru') {
    return kart(/<div class="announce-date">\s*<div class="day">([^<]*)<\/div>\s*<div class="month">([^<]*)<\/div>\s*<\/div>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
      m => ({ tarih: tarihCoz(`${m[1].trim()} ${m[2].trim()}`), url: adres(m[3]), baslik: metin(m[4]) }));
  }
  const baslikSinifi = { 'valilik-haber': 'card-title', 'belediye-haber': 'hb-card-title', 'belediye-etkinlik': 'etk-card-title' }[bicim];
  return kart(/<a\b([^>]*)>([\s\S]*?)<\/a>/g, ([, oz, ic]) => {
    const baslik = metin(al1(ic, sinif(baslikSinifi)));
    const href = al1(oz, /href="([^"]+)"/);
    if (!baslik || !href) return null;
    return { baslik, url: adres(href), tarih: tarihCoz(al1(ic, /class="(?:cardDate|hb-card-date)"[^>]*>(?:<i[^>]*><\/i>)?([^<]+)</)), ek: metin(al1(ic, sinif('hb-card-ozet'))) };
  });
}

// Sık taramada gereksiz kayıt olmasın: içerik ya da kaynak durumu değiştiyse veya son kayıt 1 saati geçtiyse yaz.
export function yazilmali(onceki, yeni) {
  if (!onceki?.guncelleme) return true;
  const oz = a => JSON.stringify([a.ogeler, a.kaynaklar]);
  return oz(onceki) !== oz(yeni) || Date.parse(yeni.guncelleme) - Date.parse(onceki.guncelleme) >= 3_600_000;
}

export async function topla({ al, simdi, onceki, kaynaklar = KAYNAKLAR }) {
  const sinir = new Date(simdi.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
  const durum = [], ogeler = [];
  for (const k of kaynaklar) {
    let L = [];
    try { L = ayristir(k.bicim, await al(k.url), k.url); } catch { L = []; }
    durum.push({ ad: k.ad, ok: L.length > 0, adet: L.length });
    if (!L.length) { ogeler.push(...(onceki?.ogeler ?? []).filter(x => x.kaynakAdi === k.ad)); continue; }
    for (const x of L) {
      const tur = [...new Set([...turler(`${x.baslik} ${x.ek ?? ''}`), ...(k.bicim === 'belediye-etkinlik' ? ['etkinlik'] : [])])];
      if (!tur.length) continue;
      let tarih = x.tarih;
      if (!tarih) { try { tarih = tarihCoz((await al(x.url)).replace(/<script[\s\S]*?<\/script>/g, '').match(/class="etk[^"]*(?:tarih|date)[^"]*"[\s\S]{0,300}/)?.[0]); } catch { tarih = null; } }
      ogeler.push({ baslik: x.baslik.slice(0, 220), url: x.url, kaynak: k.kaynak, kaynakAdi: k.ad, tarih, tur });
    }
  }
  const tek = [...new Map(ogeler.filter(x => x.tarih && x.tarih >= sinir).map(x => [x.url, x])).values()]
    .sort((a, b) => (b.tarih ?? '').localeCompare(a.tarih ?? '')).slice(0, 40);
  const biri = durum.some(d => d.ok);
  return { guncelleme: biri ? simdi.toISOString() : onceki?.guncelleme ?? null, kaynaklar: durum, ogeler: tek };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dosya = process.argv[2];
  const onceki = dosya && existsSync(dosya) ? JSON.parse(readFileSync(dosya, 'utf8')) : null;
  const al = async u => {
    const y = await fetch(u, { headers: { 'User-Agent': 'sinop-deniz-duyuru/0.1 (ucretsiz sehir uygulamasi)' }, signal: AbortSignal.timeout(30000) });
    if (!y.ok) throw new Error(`${y.status}`);
    return y.text();
  };
  const sonuc = await topla({ al, simdi: new Date(), onceki });
  if (dosya && yazilmali(onceki, sonuc)) writeFileSync(dosya, JSON.stringify(sonuc, null, 1) + '\n');
  console.log(sonuc.kaynaklar.map(k => `${k.ad}: ${k.ok ? k.adet : 'ALINAMADI'}`).join(' | '), '| ilgili:', sonuc.ogeler.length);
  for (const x of sonuc.ogeler) console.log(x.tarih, x.tur.join(','), x.baslik.slice(0, 90));
  process.exit(sonuc.kaynaklar.some(k => k.ok) ? 0 : 1);
}
