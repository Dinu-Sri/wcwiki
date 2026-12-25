import Link from "next/link";
import type { CSSProperties } from "react";
import { OpenPicture, PictureSet } from "@/components/browse/PictureSet";
import type { Picture as SetPicture } from "@/lib/browse";
import { paintingAnchor } from "@/lib/profiles/listed";
import type { LivePage } from "@/lib/profiles/load";
import type { PublishedImage } from "@/lib/profiles/published";
import { captionOf, creditOf, keeperName, plainText } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { SourceLink } from "./Portrait";
import { ReportForm } from "./ReportForm";
import { Paragraphs } from "./SourcedText";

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
  const name = page.profile.name;
  const pictures = [...free, ...discussed].map((image): SetPicture => ({
    id: image.id, title: image.title, year: image.year, artist: name, artistSlug: null, image: image.smallUrl ?? image.url, full: image.url,
    href: null, credit: null, creditLine: creditOf(image), note: plainText(image.note ?? ""), flag: null,
  }));
  // The list leaves out what an artist gave for this page only.
  const listed = !preview && (page.paintings.length > 0 || paintings.some((image) => !["ARTIST_PROVIDED", "PERMITTED"].includes(image.right)));

  return (
    <PictureSet pictures={pictures} label={`Paintings by ${name}`}>
    <section id="paintings" className={styles.white}>
      <div className={`${styles.wrap} ${styles.block}`}>
        <h2 className={styles.heading}>Paintings</h2>
        {listed ? <p className={styles.lead}><Link href={`/artists/${page.slug}/paintings`}>See all paintings by {name} side by side</Link></p> : null}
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
                <OpenPicture id={image.id} title={captionOf(image)} className={styles.enlarge}>
                  <Picture image={image} />
                </OpenPicture>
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
                <figure key={image.id} id={paintingAnchor(image.id)}>
                  <OpenPicture id={image.id} title={captionOf(image)} className={styles.enlarge}><Picture image={image} /></OpenPicture>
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
              These paintings belong to their copyright owners. We show them with credit, to discuss the work.
            </p>
          </>
        ) : null}
      </div>
    </section>
    </PictureSet>
  );
}
