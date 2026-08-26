import Link from "next/link";
import { serializeCommunityArtwork } from "@/lib/community";

type Artwork = ReturnType<typeof serializeCommunityArtwork>;

export function CommunityCard({
  artwork,
  compact = false,
}: {
  artwork: Artwork;
  compact?: boolean;
}) {
  const image = artwork.imageUrl || artwork.thumbnailUrl;
  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-lg transition-all">
      <Link href={`/community/${artwork.slug}`} className="block">
        <div className={compact ? "aspect-[16/10] bg-accent" : "aspect-[4/3] bg-accent"}>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
      </Link>
      <div className="p-4">
        {artwork.author.username ? (
          <Link
            href={`/members/${artwork.author.username}`}
            className="mb-2 flex items-center gap-2 text-sm text-muted hover:text-primary"
          >
            {artwork.author.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={artwork.author.imageUrl}
                alt=""
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">
                {artwork.author.name[0]}
              </span>
            )}
            <span className="truncate font-medium text-foreground">{artwork.author.name}</span>
            <span className="truncate">@{artwork.author.username}</span>
          </Link>
        ) : (
          <p className="mb-2 text-sm font-medium text-foreground">{artwork.author.name}</p>
        )}
        <Link href={`/community/${artwork.slug}`}>
          <h3 className="font-semibold text-foreground leading-snug">{artwork.title}</h3>
          {artwork.note ? (
            <p className="mt-1 line-clamp-2 text-sm text-muted">{artwork.note}</p>
          ) : null}
        </Link>
        {artwork.reference ? (
          <Link
            href={`/painting-references/${artwork.reference.slug}`}
            className="mt-2 inline-block text-xs text-primary hover:underline"
          >
            Reference: {artwork.reference.title}
          </Link>
        ) : null}
        <p className="mt-2 text-xs text-muted">
          {artwork.appreciateCount} appreciate · {artwork.saveCount} saved
        </p>
      </div>
    </article>
  );
}
