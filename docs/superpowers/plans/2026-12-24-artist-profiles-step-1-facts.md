# Artist Profiles Step 1: Facts, Sources and Staff Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff can build an artist profile from sourced facts and rights-checked images, and a fact that breaks the sourcing rules cannot be approved.

**Architecture:** A new `ArtistProfile` holds the draft beside today's `Artist` row, so public pages, search, the sitemap and the mobile app do not change. Pure functions in `src/lib/profiles/` hold the rules. Thin staff-only API routes call them, and an admin screen uses the routes. Publishing arrives with the new page in step 2.

**Tech Stack:** Next.js 15 App Router, TypeScript, Prisma 5.22, PostgreSQL 16, Sharp, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-artist-profiles-design.md`

## Global Constraints

- Staff means `APPROVER` or `SUPER_ADMIN`. `EDITOR` accounts come from public applications, so they are not staff writers.
- One person may write and review. Review stays a separate action, and history records the account.
- At most 8 commentary images per artist, at most 600 px on the longest side.
- No profile data appears on a public page, in search, in the sitemap or in the mobile API in this step.
- Database changes only add tables and enums. Production may fall back to `prisma db push`, so every rule must work without raw SQL that is missing from `schema.prisma`.
- No new dependencies. No hardcoded hosts, paths or secrets. The repository is public.
- Docs change in the same pull request: `AGENTS.md`, `.github/copilot-instructions.md`, `docs/API.md`, a `docs/TASK_LOG.md` row.
- Commits follow `<type>: <description>` with `ENV:`, `DB:`, `REDEPLOY:` and `ROLLBACK:` lines.

## Review Focus

1. The same text copied to two sites is entered as two sources: with one origin group it counts once (Task 2).
2. An approved fact loses a source or changes value: it returns to proposed (Task 4).
3. Two staff add the eighth and ninth commentary image at the same moment: only one is saved (Task 5).
4. A living artist's full birth date comes from a third party: it is refused, the year alone is accepted (Task 2).
5. An ID from another profile is used in a URL or body: the answer is 404 and nothing changes (Tasks 4 and 5).

## Files

| File | Responsibility |
|---|---|
| `prisma/schema.prisma`, `prisma/migrations/20261224090000_artist_profiles/migration.sql` | New records |
| `src/lib/profiles/values.ts` | Shape of each fact kind |
| `src/lib/profiles/rules.ts` | Sourcing rules |
| `src/lib/profiles/text.ts` | Source markers in written text |
| `src/lib/profiles/staff.ts` | Staff check, profile lookup, history entry |
| `src/lib/profiles/images.ts` | Image rights rules and saving |
| `src/app/api/admin/profiles/**` | Staff API |
| `src/app/[locale]/admin/profiles/**`, `src/components/admin/profiles/**` | Staff screens |
| `tests/profiles.test.ts`, `tests/db/profiles.test.ts`, `tests/e2e/journeys.spec.ts` | Tests |

---

### Task 1: Records

**Files:** Modify `prisma/schema.prisma`. Create the migration. Test `tests/db/profiles.test.ts`.

**Interfaces, produces:**

Enums:
- `ProfileKind`: `HISTORICAL LIVING`
- `ProfileState`: `DRAFT IN_REVIEW PUBLISHED`
- `SourceLevel`: `OFFICIAL BOOK PRESS ARTIST LEAD`
- `FactKind`: `NAME BIRTH DEATH NATIONALITY RESIDENCE TRAINING MEMBERSHIP AWARD EXHIBITION COLLECTION BOOK PRESS TEACHING TECHNIQUE EVENT LINK`
- `FactStatus`: `PROPOSED APPROVED REJECTED`
- `EvidenceStance`: `SUPPORTS CONTRADICTS`
- `ImageRight`: `PUBLIC_DOMAIN OPEN_LICENCE ARTIST_PROVIDED PERMITTED COMMENTARY`
- `ProfileImageRole`: `PORTRAIT PAINTING`

Models (all have `id` cuid; children cascade when the profile is deleted):
- `ArtistProfile`: `artistId String? @unique` (set null when the artist is deleted), `name`, `slug @unique`, `kind`, `state @default(DRAFT)`, `summary String?`, `biography Json @default("[]")`, `questions Json @default("[]")`, `createdAt`, `updatedAt`.
- `ProfileSource`: `profileId`, `level`, `title`, `publisher?`, `author?`, `url?`, `isbn?`, `archivedUrl?`, `publishedOn?` (text), `readAt DateTime`, `originGroup?`, `createdAt`.
- `ProfileFact`: `profileId`, `kind`, `value Json`, `status @default(PROPOSED)`, `position Int @default(0)`, `approvedById?`, `approvedAt?`, `createdAt`, `updatedAt`. Index `[profileId, kind]`.
- `FactEvidence`: `factId`, `sourceId`, `stance @default(SUPPORTS)`, `quote`, `locator?`, `originalRecord Boolean @default(false)`, `otherValue?`. Unique `[factId, sourceId]`.
- `ProfileImage`: `profileId`, `role`, `right`, `url`, `width`, `height`, `title`, `year?`, `credit`, `sourceUrl?`, `rightNote?`, `note?`, `position`, `createdAt`.
- `ProfileChange`: `profileId`, `userId?` (set null), `action`, `target`, `before Json?`, `after Json?`, `createdAt`.

- [ ] **Step 1: Write the failing test** `deleting a profile removes its facts, sources and images but keeps the artist`: create an artist, a linked profile, one source, fact, evidence and image; delete the profile; expect counts 0 for all four and `db.artist.count()` to be 1.
- [ ] **Step 2: Run** `npm run test:db -- profiles`. Expected: FAIL, `artistProfile` does not exist.
- [ ] **Step 3:** Edit the schema, create the SQL with `npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --script --shadow-database-url "$TEST_SHADOW_URL"`, then `npx prisma generate`. Read the SQL: it may contain only `CREATE` and `ADD CONSTRAINT`.
- [ ] **Step 4: Run** the test, then the CI command `npx prisma migrate diff --from-url "$TEST_DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --exit-code`. Expected: PASS and exit code 0.
- [ ] **Step 5: Commit** `feat: add artist profile, fact and source records`.

### Task 2: Fact values and sourcing rules

**Files:** Create `src/lib/profiles/values.ts`, `src/lib/profiles/rules.ts`. Test `tests/profiles.test.ts`.

**Interfaces, produces:**

```ts
// values.ts
export type FactValue = Record<string, string | number | boolean>;
export type ParsedValue = { ok: true; value: FactValue } | { ok: false; error: string };
export function parseFactValue(kind: FactKind, input: unknown): ParsedValue;

// rules.ts
export type EvidenceInput = {
  stance: EvidenceStance; originalRecord: boolean; locator: string | null; otherValue: string | null;
  source: { id: string; level: SourceLevel; originGroup: string | null };
};
export type Verdict = {
  result: "CONFIRMED" | "ACCORDING_TO_ARTIST" | "DISPUTED" | "BLOCKED";
  reasons: string[]; // shown to staff, empty unless BLOCKED
};
export function assessFact(
  fact: { kind: FactKind; value: FactValue }, profileKind: ProfileKind, evidence: EvidenceInput[]
): Verdict;
```

Fields for each kind (`?` is optional; unknown fields are refused; text is trimmed, 1 to 300 characters, `TECHNIQUE` and `EVENT` text up to 1000):

| Kind | Fields |
|---|---|
| NAME, NATIONALITY, RESIDENCE, TECHNIQUE | `text` |
| BIRTH, DEATH | `date`, `about?`, `place?` |
| TRAINING | `institution`, `place?`, `startYear?`, `endYear?` |
| MEMBERSHIP | `organisation`, `role?`, `year?` |
| AWARD | `title`, `organisation`, `year?`, `place?` |
| EXHIBITION | `title`, `venue`, `year`, `place?`, `solo?` |
| COLLECTION | `institution`, `place?` |
| BOOK | `title`, `publisher?`, `year?`, `isbn?` |
| PRESS | `title`, `publication`, `year?`, `url?` |
| TEACHING | `title`, `organisation?`, `place?`, `year?`, `url?` |
| EVENT | `year`, `text` |
| LINK | `platform` (website, instagram, facebook, youtube, x, pinterest, behance), `url` |

`date` is `YYYY`, `YYYY-MM` or `YYYY-MM-DD` and must be a real date that is not in the future. Years are whole numbers from 1000 to next year. URLs pass `isHttpUrl` from `src/lib/editable-fields.ts`.

Rules, in order:
1. `LEAD` evidence never counts. `BOOK` evidence without a `locator` never counts.
2. Sources with the same `originGroup` are one group. All `ARTIST` sources are one group.
3. Birth, death, award, membership and collection are confirmed by an `OFFICIAL` source marked `originalRecord`, or by two groups. At least one group must not be the artist.
4. Every other kind is confirmed by one source that is not the artist. `LINK` and `TEACHING` are also confirmed by the artist alone.
5. Support from the artist alone gives `ACCORDING_TO_ARTIST`, except award, membership and collection, which are `BLOCKED`.
6. A fact that passes and has counting `CONTRADICTS` evidence is `DISPUTED`. That evidence must have `otherValue`, or the fact is `BLOCKED`.
7. For a `LIVING` profile, `BIRTH` with a month or day is `BLOCKED` unless an `ARTIST` source supports it. A `DEATH` fact is `BLOCKED` until the profile is changed to `HISTORICAL`.

- [ ] **Step 1: Write the failing tests** for `parseFactValue`: accepts one good value per kind; refuses `{ date: "1775-02-30" }`, `{ date: "2999" }`, `{ title: "x", organisation: "y", extra: 1 }` for AWARD, `{ platform: "website", url: "javascript:alert(1)" }`, an empty title, `null` and an array.
- [ ] **Step 2: Write the failing tests** for `assessFact`:

```ts
const from = (level: SourceLevel, id: string, more: Partial<EvidenceInput> = {}, originGroup: string | null = null): EvidenceInput => ({
  stance: "SUPPORTS", originalRecord: false, locator: null, otherValue: null, source: { id, level, originGroup }, ...more,
});
const award = { kind: "AWARD" as const, value: { title: "Gold medal", organisation: "Society" } };
const result = (fact: Parameters<typeof assessFact>[0], evidence: EvidenceInput[], kind: ProfileKind = "LIVING") =>
  assessFact(fact, kind, evidence).result;

it.each([
  ["one newspaper", [from("PRESS", "a")], "BLOCKED"],
  ["two newspapers", [from("PRESS", "a"), from("PRESS", "b")], "CONFIRMED"],
  ["the same text on two sites", [from("PRESS", "a", {}, "wire"), from("PRESS", "b", {}, "wire")], "BLOCKED"],
  ["the award body's own record", [from("OFFICIAL", "a", { originalRecord: true })], "CONFIRMED"],
  ["the artist's site and book", [from("ARTIST", "a"), from("ARTIST", "b")], "BLOCKED"],
  ["the artist and a newspaper", [from("ARTIST", "a"), from("PRESS", "b")], "CONFIRMED"],
  ["a newspaper and Wikipedia", [from("PRESS", "a"), from("LEAD", "b")], "BLOCKED"],
  ["a newspaper and a book with no page", [from("PRESS", "a"), from("BOOK", "b")], "BLOCKED"],
  ["a newspaper and a book page", [from("PRESS", "a"), from("BOOK", "b", { locator: "p. 12" })], "CONFIRMED"],
] as const)("an award from %s", (_, evidence, expected) => {
  expect(result(award, [...evidence])).toBe(expected);
});

it("shows training from the artist as their own account", () => {
  expect(result({ kind: "TRAINING", value: { institution: "College" } }, [from("ARTIST", "a")])).toBe("ACCORDING_TO_ARTIST");
});
it("keeps a living artist's full birth date private unless they published it", () => {
  const two = [from("PRESS", "a"), from("PRESS", "b")];
  expect(result({ kind: "BIRTH", value: { date: "1952-04-03" } }, two)).toBe("BLOCKED");
  expect(result({ kind: "BIRTH", value: { date: "1952" } }, two)).toBe("CONFIRMED");
  expect(result({ kind: "BIRTH", value: { date: "1952-04-03" } }, [...two, from("ARTIST", "c")])).toBe("CONFIRMED");
});
it("marks a disagreement and needs the other version", () => {
  const two = [from("PRESS", "a"), from("PRESS", "b")];
  expect(result(award, [...two, from("BOOK", "c", { stance: "CONTRADICTS", locator: "p. 3", otherValue: "Silver medal" })])).toBe("DISPUTED");
  expect(result(award, [...two, from("PRESS", "c", { stance: "CONTRADICTS" })])).toBe("BLOCKED");
});
it("always explains a refusal", () => {
  expect(assessFact(award, "LIVING", []).reasons).not.toEqual([]);
});
```

- [ ] **Step 3: Run** `npm test -- profiles`. Expected: FAIL, modules not found.
- [ ] **Step 4: Implement** both files as pure functions with no database import.
- [ ] **Step 5: Run** `npm test -- profiles`. Expected: PASS.
- [ ] **Step 6: Commit** `feat: add artist fact sourcing rules`.

### Task 3: Profiles API and written text

**Files:** Create `src/lib/profiles/text.ts`, `src/lib/profiles/staff.ts`, `src/app/api/admin/profiles/route.ts`, `src/app/api/admin/profiles/[id]/route.ts`. Modify `src/lib/slug.ts`. Test both profile test files.

**Interfaces, produces:**

```ts
// text.ts: written text refers to a source as [source:<sourceId>]
export function sourceIdsIn(text: string): string[]; // unique, in order
export type BiographySection = { heading: string; text: string };
export type ProfileQuestion = { question: string; answer: string };
export function parseBiography(input: unknown): BiographySection[] | null; // at most 12 sections
export function parseQuestions(input: unknown): ProfileQuestion[] | null;  // at most 12 questions

// staff.ts
export function requireStaff(): Promise<{ id: string } | NextResponse>; // 401 signed out, 403 not staff
export function recordChange(tx: Prisma.TransactionClient, entry: {
  profileId: string; userId: string; action: string; target: string; before?: unknown; after?: unknown;
}): Promise<void>;
```

- `GET /api/admin/profiles` returns `{ data: { id, name, slug, kind, state, updatedAt, blocked, facts }[] }`, where `blocked` counts facts whose verdict is `BLOCKED`.
- `POST` takes `{ artistId }` or `{ name, kind }`. From an artist it copies `name` and `slug` and sets the kind from `deathYear`. Existing prose is not copied because it has no fact sources. A second profile for one artist gives 409.
- `GET /[id]` returns the profile, its sources, images, and facts with evidence and `verdict`.
- `PATCH /[id]` takes any of `name, kind, summary, biography, questions, state`. Text is plain, not HTML. A marker for a source outside this profile gives 400. `state` accepts `DRAFT` and `IN_REVIEW` only; `PUBLISHED` gives 400 until step 2.
- `generateSlug` gains the model `"artistProfile"`, which checks both `artist` and `artistProfile`.

- [ ] **Step 1: Write the failing tests.** Unit: `sourceIdsIn("A [source:x]. B [source:y][source:x]")` is `["x","y"]`; both parsers refuse HTML-only junk such as `{}` and a section without a heading. Database: signed out gives 401 and `USER`, `EDITOR` and `COMMUNITY_ADMIN` give 403 on every method; creating from an artist with `deathYear` gives `HISTORICAL` and the same slug; the second attempt gives 409; a new name equal to an existing artist's slug gets `-1`; a foreign source marker gives 400; `state: "PUBLISHED"` gives 400; each successful write adds one `ProfileChange`.
- [ ] **Step 2: Run** both suites. Expected: FAIL.
- [ ] **Step 3: Implement.** Write the data and its `ProfileChange` in one `db.$transaction`.
- [ ] **Step 4: Run** both suites. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add staff API for artist profiles`.

### Task 4: Sources, facts and approval

**Files:** Create under `src/app/api/admin/profiles/[id]/`: `sources/route.ts`, `sources/[sourceId]/route.ts`, `facts/route.ts`, `facts/[factId]/route.ts`, `facts/[factId]/evidence/route.ts`, `facts/[factId]/evidence/[evidenceId]/route.ts`. Test `tests/db/profiles.test.ts`.

**Interfaces, consumes:** `parseFactValue`, `assessFact`, `requireStaff`, `recordChange`. **Produces:**

- `POST sources` needs `level`, `title`, `readAt` and one of `url` or `isbn`. `PATCH` and `DELETE sources/[sourceId]`. A source named in the biography or questions cannot be deleted (409).
- `POST facts` takes `{ kind, value }`. `PATCH facts/[factId]` takes `{ value }`, `{ position }` or `{ status }`. `DELETE` removes it.
- `POST evidence` takes `{ sourceId, stance, quote, locator?, originalRecord?, otherValue? }` with a quote of 1 to 300 characters. `originalRecord` is accepted only for `OFFICIAL`. `DELETE evidence/[evidenceId]`.
- Approving runs `assessFact` inside the transaction. `BLOCKED` gives 409 with `{ error, reasons }`.
- Any change to a value, its evidence, or a source it uses sets an approved fact back to `PROPOSED` and clears the approver. Changing the profile kind does the same for `BIRTH` and `DEATH`.
- Every lookup filters by `profileId`. A child of another profile gives 404.

- [ ] **Step 1: Write the failing tests:** `an award with one newspaper cannot be approved` (409, reasons not empty, still `PROPOSED`); `a second independent source allows approval` (200, approver and time saved); `deleting that source returns the fact to proposed`; `changing the source's origin group returns the fact to proposed`; `changing the value returns the fact to proposed`; `another profile's fact, source and evidence give 404 and stay unchanged`; `a source used in the biography cannot be deleted`.
- [ ] **Step 2: Run** `npm run test:db -- profiles`. Expected: FAIL.
- [ ] **Step 3: Implement** the routes. Approval and evidence changes both lock the fact row first with `SELECT id FROM "ProfileFact" WHERE id = $1 FOR UPDATE`, so an approval cannot pass on evidence that is being removed.
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add sourced facts and approval`.

### Task 5: Images and their rights

**Files:** Create `src/lib/profiles/images.ts`, `src/app/api/admin/profiles/[id]/images/route.ts`, `src/app/api/admin/profiles/[id]/images/[imageId]/route.ts`. Test both profile test files.

**Interfaces, produces:**

```ts
export const MAX_COMMENTARY_IMAGES = 8;
export const COMMENTARY_MAX_SIDE = 600;
export const MIN_COMMENTARY_NOTE = 80; // characters
export type ImageDetails = {
  role: ProfileImageRole; right: ImageRight; title: string; year: number | null; credit: string;
  sourceUrl: string | null; rightNote: string | null; note: string | null;
};
export function parseImageDetails(input: Record<string, unknown>): { ok: true; value: ImageDetails } | { ok: false; error: string };
export function saveProfileImage(buffer: Buffer, right: ImageRight): Promise<{ url: string; width: number; height: number }>;
```

- Commentary needs `role: PAINTING`, a title, a credit, a source URL and a note of at least 80 characters. `COMMENTARY` portraits are refused.
- `PERMITTED`, `ARTIST_PROVIDED` and `OPEN_LICENCE` need a `rightNote`: who agreed and when, or the licence name.
- Commentary files fit inside 600 x 600, others inside 1920 x 1920, as WebP. The name is random and the original is not kept.
- `POST images` is multipart, 10 MB at most, with the file types in `src/app/api/upload/route.ts`. `PATCH` changes details but not `right` (400: remove the image and add it again). `DELETE` removes the row, then the file.

- [ ] **Step 1: Write the failing tests.** Unit: each refusal above; a 2000 x 1000 image saved as commentary is 600 x 300, and as public domain is 1920 x 960. Use a temporary `UPLOAD_DIR` and generate images with Sharp. Database: eight commentary images are accepted and the ninth gives 409; with seven saved, two requests through `Promise.all` give one 201 and one 409; a public domain image is still accepted after eight; another profile's image gives 404.
- [ ] **Step 2: Run** both suites. Expected: FAIL.
- [ ] **Step 3: Implement.** Count and insert inside one transaction after locking the profile row with `FOR UPDATE`. If the insert is refused, delete the saved file.
- [ ] **Step 4: Run** both suites. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add rights-checked profile images`.

### Task 6: Staff screens

**Files:** Create `src/app/[locale]/admin/profiles/page.tsx`, `src/app/[locale]/admin/profiles/[id]/page.tsx`, and in `src/components/admin/profiles/`: `ProfileList.tsx`, `ProfileEditor.tsx`, `SourcesPanel.tsx`, `FactsPanel.tsx`, `ImagesPanel.tsx`, `WritingPanel.tsx`. Modify `src/app/[locale]/admin/layout.tsx` (link "Artist profiles" for `cmsStaff`, after Content). Test `tests/e2e/journeys.spec.ts`.

**Interfaces, consumes:** the routes from Tasks 3 to 5.

- **List:** name, type, state, number of facts that need sources. "New profile" starts from an existing artist or a new name.
- **Editor tabs:** Sources, Facts, Paintings and portrait, Writing.
- **Facts** are grouped by kind, with a form built from the field table in Task 2. Each fact shows its verdict in words: "Confirmed", "According to the artist", "Sources disagree", "Needs more sources", and the reasons.
- **Paintings** shows "3 of 8 commentary images used" and a live count for the note.
- **Writing** has plain text areas and an "Add source" menu that inserts `[source:<id>]`.
- Every action shows the server's error text on failure and keeps what the person typed. Every input has a label, and all actions work by keyboard.

- [ ] **Step 1: Write the failing browser test** `staff build a sourced fact`: sign in as `approver`, create a profile for a new name "Test Painter", add one PRESS source and an award with evidence, press Approve and see "Needs more sources"; add a second PRESS source and evidence, press Approve and see "Approved"; then expect `/artists/test-painter` to answer 404.
- [ ] **Step 2: Run** `npm run test:e2e -- -g "sourced fact"`. Expected: FAIL, no "Artist profiles" link.
- [ ] **Step 3: Implement** the screens with the existing admin classes (`bg-card`, `border-border`, `text-muted`, `bg-primary`).
- [ ] **Step 4: Run** the browser test, then `npm run lint` and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add artist profile editor for staff`.

### Task 7: Documents and pull request

**Files:** Modify `AGENTS.md`, `.github/copilot-instructions.md`, `docs/API.md`, `docs/TASK_LOG.md`, `docs/ENGINEERING_ROADMAP.md`.

- [ ] **Step 1:** Record the staff definition, the sourcing rules file, the image limits and the new routes. The task log row says DB: new tables only, Env: none, Redeploy: Image, Rollback: previous image (the unused tables can stay).
- [ ] **Step 2: Run** `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`. Database and browser suites run in GitHub Actions if this PC lacks memory.
- [ ] **Step 3:** Ask the owner before pushing the branch `feat/artist-profile-facts` and opening the pull request. Merge only after the checks "Lint, types and tests" and "Compose files and secrets" pass and the owner agrees.

## Later steps, not in this plan

- **Step 2:** the public page, publishing, schemas, and creating the `Artist` row for a new name. It must recheck the slug, because an artist can be added elsewhere while a profile is a draft.
- **Step 3:** claims, artist editing, page locking and undo from `ProfileChange`.
- **Step 5:** saved source text and the word-for-word quote check for facts found by the research tool.
