import type { PublishedSource } from "@/lib/profiles/published";
import { formatDate } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";

function Source({ source }: { source: PublishedSource }) {
  const details = [source.author, source.publisher, source.publishedOn, source.isbn && `ISBN ${source.isbn}`].filter(Boolean).join(", ");
  return (
    <>
      {source.url ? <a href={source.url} rel="noopener">{source.title}</a> : <cite>{source.title}</cite>}
      {details ? `. ${details}` : ""}. <span className={styles.quiet}>Read {formatDate(source.readAt.slice(0, 10))}.</span>
      {source.archivedUrl ? <> <a href={source.archivedUrl} rel="noopener" aria-label={`Saved copy of ${source.title}`}>Saved copy</a></> : null}
    </>
  );
}

export const ProfileSources = ({ sources }: { sources: PublishedSource[] }) => (
  <ol className={styles.sources}>
    {sources.map((source, index) => <li key={index} id={`source-${index + 1}`}><Source source={source} /></li>)}
  </ol>
);
