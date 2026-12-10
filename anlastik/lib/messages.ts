export const FAULTS: Record<string, string> = {
  eposta: "Bu e-posta ile hesap açılamadı. Yazımı kontrol et ya da giriş yap.",
  sifre: "Şifre en az 8 karakter olmalı.",
  "sifre-uyusmadi": "Şifreler aynı değil.",
  ad: "İsim en az 2 karakter olmalı.",
  eksik: "Eksik alan var.",
  tutar: "Her kalemin tutarını yaz. Örnek: 1500 veya 1.500,50",
  limit: "Çok deneme oldu. Bir süre sonra yeniden dene.",
  giris: "E-posta veya şifre hatalı.",
  yetki: "Bu işlem için yeniden giriş yap.",
  sunucu: "Kaydedilemedi. Yeniden dene.",
  kapali: "Bu teklif artık kabul edilemiyor.",
};

export const NOTES: Record<string, string> = {
  hosgeldin: "Hesabın hazır. İlk teklifini yaz.",
  hazir: "Teklif hazır. Linki müşteriye gönder.",
  cikildi: "Çıkış yaptın.",
};

export function faultText(code: string | undefined): string | null {
  if (!code) return null;
  return FAULTS[code] ?? null;
}

export function noteText(code: string | undefined): string | null {
  if (!code) return null;
  return NOTES[code] ?? null;
}
