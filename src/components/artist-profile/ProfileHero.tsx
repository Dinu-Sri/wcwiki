import type { LivePage } from "@/lib/profiles/load";
import type { PublishedImage } from "@/lib/profiles/published";
import { artistLinks, formatDate, lifeLine } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { SourcedText } from "./SourcedText";

const LINK_NAMES: Record<string, string> = {
  website: "Website", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X", pinterest: "Pinterest", behance: "Behance",
};

export const licenceLine = (image: PublishedImage) =>
  image.right === "PUBLIC_DOMAIN" ? "Public domain" : image.right === "OPEN_LICENCE" ? image.licence : null;
export const captionOf = ({ title, year }: PublishedImage) => (year ? `${title}, ${year}` : title);
/** Credit and licence, each ending in one full stop. */
export const creditOf = (image: PublishedImage) =>
  [image.credit, licenceLine(image)].filter(Boolean).map((text) => `${String(text).replace(/\.$/, "")}.`).join(" ");

function Portrait({ image, className }: { image: PublishedImage; className: string }) {
  return (
    <figure className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.smallUrl ?? image.url} alt={image.title} width={image.width} height={image.height} />
      <figcaption className={styles.small}>{creditOf(image)}</figcaption>
    </figure>
  );
}

export function ProfileHero({ page }: { page: LivePage }) {
  const { profile, publishedAt } = page;
  const cover = profile.images.find((image) => image.cover);
  const portrait = profile.images.find((image) => image.role === "PORTRAIT");
  const links = artistLinks(profile);
  const count = profile.sources.length;

  const summary = <p className={styles.summary}><SourcedText text={profile.summary} /></p>;
  const name = <h1 className={styles.name}>{profile.name}</h1>;
  const line = <p className={styles.lifeLine}>{lifeLine(profile)}</p>;
  const actions = (
    <div className={styles.actions}>
      {profile.images.some((image) => image.role === "PAINTING") ? <a href="#paintings" className={styles.primary}>See the paintings</a> : null}
      <p className={styles.small}>
        Checked against {count} {count === 1 ? "source" : "sources"} by a wcWIKI staff writer.{" "}
        Last reviewed <time dateTime={publishedAt.toISOString()}>{formatDate(publishedAt.toISOString().slice(0, 10))}</time>.
      </p>
      {links.length ? (
        <nav aria-label="Artist online" className={styles.online}>
          <span>Find the artist on</span>
          {links.map((fact) => (
            <a key={fact.id} href={String(fact.value.url)} rel="noopener">{LINK_NAMES[String(fact.value.platform)]}</a>
          ))}
        </nav>
      ) : null}
    </div>
  );

  if (!cover) {
    return (
      <div className={`${styles.wrap} ${styles.plainHero}`}>
        <div className={styles.plainText}>{name}{line}{summary}{actions}</div>
        {portrait ? <Portrait image={portrait} className={styles.sidePortrait} /> : null}
      </div>
    );
  }
  return (
    <>
      <picture>
        {cover.smallUrl ? <source media="(max-width: 767px)" srcSet={cover.smallUrl} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover.url} alt={cover.title} width={cover.width} height={cover.height} fetchPriority="high" className={styles.cover} />
      </picture>
      <div className={styles.wrap}>
        <div className={styles.underCover}>
          {portrait ? <Portrait image={portrait} className={styles.overlapPortrait} /> : null}
          <div className={styles.names}>{name}{line}</div>
          <p className={`${styles.small} ${styles.coverCredit}`}>Above: {captionOf(cover)}. {creditOf(cover)}</p>
        </div>
        <div className={styles.intro}>{summary}{actions}</div>
      </div>
    </>
  );
}
