import type { EvidenceStance, FactKind, FactStatus, SourceLevel } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { buildPublished, type FullProfile, publishProblems } from "@/lib/profiles/published";
import { profileDescription, profileSchemas, profileTitle } from "@/lib/profiles/schema";
import { formatDate, keyFacts, lifeLine, plainText, splitMarkers, timeline } from "@/lib/profiles/wording";

const when = new Date("2026-01-02T00:00:00Z");
type Source = FullProfile["sources"][number];
type Fact = FullProfile["facts"][number];
type Image = FullProfile["images"][number];

const source = (id: string, level: SourceLevel = "PRESS", more: Partial<Source> = {}): Source => ({
  id, profileId: "p", level, title: `Title ${id}`, publisher: null, author: null, url: `https://example.org/${id}`,
  isbn: null, archivedUrl: null, publishedOn: null, readAt: when, originGroup: null, createdAt: when, ...more,
});

type Cite = [Source, EvidenceStance?, string?] | [Source];
let count = 0;
const fact = (kind: FactKind, value: object, cites: Cite[], status: FactStatus = "APPROVED"): Fact => ({
  id: `f${++count}`, profileId: "p", kind, value: value as never, status, position: 0,
  approvedById: "SECRET-ACCOUNT", approvedAt: when, createdAt: when, updatedAt: when,
  evidence: cites.map(([from, stance = "SUPPORTS", otherValue = null], index) => ({
    id: `e${count}-${index}`, factId: `f${count}`, sourceId: from.id, stance, quote: "SECRET-QUOTE", locator: "p. 1",
    originalRecord: from.level === "OFFICIAL", otherValue: otherValue as string | null, source: from,
  })),
});
const image = (id: string, more: Partial<Image> = {}): Image => ({
  id, profileId: "p", role: "PAINTING", right: "PUBLIC_DOMAIN", url: `/uploads/profiles/${id}.webp`, width: 1600, height: 900,
  title: `Painting ${id}`, year: 1842, credit: "Museum", sourceUrl: null, rightNote: null, note: null, position: 0,
  cover: false, hiddenAt: null, keptAt: null, artistUserId: null, removedAt: null, createdAt: when, ...more,
});

const tate = source("tate", "OFFICIAL");
const paper = source("paper");
const weekly = source("weekly");
const own = source("own", "ARTIST");
const profile = (more: Partial<FullProfile> = {}): FullProfile => ({
  id: "p", artistId: null, name: "J.M.W. Turner", slug: "turner", kind: "HISTORICAL", state: "IN_REVIEW",
  summary: "An English painter.[source:tate]", biography: [{ heading: "Early life", text: "Born in London.[source:tate]" }],
  questions: [], published: null, firstPublishedAt: null, publishedAt: null, artistBefore: null, artistPart: null, artistPartBy: null, artistPartAt: null, createdAt: when, updatedAt: when,
  sources: [tate, paper, weekly, own], facts: [], images: [], openRemovals: 0, ...more,
});

