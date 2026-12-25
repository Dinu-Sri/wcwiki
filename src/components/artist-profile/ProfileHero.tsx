import Link from "next/link";
import { Flag } from "@/components/Flag";
import { flagOf } from "@/lib/flags";
import type { LivePage } from "@/lib/profiles/load";
import { ownerLine } from "@/lib/profiles/share";
import { captionOf, creditOf, formatDate, keeperName, lifeLine } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { Portrait } from "./Portrait";
import { SourcedText } from "./SourcedText";

export const contactLink = ({ kind, value }: NonNullable<LivePage["contact"]>) => (kind === "email" ? `mailto:${value}` : value);

function Badge({ owner }: { owner: "artist" | "representative" }) {
  return (
    <p className={styles.badge}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" />
      </svg>
      {ownerLine(owner)}
    </p>
  );
}

/** The name of the artist under the cover, or on its own when there is none. */
export function ProfileHero({ page, preview }: { page: LivePage; preview?: boolean }) {
  const { profile, owner } = page;
  const cover = profile.images.find((image) => image.cover);
  const name = <>{owner ? <Badge owner={owner} /> : null}<h1 className={styles.name}>{profile.name}</h1><p className={styles.lifeLine}><Flag flag={flagOf(profile.facts, null)} className="mr-2 align-[-0.1em]" />{lifeLine(profile)}</p></>;

  if (!cover) return <div className={`${styles.wrap} ${styles.plainHero}`}>{name}</div>;
  return (
    <>
      <picture>
        {cover.smallUrl ? <source media="(max-width: 767px)" srcSet={cover.smallUrl} /> : null}
        { }
        <img src={cover.url} alt={cover.title} width={cover.width} height={cover.height} fetchPriority="high" className={styles.cover} />
      </picture>
      <div className={`${styles.wrap} ${styles.underCover}`}>
        <Portrait page={page} preview={preview} className={styles.overlapPortrait} />
        <div className={styles.names}>{name}</div>
        <p className={`${styles.small} ${styles.coverCredit}`}>Above: {captionOf(cover)}. {creditOf(cover)}</p>
      </div>
    </>
  );
}

export function ProfileIntro({ page, isOwner }: { page: LivePage; isOwner?: boolean }) {
  const { profile, publishedAt, owner, contact } = page;
  const count = profile.sources.length;
  return (
    <div className={styles.intro}>
      <p className={styles.summary}><SourcedText text={profile.summary} /></p>
      <div className={styles.buttons}>
        {profile.images.some((image) => image.role === "PAINTING") ? <a href="#paintings" className={styles.primary}>See the paintings</a> : null}
        {contact ? <a href={contactLink(contact)} rel="noopener ugc nofollow" className={styles.secondary}>Contact {keeperName(owner)}</a> : null}
        {isOwner ? <Link href="/my-page" className={styles.secondary}>Edit your page</Link> : null}
      </div>
      <p className={styles.small}>
        Checked against {count} {count === 1 ? "source" : "sources"} by a wcWIKI staff writer.{" "}
        Last reviewed <time dateTime={publishedAt.toISOString()}>{formatDate(publishedAt.toISOString().slice(0, 10))}</time>.
      </p>
    </div>
  );
}
