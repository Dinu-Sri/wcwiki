import type { ProfileReportKind } from "@prisma/client";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/community";
import { EMAIL } from "./artist-part";
import { deleteProfileImages, MAX_COMMENTARY_IMAGES, replacedFiles } from "./images";
import { changeProfile, recordChange, Refusal } from "./staff";

const MAX_OPEN_MISTAKES = 20;
const MAX_OPEN_PER_IMAGE = 5;
/** Enough for an artist to ask about every commentary image on a page, twice. */
const PER_HOUR = { MISTAKE: 5, REMOVE_IMAGE: 2 * MAX_COMMENTARY_IMAGES };

type Report = { slug: string; kind: ProfileReportKind; message: string; imageId: string | null; name: string | null; email: string | null };

export function parseReport(input: Record<string, unknown>): Report {
  const text = (name: string, limit: number) => {
    const value = input[name] ?? "";
    if (typeof value !== "string" || value.length > limit) throw new Refusal(400, `The ${name} is not valid`);
    return value.trim();
  };
  const kind = input.kind === "MISTAKE" || input.kind === "REMOVE_IMAGE" ? input.kind : null;
  if (!kind) throw new Refusal(400, "The kind is not valid");
  const message = text("message", 2000);
  if (message.length < 10) throw new Refusal(400, "Write at least 10 characters");
  const email = text("email", 200) || null;
  if (email && !EMAIL.test(email)) throw new Refusal(400, "The email address is not valid");
  const imageId = kind === "REMOVE_IMAGE" ? text("imageId", 100) || null : null;
  if (kind === "REMOVE_IMAGE" && !imageId) throw new Refusal(400, "Choose an image");
  if (kind === "REMOVE_IMAGE" && !email) throw new Refusal(400, "Give an email address so that we can answer you");
  return { slug: text("slug", 200), kind, message, imageId, name: text("name", 200) || null, email };
}

/**
 * Save a report. A removal request hides the image at once, unless staff already
 * decided to keep it. This does not count as a staff change to the profile.
 */
export async function saveReport({ slug, ...report }: Report, visitor: string) {
  if (!rateLimit(`profile-report:${report.kind}:${visitor}`, PER_HOUR[report.kind], 60 * 60 * 1000)) {
    throw new Refusal(429, "You have sent several reports. Try again in an hour.");
  }
  return db.$transaction(async (tx) => {
    const artist = await tx.artist.findUnique({ where: { slug }, select: { profile: { select: { id: true, publishedAt: true } } } });
    const profile = artist?.profile;
    if (!profile?.publishedAt) throw new Refusal(404, "Page not found");
    // One at a time for each profile, so the limit holds.
    await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "id" = ${profile.id} FOR UPDATE`;
    const open = { profileId: profile.id, kind: report.kind, status: "OPEN" as const };
    if (report.kind === "MISTAKE" && (await tx.profileReport.count({ where: open })) >= MAX_OPEN_MISTAKES) {
      throw new Refusal(429, "Staff are still checking earlier reports about this page. Try again later.");
    }
    if (report.imageId) {
      const image = await tx.profileImage.findFirst({ where: { id: report.imageId, profileId: profile.id } });
      if (!image) throw new Refusal(404, "Image not found");
      if (image.right !== "COMMENTARY") throw new Refusal(400, "This image is free to use. Report a mistake instead.");
      if (!image.keptAt && !image.hiddenAt) await tx.profileImage.update({ where: { id: image.id }, data: { hiddenAt: new Date() } });
      // The image is hidden by now, so more requests about it would tell staff nothing new.
      const asked = await tx.profileReport.findMany({ where: { ...open, imageId: image.id }, select: { id: true } });
      if (asked.length >= MAX_OPEN_PER_IMAGE) return asked[0];
    }
    const { id } = await tx.profileReport.create({ data: { ...report, profileId: profile.id } });
    return { id };
  });
}

/** "close" answers a mistake. A removal request needs a decision: "keep" or "remove". */
export async function answerReport(id: string, userId: string, action: unknown) {
  const report = await db.profileReport.findUnique({ where: { id } });
  if (!report) throw new Refusal(404, "Report not found");
  if (report.status === "CLOSED") throw new Refusal(409, "This report is already answered");
  const closed = { status: "CLOSED" as const, handledById: userId, handledAt: new Date() };

  if (report.kind === "MISTAKE") {
    if (action !== "close") throw new Refusal(400, "The action is not valid");
    await db.profileReport.update({ where: { id }, data: closed });
    return { id };
  }

  if (action !== "keep" && action !== "remove") throw new Refusal(400, "Decide to keep or remove the image");
  const files = await changeProfile(report.profileId, async (tx, profile) => {
    const image = report.imageId ? await tx.profileImage.findUnique({ where: { id: report.imageId } }) : null;
    if (image && action === "keep") {
      await tx.profileImage.update({ where: { id: image.id }, data: { hiddenAt: null, keptAt: new Date() } });
    } else if (image) {
      await tx.profileImage.delete({ where: { id: image.id } });
    }
    await tx.profileReport.updateMany({ where: { profileId: report.profileId, imageId: report.imageId, status: "OPEN" }, data: closed });
    await recordChange(tx, {
      profileId: report.profileId, userId, action: `${action} after request`, target: `image:${report.imageId}`, before: image ?? undefined,
    });
    return action === "remove" && image ? [image.url, ...replacedFiles(profile.published, [image], [image.id])] : [];
  });
  await deleteProfileImages(files);
  return { id };
}
