// Eksik ya da bozuk veri "yasak yok" gibi görünmesin: herhangi bir sorunda hata fırlatır.
export async function yukle(getir) {
  const al = async ad => {
    const y = await getir(`data/${ad}.json`, { cache: 'no-cache' });
    if (!y.ok) throw new Error(`${ad} yüklenemedi`);
    return y.json();
  };
  const [y, d, i, kiyi] = await Promise.all(['yerler', 'duyurular', 'isletmeler', 'kiyi'].map(al));
  // Etkinlik ve yemek listesi yan bilgidir: bozuksa boş sayılır, yer ve yasaklar çalışmaya devam eder.
  const [e, ye, fo, ks] = await Promise.all(['etkinlikler', 'yemek', 'fotograflar', 'konumsuz'].map(a => al(a).catch(() => null)));
  const liste = v => (Array.isArray(v) ? v : []);
  const dizi = (v, ad) => { if (!Array.isArray(v)) throw new Error(`${ad} bozuk`); return v; };
  if (!dizi(y.yerler, 'yerler').length) throw new Error('yer listesi boş');
  dizi(d.duyurular, 'duyurular');
  for (const x of d.duyurular) dizi(x.kapsam, 'duyuru kapsamı');
  return { yerler: y.yerler, deneme: y.deneme !== false, duyurular: d, isletmeler: dizi(i.isletmeler, 'isletmeler'), kiyi: dizi(kiyi, 'kiyi'),
    konumsuz: Array.isArray(ks) ? ks : [], fotograflar: fo && typeof fo === 'object' ? fo : {},
    etkinlikler: liste(e?.etkinlikler), yemek: { lezzetler: liste(ye?.lezzetler), mekanlar: liste(ye?.mekanlar) } };
}
