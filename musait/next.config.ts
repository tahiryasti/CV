import type { NextConfig } from "next";

const noStore = [{ key: "Cache-Control", value: "private, no-store" }];

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      { source: "/panel", headers: noStore },
      { source: "/panel/:path*", headers: noStore },
      { source: "/b/:path*", headers: noStore },
      { source: "/r/:path*", headers: noStore },
      { source: "/giris", headers: noStore },
      { source: "/kayit", headers: noStore },
      { source: "/api/:path*", headers: noStore },
    ];
  },
};

export default nextConfig;
