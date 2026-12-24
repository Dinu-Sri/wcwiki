import type { PublishedFact } from "@/lib/profiles/published";
import { splitMarkers } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";

export function Cites({ sources }: { sources: number[] }) {
  return sources.map((number) => (
    <sup key={number} className={styles.cite}><a href={`#source-${number}`} aria-label={`Source ${number}`}>{number}</a></sup>
  ));
}

/** Written text with its source numbers as links. */
export const SourcedText = ({ text }: { text: string }) =>
  splitMarkers(text).map((part, index) => (typeof part === "number" ? <Cites key={index} sources={[part]} /> : part));

export const Paragraphs = ({ text }: { text: string }) =>
  text.split(/\n\s*\n/).map((paragraph, index) => <p key={index}><SourcedText text={paragraph} /></p>);

/** The sources of a fact, and what a reader should know about how sure it is. */
export const FactSources = ({ fact }: { fact: PublishedFact }) => (
  <>
    <Cites sources={fact.sources} />
    {fact.result === "ACCORDING_TO_ARTIST" ? <span className={styles.quiet}> (according to the artist)</span> : null}
    {fact.result === "DISPUTED" ? <> <a href="#disagree" className={styles.small}>Sources disagree</a></> : null}
  </>
);
