import { db } from "@/lib/db";
import type { Picture } from "@/lib/browse";
import { allPictures } from "@/lib/paintings";
import { pickForStrip } from "@/lib/strip";

const HOUR = 60 * 60 * 1000;

/** The search box matters most here, so the page still opens when a part of it cannot be read. */
const orElse = <T,>(part: string, work: Promise<T>, otherwise: T) =>
  work.catch((error) => {
    console.error(`[home] ${part} could not be read`, error);
    return otherwise;
  });

export async function homeData(locale: string) {
  const approved = { where: { status: "APPROVED" as const } };
  const [pictures, artists, articles, references, reference, community] = await Promise.all([
    orElse<Picture[]>("the paintings", allPictures(locale), []),
    orElse("the artists", db.artist.count(), 0),
    orElse("the articles", db.article.count(approved), 0),
    orElse("the reference photos", db.paintingReference.count(approved), 0),
    orElse("the latest reference photo", db.paintingReference.findFirst({ ...approved, orderBy: { createdAt: "desc" }, select: { thumbnailUrl: true } }), null),
    orElse("the community paintings", db.communityArtwork.count({ where: { status: "PUBLISHED", visibility: "PUBLIC" } }), 0),
  ]);
  return {
    strip: pickForStrip(pictures, 32, Math.floor(Date.now() / HOUR)),
    counts: { paintings: pictures.length, articles, references, artists, community },
    /** A picture for a tool, by its address. A tool without one shows its icon. */
    toolImages: (reference ? { "/painting-references": reference.thumbnailUrl } : {}) as Record<string, string>,
  };
}
export type HomeData = Awaited<ReturnType<typeof homeData>>;
