import Link from "next/link";
import { SearchBox } from "@/components/search/SearchBox";
import { UserMenu } from "@/components/auth/UserMenu";
import { HeaderBack } from "@/components/layout/HeaderBack";
import { HeaderNav } from "@/components/layout/HeaderNav";
import { MobileNav } from "@/components/layout/MobileNav";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { SuggestButton } from "@/components/SuggestButton";
import { NotificationBell } from "@/components/NotificationBell";

export function Header() {
  return (
    <header className="bg-card border-b border-border/60 sticky top-0 z-40">
      <div className="relative max-w-6xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center gap-3 sm:gap-5">
        <HeaderBack />

        {/* Mobile menu */}
        <MobileNav />

        {/* Logo */}
        <Link href="/" className="shrink-0 flex items-center gap-2 group">
          <img src="/logo.webp" alt="wcWIKI" className="h-7 sm:h-8 w-auto group-hover:scale-110 transition-transform duration-300" />
        </Link>

        {/* Search */}
        <div className="flex-1 min-w-0 max-w-xl">
          <SearchBox size="default" />
        </div>

        <HeaderNav />

        {/* Language switcher. Phones have it in the menu. */}
        <div className="hidden sm:block">
          <LanguageSwitcher compact />
        </div>

        {/* Suggest & Notifications */}
        <SuggestButton />
        <NotificationBell />

        {/* User menu */}
        <UserMenu />
      </div>
    </header>
  );
}
