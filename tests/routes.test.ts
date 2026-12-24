import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, db } = vi.hoisted(() => {
  const model = () => ({
    findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn(), create: vi.fn(),
    updateMany: vi.fn(), deleteMany: vi.fn(),
  });
  return {
    auth: vi.fn(),
    db: {
      user: model(), account: model(), refreshToken: model(), article: model(),
      artist: model(), painting: model(), editHistory: model(), artistProfile: { count: vi.fn() }, $transaction: vi.fn(),
    },
  };
});
vi.mock("@/lib/auth", () => ({ auth }));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/search/sync", () => ({ syncArtist: vi.fn(), syncPainting: vi.fn(), syncArticle: vi.fn() }));

import * as adminEdits from "@/app/api/admin/edits/route";
import * as register from "@/app/api/auth/register/route";
import * as edits from "@/app/api/edits/route";
import * as entity from "@/app/api/entity/route";
import { isSessionStale, secureVerifiedLink } from "@/lib/account-linking";

const url = (path: string) => new NextRequest(`http://test.local${path}`);
const send = (method: string, body: unknown) =>
  new NextRequest("http://test.local/", { method, body: JSON.stringify(body) });
const as = (role: string, id = "me") => auth.mockResolvedValue({ user: { id, role } });

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue(null);
});

describe("article lookup", () => {
  const draft = { id: "a", status: "DRAFT", authorId: "author" };
  it("hides drafts from visitors but not from editors", async () => {
    db.article.findUnique.mockResolvedValue(draft);
    expect((await entity.GET(url("/?type=article&slug=x"))).status).toBe(404);
    as("EDITOR");
    expect((await entity.GET(url("/?type=article&slug=x"))).status).toBe(200);
  });
});

describe("edit history", () => {
  const where = () => db.editHistory.findMany.mock.calls[0][0].where;
  beforeEach(() => db.editHistory.findMany.mockResolvedValue([]));

  it("limits visitors to approved edits", async () => {
    await edits.GET(url("/?entityType=ARTIST&entityId=1"));
    expect(where().OR).toEqual([{ status: "APPROVED" }]);
  });
  it("adds a contributor's own edits", async () => {
    as("EDITOR");
    await edits.GET(url("/?entityType=ARTIST&entityId=1"));
    expect(where().OR).toEqual([{ status: "APPROVED" }, { userId: "me" }]);
  });
  it("shows reviewers everything", async () => {
    as("APPROVER");
    await edits.GET(url("/?entityType=ARTIST&entityId=1"));
    expect(where()).toEqual({ entityType: "ARTIST", entityId: "1" });
  });
  it("shows nothing for a draft article", async () => {
    db.article.findUnique.mockResolvedValue({ status: "DRAFT", authorId: "author" });
    expect(await (await edits.GET(url("/?entityType=ARTICLE&entityId=1"))).json()).toEqual([]);
    expect(db.editHistory.findMany).not.toHaveBeenCalled();
  });
  it("rejects unknown types", async () => {
    expect((await edits.GET(url("/?entityType=USER&entityId=1"))).status).toBe(400);
  });
});

describe("submitting and approving edits", () => {
  it("writes nothing when any field is not editable", async () => {
    as("APPROVER");
    const res = await edits.POST(send("POST", {
      entityType: "ARTICLE", entityId: "1",
      edits: [{ field: "title", newValue: "ok" }, { field: "status", newValue: "APPROVED" }],
    }));
    expect(res.status).toBe(400);
    expect(db.editHistory.create).not.toHaveBeenCalled();
    expect(db.article.update).not.toHaveBeenCalled();
  });
  it("applies an allowed edit", async () => {
    as("APPROVER");
    db.editHistory.create.mockResolvedValue({});
    const res = await edits.POST(send("POST", {
      entityType: "PAINTING", entityId: "1", edits: [{ field: "images", newValue: '["/uploads/p/a.webp"]' }],
    }));
    expect(res.status).toBe(201);
    expect(db.painting.update).toHaveBeenCalledWith({ where: { id: "1" }, data: { images: ["/uploads/p/a.webp"] } });
  });
  it("refuses to approve an old edit on a blocked field, but can reject it", async () => {
    as("APPROVER");
    db.editHistory.findUnique.mockResolvedValue({
      id: "e", status: "PENDING", entityType: "ARTIST", entityId: "1", field: "connectedUserId", newValue: "x",
    });
    db.editHistory.update.mockResolvedValue({});
    expect((await adminEdits.PATCH(send("PATCH", { editId: "e", action: "APPROVED" }))).status).toBe(400);
    expect(db.artist.update).not.toHaveBeenCalled();
    expect((await adminEdits.PATCH(send("PATCH", { editId: "e", action: "REJECTED" }))).status).toBe(200);
  });
  it("stores approved social links as an object", async () => {
    as("APPROVER");
    db.editHistory.findUnique.mockResolvedValue({
      id: "e", status: "PENDING", entityType: "ARTIST", entityId: "1", field: "socialLinks", newValue: '{"x":"https://x.com/a"}',
    });
    db.editHistory.update.mockResolvedValue({});
    await adminEdits.PATCH(send("PATCH", { editId: "e", action: "APPROVED" }));
    expect(db.artist.update.mock.calls[0][0].data).toEqual({ socialLinks: { x: "https://x.com/a" } });
  });
});

describe("accounts", () => {
  const google = { email: "someone@example.org", provider: "google", providerAccountId: "g1" };

  it("never sets a role at registration", async () => {
    db.user.create.mockResolvedValue({ id: "u" });
    await register.POST(send("POST", {
      name: "A", email: "someone@example.org", password: "long-enough", acceptedTerms: true, role: "SUPER_ADMIN",
    }));
    expect(db.user.create.mock.calls[0][0].data).not.toHaveProperty("role");
  });
  it("drops the password, logins and sessions of an unverified account", async () => {
    db.account.findUnique.mockResolvedValue(null);
    db.user.findUnique.mockResolvedValue({ id: "u", emailVerified: null });
    await secureVerifiedLink(google);
    expect(db.user.update.mock.calls[0][0].data).toMatchObject({ hashedPassword: null, emailVerified: expect.any(Date) });
    expect(db.account.deleteMany).toHaveBeenCalledWith({ where: { userId: "u" } });
    expect(db.refreshToken.updateMany).toHaveBeenCalled();
  });
  it.each([
    ["already linked", { userId: "u" }, { id: "u", emailVerified: null }],
    ["already verified", null, { id: "u", emailVerified: new Date() }],
    ["new", null, null],
  ])("leaves %s accounts alone", async (_name, linked, user) => {
    db.account.findUnique.mockResolvedValue(linked);
    db.user.findUnique.mockResolvedValue(user);
    await secureVerifiedLink(google);
    expect(db.$transaction).not.toHaveBeenCalled();
  });
  it("ends sessions that began before verification", () => {
    const verified = new Date(1000);
    expect(isSessionStale(999, verified)).toBe(true);
    expect(isSessionStale(1000, verified)).toBe(false);
    expect(isSessionStale(0, null)).toBe(false);
  });
});
