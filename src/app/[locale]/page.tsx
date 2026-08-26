"use client";

import { useState, useEffect } from "react";
import { SearchBox } from "@/components/search/SearchBox";
import { UserMenu } from "@/components/auth/UserMenu";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { SuggestButton } from "@/components/SuggestButton";
import { NotificationBell } from "@/components/NotificationBell";
import Link from "next/link";

export default function Home() {
  const [stats, setStats] = useState({ artists: 0, paintings: 0, articles: 0, references: 0, community: 0 });

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, []);

  const formatCount = (n: number) => n.toLocaleString();

  return (
    <main className="flex flex-col h-screen overflow-hidden watercolor-wash relative">
      {/* Top bar — right-aligned auth */}
      <div className="w-full flex items-center justify-end gap-1 px-4 sm:px-6 py-2 animate-fade-in-up">
        <LanguageSwitcher compact />
        <SuggestButton />
        <NotificationBell />
        <UserMenu />
      </div>

      {/* Centered content area — pushes to visual center */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-4">
        {/* Logo */}
        <div className="mb-4 md:mb-8 text-center animate-fade-in-up">
          <div className="mb-1 sm:mb-3 flex items-center justify-center">
            <img src="/logo.webp" alt="wcWIKI" className="h-10 sm:h-20 md:h-24 w-auto" />
          </div>
          {/* Tagline — always visible */}
          <p className="text-muted text-base sm:text-xl font-medium tracking-wide">
            The Watercolor Art Encyclopedia
          </p>
        </div>

        {/* Search Box */}
        <div className="w-full max-w-xl animate-fade-in-up relative z-50" style={{ animationDelay: "100ms" }}>
          <SearchBox size="large" />
        </div>

        {/* Stats — always visible, compact on mobile */}
        <div className="mt-4 sm:mt-8 flex items-center gap-4 sm:gap-6 text-center animate-fade-in-up relative z-0" style={{ animationDelay: "200ms" }}>
          <Link href="/paintings" className="hover:opacity-70 transition-opacity">
            <div className="text-sm sm:text-lg font-semibold text-foreground">{formatCount(stats.paintings)}</div>
            <div className="text-[10px] sm:text-[11px] text-muted">Paintings</div>
          </Link>
          <div className="w-px h-4 sm:h-6 bg-border"></div>
          <Link href="/articles" className="hover:opacity-70 transition-opacity">
            <div className="text-sm sm:text-lg font-semibold text-foreground">{formatCount(stats.articles)}</div>
            <div className="text-[10px] sm:text-[11px] text-muted">Articles</div>
          </Link>
          <div className="w-px h-4 sm:h-6 bg-border"></div>
          <Link href="/painting-references" className="hover:opacity-70 transition-opacity">
            <div className="text-sm sm:text-lg font-semibold text-foreground">{formatCount(stats.references)}</div>
            <div className="text-[10px] sm:text-[11px] leading-tight text-muted">
              <span className="block">Painting</span>
              <span className="block">Reference</span>
            </div>
          </Link>
          <div className="w-px h-4 sm:h-6 bg-border"></div>
          <Link href="/artists" className="hover:opacity-70 transition-opacity">
            <div className="text-sm sm:text-lg font-semibold text-foreground">{formatCount(stats.artists)}</div>
            <div className="text-[10px] sm:text-[11px] text-muted">Artists</div>
          </Link>
          <div className="w-px h-4 sm:h-6 bg-border"></div>
          <Link href="/community" className="hover:opacity-70 transition-opacity">
            <div className="text-sm sm:text-lg font-semibold text-foreground">{formatCount(stats.community || 0)}</div>
            <div className="text-[10px] sm:text-[11px] text-muted">Community</div>
          </Link>
        </div>

        <Link
          href="/painting-references"
          className="mt-4 inline-flex items-center gap-3 rounded-xl border border-border bg-surface/80 px-4 py-2.5 text-left shadow-sm transition-all hover:border-primary/30 hover:bg-card animate-fade-in-up"
          style={{ animationDelay: "260ms" }}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.5-4.5a2 2 0 012.8 0L16 16m-2-2l1.5-1.5a2 2 0 012.8 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </span>
          <span>
            <span className="block text-sm font-semibold text-foreground">
              Painting References
            </span>
            <span className="block text-xs text-muted">
              Find approved photos to paint from
            </span>
          </span>
        </Link>
      </div>

      {/* Vision statement + footer */}
      <div className="text-center px-6 sm:px-8 pb-3 pt-2">
        <p className="text-xs sm:text-sm font-semibold tracking-widest uppercase text-muted/90 mb-1">
          Artists Building for Artists
        </p>
        <p className="text-[11px] sm:text-xs text-muted/70 leading-relaxed max-w-xl mx-auto">
          The world&apos;s first peer-reviewed watercolor encyclopedia, created exclusively by human artists. We safeguard authentic art philosophy through a unique, human-verified knowledge base that remains accessible to all, forever.
        </p>
      </div>
      <footer className="border-t border-border bg-surface/50">
        <div className="px-4 sm:px-8 py-2 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] text-muted/70">
          <p>© {new Date().getFullYear()} wcwiki.org</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Use</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
