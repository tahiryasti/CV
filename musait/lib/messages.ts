export const FAULTS: Record<string, string> = {
  eposta: "Bu e-posta ile hesap açılamadı. Yazımı kontrol et ya da giriş yap.",
  sifre: "Şifre en az 8 karakter olmalı.",
  "sifre-uyusmadi": "Şifreler aynı değil.",
  ad: "İsim en az 2 karakter olmalı.",
  eksik: "Eksik alan var.",
  slug: "Bu sayfa adı kullanılamıyor. Başka bir tane dene.",
  dolu: "O saat az önce doldu. Başka bir saat seç.",
  kapali: "O gün kapalı.",
  telefon: "Telefonu 10–15 rakam olacak şekilde yaz.",
  not: "Not çok uzun.",
  saat: "Kapanış, açılıştan sonra olmalı.",
  hizmet: "Hizmet bulunamadı.",
  gun: "Bu tarih seçilemiyor.",
  limit: "Çok deneme oldu. Bir süre sonra yeniden dene.",
  giris: "E-posta veya şifre hatalı.",
  yetki: "Bu işlem için yeniden giriş yap.",
  istek: "İstek kabul edilmedi. Sayfayı yenileyip tekrar dene.",
  sunucu: "Kaydedilemedi. Yeniden dene.",
  ucret: "Ücret yazısı çok uzun.",
  sure: "Süre 10 ile 480 dakika arasında olmalı.",
};

export const NOTES: Record<string, string> = {
  hosgeldin: "Sayfan hazır. Linki aşağıdan kopyalayıp gönderebilirsin.",
  kaydedildi: "Kaydedildi.",
  silindi: "Kaldırıldı.",
  guncellendi: "Güncellendi.",
  cikildi: "Çıkış yaptın.",
  izin: "Gün kapatıldı.",
  acildi: "Gün yeniden açıldı.",
};

export function faultText(code: string | undefined): string | null {
  if (!code) return null;
  return FAULTS[code] ?? null;
}

export function noteText(code: string | undefined): string | null {
  if (!code) return null;
  return NOTES[code] ?? null;
}

export function statusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Bekliyor";
    case "confirmed":
      return "Kesin";
    case "cancelled":
      return "İptal";
    case "done":
      return "Geldi";
    default:
      return "Kayıt";
  }
}

export const WEEKDAYS = [
  { day: 1, label: "Pazartesi" },
  { day: 2, label: "Salı" },
  { day: 3, label: "Çarşamba" },
  { day: 4, label: "Perşembe" },
  { day: 5, label: "Cuma" },
  { day: 6, label: "Cumartesi" },
  { day: 0, label: "Pazar" },
] as const;
