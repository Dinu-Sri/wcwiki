# Artist Profiles Step 3: Claims and Verified Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A living artist can prove who they are, get a verified page, and keep their own part of it up to date, while sourced facts stay under staff review.

**Architecture:** What the artist writes is stored apart from the copy staff publish, and the two are joined when the page loads. The artist's changes appear at once and can never alter a sourced fact, and publishing by staff never overwrites the artist's part. New facts and disputes become requests that staff answer.

**Tech Stack:** Next.js 15 App Router, TypeScript, Prisma 5.22, PostgreSQL 16, Sharp, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-artist-profiles-design.md` (Part 3, with Part 1 rules 1, 2 and 5). Visual design: the approved canvas, "Claim this page" and the verified state of "Living artist page".

## Global Constraints

- Staff means `APPROVER` or `SUPER_ADMIN`. Staff cannot approve their own claim.
- Only living artists can be claimed. One approved owner per page, and one page per account.
- Verified page: the artist and staff may change it. Closed to everyone else.
- An artist cannot change or delete a sourced fact, but can dispute it. Staff answer within 7 days.
- Awards, memberships and collections never appear on the artist's word alone.
- Every change by an artist is kept in history and can be undone.
- The server never opens an address that a claimant typed. Staff open it themselves.
- Artist text is plain text. Links must start with `http://` or `https://`.
- Never show a claimant's email address, proof or message to the public, and never write them to logs.
- Database changes only add tables, enums, enum values and nullable or defaulted columns, and must also work through `prisma db push`.
- No new dependencies, third-party scripts, hardcoded hosts or secrets. The repository is public.
- Contrast at least 4.5:1 in light and dark. No sideways scrolling at 390 px. Everything works by keyboard.
- Docs change in the same pull request. Commits use `ENV:`, `DB:`, `REDEPLOY:` and `ROLLBACK:` lines.

## Decisions made in this plan

| Decision | Reason |
|---|---|
| Staff check the website code by hand | Letting the server open any address a stranger types is a security risk, and a person has to compare the site with the page anyway |
| The code belongs to one account and one page | Someone else cannot use a code they see on the artist's site |
| Message and email proof appear only when wcWIKI has an account or mailbox set in site settings | An option nobody can receive would lose claims |
| An artist can claim today's older page, but approval waits until staff publish the new profile | There is nothing to edit before that, and the claim tells staff which page to write next |
| Claims that compete stay open for staff to compare | A quick false claim must not push out the real artist |
| When a claim used "I represent the artist", the page says "Kept by the artist's representative" | "Verified by the artist" would not be true |
| Once the artist adds a painting, staff commentary images are no longer shown | The artist's own choice replaces them, as in the design |
| "Contact the artist" links to an address the artist chooses to show | wcWIKI cannot send email yet, so a message form would lose messages |
| All new facts go to staff, not only awards, memberships and collections | One route is easier to understand, and other facts need a source too |
| Undo covers the artist's own part. Staff text keeps its history as today | Restoring old staff text means a new review, which is a separate feature |
| Follow stays out | It belongs with community accounts, not this step |

## Review Focus

1. Someone impersonates an artist and staff approve by mistake: ending verification hides everything they added at once and gives the page back (Tasks 2 and 3).
2. The owner's account is suspended or deleted: they can no longer edit, and a deleted owner does not lock the page for ever (Task 2).
3. Two staff approve competing claims at the same moment: exactly one succeeds (Task 2).
4. Staff publish a new version while the artist is editing: neither loses work (Task 3).
5. The artist has the page open in two tabs: the older tab is refused, not silently saved over the newer text (Task 3).

## Files

| File | Responsibility |
|---|---|
| `prisma/schema.prisma`, `prisma/migrations/20261226090000_artist_claims/migration.sql` | New records and columns |
| `src/lib/profiles/claims.ts` | Code, claim rules, approve, decline, end verification |
| `src/lib/profiles/owner.ts` | Who owns a page, `ownerRoute`, saving and undoing the artist's part |
| `src/lib/profiles/artist-part.ts` | Shape and checks of the artist's part, joining it to the published copy |
| `src/lib/profiles/requests.ts` | New facts and disputes |
| `src/app/api/artist-claims/**` | Send, list and answer claims |
| `src/app/api/my-page/**` | The artist's own routes |
| `src/app/api/admin/artist-requests/**` | Staff answers |
| `src/app/[locale]/artists/[slug]/claim/page.tsx`, `src/components/artist-profile/ClaimForm.tsx` | Claim form |
| `src/app/[locale]/my-page/page.tsx`, `src/components/my-page/**` | The artist's editor |
| `src/components/admin/profiles/{ClaimsPanel,RequestsPanel,OwnerPanel}.tsx` | Staff screens |
| `tests/profile-page.test.ts`, `tests/db/artist-claims.test.ts`, `tests/e2e/journeys.spec.ts` | Tests |

