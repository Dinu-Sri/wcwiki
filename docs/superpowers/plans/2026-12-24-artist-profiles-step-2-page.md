# Artist Profiles Step 2: Public Page and Publishing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff can review, publish and take down an artist profile, and visitors see the approved design with numbered sources, paintings and search schemas.

**Architecture:** Publishing freezes the approved facts, text and images into one JSON copy on the profile. The public page, schemas and sitemap read only that copy, so later staff edits stay private until published again. Publishing also writes a short version to the `Artist` row, so lists, search and the mobile app stay correct without changes.

**Tech Stack:** Next.js 15 App Router, TypeScript, Prisma 5.22, PostgreSQL 16, Sharp, Tailwind 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-artist-profiles-design.md` (Parts 2, 3 and 5). Visual design: the approved "wcWIKI artist page design" canvas.

## Global Constraints

- Staff means `APPROVER` or `SUPER_ADMIN`. The same person may write and publish, but review stays a separate step.
- A section with no approved content does not appear. Public byline: "wcWIKI staff writer".
- Commentary images: page only, at most 600 px, always with note, credit and source link. Never as header, preview card, sitemap entry, schema image or enlarged view.
- Markup contains only what the page shows.
- An artist without a published profile keeps today's page, unchanged.
- Database changes only add tables, enums and nullable or defaulted columns, and must also work through `prisma db push`.
- No new dependencies or third-party scripts. No hardcoded hosts, paths or secrets. The repository is public.
- Text contrast at least 4.5:1 in light and dark mode. No sideways page scrolling at 390 px. Everything works by keyboard.
- Largest image visible within 2.5 seconds on a phone.
- Docs change in the same pull request. Commits use `ENV:`, `DB:`, `REDEPLOY:` and `ROLLBACK:` lines.

## Decisions made in this plan

| Decision | Reason |
|---|---|
| Any staff change to a published profile returns it to draft; the live copy stays up | Nothing reaches the public without a new review |
| No ages in the timeline, although the design shows them | Events store only a year, so an age could be wrong by one |
| Share, Save as PDF and Follow buttons are left out | They arrive in step 4. A button that does nothing is worse than none |
| The claim banner links to today's claim form | The new proof steps arrive in step 3 |
| Published profiles point search engines to one English address in every language | The text is not translated yet |
| Removal requests need no account | The person asking may be an artist who never joined |

## Review Focus

1. Staff edit or delete something after publishing: the live page keeps the reviewed text, but a deleted or hidden image disappears at once (Tasks 3 and 4).
2. A private detail reaches the public copy, such as a quote, an internal permission note or a reviewer's account (Task 2).
3. A new profile's address was taken by another artist while it was a draft: publishing is refused and that artist is untouched (Task 3).
4. An editor's older pending change is approved after the profile is published: it is refused, not written over the published facts (Task 5).
5. Someone repeats removal requests to blank a page: an image staff decided to keep stays visible, and requests are limited (Task 5).

## Files

| File | Responsibility |
|---|---|
| `prisma/schema.prisma`, `prisma/migrations/20261225090000_profile_publishing/migration.sql` | New columns and `ProfileReport` |
| `src/lib/profiles/published.ts` | Builds the public copy, lists what blocks publishing |
| `src/lib/profiles/wording.ts` | Dates, life line, key facts, timeline and marker text |
| `src/lib/profiles/publish.ts` | Publish, take down, `Artist` row |
| `src/lib/profiles/schema.ts` | Structured data |
| `src/components/artist-profile/**` | The public page |
| `src/app/[locale]/artists/[slug]/page.tsx` | Chooses the new or today's page |
| `src/app/api/admin/profiles/[id]/publish/route.ts` | Publish and take down |
| `src/app/api/profile-reports/route.ts`, `src/app/api/admin/profile-reports/**` | Mistakes and removal requests |
| `src/app/[locale]/admin/profiles/**`, `src/components/admin/profiles/**` | Publish panel, preview, reports |
| `tests/profile-page.test.ts`, `tests/db/profile-publishing.test.ts`, `tests/e2e/journeys.spec.ts` | Tests |

---

### Task 1: Records and starting drafts

**Files:** Modify the schema, `src/lib/profiles/images.ts`, `src/lib/profiles/values.ts`, `src/app/api/admin/profiles/route.ts`, the image routes. Create the migration. Test `tests/db/profile-publishing.test.ts`.

**Interfaces, produces:**
- `ArtistProfile`: `published Json?`, `firstPublishedAt DateTime?`, `publishedAt DateTime?`, `artistBefore Json?`, `reports ProfileReport[]`.
- `ProfileImage`: `cover Boolean @default(false)`, `hiddenAt DateTime?`, `keptAt DateTime?`.
- `ProfileReport`: `profileId` (cascade), `imageId String?`, `kind` (`MISTAKE REMOVE_IMAGE`), `message`, `name?`, `email?`, `status` (`OPEN CLOSED`, default `OPEN`), `handledById?` (set null), `handledAt?`, `createdAt`. Index `[status, createdAt]`.
- `smallImageUrl(image: { url: string; width: number; right: ImageRight }): string | null`: `/uploads/profiles/<id>-960.webp` when the image is wider than 960 px and not commentary. `saveProfileImage` writes it, `deleteProfileImage` removes both.
- Image `PATCH` accepts `{ cover: boolean }`. Setting one clears the others. Allowed only for a `PAINTING` with right `PUBLIC_DOMAIN`, `OPEN_LICENCE` or `ARTIST_PROVIDED`, at least 1200 px wide.
- `PLATFORMS` gains `ulan` and `wikidata`. A `LINK` address must belong to its platform (for example `instagram.com`, `getty.edu`, `wikidata.org`); `website` accepts any host.

- [ ] **Step 1: Write failing tests:**
  - `starting from an artist copies known details as proposed facts`: artist with nationality "English", 1775, 1851, website and an Instagram link; expect kinds `NAME NATIONALITY BIRTH DEATH LINK LINK`, all `PROPOSED`, no evidence.
  - `a reference on the artist becomes a lead source`: level `LEAD`; a reference without a valid address is skipped.
  - `only one image is the cover`; `a commentary image cannot be the cover` (400); `an image 1100 px wide cannot be the cover` (400).
  - `a wide image gets a small copy and both files are deleted`; `a commentary image has no small copy`.
  - `an instagram link must be on instagram.com` (400 for `https://example.com/x`, and for `https://instagram.com.example.com/x`).
- [ ] **Step 2: Run** `npm run test:db -- profile-publishing`. Expected: FAIL.
- [ ] **Step 3:** Edit the schema. Create the SQL with `npx prisma migrate diff --from-url "$TEST_DATABASE_URL" --to-schema-datamodel prisma/schema.prisma --script`. It may contain only `CREATE`, `ADD COLUMN` and `ADD CONSTRAINT`. Implement the rest.
- [ ] **Step 4: Run** the tests, then the CI schema comparison. Expected: PASS and "No difference detected".
- [ ] **Step 5: Commit** `feat: add publishing records and image covers`.

### Task 2: The public copy

**Files:** Create `src/lib/profiles/published.ts`, `src/lib/profiles/wording.ts`. Test `tests/profile-page.test.ts`.

**Interfaces, produces:**

```ts
type PublishedFact = {
  id: string; kind: FactKind; value: FactValue;
  result: "CONFIRMED" | "ACCORDING_TO_ARTIST" | "DISPUTED";
  sources: number[]; others: { value: string; sources: number[] }[];
};
type PublishedSource = { title: string; publisher: string | null; author: string | null; url: string | null;
  isbn: string | null; archivedUrl: string | null; publishedOn: string | null; readAt: string };
type PublishedImage = { id: string; role; right; url: string; smallUrl: string | null; width: number; height: number;
  title: string; year: number | null; credit: string; sourceUrl: string | null; licence: string | null;
  note: string | null; cover: boolean };
type PublishedProfile = { version: 1; name: string; kind: ProfileKind; summary: string;
  biography: BiographySection[]; questions: ProfileQuestion[];
  facts: PublishedFact[]; sources: PublishedSource[]; images: PublishedImage[] };

buildPublished(profile: FullProfile): PublishedProfile
publishProblems(profile: FullProfile): string[]
```

`FullProfile` is the profile with sources, images and facts with evidence. Rules:
- Only `APPROVED` facts that still pass `assessFact`. Only sources that are used, numbered from 1 in order of first use: summary, biography, facts, questions, image notes.
- `[source:<id>]` becomes `[<number>]` in the copy.
- `licence` holds `rightNote` only for `OPEN_LICENCE`. Quotes, other right notes, source levels, origin groups and account IDs are never copied.
- Hidden images are left out.

`publishProblems` gives one plain sentence for each: no summary; no biography section; a section or answer without a source; text that cites a `LEAD` source; an approved fact that no longer passes its rule; an open removal request.

`wording.ts`: `formatDate("1775-04-23")` gives "23 April 1775", with "about " in front when approximate; `lifeLine(copy)` gives "English painter, 1775 to 1851" or "Australian painter, born 1957. Lives in Melbourne."; `keyFacts(copy)`; `timeline(copy)`; `splitMarkers(text): (string | number)[]`; `plainText(text)` without markers.

Timeline: historical artists get birth, dated training, memberships, awards, events and death in year order. Living artists get events only, because their awards have their own section.

- [ ] **Step 1: Write failing tests** for every rule and example above, one test for each `publishProblems` sentence, and:
  - `the public copy holds no private detail`: build with a quote "SECRET-QUOTE", an `ARTIST_PROVIDED` note "SECRET-NOTE", an origin group and an approver ID; expect none of them in `JSON.stringify(copy)`.
  - `a disputed birth shows both versions with their own sources`.
  - `a proposed or rejected fact is left out, and so is a source only it used`.
  - `the same source used twice keeps one number`.
- [ ] **Step 2: Run** `npm test -- profile-page`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** both files as pure functions.
- [ ] **Step 4: Run** the tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: build the public copy of an artist profile`.

### Task 3: Publish and take down

**Files:** Create `src/lib/profiles/publish.ts`, `src/app/api/admin/profiles/[id]/publish/route.ts`. Modify `staff.ts`, the profile route and `src/lib/profiles/images.ts`. Test `tests/db/profile-publishing.test.ts`.

**Interfaces:**
- Consumes: `buildPublished`, `publishProblems`, `changeProfile`, `recordChange`, `syncArtist`, `removeArtist`.
- Produces: `POST /api/admin/profiles/[id]/publish` with `{ seen }`; `DELETE` on the same address with `{ reason }`. Profile `GET` also returns `problems: string[]` and `live: boolean`.

Publishing needs state `IN_REVIEW`, a current `seen` and no problems; otherwise 409 with `reasons`. In one transaction it saves the copy and dates, sets `PUBLISHED`, records the copy in `ProfileChange`, and writes the `Artist` row:
- `name`, `nationality`, `birthYear`, `deathYear`, `website`, `socialLinks`, `bio` (summary and biography as plain text) come from the copy. `image` is the portrait, or stays as it was.
- The earlier values go into `artistBefore` on the first publish only.
- A profile with no artist gets a new `Artist` with the profile's slug. If that slug is taken: 409 "Another artist already uses this address", and nothing changes.

`changeProfile` moves a `PUBLISHED` profile to `DRAFT` after any staff change. Taking down clears `published`, returns to `DRAFT` and restores `artistBefore`. An `Artist` created by publishing is deleted, unless paintings or claims use it; then only its name stays. A profile with a live copy cannot be deleted (409).

Search updates run after the transaction. A search failure is logged and does not undo publishing.

- [ ] **Step 1: Write failing tests:**
  - `publishing needs a review first` (DRAFT gives 409); `an editor or member cannot publish` (403); `publishing after someone else's change is refused` (409); `problems are returned as reasons`.
  - `publishing a new name creates its artist`; `publishing refuses an address another artist has taken` and that artist is unchanged.
  - `an edit after publishing leaves the live copy as it was and returns the profile to draft`.
  - `publishing again keeps the first publish date and the first earlier values`.
  - `taking down restores the earlier artist`; `taking down removes an artist created by publishing`; `taking down keeps an artist that has paintings`.
  - `a live profile cannot be deleted`; `a search failure does not undo publishing`.
- [ ] **Step 2: Run** `npm run test:db -- profile-publishing`. Expected: FAIL, route not found.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run test:db -- profile`. Expected: PASS, step 1 tests included.
- [ ] **Step 5: Commit** `feat: publish and take down artist profiles`.

### Task 4: The page

**Files:** Create `src/components/artist-profile/` (`ArtistProfilePage.tsx`, `ProfileHero.tsx`, `SourcedText.tsx`, `KeyFacts.tsx`, `ProfilePaintings.tsx`, `EnlargeImage.tsx`, `CareerSections.tsx`, `ProfileSources.tsx`, `artist-profile.module.css`), `src/lib/profiles/schema.ts`. Modify the artist page, `src/app/sitemap.ts`. Tests: `tests/profile-page.test.ts`, `tests/db/profile-publishing.test.ts`.

**Interfaces:**
- `loadPublished(slug): Promise<{ profile: PublishedProfile; publishedAt: Date; firstPublishedAt: Date; claimable: boolean; paintings: { title; slug; year }[] } | null>`. It drops images whose record is hidden or deleted.
- `<ArtistProfilePage>` takes that value and `preview?: boolean`.
- `profileSchemas(data, baseUrl): object[]`.

**Layout,** from the approved design:
- Site header and footer stay. Libre Caslon Display through `next/font/google`, loaded by this page only. Palette as variables in the module: background `#FAFBFA`, text `#20323A`, quiet text `#50646B`, accent `#2F5D6E`, tint `#E8EFEF`, sand `#F3E9D6`, line `#DCE3E3`, with a dark set under `prefers-color-scheme: dark`.
- Historical: wide cover, overlapping portrait, name, life line, cover credit. Living: claim banner, name beside the portrait, social links. Without a cover or portrait, the text takes the full width. No empty frames.
- Then: summary; "Checked against N sources by a wcWIKI staff writer. Last reviewed DATE."; links to the sections present; Biography with Key facts; Paintings; A life in dates; Awards and exhibitions; Teaching; Press and books; Where the sources disagree; Questions people ask; More on wcWIKI (links to the artist's painting pages); Sources; Report a mistake.
- Facts from the artist alone carry "according to the artist". Source numbers are links labelled "Source N".
- Commentary images have no enlarge control and show note, credit, source link and "Ask us to remove this image". Others open in a native `<dialog>`.
- Cover uses `srcset` with the 960 px copy, `fetchpriority="high"` and set dimensions. Every other image loads lazily.

**Schemas:** `ProfilePage` (`dateCreated`, `dateModified`) with `Person` (`birthDate`, `birthPlace`, `deathDate`, `deathPlace`, `nationality`, `alumniOf`, `award`, `memberOf`, `sameAs`, `image` from the portrait), one `VisualArtwork` per painting, `BreadcrumbList`. `ImageObject` with `creditText` for all but commentary images, which get no `image`. `license` only for public domain and named Creative Commons licences.

**Metadata:** title "J.M.W. Turner (1775–1851), English painter"; description from the plain summary, cut at a word within 160 characters; canonical to the English address; preview card from `/api/og`. The sitemap uses `publishedAt` and no language alternates for these pages.

- [ ] **Step 1: Write failing tests** for `profileSchemas` (`a commentary painting has no image in the schema`, `an unknown licence name gives no licence address`, `text cannot close the script tag`, `a disputed or artist-only award is not in the schema`), the description cut, `loadPublished` (`a hidden or deleted image disappears from the live page`, `a draft is not public`) and the sitemap date.
- [ ] **Step 2: Run** `npm test -- profile-page` and `npm run test:db -- profile-publishing`. Expected: FAIL.
- [ ] **Step 3: Implement** the loader, schemas and page.
- [ ] **Step 4: Run** the tests, `npm run typecheck` and `npm run lint`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add the public artist profile page`.

### Task 5: Reports, removal requests and locked fields

**Files:** Create `src/app/api/profile-reports/route.ts`, `src/app/api/admin/profile-reports/route.ts`, `src/app/api/admin/profile-reports/[id]/route.ts`, `src/components/artist-profile/ReportForm.tsx`. Modify `src/app/api/edits/route.ts`, `src/app/api/admin/edits/route.ts`, `src/app/api/v1/artists/[id]/route.ts`, `src/app/[locale]/edit/artist/[slug]/page.tsx`. Test `tests/db/profile-publishing.test.ts`.

**Interfaces:**
- `POST /api/profile-reports` with `{ slug, kind, message, imageId?, name?, email? }`, open to everyone. Message 10 to 2000 characters. `REMOVE_IMAGE` needs an email and a commentary image on that live profile. Limits: 5 an hour for each visitor with the existing `rateLimit`, and 20 open reports for each profile. Both answer 429.
- `REMOVE_IMAGE` sets `hiddenAt` at once, unless `keptAt` is set. The report is saved in both cases. This does not go through `changeProfile`, so a visitor cannot return a profile to draft or make a reviewer's screen stale.
- `PATCH /api/admin/profile-reports/[id]`, staff only: `{ action: "close" }`, or for an image `"keep"` (clears `hiddenAt`, sets `keptAt`) or `"remove"` (deletes image and file).
- `isManagedArtist(artistId): Promise<boolean>`: true when a published copy exists. The three edit routes, and deleting the artist through the API, then answer 409 "wcWIKI staff keep this page. Use Report a mistake on the page." The old edit screen shows that message with a link back.

- [ ] **Step 1: Write failing tests:** `a removal request hides the image at once`; `an image staff kept stays visible after another request`; `a public domain image cannot be hidden by a visitor` (400); `an image from another profile gives 404`; `the 21st open report is refused`; `a member cannot read reports` (403); `an editor cannot change a published artist`; `approving an older pending edit on a published artist is refused and it stays pending`; `the API cannot change or delete a published artist`; `a removal request leaves the profile state as it was`; `an artist without a published profile can still be edited`.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Do not write report contents, names or emails to logs.
- [ ] **Step 4: Run** `npm run test:db`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add reports, image removal and staff-only pages`.

### Task 6: Staff screens

**Files:** Modify `ProfileEditor.tsx`, `ProfileList.tsx`, `ImagesPanel.tsx`, `types.ts`. Create `PublishPanel.tsx`, `ReportsPanel.tsx`, `src/app/[locale]/admin/profiles/[id]/preview/page.tsx`. Test `tests/e2e/journeys.spec.ts`.

- **Publish panel:** what still blocks publishing, how many proposed facts will stay out, Preview, Publish, Take down (asks for a reason), and "View live page". It says when the live page is older than the draft.
- **Preview:** the same page component, staff only, `noindex`, with "Preview. Visitors cannot see this version."
- **Images:** "Use as page header" on allowed images; a hidden image says why.
- **Reports:** open reports above the profile list, with the actions from Task 5.

- [ ] **Step 1: Write the failing browser test** `staff publish an artist page`: sign in as `approver`, create "Published Painter", add sources, approve a fact, write a sourced summary and section, preview, send to review, publish; signed out, open `/artists/published-painter`, expect the name, the fact with a source link and one `ProfilePage` script; edit the summary and expect the public text unchanged; take down and expect 404.
- [ ] **Step 2: Run** `npm run test:e2e -- -g "publish an artist page"`. Expected: FAIL.
- [ ] **Step 3: Implement** the screens.
- [ ] **Step 4: Run** the browser suite. Then take screenshots at 1280 and 390 px, light and dark, of a full historical page, a living page with commentary images and a page with only a summary and one section. Compare with the canvas. Check: no sideways scrolling, no console errors, contrast, keyboard use of the enlarge dialog.
- [ ] **Step 5: Measure** the production build at 390 px with a 1.6 Mbps connection and 4x slower processor. Expected: largest image within 2.5 seconds.
- [ ] **Step 6: Commit** `feat: add publishing screens for staff`.

### Task 7: Documents and final checks

**Files:** Modify `AGENTS.md`, `.github/copilot-instructions.md`, `docs/API.md`, `docs/TASK_LOG.md`, `docs/ENGINEERING_ROADMAP.md`.

- [ ] **Step 1:** Record the public copy rule, the image limits on the page, managed artists and the new routes. Task log: DB new table and nullable or defaulted columns, Env none, Redeploy image, Rollback previous image (published artists then show today's page with their short text).
- [ ] **Step 2: Run** unit, database and browser suites, `npm run lint`, `npm run typecheck`, `npm run build` and the schema comparison.
- [ ] **Step 3:** One fresh reviewer checks the whole branch. Fix important findings test-first.
- [ ] **Step 4:** Ask the owner before pushing `feat/artist-profile-page` and opening the pull request.

## Later steps, not in this plan

- **Step 3:** proof for claims, artist editing, verified pages, disputes and undo.
- **Step 4:** share panel, new preview cards, PDF.
- Translated profiles, email alerts for new reports, and following an artist.
