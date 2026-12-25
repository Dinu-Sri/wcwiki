"use client";

import Link from "next/link";
import { usePathname } from "@/i18n/routing";
import { isIn, SECTIONS } from "./sections";

export function HeaderNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden md:flex items-center gap-1 text-sm">
      {SECTIONS.map(([href, name]) => {
        const current = isIn(pathname, href);
        return (
          <Link key={href} href={href} aria-current={current ? (pathname === href ? "page" : "true") : undefined}
            className={`px-3 py-1.5 rounded-lg transition-all ${current ? "bg-primary-light text-primary font-medium" : "text-muted hover:text-foreground hover:bg-accent"}`}>
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