---

### Task 1: Records and the claim form

**Files:** Modify the schema, `src/app/api/artist-claims/route.ts`, `src/app/api/entity/route.ts`, the claim page and the site settings screen. Create the migration, `claims.ts`, `ClaimForm.tsx`. Test `tests/db/artist-claims.test.ts`.

**Interfaces, produces:**
- `ArtistClaim` gains `proof ClaimProof?` (`WEBSITE_CODE ACCOUNT_MESSAGE WEBSITE_EMAIL REPRESENTATIVE`), `proofUrl`, `code`, `correction` (text), `reviewedById` (set null), `reviewNote` (text), `reviewedAt`. All nullable. A claim without `proof` is an older one.
- `ArtistProfile` gains `artistPart Json?`, `artistPartAt DateTime?`, `artistPartBy String?` (the account that wrote it), `requests ArtistRequest[]`.
- `ProfileImage` gains `artistUserId String?` (set when an artist added it), `removedAt DateTime?`.
- `ArtistRequest`: `profileId` (cascade), `userId` (cascade), `kind` (`NEW_FACT DISPUTE`), `factId String?`, `factKind FactKind?`, `value Json?`, `message` (text), `proofUrl String?`, `status` (`OPEN ACCEPTED DECLINED`, default `OPEN`), `answer String?` (text), `answeredById` (set null), `answeredAt`, `createdAt`. Index `[status, createdAt]`.
- `SiteSettings` gains `contactEmail String?`. `NotificationType` gains `ARTIST_CLAIM` and `ARTIST_REQUEST`.
- `claimCode(userId: string, artistId: string): string`: `wcwiki-` and 10 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, taken from an HMAC-SHA256 of both IDs with the existing sign-in secret.
- `claimOptions(): Promise<{ proof: ClaimProof; sendTo: { label: string; href: string }[] }[]>`: always `WEBSITE_CODE` and `REPRESENTATIVE`; `ACCOUNT_MESSAGE` when `socialInstagram` or `socialFacebook` is set; `WEBSITE_EMAIL` when `contactEmail` is set.
- `POST /api/artist-claims` with `{ artistId, proof, proofUrl, correction?, message?, confirmed: true }`. `REPRESENTATIVE` needs a `message` of at least 20 characters that says who they are. Correction and message up to 2000. Limit: 5 claims a day per account, 429.
- `/api/entity` no longer returns `connectedUserId`; it returns `verified: boolean`.

Sending again after a decline reuses the same record, clears the old answer and sets `PENDING`. A living artist means: published kind `LIVING`, or no published profile and no `deathYear`.

Form, from the design: "Claim your page", three numbered steps, the proof choices, official website, code (shown for the first three choices), correction, permission checkbox, "Send claim". With message or email proof it says where to send the code. After sending, and on every later visit, the page shows the claim's status, the code and any answer. A signed-out visitor goes to sign-in and comes back to this page.

- [ ] **Step 1: Write failing tests:** `a code is the same for the same person and page, and different for another person or page`; `a claim needs proof, an address and confirmation` (400 each); `an address like javascript:alert(1) is refused` (400); `a representative must say who they are` (400); `a historical artist cannot be claimed` (400, once by death year and once by published kind); `a claimed page cannot be claimed again` (409); `someone who already keeps a page cannot claim another` (409); `a second claim while one is open is refused` (409); `a declined claim can be sent again`; `the sixth claim in a day is refused` (429); `message and email proof are offered only when the settings exist`; `the public artist data does not say which account owns it`.
- [ ] **Step 2: Run** `npm run test:db -- artist-claims`. Expected: FAIL.
- [ ] **Step 3: Implement.** Create the SQL with `npx prisma migrate diff` as in step 2. It may contain only `CREATE`, `ADD COLUMN`, `ADD CONSTRAINT` and `ADD VALUE`.
- [ ] **Step 4: Run** the tests and the schema comparison. Expected: PASS and "No difference detected".
- [ ] **Step 5: Commit** `feat: add proof to artist claims`.

### Task 2: Staff decisions and locking

