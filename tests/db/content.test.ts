import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as review } from "@/app/api/admin/edits/route";
import { POST as moderate } from "@/app/api/admin/community/reports/[id]/route";
import { POST as propose } from "@/app/api/edits/route";
import { GET as gallery, POST as publish } from "@/app/api/v1/app/community/route";
import { POST as report } from "@/app/api/v1/app/community/[id]/report/route";
import { db } from "@/lib/db";
import { params, request, signInAs, signOut, switchTo } from "./helpers";

describe("edits", () => {
  let id: string;
  const bio = async () => (await db.artist.findUniqueOrThrow({ where: { id } })).bio;
  const proposal = () => ({ entityType: "ARTIST", entityId: id, edits: [{ field: "bio", oldValue: "Old", newValue: "New" }] });
  beforeEach(async () => {
    id = (await db.artist.create({ data: { name: "A", slug: "a", bio: "Old" } })).id;
  });

  it("refuses ordinary members", async () => {
    await signInAs("USER");
    expect((await propose(request("POST", proposal()))).status).toBe(403);
    expect(await db.editHistory.count()).toBe(0);
  });

  it.each([["APPROVED", "New"], ["REJECTED", "Old"]])("an editor's edit waits, then %s leaves %s", async (action, result) => {
    await signInAs("EDITOR");
    expect((await propose(request("POST", proposal()))).status).toBe(201);
    expect(await bio()).toBe("Old");
    const { id: editId } = await db.editHistory.findFirstOrThrow({ where: { status: "PENDING" } });

    expect((await review(request("PATCH", { editId, action }))).status).toBe(403);
    expect(await bio()).toBe("Old");

    await signInAs("APPROVER");
    expect((await review(request("PATCH", { editId, action }))).status).toBe(200);
    expect(await bio()).toBe(result);
  });
});

describe("community moderation", () => {
  const painting = { title: "Harbour", imagePath: "/uploads/community/a.webp" };
  const titles = async () => {
    signOut();
    return ((await (await gallery(request("GET"))).json()).data as { title: string }[]).map((p) => p.title);
  };

  it("takes a reported painting down and stops a suspended member", async () => {
    const painter = await signInAs();
    expect((await publish(request("POST", painting))).status).toBe(201);
    expect(await titles()).toEqual(["Harbour"]);

    const reporter = await signInAs();
    const artwork = await db.communityArtwork.findFirstOrThrow();
    expect((await report(request("POST", { reason: "spam" }), params({ id: artwork.id }))).status).toBe(200);
    const { id } = await db.communityReport.findFirstOrThrow();
    const act = (action: string) => moderate(request("POST", { action }), params({ id }));

    switchTo(reporter);
    expect((await act("hide_artwork")).status).toBe(403);
    expect(await titles()).toEqual(["Harbour"]);

    const moderator = await signInAs("COMMUNITY_ADMIN");
    expect((await act("hide_artwork")).status).toBe(200);
    expect(await titles()).toEqual([]);

    switchTo(moderator);
    expect((await act("suspend_user")).status).toBe(200);
    switchTo(painter);
    expect((await publish(request("POST", painting))).status).toBe(403);
  });
});
