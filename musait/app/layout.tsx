import type { Metadata, Viewport } from "next";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-ext-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-ext-600.css";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-ext-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-ext-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/outfit/latin-ext-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Müsait", template: "%s · Müsait" },
  description: "Müşterin linke basar, saati seçer. Randevu sayfan.",
  referrer: "no-referrer",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3ecdf",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <a className="skip" href="#icerik">
          İçeriğe geç
        </a>
        {children}
      </body>
    </html>
  );
}