**Files:** Modify `claims.ts`, `src/app/api/artist-claims/[id]/route.ts`, `managed.ts`, `publish.ts`, `src/app/api/v1/app/me/route.ts`. Test `tests/db/artist-claims.test.ts`.

**Interfaces, produces:**
- `GET /api/artist-claims`, staff only: open claims, oldest first, with artist name, address and known links, the claimant's name, email and account age, proof, code, and `others`: how many open claims the same artist has. `?answered=true` lists the last 100 answered.
- `PATCH /api/artist-claims/[id]` with `{ action: "approve" }`, or `{ action: "decline", note }` (note 10 to 1000 characters, shown to the claimant).
- `DELETE /api/artist-claims/[id]` with `{ reason }`: end verification.
- `disconnectOwner(tx, userId)`: used when an account is deleted.
- `isManagedArtist` is also true when the artist has a connected account.

Approving runs in one transaction that locks the `Artist` row. It needs a published `LIVING` profile (409 "Publish this artist's profile first, then approve the claim"), no owner, an active claimant who owns no other page, and a claim by someone other than the staff member (403). It sets `connectedUserId`, `isArtist` and `artistVerified`, records a `ProfileChange` and creates a notification linking to `/my-page`.

Ending verification clears `connectedUserId` and `artistVerified`, marks the claim `REJECTED` with the reason, records the change and notifies the person. The artist's part stays saved but is not shown. A different new owner starts empty and their first save replaces the earlier text, which stays in the history. If the same person is approved again, their part comes back.

- [ ] **Step 1: Write failing tests:** `an editor or member cannot read or answer claims` (403); `approving connects the account and tells the artist`; `approval waits for a published profile` (409); `staff cannot approve their own claim` (403); `a suspended account cannot be approved` (409); `two approvals at once give one owner` (run with `Promise.all`; one succeeds, one answers 409); `declining needs a reason and shows it to the claimant`; `a claim is answered only once` (409); `ending verification gives the page back and hides the artist's part`; `a new owner does not get the earlier owner's text or paintings`; `deleting an account releases its page`; `a verified artist cannot be edited through the public edit form or the API` (409, also without a published profile).
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run test:db -- artist-claims profile`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: approve, decline and end artist claims`.

### Task 3: The artist's part

**Files:** Create `owner.ts`, `artist-part.ts`, `src/app/api/my-page/route.ts`, `src/app/api/my-page/paintings/route.ts`, `src/app/api/my-page/paintings/[id]/route.ts`, `src/app/api/my-page/undo/route.ts`. Modify `load.ts`, `published.ts`, `publish.ts`, `schema.ts`. Tests: `tests/profile-page.test.ts`, `tests/db/artist-claims.test.ts`.

**Interfaces, produces:**

```ts
type Workshop = { title: string; starts: string; ends: string | null; place: string; url: string | null }; // dates YYYY-MM-DD
type ArtistPart = {
  statement: string;                                  // up to 1200 characters
  links: { platform: string; url: string }[];         // at most one per platform; not ulan or wikidata
  workshops: Workshop[];                              // up to 20
  contact: { kind: "page" | "email"; value: string } | null;
  coverId: string | null;                             // one of the artist's own paintings, at least 1200 px wide
};
parseArtistPart(input: unknown): { ok: true; value: ArtistPart } | { ok: false; error: string }
```

- `ownerRoute(work: (owner: { userId: string; profileId: string }) => Promise<unknown>)`: 401 signed out, 403 when the account is suspended or owns no page, 409 when the profile is not published. The profile comes from the account and never from the request.
- `GET /api/my-page`: the artist's part, paintings, published facts with their IDs, own requests, the last 50 own changes.
- `PATCH /api/my-page` with `{ part, seen }`, where `seen` is the `artistPartAt` they started from. 409 when it is older.
- `POST /api/my-page/paintings`: form data with file, title, year, size or medium (saved in `note`), and `permission: "yes"`. Right `ARTIST_PROVIDED`, credit "© NAME", `rightNote` "Added by the artist on DATE". At most 24 shown at once. `PATCH` changes the details or `position`. `DELETE` sets `removedAt`.
- `POST /api/my-page/undo` with `{ changeId }`: restores what that change replaced, as a new change. Staff use the same function through `POST /api/admin/profiles/[id]/undo`.
- Limit: 60 changes an hour per account, 429.

Files of paintings removed more than 30 days ago are deleted at the artist's next save. Undo then answers 409 "This painting is no longer stored".

