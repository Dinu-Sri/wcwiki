// MCP server that lets an assistant prepare artist profiles and add reference photos on wcWIKI. See README.md.
// It speaks JSON-RPC over standard input and output, one message on each line.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const MAX_DOWNLOAD = 80 * 1024 * 1024;
const LONGEST_SIDE = 2400;
const TEXTS = ["summary", "biography", "questions"];

export function checkBase(address) {
  const url = new URL(address || "https://wcwiki.org");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !local) throw new Error("WCWIKI_URL must start with https://");
  return url.origin;
}

export function readKey(env) {
  const file = env.WCWIKI_KEY_FILE || path.join(os.homedir(), ".wcwiki", "key.txt");
  const saved = () => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "") : "");
  const key = (env.WCWIKI_API_KEY || saved()).trim();
  if (!key) throw new Error(`Save your wcWIKI key in ${file}`);
  // Anything else would end up in an error message, together with the key.
  if (!/^wk_\w+$/.test(key)) throw new Error(`${env.WCWIKI_API_KEY ? "WCWIKI_API_KEY" : file} must hold only the key, on one line, saved as UTF-8 text`);
  return key;
}

const text = { type: "string" };
const list = (items) => ({ type: "array", items });
const object = (properties, required = Object.keys(properties)) => ({ type: "object", properties, required });
const free = (description) => ({ type: "object", description });
const id = { type: "string", description: "Profile id" };

const SOURCE = free(
  "level (OFFICIAL museum, library, award body or society record; ARTIST the artist's own site; PRESS; BOOK; LEAD Wikipedia, blogs, shops), title, readAt (date), " +
  "url or isbn, and if known publisher, author, publishedOn, archivedUrl, originGroup (same word for sources that repeat one text)"
);
const EVIDENCE = free(
  "sourceId, stance (SUPPORTS or CONTRADICTS), quote (exact words in the source, 300 characters at most), and if needed locator (page, required for books), " +
  "originalRecord (true only for the record itself, OFFICIAL sources only), otherValue (what a source that contradicts says instead)"
);
const FACT = object({
  kind: { type: "string", description: "NAME NATIONALITY RESIDENCE TECHNIQUE BIRTH DEATH TRAINING MEMBERSHIP AWARD EXHIBITION COLLECTION BOOK PRESS TEACHING EVENT LINK" },
  value: free(
    "NAME NATIONALITY RESIDENCE TECHNIQUE {text}; BIRTH DEATH {date, about?, place?}; TRAINING {institution, place?, startYear?, endYear?}; " +
    "MEMBERSHIP {organisation, role?, year?}; AWARD {title, organisation, year?, place?}; EXHIBITION {title, venue, year, place?, solo?}; COLLECTION {institution, place?}; " +
    "BOOK {title, publisher?, year?, isbn?}; PRESS {title, publication, year?, url?}; TEACHING {title, organisation?, place?, year?, url?}; EVENT {year, text}; " +
    "LINK {platform: website instagram facebook youtube x pinterest behance ulan wikidata, url}. Years are numbers."
  ),
  evidence: list(EVIDENCE),
}, ["kind", "value"]);

const PHOTO = free(
  "title (100 characters), credit (the photographer), category (Landscape, Seascape, Rivers and Lakes, Mountains, Forest and Trees, Skies and Clouds, Sunrise and Sunset, " +
  "Flowers and Florals, Still Life, Architecture, Street Scene, People and Portraits, Animals and Birds, Boats and Harbors, Countryside, Urban Sketching, Textures and Details, Seasonal), " +
  "description (1200), tags (20 at most), country, city (the place, only when known), takenAt (2024-04-22; a new photo's own date is used if left out), creditUrl"
);

function needed(args, name) {
  if (typeof args[name] !== "string" || !args[name]) throw new Error(`Give ${name}`);
  return encodeURIComponent(args[name]);
}
const listOf = (value) => (Array.isArray(value) ? value : []);

/** Prints the parts a writer needs, without what a verified artist keeps. */
const shown = (profile) => Object.fromEntries(Object.entries(profile).filter(([name]) => !name.startsWith("artistPart")));

async function download(address) {
  if (new URL(address).protocol !== "https:") throw new Error("The image address must start with https://");
  const answer = await fetch(address, { headers: { "User-Agent": "artist-research-tool/1.0" }, signal: AbortSignal.timeout(60_000) });
  if (!answer.ok) throw new Error(`The image could not be downloaded (${answer.status})`);
  const parts = [];
  let size = 0;
  for await (const part of answer.body) {
    size += part.length;
    if (size > MAX_DOWNLOAD) throw new Error("The image is too large");
    parts.push(part);
  }
  return Buffer.concat(parts);
}

/** The day a camera wrote into the photo, or null. */
async function dayTaken(data) {
  const { exif } = await sharp(data).metadata().catch(() => ({}));
  const days = [...(exif?.toString("latin1") ?? "").matchAll(/((?:19|20)\d\d):([01]\d):([0-3]\d) \d\d:\d\d:\d\d/g)].map(([, year, month, day]) => `${year}-${month}-${day}`);
  return days.sort()[0] ?? null;
}

