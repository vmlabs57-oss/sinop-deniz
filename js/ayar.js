// Tüm eşikler burada. Yayın öncesi yerel balıkçı ve yüzücülerle ayarlanacak.
export const AYAR = {
  ruzgarDur: 35,     // km/sa
  hamleDur: 50,      // km/sa
  dalgaDur: 1.2,     // m
  ruzgarHafif: 12,   // km/sa altında yön sıralamayı etkilemez
  oluSinir: 0.5,     // m
  ripDalga: 0.5,     // m
  kapaliKm: 5,
  acikKm: 20,
  onbellekDk: 60,
  gecerliSaat: 3,
  ileriDk: 15,
  kontrolSaat: 24,
  minKaynak: 2,      // rüzgâr ve dalga için en az geçerli kaynak
  ayrisRuzgar: 10,   // km/sa
  ayrisDalga: 0.5,   // m
  metnoDk: 90,
  sezon: ['06-15', '09-15'],
  merkez: { enlem: 42.0269, boylam: 35.1511 }, // Sinop şehir merkezi: listeler buradan uzağa sıralanır
  // Resmî duyuru akışı: GitHub görevi günceller; ulaşılamazsa uygulamayla gelen dosya denenir.
  akisAdresi: 'https://vmlabs57-oss.github.io/sinop-deniz/data/akis.json',
  akisEskiSaat: 24,
  akisUyariGun: 14,
  // "Bize yaz" kanalı henüz belli değil: { eposta: '' } ya da { whatsapp: '90…' }
  iletisim: null,
};
// 16 yön, saat yönünde, kuzeyden
export const YONLER = ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'];
