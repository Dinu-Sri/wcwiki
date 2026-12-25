import { highlightHtml } from "@/lib/safe-text";
import Link from "next/link";
import { Flag } from "@/components/Flag";
import type { FlagInfo } from "@/lib/flags";

interface ArtistCardProps {
  slug: string;
  name: string;
  nationality?: string | null;
  birthYear?: number | null;
  deathYear?: number | null;
  bio?: string | null;
  styles?: string[];
  image?: string | null;
  flag?: FlagInfo | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _formatted?: Record<string, any>;
}

export function ArtistCard({
  slug,
  name,
  nationality,
  birthYear,
  deathYear,
  bio,
  image,
  flag,
  _formatted,
}: ArtistCardProps) {
  const lifespan =
    birthYear && deathYear
      ? `${birthYear}–${deathYear}`
      : birthYear
        ? `b. ${birthYear}`
        : null;

  const subtitle = [nationality, lifespan].filter(Boolean).join(" · ");

  return (
    <Link
      href={`/artists/${slug}`}
      className="group flex gap-3 sm:gap-4 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl hover:bg-card hover:shadow-sm transition-all duration-200"
    >
      {image ? <img src={image} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" loading="lazy" /> : null}
      <div className="min-w-0">
      {/* URL-style breadcrumb */}
      <div className="text-[11px] sm:text-xs text-primary mb-0.5 truncate">
        wcwiki.org › artists › {slug}
      </div>

      {/* Title */}
      <h3 className="text-base sm:text-lg font-medium text-primary group-hover:underline leading-snug">
        <span dangerouslySetInnerHTML={{ __html: highlightHtml(_formatted?.name || name) }} />
        <Flag flag={flag} className="ml-2 text-sm align-[-0.1em]" />
        {subtitle && (
          <span className="text-muted font-normal text-xs sm:text-sm ml-1.5 sm:ml-2">— {subtitle}</span>
        )}
      </h3>

      {/* Description */}
      {(bio || _formatted?.bio) && (
        <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-muted line-clamp-2 leading-relaxed" dangerouslySetInnerHTML={{ __html: highlightHtml(_formatted?.bio || bio || '') }} />
      )}
      </div>
    </Link>
  );
}
