import { createHash } from "crypto";
import qrcode from "qrcode-generator";
import { careerParts } from "./career";
import type { LivePage } from "./load";
import type { PublishedImage } from "./published";
import { lifeYears, painterOf, timeline } from "./wording";

/** Raise this when the look of the card or the PDF changes, so that old files are not used. */
const LAYOUT = 1;

const baseUrl = () => process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";
export const pageAddress = (slug: string) => `${baseUrl()}/artists/${slug}`;

/** Commentary images stay on the page only, and a permission may not cover copies that people pass on. */
const mayLeavePage = (image: PublishedImage) => ["PUBLIC_DOMAIN", "OPEN_LICENCE", "ARTIST_PROVIDED"].includes(image.right);

/** The images a card or PDF may show. A living artist decides about their paintings, so those wait for them. */
export const freeImages = ({ profile, owner }: LivePage) =>
  profile.images.filter((image) => mayLeavePage(image) && (image.role !== "PAINTING" || profile.kind !== "LIVING" || Boolean(owner)));

/** The painting that stands for this artist, or null for words only. */
export function pictureFor(page: LivePage): PublishedImage | null {
  const free = freeImages(page).filter((image) => image.role === "PAINTING");
  return free.find((image) => image.cover) ?? free[0] ?? null;
}

/** Changes whenever the page does, so that networks fetch a new card. */
export const pageVersion = (page: LivePage) =>
  createHash("sha256").update(JSON.stringify([LAYOUT, page])).digest("hex").slice(0, 12);

function contents({ profile }: LivePage) {
  const { awards, exhibitions } = careerParts(profile);
  const parts = [
    "biography", profile.images.some((image) => image.role === "PAINTING") && "paintings", awards.length && "awards",
    exhibitions.length && "exhibitions", timeline(profile).length && "timeline",
  ].filter(Boolean);
  return `${parts.join(", ")} and sources`;
}

export const ownerLine = (owner: "artist" | "representative") => (owner === "artist" ? "Verified by the artist" : "Kept by the artist's representative");

export function shareTitle(page: LivePage) {
  return page.owner === "artist" ? `${page.profile.name}, verified by the artist` : `${page.profile.name}: ${contents(page)}`;
}

export function cardLines(page: LivePage) {
  const words = contents(page);
  return {
    line: [painterOf(page.profile), lifeYears(page.profile)].filter(Boolean).join(", "),
    foot: page.owner ? ownerLine(page.owner) : words[0].toUpperCase() + words.slice(1),
  };
}

export type QrCode = { size: number; path: string };

/** A QR code as one drawing path, with the empty border that readers need. */
export function qrCode(text: string): QrCode {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const count = code.getModuleCount();
  const squares: string[] = [];
  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (code.isDark(row, column)) squares.push(`M${column + 4} ${row + 4}h1v1h-1z`);
    }
  }
  return { size: count + 8, path: squares.join("") };
}
