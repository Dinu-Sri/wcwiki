import { spawn } from "child_process";
import fs from "fs/promises";
import http from "http";
import type { AddressInfo } from "net";
import os from "os";
import path from "path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { checkBase, createServer, readKey } from "../tools/artist-mcp/server.mjs";

type Seen = { method: string; url: string; key?: string; type?: string; body: Buffer };
const KEY = "wk_test";
let site: http.Server;
let base: string;
let seen: Seen[];
let answers: Record<string, { status?: number; data?: unknown; error?: string; reasons?: string[]; location?: string }>;
let folder: string;

beforeAll(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "mcp-"));
  site = http.createServer(async (req, res) => {
    const parts: Buffer[] = [];
    for await (const part of req) parts.push(part as Buffer);
    seen.push({ method: req.method!, url: req.url!, key: req.headers.authorization, type: req.headers["content-type"], body: Buffer.concat(parts) });
    const { status = 200, location, ...answer } = answers[`${req.method} ${req.url}`] ?? { status: 404, error: "Not found" };
    res.writeHead(status, { "Content-Type": "application/json", ...(location && { Location: location }) }).end(JSON.stringify(answer));
  });
  await new Promise<void>((done) => void site.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(site.address() as AddressInfo).port}`;
});
afterAll(async () => {
  site.close();
  await fs.rm(folder, { recursive: true, force: true });
});
beforeEach(() => {
  seen = [];
  answers = {};
});

const api = "/api/admin/profiles";
const profile = { id: "p1", name: "Turner", summary: "Old", biography: [], questions: [], updatedAt: "2026-01-01", artistPart: { contact: "x" }, facts: [], sources: [], images: [] };
const connect = () => {
  const server = createServer({ base, key: KEY });
  return async (name: string, args: object = {}) => {
    const answer = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } });
    return { failed: answer.result.isError === true, text: answer.result.content[0].text as string };
  };
};
const sent = (index: number) => JSON.parse(seen[index].body.toString());

describe("the artist MCP server", () => {
  it("introduces itself and lists tools that only prepare drafts", async () => {
    const server = createServer({ base, key: KEY });
    const hello = await server.handle({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18" } });
    expect(hello.result).toMatchObject({ protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "wcwiki-artists" } });
    expect(await server.handle({ jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
    const { result } = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const names = result.tools.map((tool: { name: string }) => tool.name);
    expect(names).toEqual(expect.arrayContaining(["list_profiles", "get_profile", "start_profile", "add_sources", "add_facts", "write_text", "add_image", "send_to_review"]));
    expect(names.join()).not.toMatch(/publish|delete|approve/);
    expect((await server.handle({ jsonrpc: "2.0", id: 2, method: "nothing" })).error.code).toBe(-32601);
  });

  it("sends the key to the site, and never shows it", async () => {
    answers[`GET ${api}`] = { data: [{ id: "p1" }] };
    const { text } = await connect()("list_profiles");
    expect(seen[0].key).toBe(`Bearer ${KEY}`);
    expect(text).toContain("p1");
    expect(text).not.toContain(KEY);
  });

  it("does not follow the site to another address with the key", async () => {
    answers[`GET ${api}`] = { status: 302, location: `${base}/elsewhere` };
    expect((await connect()("list_profiles")).failed).toBe(true);
    expect(seen).toHaveLength(1);
  });

  it("adds a fact with its evidence", async () => {
    answers[`POST ${api}/p1/facts`] = { status: 201, data: { id: "f1" } };
    answers[`POST ${api}/p1/facts/f1/evidence`] = { status: 201, data: { id: "e1" } };
    const evidence = { sourceId: "s1", stance: "SUPPORTS", quote: "Born 1775" };
    const { text } = await connect()("add_facts", { id: "p1", facts: [{ kind: "BIRTH", value: { date: "1775" }, evidence: [evidence] }] });
    expect(sent(0)).toEqual({ kind: "BIRTH", value: { date: "1775" } });
    expect(sent(1)).toEqual(evidence);
    expect(text).toContain("f1");
  });

  it("stops at the first problem and says what was saved", async () => {
    answers[`POST ${api}/p1/sources`] = { status: 201, data: { id: "s1" } };
    const call = connect();
    const original = answers[`POST ${api}/p1/sources`];
    Object.defineProperty(answers, `POST ${api}/p1/sources`, { get: () => (seen.length === 1 ? original : { status: 400, error: "Title is required", reasons: ["Add one"] }) });
    const { failed, text } = await call("add_sources", { id: "p1", sources: [{ title: "A" }, {}, { title: "C" }] });
    expect(failed).toBe(true);
    expect(text).toMatch(/s1/);
    expect(text).toMatch(/Title is required[^]*Add one/);
    expect(seen).toHaveLength(2);
  });

  it("writes text only over the text it has read", async () => {
    answers[`GET ${api}/p1`] = { data: profile };
    answers[`PATCH ${api}/p1`] = { data: { ...profile, summary: "New" } };
    const call = connect();
    expect(await call("write_text", { id: "p1", summary: "New" })).toMatchObject({ failed: true, text: expect.stringContaining("get_profile") });
    expect(seen).toHaveLength(0);
    expect((await call("get_profile", { id: "p1" })).text).not.toContain("contact");
    await call("write_text", { id: "p1", summary: "New" });
    expect(sent(1)).toEqual({ summary: "New", before: { summary: "Old" } });
    await call("write_text", { id: "p1", summary: "Newer" });
    expect(sent(2).before).toEqual({ summary: "New" });
  });

  it("keeps an id inside its place in the address", async () => {
    await connect()("get_profile", { id: "../../users" });
    expect(seen[0].url).toBe(`${api}/..%2F..%2Fusers`);
    expect((await connect()("get_profile", {})).failed).toBe(true);
  });

  it("sends a smaller JPEG of an image, and refuses other files", async () => {
    answers[`POST ${api}/p1/images`] = { status: 201, data: { id: "i1" } };
    const file = path.join(folder, "a.png");
    await sharp({ create: { width: 4000, height: 2000, channels: 3, background: "#789" } }).png().toFile(file);
    const details = { role: "PAINTING", right: "PUBLIC_DOMAIN", title: "River", credit: "Museum" };
    expect((await connect()("add_image", { id: "p1", file, details })).failed).toBe(false);
    const form = await new Response(new Uint8Array(seen[0].body), { headers: { "Content-Type": seen[0].type! } }).formData();
    expect(JSON.parse(String(form.get("details")))).toEqual(details);
    expect(await sharp(Buffer.from(await (form.get("file") as File).arrayBuffer())).metadata()).toMatchObject({ format: "jpeg", width: 2400 });

    const secret = path.join(folder, "secret.jpg");
    await fs.writeFile(secret, "password");
    expect((await connect()("add_image", { id: "p1", file: secret, details })).failed).toBe(true);
    expect((await connect()("add_image", { id: "p1", url: "http://example.org/a.jpg", details })).text).toContain("https");
    expect(seen).toHaveLength(1);
  });

  it("adds a reference photo with its credit and the day it was taken, without the camera data", async () => {
    const place = "/api/admin/painting-references";
    answers[`POST ${place}`] = { status: 201, data: { id: "r1", slug: "lamp" } };
    answers[`PUT ${place}/r1`] = { data: { id: "r1" } };
    const file = path.join(folder, "photo.jpg");
    await sharp({ create: { width: 600, height: 400, channels: 3, background: "#789" } })
      .withExif({ IFD0: { Model: "Secret camera" }, IFD2: { DateTimeOriginal: "2024:04:22 18:52:08" } }).jpeg().toFile(file);
    const details = { title: "Lamp", credit: "Piyumi Buddhini", category: "Architecture" };
    const call = connect();
    expect((await call("add_reference", { file, details })).text).toContain(`${base}/painting-references/lamp`);
    const form = await new Response(new Uint8Array(seen[0].body), { headers: { "Content-Type": seen[0].type! } }).formData();
    expect(JSON.parse(String(form.get("details")))).toEqual({ takenAt: "2024-04-22", ...details });
    expect((await sharp(Buffer.from(await (form.get("file") as File).arrayBuffer())).metadata()).exif).toBeUndefined();
    await call("update_reference", { id: "r1", changes: { city: "Budapest" } });
    expect(sent(1)).toEqual({ city: "Budapest" });
  });

  it("only works with a safe site address, and says how to add a key", async () => {
    expect(checkBase(undefined)).toBe("https://wcwiki.org");
    expect(checkBase("http://localhost:3000/")).toBe("http://localhost:3000");
    expect(() => checkBase("http://example.org")).toThrow("https");
    const file = path.join(folder, "key.txt");
    expect(() => readKey({ WCWIKI_KEY_FILE: file })).toThrow("key.txt");
    await fs.writeFile(file, `\uFEFF${KEY}\r\n`);
    expect(readKey({ WCWIKI_KEY_FILE: file })).toBe(KEY);
  });

  it("refuses a key file that is not one key, without showing it", async () => {
    const file = path.join(folder, "bad.txt");
    for (const content of ["wk_SECRET123\nfor the research tool", "key: wk_SECRET123", Buffer.from("\uFEFFwk_SECRET123", "utf16le")]) {
      await fs.writeFile(file, content);
      let message = "";
      try { readKey({ WCWIKI_KEY_FILE: file }); } catch (error) { message = (error as Error).message; }
      expect(message).toContain("only the key");
      expect(message).not.toContain("SECRET123");
    }
  });

  it("speaks one line of JSON for each answer", async () => {
    const child = spawn(process.execPath, ["tools/artist-mcp/server.mjs"], { env: { ...process.env, WCWIKI_URL: base, WCWIKI_API_KEY: KEY } });
    let output = "";
    child.stdout.on("data", (data) => (output += data));
    child.stdin.write('{"jsonrpc":"2.0","id":1,"method":"ping"}\nnot json\n{"jsonrpc":"2.0","id":2,"method":"tools/list"}\n');
    await expect.poll(() => output.trim().split("\n").length, { timeout: 10_000 }).toBe(3);
    child.kill();
    expect(output.trim().split("\n").map((line) => JSON.parse(line).id)).toEqual(expect.arrayContaining([1, 2, null]));
  }, 15_000);
});