Rules for joining, in `artist-part.ts` as a pure function used by `load.ts`:
- Text and paintings are shown only when the account that added them is the connected account. This hides them when verification ends, and keeps them from a different new owner.
- The artist's link for a platform replaces the published one. Links, statement, workshops and contact show "Added by the artist" and no source number.
- With at least one painting by the artist, staff images with right `COMMENTARY` are left out, and the artist's `coverId` replaces the cover.
- Workshops whose last day has passed are left out.
- `buildPublished` and `publishProblems` ignore images with an `artistUserId`, and staff image routes cannot edit them, only remove them.
- Saving also refreshes `Artist.website`, `Artist.socialLinks` and search. Publishing keeps the artist's links there.
- Artist changes do not go through `changeProfile`, so they never return a profile to draft or make a reviewer's screen stale.
- `LivePage` gains `owner: "artist" | "representative" | null` and `artist: { statement, workshops, contact, updatedAt } | null`. The sitemap and `dateModified` use the later of `publishedAt` and `artistPartAt`.

- [ ] **Step 1: Write failing tests:** `the artist's change is public at once and the profile state stays as it was`; `the artist cannot change another page, a fact or the summary` (unknown fields give 400); `someone who lost the page is refused` (403); `a suspended owner is refused` (403); `an older tab is refused` (409); `publishing a new version keeps the artist's part`; `the artist's link replaces the published link`; `a link on the wrong site is refused`; `html in the statement is shown as text`; `the artist's paintings replace commentary images but not public domain images`; `the 25th painting is refused`; `a painting without permission is refused`; `a removed painting disappears at once and undo brings it back`; `undo restores the text and is itself in the history`; `nobody can undo a change on another page` (404); `a workshop leaves the page the day after it ends`; `a saved cover that was removed falls back to the staff cover`; `staff can remove an artist's painting`.
- [ ] **Step 2: Run** `npm test -- profile-page` and `npm run test:db -- artist-claims`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** all profile tests. Expected: PASS.
- [ ] **Step 5: Commit** `feat: let verified artists keep their own part of the page`.

### Task 4: New facts and disputes

**Files:** Create `requests.ts`, `src/app/api/my-page/requests/route.ts`, `src/app/api/admin/artist-requests/route.ts`, `src/app/api/admin/artist-requests/[id]/route.ts`. Test `tests/db/artist-claims.test.ts`.

**Interfaces, produces:**
- `POST /api/my-page/requests` with `{ kind: "NEW_FACT", factKind, value, message?, proofUrl? }` or `{ kind: "DISPUTE", factId, message, proofUrl? }`. `value` is checked with `parseFactValue`. `NAME`, `BIRTH`, `DEATH` and `LINK` cannot be sent as new facts: the first three are disputes, and links are the artist's own. A dispute needs a message of 10 to 2000 characters and a fact on the published page. At most 30 open requests per page, 429.
- `GET /api/admin/artist-requests`: open requests, oldest first, with `dueAt` 7 days after `createdAt` and `late: boolean`.
- `PATCH /api/admin/artist-requests/[id]` with `{ action: "accept" | "decline", answer }`. An answer is required when declining.

Accepting a new fact adds it to the staff draft as `PROPOSED`, with no evidence, so it still needs sources, approval and publishing. Accepting a dispute returns that fact to `PROPOSED` in the draft. Both go through `changeProfile`. The public page changes only when staff publish. The artist gets a notification with the answer.

- [ ] **Step 1: Write failing tests:** `a new award is not public until staff source, approve and publish it`; `accepting adds a proposed fact without evidence`; `a dispute leaves the public fact as it was`; `accepting a dispute returns the fact to proposed`; `a fact from another page cannot be disputed` (404); `a request is late after 7 days`; `declining needs an answer` (400); `a request is answered once` (409); `the 31st open request is refused`; `an editor cannot read requests` (403).
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm run test:db`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add fact requests and disputes from artists`.

### Task 5: The verified page

**Files:** Modify `ArtistProfilePage.tsx`, `ProfileHero.tsx`, `ProfilePaintings.tsx`, `CareerSections.tsx`, the page styles, `schema.ts` and today's older artist page. Test `tests/profile-page.test.ts`.

