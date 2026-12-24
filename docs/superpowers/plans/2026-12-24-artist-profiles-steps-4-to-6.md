# Artist Profiles Steps 4 to 6: Sharing, Research Tool and First Artists

**Goal:** Any artist page can be shared with a good preview card and saved as a formatted PDF. Claude researches artists on the owner's PC and prepares their profiles on the live site, and staff check and publish each one.

**Architecture:** A new API key permission, `profiles`, opens the staff routes that prepare a draft and no others. A small MCP server on the owner's PC turns those routes into tools. The card and the PDF are built on the server from the same published copy as the page, and kept until the page changes.

**Tech Stack:** Next.js 15 App Router, `next/og`, PDFKit, qrcode-generator, Sharp, Vitest, Playwright. The MCP server has no dependencies of its own except Sharp, which the project already has.

**Spec:** `docs/superpowers/specs/2026-12-24-artist-profiles-design.md` (Parts 1, 4 and 5). Visual design: the approved canvas, "Sharing and link previews" and "Saved PDF".

## Decisions

| Decision | Reason |
|---|---|
| Claude does the research, so the site calls no AI service | No running cost and no new secret on the server |
| A `profiles` key prepares only. It cannot approve a fact, publish, take down or delete | A person answers for every claim about a real artist |
| A key cannot say that an artist provided or permitted an image | Only a person can know that |
| History keeps the name of the key next to the account | It must be clear what a tool wrote |
| Staff can approve all facts that meet the rules at once | Ten artists have hundreds of facts, and staff read them together |
| Permitted and commentary images stay out of cards and PDFs | The spec allows them on the page only |
| The PDF and card are built from the database, never from text in the address | Nobody can make a wcWIKI card or PDF with their own words |

## Review Focus

1. A `profiles` key reaches anything beyond preparing a draft, or keeps working after its owner loses staff rights.
2. A commentary, permitted, hidden or removed image appears in a card or PDF.
3. Many requests at once make the small server build the same PDF many times, or fill its disk.
4. Very long names, long words, many facts, missing images or letters outside the font break the card or PDF.
5. The MCP server prints the key, sends it to another site, or uploads a file that is not an image.

## Tasks

- [ ] **1. Limited key.** `writerRoute(req, work, status?)` in `src/lib/profiles/staff.ts`; `ProfileChange.via String?`; `POST /api/admin/profiles/[id]/facts/approve { seen }` for staff; the key screen. Tests: `tests/db/profile-key.test.ts`.
- [ ] **2. MCP.** `tools/artist-mcp/server.mjs`, `.mcp.json`. Tests: `tests/artist-mcp.test.ts`.
- [ ] **3. Preview card.** `GET /api/artists/[slug]/card`, `src/lib/profiles/share.ts`. Tests: `tests/db/artist-sharing.test.ts`.
- [ ] **4. Share panel.** `src/components/artist-profile/SharePanel.tsx`, QR code from the server. Browser test.
- [ ] **5. PDF.** `GET /api/artists/[slug]/pdf`, `src/lib/profiles/pdf.ts`.
- [ ] **6. Documents, all checks, one fresh review.**
- [ ] **7. After the redeploy:** research and fill Turner and Zbukvic, wait for the owner's comments on style, then Girtin, Cotman, Sargent, Homer, Zorn, Castagnet, Schaller and Haines.
