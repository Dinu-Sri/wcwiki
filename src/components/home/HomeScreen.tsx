import Link from "next/link";
import { UserMenu } from "@/components/auth/UserMenu";
import { HeaderNav } from "@/components/layout/HeaderNav";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { NotificationBell } from "@/components/NotificationBell";
import { SearchBox } from "@/components/search/SearchBox";
import { SuggestButton } from "@/components/SuggestButton";
import type { HomeData } from "@/lib/home";
import { ABOUT_SITE, TAGLINE } from "@/lib/site";
import { HOME_TOOLS, TOOLS, type Tool } from "@/lib/tools";
import { PaintingStrip } from "./PaintingStrip";

const LINKS = [["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]] as const;

const NUMBERS = [
  ["/paintings", "paintings", "Paintings"], ["/articles", "articles", "Articles"], ["/painting-references", "references", "Painting References"],
  ["/artists", "artists", "Artists"], ["/community", "community", "Community"],
] as const;
const tools = TOOLS.slice(0, HOME_TOOLS);

function ToolLink({ tool, image }: { tool: Tool; image?: string }) {
  return (
    <Link href={tool.href} className="group inline-flex items-center gap-3 rounded-xl border border-border bg-surface/80 p-2 pr-4 text-left shadow-sm hover:border-primary/40 hover:bg-card transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-accent object-cover sm:h-14 sm:w-14" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-14 sm:w-14">
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={tool.icon} /></svg>
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{tool.name}</span>
        <span className="block text-xs text-foreground/70">{tool.line}</span>
      </span>
    </Link>
  );
}

/** Everything fits one screen without scrolling: the band of paintings takes the height that is left (see .home in globals.css). */
export function HomeScreen({ strip, counts, toolImages }: HomeData) {
  return (
    <div className="home flex min-h-dvh flex-col">
      <header className="relative z-40 mx-auto flex h-13 w-full max-w-6xl shrink-0 items-center gap-1 px-3 sm:px-6">
        <MobileNav />
        <div className="md:-ml-3"><HeaderNav /></div>
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher compact />
          <SuggestButton />
          <NotificationBell />
          <UserMenu />
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <PaintingStrip pictures={strip} />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-evenly gap-4 px-4 pb-4 sm:px-6">
          <div className="text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.webp" alt="wcWIKI" className="mx-auto h-11 w-auto sm:h-14" />
            <h1 className="mt-2 text-[clamp(1.2rem,6vw,1.5rem)] font-semibold tracking-tight text-balance text-foreground sm:text-4xl">The Watercolor Art Encyclopedia</h1>
            <p className="mt-1.5 text-sm text-foreground/75 sm:text-base">{TAGLINE}</p>
          </div>

          <div className="relative z-30 w-full max-w-2xl">
            <SearchBox size="large" />
          </div>

          <div className="flex w-full flex-col items-center gap-4 sm:gap-5">
            <nav aria-label="In numbers">
              <ul className="flex items-center divide-x divide-border text-center">
                {NUMBERS.map(([href, key, name]) => (
                  <li key={href} className="px-2.5 sm:px-6">
                    <Link href={href} className="group block rounded whitespace-nowrap focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-primary">
                      <span className="block text-base font-semibold text-foreground group-hover:text-primary transition-colors sm:text-lg">{counts[key].toLocaleString("en")}</span>
                      <span className="block text-[11px] text-foreground/70 sm:text-xs">
                        {/* Phones have no room for both words on one line. */}
                        {key === "references" ? <><span className="sr-only sm:not-sr-only">Painting </span>References</> : name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Tools">
              <ul className="flex flex-wrap justify-center gap-3">
                {tools.map((tool) => <li key={tool.href}><ToolLink tool={tool} image={toolImages[tool.href]} /></li>)}
              </ul>
            </nav>
          </div>
        </div>
      </main>

      <footer className="shrink-0 border-t border-border bg-surface/60">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center gap-x-8 px-4 py-2 text-xs text-foreground/70 sm:justify-between sm:px-6">
          <p className="hidden max-w-3xl leading-snug sm:block">{ABOUT_SITE}</p>
          <ul className="flex shrink-0 gap-5">
            {LINKS.map(([href, name]) => <li key={href}><Link href={href} className="inline-flex min-h-8 items-center hover:text-primary hover:underline">{name}</Link></li>)}
          </ul>
        </div>
      </footer>
    </div>
  );
}