describe("buildPublished", () => {
  it("numbers sources by first use and lists only those used", () => {
    const copy = buildPublished(profile({
      summary: "One.[source:paper] Two.[source:tate]",
      biography: [{ heading: "Life", text: "Again.[source:paper]" }],
      facts: [fact("COLLECTION", { institution: "Tate" }, [[tate]])],
    }));
    expect(copy.summary).toBe("One.[source:1] Two.[source:2]");
    expect(copy.biography[0].text).toBe("Again.[source:1]");
    expect(copy.facts[0].sources).toEqual([2]);
    expect(copy.sources.map((item) => item.title)).toEqual(["Title paper", "Title tate"]);
  });

  it("holds no private detail", () => {
    const copied = source("copied", "PRESS", { originGroup: "SECRET-GROUP" });
    const text = JSON.stringify(buildPublished(profile({
      sources: [tate, copied], facts: [fact("NAME", { text: "Turner" }, [[copied]])],
      images: [image("a", { right: "ARTIST_PROVIDED", rightNote: "SECRET-NOTE" }), image("b", { right: "PERMITTED", rightNote: "SECRET-NOTE" })],
    })));
    expect(text).not.toContain("SECRET");
  });

  it("keeps the name of an open licence", () => {
    const copy = buildPublished(profile({ images: [image("a", { right: "OPEN_LICENCE", rightNote: "CC BY 4.0" })] }));
    expect(copy.images[0].licence).toBe("CC BY 4.0");
  });

  it("shows both versions of a disputed birth with their own sources", () => {
    const copy = buildPublished(profile({
      facts: [fact("BIRTH", { date: "1775" }, [[tate], [weekly, "CONTRADICTS", "1776"], [paper, "CONTRADICTS", "1776"]])],
    }));
    expect(copy.facts[0]).toMatchObject({ result: "DISPUTED", sources: [1], others: [{ value: "1776", sources: [2, 3] }] });
  });

  it("leaves out facts that are not approved or no longer pass, with their sources", () => {
    const copy = buildPublished(profile({
      facts: [
        fact("NAME", { text: "Turner" }, [[paper]], "PROPOSED"), fact("NATIONALITY", { text: "English" }, [[weekly]], "REJECTED"),
        fact("AWARD", { title: "Medal", organisation: "Society" }, [[own]]),
      ],
    }));
    expect(copy.facts).toEqual([]);
    expect(copy.sources).toHaveLength(1);
  });

  it("does not count a lead as a source of a fact", () => {
    const wiki = source("wiki", "LEAD");
    const copy = buildPublished(profile({ sources: [tate, wiki], facts: [fact("NATIONALITY", { text: "English" }, [[tate], [wiki]])] }));
    expect(copy.facts[0].sources).toEqual([1]);
  });

  it("marks what only the artist says", () => {
    const copy = buildPublished(profile({ facts: [fact("TRAINING", { institution: "School" }, [[own]])] }));
    expect(copy.facts[0].result).toBe("ACCORDING_TO_ARTIST");
  });

  it("leaves out hidden images and gives wide ones a small copy", () => {
    const copy = buildPublished(profile({ images: [image("a", { hiddenAt: when }), image("b"), image("c", { width: 600 })] }));
    expect(copy.images.map((item) => [item.id, item.smallUrl])).toEqual([["b", "/uploads/profiles/b-960.webp"], ["c", null]]);
  });
});

describe("publishProblems", () => {
  it("is empty for a complete profile", () => expect(publishProblems(profile())).toEqual([]));

  it.each<[string, Partial<FullProfile>, RegExp]>([
    ["no summary", { summary: null }, /summary/],
    ["no biography", { biography: [] }, /biography section/],
    ["a section without a source", { biography: [{ heading: "Later life", text: "He moved." }] }, /"Later life"/],
    ["an answer without a source", { questions: [{ question: "Why?", answer: "Because." }] }, /"Why\?"/],
    ["a lead in the text", { sources: [source("tate", "LEAD")] }, /Title tate/],
    ["an approved fact that lost its sources", { facts: [fact("AWARD", { title: "Medal", organisation: "S" }, [[own]])] }, /Medal/],
    ["an open removal request", { openRemovals: 1 }, /remove/],
  ])("reports %s", (_name, more, message) => {
    const problems = publishProblems(profile(more));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(message);
  });
});

