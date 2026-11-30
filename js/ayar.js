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
  sezon: ['06-15', '09-15'],
  // "Bize yaz" kanalı henüz belli değil: { eposta: '' } ya da { whatsapp: '90…' }
  iletisim: null,
};
// 16 yön, saat yönünde, kuzeyden
export const YONLER = ['K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD', 'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'];
