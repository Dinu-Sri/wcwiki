import Link from "next/link";
import { serializeCommunityArtwork } from "@/lib/community";
import { CommunityMasonry } from "@/components/community/CommunityMasonry";

type Artwork = ReturnType<typeof serializeCommunityArtwork>;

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

  return (
    <section className="mt-12 overflow-hidden rounded-3xl border border-border bg-card">
      <div className="relative bg-warm-light px-5 py-6 sm:px-8 sm:py-8">
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-warm/20"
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
              with this reference. Hover a painting for its title. Vote sits under the image.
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
              Be the first to upload a watercolor painted from this photo.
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
            <CommunityMasonry
              artworks={paintings}
              signedIn={signedIn}
              callbackUrl={callbackUrl}
              ranked
            />
          </>
        )}
      </div>
    </section>
  );
}
