import type { LivePage } from "@/lib/profiles/load";
import type { PublishedImage } from "@/lib/profiles/published";
import { creditOf } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { ReportForm } from "./ReportForm";

export const SourceLink = ({ image }: { image: PublishedImage }) =>
  image.sourceUrl ? <> Source: <a href={image.sourceUrl} rel="noopener">{new URL(image.sourceUrl).hostname.replace(/^www\./, "")}</a>.</> : null;

export const portraitOf = ({ profile }: LivePage) => profile.images.find((image) => image.role === "PORTRAIT");

/** The artist's face. One shown without permission names its source and can be reported. */
export function Portrait({ page, className, preview }: { page: LivePage; className: string; preview?: boolean }) {
  const image = portraitOf(page);
  if (!image) return null;
  const credited = image.right === "COMMENTARY";
  return (
    <figure className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.smallUrl ?? image.url} alt={image.title} width={image.width} height={image.height} />
      <figcaption className={styles.small}>
        {creditOf(image)}{credited ? <SourceLink image={image} /> : null}
        {credited && !preview ? <div><ReportForm slug={page.slug} image={{ id: image.id, title: image.title }} /></div> : null}
      </figcaption>
    </figure>
  );
}
