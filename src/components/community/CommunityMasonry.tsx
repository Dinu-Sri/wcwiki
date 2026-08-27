import Link from "next/link";
import { serializeCommunityArtwork } from "@/lib/community";
import { AppreciateButton } from "@/components/community/AppreciateButton";

type Artwork = ReturnType<typeof serializeCommunityArtwork>;

export function CommunityMasonry({
  artworks,
  signedIn,
  callbackUrl,
  ranked = false,
}: {
  artworks: Artwork[];
  signedIn: boolean;
  callbackUrl?: string;
  ranked?: boolean;
}) {
  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
      {artworks.map((artwork, index) => (
        <CommunityMasonryItem
          key={artwork.id}
          artwork={artwork}
          signedIn={signedIn}
          callbackUrl={callbackUrl}
          rank={ranked ? index + 1 : null}
        />
      ))}
    </div>
  );
}

export function CommunityMasonryItem({
  artwork,
  signedIn,
  callbackUrl,
  rank = null,
}: {
  artwork: Artwork;
  signedIn: boolean;
  callbackUrl?: string;
  rank?: number | null;
}) {
  const image = artwork.imageUrl || artwork.thumbnailUrl;
  const href = `/community/${artwork.slug}`;
  const ratio =
    artwork.width && artwork.height ? artwork.height / artwork.width : undefined;

  return (
    <article className="mb-4 break-inside-avoid">
      <Link
        href={href}
        className="group relative block overflow-hidden rounded-xl border border-border bg-accent"
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={artwork.title}
            className="block w-full h-auto"
            style={ratio ? { aspectRatio: `${artwork.width} / ${artwork.height}` } : undefined}
          />
        ) : (
          <div className="aspect-[4/3]" />
        )}
        {rank === 1 ? (
          <span className="absolute left-2 top-2 rounded-full bg-warm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Top voted
          </span>
        ) : rank && rank > 1 ? (
          <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
            #{rank}
          </span>
        ) : null}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/20 to-transparent px-3 pb-3 pt-10 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <p className="text-sm font-semibold text-white leading-snug line-clamp-2">{artwork.title}</p>
          {artwork.note ? (
            <p className="mt-1 line-clamp-2 text-xs text-white/85">{artwork.note}</p>
          ) : null}
        </div>
      </Link>
      <div className="mt-1.5 flex items-center gap-2 min-w-0">
        <AppreciateButton
          slug={artwork.slug}
          initialAppreciated={artwork.appreciated}
          initialCount={artwork.appreciateCount}
          signedIn={signedIn}
          callbackUrl={callbackUrl || href}
          compact
        />
        {artwork.author.username ? (
          <Link
            href={`/members/${artwork.author.username}`}
            className="min-w-0 truncate text-xs text-muted hover:text-primary"
          >
            {artwork.author.name}
          </Link>
        ) : (
          <span className="min-w-0 truncate text-xs text-muted">{artwork.author.name}</span>
        )}
      </div>
    </article>
  );
}
