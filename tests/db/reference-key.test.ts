import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as listProfiles } from "@/app/api/admin/profiles/route";
import { DELETE as remove, PATCH as review, PUT as change } from "@/app/api/admin/painting-references/[id]/route";
import { GET as list, POST as add } from "@/app/api/admin/painting-references/route";
import { db } from "@/lib/db";
import { createUser, params, request, signInAs, signOut } from "./helpers";

// The storage code reads its folder once, when it is loaded.
const uploads = vi.hoisted(() => (process.env.UPLOAD_DIR = `${process.env.TEMP ?? process.env.TMPDIR ?? "/tmp"}/photos-${process.pid}-${Date.now()}`));

const TOKEN = `wk_${"b1c2d3e4".repeat(5)}`;
const hash = bcrypt.hashSync(TOKEN, 4);
const bearer = { Authorization: `Bearer ${TOKEN}` };
const details = {
  title: "Chain Bridge Lamp", credit: "Piyumi Buddhini", category: "Architecture", description: "A lamp in front of the bridge.",
  tags: ["Bridge", "bridge ", "river"], country: "Hungary", city: "Budapest", takenAt: "2024-04-22",
};

async function giveKey(permissions = ["references"], role: "APPROVER" | "SUPER_ADMIN" | "EDITOR" = "SUPER_ADMIN") {
  const user = await createUser(role);
  await db.apiKey.create({ data: { name: "Photos", keyHash: hash, keyPrefix: TOKEN.slice(0, 11), permissions, userId: user.id } });
  return user;
}
async function photo(more: object = {}, data?: Buffer, headers: Record<string, string> = bearer) {
  const form = new FormData();
  data ??= await sharp({ create: { width: 2400, height: 1600, channels: 3, background: "#789" } }).jpeg().toBuffer();
  form.set("file", new File([new Uint8Array(data)], "a.jpg", { type: "image/jpeg" }));
  form.set("details", JSON.stringify({ ...details, ...more }));
  return new NextRequest("http://test.local/", { method: "POST", body: form, headers });
}
const files = async () => (await fs.readdir(uploads, { recursive: true })).filter((name) => name.endsWith(".webp"));

beforeAll(() => fs.mkdir(uploads, { recursive: true }));
afterAll(() => fs.rm(uploads, { recursive: true, force: true }));
beforeEach(async () => {
  signOut();
  for (const name of await fs.readdir(uploads)) await fs.rm(path.join(uploads, name), { recursive: true });
});

describe("a key that publishes reference photos", () => {
  it("publishes a photo at once, credited to another person", async () => {
    const owner = await giveKey();
    const response = await add(await photo());
    expect(response.status).toBe(201);
    const saved = await db.paintingReference.findFirstOrThrow({ include: { category: true } });
    expect(saved).toMatchObject({
      title: "Chain Bridge Lamp", slug: "chain-bridge-lamp", status: "APPROVED", attributionName: "Piyumi Buddhini", submittedById: owner.id,
      reviewedById: owner.id, tags: ["bridge", "river"], country: "Hungary", city: "Budapest", license: "CC_BY_4_0", width: 1600, category: { name: "Architecture" },
    });
    expect(saved.takenAt?.toISOString()).toBe("2024-04-22T00:00:00.000Z");
    expect(await files()).toHaveLength(2);
    expect((await (await list(request("GET", undefined, bearer))).json()).data).toMatchObject([{ title: "Chain Bridge Lamp", credit: "Piyumi Buddhini", category: "Architecture" }]);
  });

  it("does not add the same photo twice, but allows the title for another person", async () => {
    await giveKey();
    await add(await photo());
    expect((await add(await photo({ title: "chain bridge lamp" }))).status).toBe(409);
    expect((await add(await photo({ credit: "Someone Else" }))).status).toBe(201);
    expect(await db.paintingReference.count()).toBe(2);
  });

  it.each([
    [{ title: "" }, "title"], [{ credit: " " }, "credit"], [{ category: "Nice" }, "category"], [{ country: "Atlantis" }, "country"],
    [{ takenAt: "2024-02-31" }, "takenAt"], [{ takenAt: "2999-01-01" }, "takenAt"], [{ tags: "bridge" }, "tags"],
    [{ creditUrl: "javascript:alert(1)" }, "creditUrl"], [{ title: "x".repeat(101) }, "title"],
  ])("refuses %j and says why", async (wrong, name) => {
    await giveKey();
    const response = await add(await photo(wrong));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain(name);
    expect(await db.paintingReference.count()).toBe(0);
    expect(await files()).toEqual([]);
  });

  it("refuses a file that is not an image", async () => {
    await giveKey();
    expect((await add(await photo({}, Buffer.from("password")))).status).toBe(400);
    expect(await db.paintingReference.count()).toBe(0);
  });

  it("corrects only what it is given", async () => {
    await giveKey();
    const { id } = (await (await add(await photo())).json()).data;
    expect((await change(request("PUT", { city: "Pest", category: "Street Scene" }, bearer), params({ id }))).status).toBe(200);
    expect(await db.paintingReference.findFirst({ include: { category: true } }))
      .toMatchObject({ city: "Pest", title: details.title, tags: ["bridge", "river"], category: { name: "Street Scene" } });
    expect((await change(request("PUT", {}, bearer), params({ id }))).status).toBe(400);
    expect((await change(request("PUT", { city: "A" }, bearer), params({ id: "gone" }))).status).toBe(404);
  });

  it("cannot delete or review photos, or open artist profiles", async () => {
    await giveKey();
    const { id } = (await (await add(await photo())).json()).data;
    expect((await remove(request("DELETE", undefined, bearer), params({ id }))).status).toBe(401);
    expect((await review(request("PATCH", { action: "reject" }, bearer), params({ id }))).status).toBe(403);
    expect((await listProfiles(request("GET", undefined, bearer))).status).toBe(403);
    expect(await db.paintingReference.count({ where: { status: "APPROVED" } })).toBe(1);
  });

  it.each([[["profiles"], "SUPER_ADMIN"], [["read", "write", "delete"], "SUPER_ADMIN"], [["references"], "EDITOR"]] as const)(
    "refuses a key with %j that belongs to %s", async (permissions, role) => {
      await giveKey([...permissions], role);
      expect((await add(await photo())).status).toBe(403);
      expect((await list(request("GET", undefined, bearer))).status).toBe(403);
      expect(await db.paintingReference.count()).toBe(0);
    });

  it("refuses visitors and members without a key", async () => {
    expect((await add(await photo({}, undefined, {}))).status).toBe(401);
    await signInAs("USER");
    expect((await add(await photo({}, undefined, {}))).status).toBe(403);
  });
});

describe("deleting a reference photo", () => {
  async function published() {
    await giveKey();
    return (await (await add(await photo())).json()).data.id as string;
  }

  it("removes it and its files for a main admin", async () => {
    const id = await published();
    await signInAs("SUPER_ADMIN");
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(200);
    expect(await db.paintingReference.count()).toBe(0);
    expect(await files()).toEqual([]);
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(404);
  });

  it.each(["USER", "EDITOR", "APPROVER"] as const)("refuses the role %s", async (role) => {
    const id = await published();
    await signInAs(role);
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(403);
    expect(await db.paintingReference.count()).toBe(1);
  });
});
