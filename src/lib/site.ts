/** What the site says about itself, in one place, so that the pages and search results agree. */
export const TAGLINE = "Watercolor knowledge, open to everyone";
export const ABOUT_SITE =
  "wcWIKI is a free encyclopedia devoted only to watercolor: painters past and present, their paintings, and how they work. AI helps with research and writing, and people decide what is published.";
export const FOUNDED = 2026;

/** Only what the site really does: src/lib/profiles/rules.ts refuses to publish a fact without this. */
export const HOW_CHECKED = [
  "Artist pages give the sources of their facts. Birth and death dates, awards, memberships and museum collections need the original record or two independent sources.",
  "Where good sources disagree, the page shows both versions.",
  "Staff review an artist page before it is published. What an artist adds to their own page is marked as theirs.",
  "Articles and suggested edits are reviewed by an editor before they appear.",
  "AI helps with research and writing. People decide what is published.",
] as const;
export const REUSE = [
  "Painting reference photos are free to use under CC BY 4.0, also for paintings you sell. Credit the photographer and link to the photo's page.",
  "Paintings are not covered by that licence. Each one names its own rights: many are in the public domain, and those by living artists belong to the artist.",
] as const;
