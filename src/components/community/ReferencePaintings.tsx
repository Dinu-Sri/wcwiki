import Link from "next/link";
import { serializeCommunityArtwork } from "@/lib/community";
import { AppreciateButton } from "@/components/community/AppreciateButton";
import { FollowButton } from "@/components/community/FollowButton";

type Artwork = ReturnType<typeof serializeCommunityArtwork>;

function AuthorRow({
  artwork,
  signedIn,
  callbackUrl,
}: {
  artwork: Artwork;
  signedIn: boolean;
  callbackUrl: string;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      {artwork.author.username ? (
        <Link
          href={`/members/${artwork.author.username}`}
          className="flex min-w-0 items-center gap-2 hover:text-primary"
        >
          {artwork.author.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={artwork.author.imageUrl}
              alt=""
              className="h-9 w-9 rounded-full object-cover border border-border"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm text-primary">
              {artwork.author.name[0]}
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-foreground">
              {artwork.author.name}
            </span>
            <span className="block truncate text-xs text-muted">@{artwork.author.username}</span>
          </span>
        </Link>
      ) : (
        <p className="text-sm font-medium">{artwork.author.name}</p>
      )}
      <div className="ml-auto shrink-0">
        <FollowButton
          username={artwork.author.username}
          initialYouFollow={artwork.author.youFollow}
          isSelf={artwork.author.isSelf}
          signedIn={signedIn}
          callbackUrl={callbackUrl}
          compact
        />
      </div>
    </div>
  );
}

export function ReferencePaintings({
  referenceSlug,
  referenceTitle,
  paintings,
  signedIn,
}: {
  referenceSlug: string;
  referenceTitle: string;
  paintings: Artwork[];
  signedIn: boolean;
}) {
  const publishHref = `/community/publish?reference=${encodeURIComponent(referenceSlug)}`;
  const callbackUrl = `/painting-references/${referenceSlug}`;
  const [featured, ...rest] = paintings;

  return (
    <section className="mt-12 overflow-hidden rounded-3xl border border-border bg-card">
      <div className="relative bg-warm-light px-5 py-6 sm:px-8 sm:py-8">
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-warm/20"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute right-16 -bottom-10 h-24 w-24 rounded-full bg-primary/10"
          aria-hidden
        />
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-warm mb-2">
          I painted this
        </p>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
              Community paintings of this reference
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              Finished a watercolor of {referenceTitle}? Share a photo. We resize and store it
              with this reference. The community votes, and the most appreciated painting stays on
              top.
            </p>
          </div>
          <Link
            href={publishHref}
            className="inline-flex w-fit shrink-0 items-center rounded-xl bg-warm px-5 py-2.5 text-sm font-semibold text-white hover:bg-warm/90"
          >
            Share your painting of this
          </Link>
        </div>
      </div>

      <div className="px-5 py-6 sm:px-8 sm:py-8">
        {paintings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
            <p className="font-semibold text-foreground mb-1">No paintings yet</p>
            <p className="text-sm text-muted mb-5 max-w-md mx-auto">
              Be the first to upload a watercolor painted from this photo. It will appear here for
              other artists to see and vote on.
            </p>
            <Link
              href={publishHref}
              className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90"
            >
              I painted this
            </Link>
          </div>
        ) : (
          <>
            <p className="text-xs uppercase tracking-wider text-muted mb-4">
              Ranked by votes · {paintings.length}{" "}
              {paintings.length === 1 ? "submission" : "submissions"}
            </p>

            {featured ? (
              <article className="mb-8 overflow-hidden rounded-2xl border border-warm/30 bg-warm-light/40">
                <div className="grid gap-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                  <Link href={`/community/${featured.slug}`} className="block bg-accent">
                    {featured.imageUrl || featured.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featured.imageUrl || featured.thumbnailUrl || ""}
                        alt={featured.title}
                        className="h-full w-full max-h-[420px] object-cover"
                      />
                    ) : (
                      <div className="aspect-[4/3]" />
                    )}
                  </Link>
                  <div className="flex flex-col justify-between p-5 sm:p-6">
                    <div>
                      <span className="inline-flex rounded-full bg-warm px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                        Top voted
                      </span>
                      <Link href={`/community/${featured.slug}`}>
                        <h3 className="mt-3 text-xl font-semibold text-foreground leading-snug">
                          {featured.title}
                        </h3>
                      </Link>
                      {featured.note ? (
                        <p className="mt-2 line-clamp-3 text-sm text-muted">{featured.note}</p>
                      ) : null}
                    </div>
                    <div className="mt-5 space-y-4">
                      <AuthorRow
                        artwork={featured}
                        signedIn={signedIn}
                        callbackUrl={callbackUrl}
                      />
                      <AppreciateButton
                        slug={featured.slug}
                        initialAppreciated={featured.appreciated}
                        initialCount={featured.appreciateCount}
                        signedIn={signedIn}
                        callbackUrl={callbackUrl}
                      />
                    </div>
                  </div>
                </div>
              </article>
            ) : null}

            {rest.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((artwork, index) => (
                  <article
                    key={artwork.id}
                    className="overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    <Link href={`/community/${artwork.slug}`} className="block bg-accent">
                      <div className="relative aspect-[4/3]">
                        {artwork.imageUrl || artwork.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={artwork.imageUrl || artwork.thumbnailUrl || ""}
                            alt={artwork.title}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                        <span className="absolute left-2 top-2 rounded-full bg-card/90 px-2 py-0.5 text-[11px] font-medium text-muted">
                          #{index + 2}
                        </span>
                      </div>
                    </Link>
                    <div className="space-y-3 p-4">
                      <Link href={`/community/${artwork.slug}`}>
                        <h3 className="font-semibold text-foreground leading-snug line-clamp-2">
                          {artwork.title}
                        </h3>
                      </Link>
                      <AuthorRow
                        artwork={artwork}
                        signedIn={signedIn}
                        callbackUrl={callbackUrl}
                      />
                      <AppreciateButton
                        slug={artwork.slug}
                        initialAppreciated={artwork.appreciated}
                        initialCount={artwork.appreciateCount}
                        signedIn={signedIn}
                        callbackUrl={callbackUrl}
                      />
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