describe("wording", () => {
  it.each([
    ["1775-04-23", false, "23 April 1775"], ["1775-04", false, "April 1775"], ["1775", false, "1775"], ["1775", true, "about 1775"],
  ])("writes %s (%s) as %s", (date, about, text) => expect(formatDate(date, about)).toBe(text));

  const facts = {
    english: fact("NATIONALITY", { text: "English" }, [[tate]]),
    born: fact("BIRTH", { date: "1775-04-23", place: "London" }, [[tate]]),
    died: fact("DEATH", { date: "1851-12-19" }, [[tate]]),
  };
  it("describes a historical and a living artist in one line", () => {
    expect(lifeLine(buildPublished(profile({ facts: Object.values(facts) })))).toBe("English painter, 1775 to 1851");
    const living = profile({
      kind: "LIVING",
      facts: [
        fact("NATIONALITY", { text: "Australian" }, [[paper]]), fact("BIRTH", { date: "1957" }, [[tate]]),
        fact("RESIDENCE", { text: "Melbourne" }, [[paper]]),
      ],
    });
    expect(lifeLine(buildPublished(living))).toBe("Australian painter, born 1957. Lives in Melbourne.");
    expect(lifeLine(buildPublished(profile()))).toBe("Watercolour painter");
  });

  it("groups key facts and keeps their sources", () => {
    const rows = keyFacts(buildPublished(profile({
      facts: [...Object.values(facts), fact("COLLECTION", { institution: "Tate", place: "London" }, [[tate]]), fact("COLLECTION", { institution: "Met" }, [[tate]])],
    })));
    expect(rows.map(({ label, items }) => [label, items.map((item) => item.text)])).toEqual([
      ["Born", ["23 April 1775, London"]], ["Died", ["19 December 1851"]], ["Nationality", ["English"]],
      ["See the work", ["Tate, London", "Met"]],
    ]);
    expect(rows[0].items[0].fact.sources).toEqual([1]);
  });

  it("puts a historical life in year order", () => {
    const copy = buildPublished(profile({
      facts: [
        facts.died, fact("EVENT", { year: 1842, text: "Paints the Rigi" }, [[paper]]), facts.born,
        fact("TRAINING", { institution: "Royal Academy Schools", startYear: 1789 }, [[paper]]),
        fact("TRAINING", { institution: "Undated school" }, [[paper]]),
      ],
    }));
    expect(timeline(copy).map(({ year, text }) => [year, text])).toEqual([
      [1775, "Born in London, 23 April."], [1789, "Starts training: Royal Academy Schools."], [1842, "Paints the Rigi."], [1851, "Dies, 19 December."],
    ]);
  });

  it("keeps awards out of a living artist's timeline", () => {
    const copy = buildPublished(profile({
      kind: "LIVING",
      facts: [fact("AWARD", { title: "Medal", organisation: "S", year: 2001 }, [[tate]]), fact("EVENT", { year: 1999, text: "First solo show." }, [[paper]])],
    }));
    expect(timeline(copy).map((entry) => entry.year)).toEqual([1999]);
  });

  it("splits text at source numbers", () => {
    expect(splitMarkers("Born in [1842].[source:1][source:2] Died.")).toEqual(["Born in [1842].", 1, 2, " Died."]);
    expect(plainText("Born.[source:1][source:2] Died.")).toBe("Born. Died.");
  });
});

