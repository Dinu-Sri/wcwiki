# Artist profiles and research framework

Status: approved by the owner on 2026-12-24, with up to 8 commentary images and one staff byline
Date: 2026-12-24
Visual design: "wcWIKI artist page design" canvas (Turner, living artist, verified artist, claim form, sharing, PDF)

## Why

wcWIKI artist pages should be the most trustworthy and best-looking biographies of watercolour artists online. Accuracy comes first: a reader can see where every key fact came from, and a living artist is proud enough of the page to claim it and share it.

## Goals

- Every key fact is stored with its sources and passes a written rule before it is published.
- Pages for historical, living and verified artists follow the approved design.
- Artists can claim a page, prove who they are, and then maintain it.
- Any page can be shared with a good preview card and saved as a formatted PDF.
- Search engines and AI assistants can read the facts, not only the prose.

## Not goals

- Publishing facts automatically, without a person approving them.
- Complete catalogues of an artist's work, or selling art.
- Copying biographies from other sites. We collect facts and write our own text.

## Approaches considered for research

| Way | Gain | Cost |
|---|---|---|
| Writers do everything by hand | Simple, careful | Slow, hard to reach hundreds of artists |
| **Tool collects and compares, staff approve (proposed)** | Fast, and a person still decides | Needs the tool and an editor screen |
| Fully automatic | Fastest | Wrong facts about real, living people get published |

## Part 1: Research framework

### Records

- **Source**: title, publisher, author, URL or ISBN, page, published date, date read, archived copy URL, kind, and `originGroup`. Sources that repeat the same original text share one group and count once.
- **Fact**: artist, kind, value, date with its precision (day, month, year, about), status, and who approved it and when. Kinds: name, birth, death, place, nationality, training, membership, award, exhibition, collection, book, press, teaching, technique, link.
- **Evidence**: joins a fact to a source. Holds a short supporting quote, where it was found, and whether it supports or contradicts the fact.

Awards, exhibitions, the timeline, key facts, questions, schemas and the PDF are all produced from facts. Nothing is typed twice.

A panel on the right of the summary, like the box on Wikipedia, gathers the key facts, newest awards, books, website and social links. On phones it comes after the summary. The panel shows approved facts only, so the publishing screen warns staff when facts are ready but not approved.

### How much each kind of source counts

| Level | Sources | Use |
|---|---|---|
| 1 | Museums, national libraries, academies, society records, the body that gave the award | Strong evidence |
| 2 | Books, exhibition catalogues, academic writing | Strong evidence, page number required |
| 3 | Established newspapers and magazines, public galleries | Good evidence |
| 4 | The artist's own website, books and official accounts | Good for training, links, teaching and their own words. Not enough alone for awards |
| 5 | Wikipedia, Wikidata, sales sites, blogs, social posts by others | Leads only. Never counted as evidence |

### Rules for publishing a fact

1. Birth, death, awards, memberships, collections and records need two supporting sources from different origin groups, or one level 1 source that is the original record.
2. A fact supported only by the artist may be shown as "according to the artist", except awards, memberships and collections.
3. If good sources disagree, publish both under "Where the sources disagree". Never average or silently pick.
4. If a rule is not met, the fact stays out. An empty section is hidden, not filled.
5. For living people, never store a home address, private contact details, family or health. Show the birth year only, unless the artist has published the full date.
6. Every collected quote must be found word for word in the saved source text, or it is rejected.

### Steps for one artist

1. **Identify.** Match the artist to Getty ULAN, Wikidata and library identifiers, and confirm at least two details. This stops two people with the same name being mixed.
2. **Collect.** Gather museum records, library records, society and award pages, the artist's site, press and books. Follow each site's robots rules and terms, with slow request rates. Social networks are not scraped. Writers add books by hand with page numbers.
3. **Extract.** The tool proposes facts, each with a quote and source.
4. **Compare.** The tool groups matching facts, marks conflicts and applies the rules above.
5. **Write.** A writer drafts original text from approved facts only. Each sentence with a fact carries its source number.
6. **Review.** Staff check every fact against its evidence, then publish. For now the same person may write and review, but review is always a separate step.
7. **Recheck.** Test links monthly. Review living artists every 6 months and historical artists every 24 months. A changed or missing source flags the fact.

The tool saves drafts only and has no permission to publish. It runs as a separate job so it does not load the web server.

### Quality measures

- 100% of key facts have evidence that meets the rules.
- Every page has a recorded review step. The public byline is "wcWIKI staff writer" for both roles; the history keeps which account acted.
- Before scaling up, staff check a sample of 10 finished artists fact by fact. If more than 1 fact in 100 is wrong, fix the process before adding more.

## Part 2: The page

