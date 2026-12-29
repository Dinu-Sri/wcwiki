/// <reference types="vite/client" />
import { describe, expect, it, vi } from "vitest";
import { params, request, signInAs } from "./helpers";

type Handler = (req: unknown, context: unknown) => Promise<Response>;
const files = import.meta.glob<Record<string, Handler>>("/src/app/**/route.{ts,tsx}");

/**
 * Everything a signed-out visitor may call. A new route is refused by this
 * test until it either checks who is calling or is added here on purpose.
 */
const PUBLIC = new Set<string>([
  // Published pages only.
  "GET /api/artists/[slug]/card",
  "GET /api/artists/[slug]/pdf",
  "GET /api/og",
  "GET /api/edits",
  "GET /api/entity",
  "GET /api/health",
  "GET /api/notifications/unread-count",
  "GET /api/painting-references",
  "GET /api/painting-references/[id]",
  "GET /api/search",
  "GET /api/search/suggest",
  "GET /api/stats",
  "GET /api/uploads/[...path]",
  "GET /api/v1/app/articles",
  "GET /api/v1/app/articles/[id]",
  "GET /api/v1/app/artists",
  "GET /api/v1/app/artists/[id]",
  "GET /api/v1/app/community",
  "GET /api/v1/app/community/[id]",
  "GET /api/v1/app/community/[id]/comments",
  "GET /api/v1/app/home",
  "GET /api/v1/app/members/[username]",
  "GET /api/v1/app/members/[username]/followers",
  "GET /api/v1/app/members/[username]/following",
  "GET /api/v1/app/paintings",
  "GET /api/v1/app/paintings/[id]",
  "GET /api/v1/app/references",
  "GET /api/v1/app/references/[id]",
  "GET /api/v1/app/references/[id]/paintings",
  "GET /api/v1/app/search",
  "GET /api/v1/app/suggest",
  "GET /llms-full.txt",
  "GET /llms.txt",
  "GET /r/[code]",
  "POST /api/auth/register",
  "POST /api/profile-reports",
  "POST /api/v1/app/auth/google",
  "POST /api/v1/app/auth/login",
  "POST /api/v1/app/auth/logout",
  "POST /api/v1/app/auth/refresh",
  "POST /api/v1/app/auth/register",
]);

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const routes: { name: string; method: string; call: () => Promise<number> }[] = [];
for (const [file, load] of Object.entries(files)) {
  const path = file.replace("/src/app", "").replace(/\/route\.tsx?$/, "");
  if (path === "/api/auth/[...nextauth]") continue; // Auth.js itself
  const handlers = await load();
  for (const method of METHODS.filter((m) => m in handlers)) {
    routes.push({
      name: `${method} ${path}`,
      method,
      call: async () => {
        const req = request(method, method === "GET" ? undefined : {});
        const context = params({ id: "none", username: "none", code: "none", path: ["none"] });
        return (await handlers[method](req, context)).status;
      },
    });
  }
}

vi.spyOn(console, "error").mockImplementation(() => {});

describe("signed-out visitors", () => {
  it("finds the routes", () => expect(routes.length).toBeGreaterThan(100));
  it("has no outdated public entries", () => {
    const names = new Set(routes.map((r) => r.name));
    expect([...PUBLIC].filter((name) => !names.has(name))).toEqual([]);
  });
  it.each(routes.filter((r) => !PUBLIC.has(r.name)))("$name is refused", async ({ call }) => {
    expect([401, 403]).toContain(await call());
  });
});

describe("ordinary members", () => {
  it.each(routes.filter((r) => r.name.includes(" /api/admin/")))("$name is refused", async ({ call }) => {
    await signInAs("USER");
    expect([401, 403]).toContain(await call());
  });
});