/** Only pixels leave this computer: the file is read as an image and written again. */
const asJpeg = (data) =>
  sharp(data, { limitInputPixels: 400_000_000 }).rotate().resize({ width: LONGEST_SIDE, height: LONGEST_SIDE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: 90 }).toBuffer()
    .catch(() => { throw new Error("This file could not be read as an image"); });

export function createServer({ base, key }) {
  /** The text each profile had when it was last read, so a staff change is never written over. */
  const read = new Map();
  const remember = (profile) => read.set(profile.id, Object.fromEntries(TEXTS.map((name) => [name, profile[name]])));

  const call = (method, place, body) => ask(method, `/api/admin/profiles${place}`, body);
  const photos = (method, place, body) => ask(method, `/api/admin/painting-references${place}`, body);

  async function ask(method, address, body) {
    const form = body instanceof FormData;
    const answer = await fetch(`${base}${address}`, {
      method,
      redirect: "error",
      headers: { Authorization: `Bearer ${key}`, ...(body && !form && { "Content-Type": "application/json" }) },
      body: body && !form ? JSON.stringify(body) : body,
      signal: AbortSignal.timeout(60_000),
    }).catch((error) => { throw new Error(`wcWIKI did not answer: ${error.cause?.message ?? error.message}`); });
    const result = await answer.json().catch(() => ({}));
    if (!answer.ok) throw new Error([`${result.error ?? "The change was refused"} (${answer.status})`, ...listOf(result.reasons)].join("\n"));
    return result.data;
  }

  /** Saves items one by one. If one fails, the answer says which were saved. */
  async function each(items, save) {
    const saved = [];
    for (const [index, item] of listOf(items).entries()) {
      try {
        saved.push(await save(item));
      } catch (error) {
        throw new Error(`Item ${index + 1} was not saved completely: ${error.message}\nSaved before it: ${JSON.stringify(saved)}`);
      }
    }
    return { saved };
  }

  async function addFact(profile, { kind, value, evidence }) {
    const fact = await call("POST", `/${profile}/facts`, { kind, value });
    for (const item of listOf(evidence)) {
      await call("POST", `/${profile}/facts/${fact.id}/evidence`, item).catch((error) => {
        throw new Error(`the fact ${fact.id} was saved without all of its evidence: ${error.message}`);
      });
    }
    return { id: fact.id, kind };
  }

  const tools = {
    list_profiles: ["List every artist profile with its state.", object({}), () => call("GET", "")],
    get_profile: ["Read one profile: sources, facts with their verdict, text, images and what still stops publishing.", object({ id }), async (args) => {
      const profile = await call("GET", `/${needed(args, "id")}`);
      remember(profile);
      return shown(profile);
    }],
    start_profile: [
      "Start a profile. Give a name and kind (LIVING or HISTORICAL), or the artistId of an artist already on wcWIKI.",
      object({ name: text, kind: { enum: ["LIVING", "HISTORICAL"] }, artistId: text }, []),
      async ({ name, kind, artistId }) => shown(await call("POST", "", artistId ? { artistId } : { name, kind })),
    ],
    add_sources: ["Add sources you have read. Gives back their ids in the same order.", object({ id, sources: list(SOURCE) }), (args) => {
      const profile = needed(args, "id");
      return each(args.sources, async (source) => ({ id: (await call("POST", `/${profile}/sources`, source)).id, title: source.title }));
    }],
    update_source: ["Change fields of a source.", object({ id, sourceId: text, changes: SOURCE }), (args) =>
      call("PATCH", `/${needed(args, "id")}/sources/${needed(args, "sourceId")}`, args.changes)],
    add_facts: ["Add facts with the evidence for each. Staff approve them.", object({ id, facts: list(FACT) }), (args) => {
      const profile = needed(args, "id");
      return each(args.facts, (fact) => addFact(profile, fact));
    }],
    add_evidence: ["Add evidence to a fact.", object({ id, factId: text, evidence: EVIDENCE }), (args) =>
      call("POST", `/${needed(args, "id")}/facts/${needed(args, "factId")}/evidence`, args.evidence)],
    update_fact: [
      "Change one thing about a fact: value, position (order within its kind), or reject: true when it is wrong.",
      object({ id, factId: text, value: free("As in add_facts"), position: { type: "integer" }, reject: { type: "boolean" } }, ["id", "factId"]),
      (args) => call("PATCH", `/${needed(args, "id")}/facts/${needed(args, "factId")}`,
        args.reject ? { status: "REJECTED" } : args.value ? { value: args.value } : { position: args.position }),
    ],
    write_text: [
      "Write the summary (1000 characters at most), biography sections or questions. Mark sources in the text as [source:SOURCE_ID]. Read the profile first. A field you give replaces the old one.",
      object({ id, summary: text, biography: list(object({ heading: text, text })), questions: list(object({ question: text, answer: text })) }, ["id"]),
      async (args) => {
        const place = `/${needed(args, "id")}`;
        const started = read.get(args.id);
        if (!started) throw new Error("Read the profile with get_profile first");
        const names = TEXTS.filter((name) => args[name] !== undefined);
        const pick = (from) => Object.fromEntries(names.map((name) => [name, from[name]]));
        const saved = await call("PATCH", place, { ...pick(args), before: pick(started) });
        remember(saved);
        return { id: saved.id, saved: names };
      },
    ],
    add_image: [
      "Add an image from an https address or a file on this computer. right is PUBLIC_DOMAIN, OPEN_LICENCE (licence name in rightNote) or COMMENTARY " +
      "(paintings of living artists, 8 at most, needs sourceUrl and a note of 80 or more characters about that painting; or one PORTRAIT, needs sourceUrl and the photographer or source as credit).",
      object({ id, url: text, file: text, details: free("role (PAINTING or PORTRAIT), right, title, credit, and if known year, sourceUrl, rightNote, note") }, ["id", "details"]),
      async (args) => {
        const place = `/${needed(args, "id")}/images`;
        if (!args.url && !args.file) throw new Error("Give url or file");
        const jpeg = await asJpeg(args.url ? await download(args.url) : fs.readFileSync(args.file));
        const form = new FormData();
        form.set("file", new File([jpeg], "image.jpg", { type: "image/jpeg" }));
        form.set("details", JSON.stringify(args.details));
        return call("POST", place, form);
      },
    ],
    update_image: ["Change the details of an image, or send { cover: true } on its own to make it the page header.", object({ id, imageId: text, changes: free("Fields to change") }),
      (args) => call("PATCH", `/${needed(args, "id")}/images/${needed(args, "imageId")}`, args.changes)],
    send_to_review: ["Send a finished draft to staff. Only staff can approve facts and publish.", object({ id }), async (args) => {
      const { state } = await call("PATCH", `/${needed(args, "id")}`, { state: "IN_REVIEW" });
      return { state, check: `${base}/admin/profiles/${needed(args, "id")}` };
    }],
    list_references: ["List every reference photo with its title, credit and place. Look here first, so no photo is added twice.", object({}), () => photos("GET", "")],
    add_reference: [
      "Add one reference photo for painters. VISITORS SEE IT AT ONCE. Only add photos whose photographer agreed to CC BY 4.0. credit names that person, who need not be the owner of the key.",
      object({ file: { type: "string", description: "A file on this computer" }, details: PHOTO }),
      async (args) => {
        const original = fs.readFileSync(args.file);
        const form = new FormData();
        form.set("file", new File([await asJpeg(original)], "photo.jpg", { type: "image/jpeg" }));
        form.set("details", JSON.stringify({ takenAt: await dayTaken(original), ...args.details }));
        const photo = await photos("POST", "", form);
        return { ...photo, page: `${base}/painting-references/${photo.slug}` };
      },
    ],
    update_reference: ["Correct the details of a reference photo. Fields you leave out stay as they are.", object({ id: text, changes: PHOTO }),
      (args) => photos("PUT", `/${needed(args, "id")}`, args.changes)],
  };

  async function run(name, args) {
    if (!Object.hasOwn(tools, name)) return { isError: true, content: [{ type: "text", text: "Unknown tool" }] };
    try {
      return { content: [{ type: "text", text: JSON.stringify(await tools[name][2](args ?? {})) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: error.message }] };
    }
  }

  /** @param {any} message @returns {Promise<any>} */
  async function handle({ id: requestId, method, params }) {
    if (requestId === undefined) return null; // a notification
    const answer = (result) => ({ jsonrpc: "2.0", id: requestId, result });
    switch (method) {
      case "initialize":
        return answer({ protocolVersion: params?.protocolVersion ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "wcwiki-artists", version: "1.0.0" } });
      case "ping": return answer({});
      case "tools/list":
        return answer({ tools: Object.entries(tools).map(([name, [description, inputSchema]]) => ({ name, description, inputSchema })) });
      case "tools/call": return answer(await run(params?.name, params?.arguments));
      default: return { jsonrpc: "2.0", id: requestId, error: { code: -32601, message: "Unknown method" } };
    }
  }
  return { handle };
}

/** The key is read when it is first needed, so adding it does not need a restart. */
function start() {
  const base = checkBase(process.env.WCWIKI_URL);
  let server;
  const connected = () => (server ??= createServer({ base, key: readKey(process.env) }));
  const write = (message) => message && process.stdout.write(`${JSON.stringify(message)}\n`);
  readline.createInterface({ input: process.stdin }).on("line", async (line) => {
    if (!line.trim()) return;
    let message;
    try {
      message = JSON.parse(line);
      if (typeof message?.method !== "string") throw new Error();
    } catch {
      return write({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Not valid JSON" } });
    }
    try {
      write(await (message.method === "tools/call" ? connected() : createServer({ base, key: "" })).handle(message));
    } catch (error) {
      write({ jsonrpc: "2.0", id: message.id ?? null, result: { isError: true, content: [{ type: "text", text: error.message }] } });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) start();
