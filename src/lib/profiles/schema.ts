import { generateBreadcrumbSchema } from "@/lib/schema";
import { paintingAnchor } from "./anchor";
import type { LivePage } from "./load";
import type { PublishedImage, PublishedProfile } from "./published";
import { factText, lifeYears, ofKind, painterOf, plainText } from "./wording";

const PUBLIC_DOMAIN_MARK = "https://creativecommons.org/publicdomain/mark/1.0/";

/** The address of a Creative Commons licence from its usual name, such as "CC BY-SA 4.0". */
function licenceUrl({ right, licence }: PublishedImage) {
  if (right === "PUBLIC_DOMAIN") return PUBLIC_DOMAIN_MARK;
  const name = licence?.trim() ?? "";
  if (/^CC0( 1\.0)?$/i.test(name)) return "https://creativecommons.org/publicdomain/zero/1.0/";
  const match = /^CC (BY(?:-NC)?(?:-SA|-ND)?) (\d\.\d)$/i.exec(name);
  return match ? `https://creativecommons.org/licenses/${match[1].toLowerCase()}/${match[2]}/` : undefined;
}

export function profileTitle(copy: PublishedProfile) {
  const years = lifeYears(copy).replace(" to ", "–");
  return `${copy.name}${years ? ` (${years})` : ""}, ${painterOf(copy)}`;
}

export function profileDescription(copy: PublishedProfile) {
  const text = plainText(copy.summary).replace(/\s+/g, " ");
  return text.length <= 160 ? text : `${text.slice(0, 160).replace(/[\s,;:.]*\s\S*$/, "")}…`;
}

const listed = <T,>(name: string, items: T[]) => (items.length ? { [name]: items } : {});

/** Structured data for search engines. Only facts the page shows as certain are included. */
export function profileSchemas(
  { slug, profile, firstPublishedAt, updatedAt, workshops = [] }: Pick<LivePage, "slug" | "profile" | "firstPublishedAt" | "updatedAt"> & Partial<Pick<LivePage, "workshops">>,
  baseUrl: string
): Record<string, unknown>[] {
  const url = `${baseUrl}/artists/${slug}`;
  const personId = `${url}#artist`;
  const certain = { ...profile, facts: profile.facts.filter((fact) => fact.result === "CONFIRMED") };
  const first = (kind: "NATIONALITY" | "NAME") => ofKind(certain, kind)[0]?.value.text;

  const life = (kind: "BIRTH" | "DEATH", word: "birth" | "death") => {
    const value = ofKind(certain, kind)[0]?.value;
    return {
      ...(value && !value.about && { [`${word}Date`]: value.date }),
      ...(value?.place && { [`${word}Place`]: { "@type": "Place", name: value.place } }),
    };
  };
  const imageObject = (image: PublishedImage) => {
    const license = licenceUrl(image);
    return {
      "@type": "ImageObject", contentUrl: `${baseUrl}${image.url}`, width: image.width, height: image.height,
      caption: image.title, creditText: image.credit, ...(image.byArtist && { copyrightNotice: image.credit }), ...(license && { license, ...(image.sourceUrl && { acquireLicensePage: image.sourceUrl }) }),
      ...(image.role === "PAINTING" && { creator: { "@type": "Person", "@id": personId, name: profile.name } }),
    };
  };
  const portrait = profile.images.find((image) => image.role === "PORTRAIT");
  const nationality = first("NATIONALITY");
  const fullName = first("NAME");

  const person = {
    "@type": "Person", "@id": personId, name: profile.name, url, description: plainText(profile.summary), jobTitle: "Watercolour painter",
    ...(fullName && fullName !== profile.name && { alternateName: fullName }),
    ...life("BIRTH", "birth"), ...life("DEATH", "death"),
    ...(nationality && { nationality }),
    ...(portrait && portrait.right !== "COMMENTARY" && { image: imageObject(portrait) }),
    // No alumniOf: a training fact may name a teacher, and a teacher is not a school.
    ...listed("memberOf", ofKind(certain, "MEMBERSHIP").map(({ value }) => ({ "@type": "Organization", name: value.organisation }))),
    ...listed("award", ofKind(certain, "AWARD").map((fact) => factText(fact))),
    ...listed("sameAs", ofKind(certain, "LINK").map((fact) => fact.value.url)),
  };

  return [
    {
      "@context": "https://schema.org", "@type": "ProfilePage", "@id": url, url, name: profileTitle(profile), inLanguage: "en",
      dateCreated: firstPublishedAt.toISOString(), dateModified: updatedAt.toISOString(), mainEntity: person,
    },
    ...profile.images.filter((image) => image.role === "PAINTING").map((image) => ({
      "@context": "https://schema.org", "@type": "VisualArtwork", name: image.title, artform: "Painting", url: `${url}#${paintingAnchor(image.id)}`, mainEntityOfPage: url,
      creator: { "@type": "Person", "@id": personId, name: profile.name },
      ...(image.year && { dateCreated: String(image.year) }),
      ...(image.note && { description: plainText(image.note) }),
      // We may discuss a commentary image, not offer it to image search.
      ...(image.right !== "COMMENTARY" && { image: imageObject(image) }),
    })),
    ...workshops.map((workshop) => ({
      "@context": "https://schema.org", "@type": "EducationEvent", name: workshop.title, startDate: workshop.starts,
      ...(workshop.ends && { endDate: workshop.ends }), ...(workshop.url && { url: workshop.url }),
      location: { "@type": "Place", name: workshop.place, address: workshop.place },
      performer: { "@type": "Person", "@id": personId, name: profile.name },
    })),
    generateBreadcrumbSchema(baseUrl, [
      { name: "Home", url: "/" }, { name: "Artists", url: "/artists" }, { name: profile.name, url: `/artists/${slug}` },
    ]),
  ];
}
