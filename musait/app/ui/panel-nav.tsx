"use client";

import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/panel", label: "Bugün" },
  { href: "/panel/randevular", label: "Randevular" },
  { href: "/panel/hizmetler", label: "Hizmetler" },
  { href: "/panel/saatler", label: "Saatler" },
  { href: "/panel/sayfa", label: "Sayfa" },
];

export function PanelNav() {
  const path = usePathname();
  return (
    <nav className="panel-nav" aria-label="Panel">
      {LINKS.map((link) => (
        <a key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
          {link.label}
        </a>
      ))}
    </nav>
  );
}