describe("search data", () => {
  const schemas = (more: Partial<FullProfile>) => {
    const copy = buildPublished(profile(more));
    return profileSchemas({ slug: "turner", profile: copy, firstPublishedAt: when, updatedAt: new Date("2026-03-04T00:00:00Z") }, "https://wiki.test");
  };
  const person = (more: Partial<FullProfile>) => (schemas(more)[0] as { mainEntity: Record<string, unknown> }).mainEntity;
  const paintings = (more: Partial<FullProfile>) => schemas(more).filter((item) => item["@type"] === "VisualArtwork");

  it("describes the page and the person", () => {
    expect(schemas({})[0]).toMatchObject({
      "@type": "ProfilePage", url: "https://wiki.test/artists/turner", dateCreated: when.toISOString(), dateModified: "2026-03-04T00:00:00.000Z",
    });
    expect(person({
      facts: [
        fact("BIRTH", { date: "1775-04-23", place: "London" }, [[tate]]), fact("AWARD", { title: "Medal", organisation: "Society" }, [[tate]]),
        fact("MEMBERSHIP", { organisation: "Royal Academy" }, [[tate]]), fact("TRAINING", { institution: "RA Schools" }, [[paper]]),
        fact("LINK", { platform: "ulan", url: "https://vocab.getty.edu/ulan/500026846" }, [[tate]]),
      ],
    })).toMatchObject({
      "@type": "Person", name: "J.M.W. Turner", description: "An English painter.", birthDate: "1775-04-23",
      birthPlace: { "@type": "Place", name: "London" }, award: ["Medal, Society"], memberOf: [{ "@type": "Organization", name: "Royal Academy" }],
      sameAs: ["https://vocab.getty.edu/ulan/500026846"],
    });
  });

  it("never calls a teacher a school", () => {
    const text = JSON.stringify(schemas({ facts: [fact("TRAINING", { institution: "Thomas Malton" }, [[tate]])] }));
    expect(text).not.toContain("Thomas Malton");
  });

  it("leaves out disputed and approximate facts and what only the artist says", () => {
    const found = person({
      facts: [
        fact("BIRTH", { date: "1775", about: true }, [[tate]]), fact("DEATH", { date: "1851" }, [[tate], [paper, "CONTRADICTS", "1850"]]),
        fact("AWARD", { title: "Medal", organisation: "Society" }, [[tate], [paper, "CONTRADICTS", "Silver"]]),
        fact("TRAINING", { institution: "School" }, [[own]]),
      ],
    });
    for (const name of ["birthDate", "deathDate", "award", "alumniOf"]) expect(found).not.toHaveProperty(name);
  });

  it("gives a free painting its image, credit and licence", () => {
    expect(paintings({ images: [image("a", { right: "OPEN_LICENCE", rightNote: "CC BY-SA 4.0" })] })[0]).toMatchObject({
      name: "Painting a", dateCreated: "1842",
      image: { "@type": "ImageObject", contentUrl: "https://wiki.test/uploads/profiles/a.webp", creditText: "Museum", license: "https://creativecommons.org/licenses/by-sa/4.0/" },
    });
  });

  it("gives an unknown licence name no licence address", () => {
    expect(paintings({ images: [image("a", { right: "OPEN_LICENCE", rightNote: "Free for all" })] })[0]).not.toHaveProperty("image.license");
  });

  it("never gives a commentary painting an image", () => {
    const text = JSON.stringify(schemas({ images: [image("a", { right: "COMMENTARY", width: 600 })] }));
    expect(text).toContain("Painting a");
    expect(text).not.toContain("/uploads/");
  });

  it("never gives a credited portrait to search engines as the artist's image", () => {
    const face = (right: "COMMENTARY" | "PUBLIC_DOMAIN") => JSON.stringify(schemas({ images: [image("a", { role: "PORTRAIT", right })] }));
    expect(face("PUBLIC_DOMAIN")).toContain("/uploads/");
    expect(face("COMMENTARY")).not.toContain("/uploads/");
  });

  it("writes a title and a description that ends at a word", () => {
    const facts = [
      fact("NATIONALITY", { text: "English" }, [[tate]]), fact("BIRTH", { date: "1775" }, [[tate]]), fact("DEATH", { date: "1851" }, [[tate]]),
    ];
    expect(profileTitle(buildPublished(profile({ facts })))).toBe("J.M.W. Turner (1775–1851), English painter");
    expect(profileTitle(buildPublished(profile({ kind: "LIVING", facts: facts.slice(0, 2) })))).toBe("J.M.W. Turner (born 1775), English painter");
    const mixed = [fact("NATIONALITY", { text: "English, later French" }, [[tate]]), ...facts.slice(1)];
    expect(profileTitle(buildPublished(profile({ facts: mixed })))).toBe("J.M.W. Turner (1775–1851), English, later French painter");
    const long = profileDescription(buildPublished(profile({ summary: `${"watercolour ".repeat(20)}[source:tate]` })));
    expect(long.length).toBeLessThanOrEqual(160);
    expect(long).toMatch(/watercolour…$/);
    expect(profileDescription(buildPublished(profile()))).toBe("An English painter.");
  });
});
