"use client";

import { useState } from "react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { usePathname } from "@/i18n/routing";
import { isIn, SECTIONS } from "./sections";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-lg text-muted hover:text-foreground hover:bg-accent transition-colors"
        aria-label="Menu"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {open ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-x-0 bottom-0 top-14 sm:top-16 bg-black/30 z-40"
            onClick={() => setOpen(false)}
          />
          <nav className="absolute top-full left-0 right-0 bg-card border-b border-border shadow-lg z-50 animate-fade-in-up">
            <div className="px-4 py-3 space-y-1">
              {SECTIONS.map(([href, name]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isIn(pathname, href) ? (pathname === href ? "page" : "true") : undefined}
                  className={`block px-3 py-2.5 rounded-lg text-sm hover:bg-accent transition-colors ${isIn(pathname, href) ? "bg-primary-light text-primary font-medium" : "text-foreground"}`}
                >
                  {name}
                </Link>
              ))}
              <div className="px-3 py-2.5 border-t border-border/60 mt-1 pt-2">
                <LanguageSwitcher />
              </div>
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
