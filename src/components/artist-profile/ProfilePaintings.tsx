import type { CSSProperties } from "react";
import { paintingAnchor } from "@/lib/profiles/listed";
import type { LivePage } from "@/lib/profiles/load";
import type { PublishedImage } from "@/lib/profiles/published";
import { captionOf, creditOf, keeperName } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { EnlargeImage } from "./EnlargeImage";
import { ReportForm } from "./ReportForm";
import { Paragraphs } from "./SourcedText";

const SourceLink = ({ image }: { image: PublishedImage }) =>
  image.sourceUrl ? <> Source: <a href={image.sourceUrl} rel="noopener">{new URL(image.sourceUrl).hostname.replace(/^www\./, "")}</a>.</> : null;

const Picture = ({ image }: { image: PublishedImage }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={image.smallUrl ?? image.url} alt={image.title} width={image.width} height={image.height} loading="lazy" decoding="async" />
);

export function ProfilePaintings({ page, preview }: { page: LivePage; preview?: boolean }) {
  const paintings = page.profile.images.filter((image) => image.role === "PAINTING");
  const discussed = paintings.filter((image) => image.right === "COMMENTARY");
  const free = paintings.filter((image) => image.right !== "COMMENTARY");
  const own = free.filter((image) => image.byArtist);
  const keeper = keeperName(page.owner);
  if (!paintings.length) return null;

  return (
    <section id="paintings" className={styles.white}>
      <div className={`${styles.wrap} ${styles.block}`}>
        <h2 className={styles.heading}>Paintings</h2>
        {own.length ? (
          <p className={styles.lead}>
            {own.length === free.length
              ? `Chosen by ${keeper}. All images © ${page.profile.name}.`
              : `Paintings marked © ${page.profile.name} were added by ${keeper}.`}
          </p>
        ) : null}
        {free.length ? (
          <div className={styles.rows}>
            {free.map((image) => (
              <figure key={image.id} id={paintingAnchor(image.id)} style={{ "--ratio": image.width / image.height } as CSSProperties}>
                <EnlargeImage url={image.url} title={captionOf(image)} width={image.width} height={image.height} credit={creditOf(image)}>
                  <Picture image={image} />
                </EnlargeImage>
                <figcaption>
                  <strong>{captionOf(image)}</strong>
                  {image.note ? <Paragraphs text={image.note} /> : null}
                  <p className={styles.small}>{creditOf(image)}<SourceLink image={image} /></p>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
        {discussed.length ? (
          <>
            <p className={styles.lead}>Paintings that show how {page.profile.name} works, with notes by our writers.</p>
            <div className={styles.discussed}>
              {discussed.map((image) => (
                <figure key={image.id}>
                  <Picture image={image} />
                  <figcaption>
                    <h3 className={styles.subheading}>{captionOf(image)}</h3>
                    {image.note ? <Paragraphs text={image.note} /> : null}
                    <p className={styles.small}>{creditOf(image)}<SourceLink image={image} /></p>
                    {preview ? null : <div><ReportForm slug={page.slug} image={{ id: image.id, title: image.title }} /></div>}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className={`${styles.small} ${styles.rights}`}>
              These paintings belong to their copyright owners. We show them small, with credit, to discuss the work.
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}
