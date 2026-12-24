import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";

describe("profile records", () => {
  it("deleting a profile removes its facts, sources and images but keeps the artist", async () => {
    const artist = await db.artist.create({ data: { name: "A", slug: "a" } });
    const profile = await db.artistProfile.create({
      data: { artistId: artist.id, name: "A", slug: "a", kind: "HISTORICAL" },
    });
    const source = await db.profileSource.create({
      data: { profileId: profile.id, level: "PRESS", title: "Paper", url: "https://example.org", readAt: new Date() },
    });
    await db.profileFact.create({
      data: {
        profileId: profile.id, kind: "NAME", value: { text: "A" },
        evidence: { create: { sourceId: source.id, quote: "A" } },
      },
    });
    await db.profileImage.create({
      data: {
        profileId: profile.id, role: "PAINTING", right: "PUBLIC_DOMAIN", url: "/uploads/profiles/a.webp",
        width: 1, height: 1, title: "T", credit: "C",
      },
    });

    await db.artistProfile.delete({ where: { id: profile.id } });

    const left = await Promise.all([
      db.profileSource.count(), db.profileFact.count(), db.factEvidence.count(), db.profileImage.count(),
    ]);
    expect(left).toEqual([0, 0, 0, 0]);
    expect(await db.artist.count()).toBe(1);
  });
});