From the approved verified design:
- Badge "Verified by the artist", or "Kept by the artist's representative". No claim banner.
- "Contact the artist" beside "See the paintings", when set, and a "Work with NAME" block near the end.
- The statement as a quotation above the biography: "NAME, written for wcWIKI".
- Paintings: "Chosen by the artist. All images © NAME.", with the enlarge view.
- Teaching: upcoming workshops with date, title, place and link, above the teaching facts.
- Sources: "Written by wcWIKI staff writers and maintained by the artist. Facts added by the artist are marked. Last updated DATE."
- The owner also sees "Edit your page".
- Workshop and contact links carry `rel="noopener ugc nofollow"`.
- Schemas: links and paintings by the artist, with `copyrightNotice`. Each upcoming workshop is an `EducationEvent` with `startDate`, `endDate`, `location` and `url`. The statement, contact address and workshops never enter the `Person` as confirmed facts.

- [ ] **Step 1: Write failing tests:** `a verified page has the badge and no claim banner`; `a representative is not called the artist`; `parts the artist left empty do not appear`; `the schema lists only workshops the page shows`; `the contact address is not in the schema`.
- [ ] **Step 2: Run** `npm test -- profile-page`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the tests, `npm run typecheck` and `npm run lint`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: show verified artist pages`.

### Task 6: The artist's editor and staff screens

**Files:** Create `src/app/[locale]/my-page/page.tsx`, `src/components/my-page/{MyPageEditor,PaintingsForm,WorkshopsForm,FactsList,ChangesList}.tsx`, `ClaimsPanel.tsx`, `RequestsPanel.tsx`, `OwnerPanel.tsx`. Modify `ProfileList.tsx`, `ProfileEditor.tsx`, the dashboard. Test `tests/e2e/journeys.spec.ts`.

- **My page** (`noindex`): statement, links, contact, workshops, paintings with order and cover, facts with "This is wrong" and "Add an award or other fact", request answers, and history with Undo. It says which parts appear at once and which staff check first. Unsaved text gives a warning before leaving. An email contact warns "Anyone can see this address".
- **Dashboard:** the status of a claim, and "Edit your artist page" for an owner.
- **Staff, above the profile list:** open claims with the proof, the code to look for, links to the artist's known sites, a warning when the claimed address differs from them, and how many others claim this page; then open requests with the due date.
- **Staff, in one profile:** who keeps the page, recent artist changes with Undo, and End verification, which asks for a reason.

- [ ] **Step 1: Write the failing browser test** `an artist claims and keeps their page`: publish a living profile; sign in as `member`, open Claim, send it with a website code; as `approver`, see the same code and approve; as `member`, write a statement and add a painting and a workshop; signed out, see all three and the badge; as `member`, undo the statement; as `approver`, end verification; signed out, see the claim banner again and none of the artist's part.
- [ ] **Step 2: Run** `npm run test:e2e -- -g "claims and keeps"`. Expected: FAIL.
- [ ] **Step 3: Implement** the screens.
- [ ] **Step 4: Run** the browser suite. Take screenshots at 1280 and 390 px, light and dark, of the claim form, the verified page, My page and the staff panels. Compare the first two with the canvas. Check sideways scrolling, console errors, contrast and keyboard use.
- [ ] **Step 5: Commit** `feat: add the artist editor and claim screens`.

### Task 7: Documents and final checks

**Files:** Modify `AGENTS.md`, `.github/copilot-instructions.md`, `docs/API.md`, `docs/TASK_LOG.md`, `docs/ENGINEERING_ROADMAP.md`, and the privacy page (claim proof, how long it is kept, and what an artist chooses to publish).

- [ ] **Step 1:** Record who can change what, the artist's part, claim proof, and how staff should check each kind of proof. Rollback: previous image. The artist's parts are then not shown, and notifications of the two new types must be deleted first, because the earlier version cannot read them. Give the SQL for that.
- [ ] **Step 2: Run** unit, database and browser suites, `npm run lint`, `npm run typecheck`, `npm run build` and the schema comparison.
- [ ] **Step 3:** One fresh reviewer checks the whole branch. Fix important findings test-first.
- [ ] **Step 4:** Ask the owner before pushing `feat/artist-claims` and opening the pull request.

## Needed from the owner

1. **A working mailbox.** On 2026-12-24 `wcwiki.org` had no MX record, so `contact@wcwiki.org` could not receive mail. The site already gives that address for privacy, child safety and account deletion. Cloudflare Email Routing can forward it. Email proof stays hidden until this works.
2. **wcWIKI's Instagram or Facebook address,** if there is one, for message proof.

The build does not wait for either.

## Later steps, not in this plan

- **Step 4:** share panel, preview cards and PDF, including the artist's choice of what may appear there.
- Email alerts, messages through wcWIKI, following an artist, more than one page per account, claims by estates of historical artists, and restoring older staff text.
