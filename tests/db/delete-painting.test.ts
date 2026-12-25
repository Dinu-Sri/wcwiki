import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/admin/paintings/[id]/route";
import { db } from "@/lib/db";
import { removePainting } from "@/lib/search/sync";
import { createUser, params, request, signInAs, switchTo } from "./helpers";

let id: string;
const remove = (target = id) => DELETE(request("DELETE"), params({ id: target }));
const left = async () => (await db.painting.findMany({ orderBy: { title: "asc" } })).map((painting) => painting.title);

beforeEach(async () => {
  vi.mocked(removePainting).mockReset().mockResolvedValue(undefined);
  const artist = await db.artist.create({ data: { name: "A", slug: "a" } });
  const add = (title: string) => db.painting.create({ data: { title, slug: title.toLowerCase(), artistId: artist.id } });
  id = (await add("Double")).id;
  await add("Keeper");
});

describe("deleting a painting", () => {
  it("removes that painting only, from the site and from search", async () => {
    await signInAs("SUPER_ADMIN");
    const response = await remove();
    expect(response.status).toBe(200);
    expect((await response.json()).data).toEqual({ id, title: "Double", searchUpdated: true });
    expect(await left()).toEqual(["Keeper"]);
    expect(removePainting).toHaveBeenCalledExactlyOnceWith(id);
    expect(await db.artist.count()).toBe(1);
  });

  it("refuses visitors", async () => {
    expect((await remove()).status).toBe(401);
    expect(await left()).toEqual(["Double", "Keeper"]);
  });

  it.each(["USER", "EDITOR", "APPROVER", "COMMUNITY_ADMIN"] as const)("refuses a person with the role %s", async (role) => {
    await signInAs(role);
    expect((await remove()).status).toBe(403);
    expect(await left()).toEqual(["Double", "Keeper"]);
    expect(removePainting).not.toHaveBeenCalled();
  });

  it("refuses a person whose main admin role was taken away after signing in", async () => {
    const former = await createUser("USER");
    switchTo({ id: former.id, role: "SUPER_ADMIN" });
    expect((await remove()).status).toBe(403);
    expect(await left()).toEqual(["Double", "Keeper"]);
  });

  it("says so when the painting is already gone", async () => {
    await signInAs("SUPER_ADMIN");
    await remove();
    const again = await remove();
    expect(again.status).toBe(404);
    expect(await left()).toEqual(["Keeper"]);
    expect(removePainting).toHaveBeenCalledOnce();
  });

  it("still deletes it when search cannot be reached, and says search is behind", async () => {
    vi.mocked(removePainting).mockRejectedValue(new Error("search is down"));
    await signInAs("SUPER_ADMIN");
    const response = await remove();
    expect(response.status).toBe(200);
    expect((await response.json()).data.searchUpdated).toBe(false);
    expect(await left()).toEqual(["Keeper"]);
  });
});
