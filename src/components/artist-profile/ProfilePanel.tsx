import { careerParts, newestFirst } from "@/lib/profiles/career";
import type { LivePage } from "@/lib/profiles/load";
import type { PublishedFact } from "@/lib/profiles/published";
import { artistLinks, factText, keeperName, keyFacts, ofKind } from "@/lib/profiles/wording";
import styles from "./artist-profile.module.css";
import { Portrait, portraitOf } from "./Portrait";
import { FactSources } from "./SourcedText";

const LINK_NAMES: Record<string, string> = {
  instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X", pinterest: "Pinterest", behance: "Behance",
};
const MAX_AWARDS = 3;

const linkName = (fact: PublishedFact) => LINK_NAMES[String(fact.value.platform)] ?? factText(fact);
const isWebsite = (fact: PublishedFact) => fact.value.platform === "website";

// The cover layout already shows the portrait beside the name.
const showsPortrait = (page: LivePage) => !!portraitOf(page) && !page.profile.images.some((image) => image.cover);

export const hasPanel = (page: LivePage) =>
  showsPortrait(page) || page.profile.facts.some((fact) => !["NAME", "EVENT", "EXHIBITION", "PRESS", "TEACHING"].includes(fact.kind));

/** The artist in short, beside the summary: portrait, key facts, awards, books and links. */
export function ProfilePanel({ page, preview }: { page: LivePage; preview?: boolean }) {
  const { profile: copy, owner } = page;
  const awards = newestFirst(ofKind(copy, "AWARD"));
  const books = newestFirst(ofKind(copy, "BOOK"));
  const links = [...artistLinks(copy)].sort((a, b) => Number(isWebsite(b)) - Number(isWebsite(a)));

  const short = (fact: PublishedFact) => ({ fact, href: undefined, text: [fact.value.title, fact.value.year].filter(Boolean).join(", ") });
  const rows = [
    // The links have their own part below.
    ...keyFacts(copy).filter((row) => row.label !== "Website"),
    { label: "Awards", items: awards.slice(0, MAX_AWARDS).map(short) },
    { label: "Books", items: books.map(short) },
  ].filter((row) => row.items.length);

  const note = (fact: PublishedFact) =>
    fact.byArtist ? <span className={styles.quiet}> (added by {keeperName(owner)})</span> : <FactSources fact={fact} />;

  return (
    <aside aria-label="Key facts" className={styles.facts}>
      {showsPortrait(page) ? <Portrait page={page} preview={preview} className={styles.panelPortrait} /> : null}
      <h2>{copy.name}</h2>
      {rows.length ? (
        <dl>
          {rows.map(({ label, items }) => (
            <div key={label}>
              <dt>{label}</dt>
              {items.map(({ text, href, fact }) => (
                <dd key={fact.id}>{href ? <a href={href} rel="noopener">{text}</a> : text}{note(fact)}</dd>
              ))}
              {label === "Awards" && awards.length > MAX_AWARDS ? (
                <dd><a href={careerParts(copy).awards.length ? "#career" : "#timeline"}>All {awards.length} awards</a></dd>
              ) : null}
            </div>
          ))}
        </dl>
      ) : null}
      {links.length ? (
        <nav aria-label="Artist online" className={styles.online}>
          <h3>Find the artist online</h3>
          <ul>
            {links.map((fact) => (
              <li key={fact.id}><a href={String(fact.value.url)} rel="noopener">{linkName(fact)}</a>{note(fact)}</li>
            ))}
          </ul>
        </nav>
      ) : null}
    </aside>
  );
}