- **Sections:** as in the approved design. A section with no approved content does not appear.
- **Social links:** Website, Instagram, Facebook, YouTube, X, Pinterest, Behance. An account is added only when the artist's own site links to it, or the artist confirms it.
- **Paintings:** see image rights below.
- **States:** draft, in review, published. A page is also historical, living or verified.

### Image rights

Every image records one of these:

| Right | Where it can appear |
|---|---|
| Public domain or open licence | Everywhere, with credit, including the painting list at `/paintings`, which links to the painting on the artist's page |
| Provided by the artist | Page, preview card and PDF, as the artist allows |
| Licensed or permitted | Only as the permission says |
| **Shown for commentary** | The page, and small with its copyright line in the painting list at `/paintings`, which links to the page. The limits below apply. Also in search, and a credited photo in the artist list and search. The owner added these on 25 December 2026 |

An educational purpose helps a fair use argument but does not settle it, and the law differs by country. In Australia, criticism or review needs real critique, and using a work only as illustration does not qualify. So commentary images follow these limits:

- At most 8 paintings per artist, at most 600 px on the longest side, with no enlargement or download.
- Each has its own written note about that painting. No note, no image.
- Artist, title, year, copyright line and a link to the source are always shown.
- Not used as decoration, page header, preview card, PDF content or image sitemap entry.
- "Ask us to remove one" hides the image at once. Staff review afterwards.
- Staff ask the artist for permission first where a contact exists, and record the answer.
- One portrait of the artist may be shown without permission, small, with its credit and a link to the source. It has the same removal link and stays off cards, PDFs, lists and search data. The owner decided this on 25 December 2026. The photographer still owns the picture, so permission or an open licence is better, and staff must not record a permission that nobody gave.

This lowers risk and is not legal advice. The owner should have a copyright lawyer review it before many living artists are published.

## Part 3: Who can edit

| Page | Create and publish | Change |
|---|---|---|
| Historical | Staff | Staff. Public can suggest |
| Living, not claimed | Staff writers only | Staff writers only. Public can report a mistake |
| Verified by the artist | Staff publish the first version | The artist and staff. Closed to everyone else |

- Claim: sign in, choose a proof (code on website, message from a known account, email from the site's domain, or representative), then staff decide in an admin screen. One approved owner per page.
- Artists edit their statement, paintings, links, workshops and contact directly. New awards, memberships and collections appear after staff check them.
- An artist cannot delete a well-sourced fact, but can dispute it. Staff answer within 7 days.
- Every change is kept in history and can be undone.

## Part 4: Sharing and PDF

- **Share panel:** copy link, WhatsApp, Facebook, Pinterest, X, LinkedIn, email, QR code. Phones also get their own share menu. No third-party scripts, so no tracking.
- **Preview card:** 1200 x 630, built from the artist's saved record. Historical cards use a public domain painting, verified cards use the artist's choice, and unclaimed cards use words only. The address changes when the page changes, so networks refresh it.
- **PDF:** A4, from the same facts, with sources, date of the last update, page address and QR code. Built on the server with a PDF library rather than a browser, to save memory. The file is kept until the page changes. Commentary and permitted images are left out, and so are the paintings of a living artist who has not claimed the page.

## Part 5: Search and AI answers

- Schemas: `ProfilePage` with `Person` (dates, places, training, `award`, `memberOf`, `sameAs` with ULAN and Wikidata), `VisualArtwork` and `ImageObject` with licence and credit, and `BreadcrumbList`. The markup only contains what the page shows.
- A short factual summary comes first, then key facts, questions and sources in plain HTML.
- Correct canonical and language links for each translation, artist sitemap with real change dates, and visible staff byline and review date.
- Target: largest image visible within 2.5 seconds on a phone.

## Build order

Each step is its own pull request and can be used on its own.

1. Fact, source, evidence, image rights and page state records, with the staff editor.
2. New artist page with schemas, moving existing artists over as drafts.
3. Claims: proof, admin screen, artist editing and locking.
4. Share panel, preview cards and PDF.
5. Research tool: identify, collect, extract, compare.
6. First 10 artists, the fact check, then more in batches.

Steps 1 and 2 only add to the database. Existing pages keep working until their new version is approved.

## Owner decisions

Decided on 2026-12-24: Claude does the research through a small MCP server, so the site needs no AI service. Staff check and publish every page.

Decided on 2026-12-24: up to 8 commentary images per artist, and "wcWIKI staff writer" as the byline for writing and review. A second reviewer can be required later.

## References

- [US Copyright Office: fair use](https://www.copyright.gov/fair-use/more-info.html)
- [Arts Law Australia: criticism and copyright](https://www.artslaw.com.au/article/fair-crack-criticism-and-copyright/)
- [Wikipedia: non-free content](https://en.wikipedia.org/wiki/Wikipedia:Non-free_content)
- [Getty vocabularies: data and licence](https://www.getty.edu/research/tools/vocabularies/obtain/index.html)
