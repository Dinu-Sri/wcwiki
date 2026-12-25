# wcWIKI Engineering and Growth Roadmap

Status: APPROVED by the owner on 2026-12-22. Written the same day against commit `40929a1`.

This covers security, maintenance, deployment, testing, the development cycle, SEO and sign-ups. Product features stay in `WCWIKI_FUTURE_PROOF_EXPANSION_ROADMAP.md`; this work is what its "Phase 0, Stability and Data Safety" needs before new features are added.

This repository is public. Exploitable detail is kept in a private file outside the repo and must not be pasted into commits, issues or pull requests until the fix is live.

## Goals

1. No known way for a stranger to read private data or take over an account.
2. Every change is checked automatically, can be tried before release, and can be undone in minutes.
3. Data survives the loss of the server.
4. Search engines can index every useful page correctly, and visitors have a clear reason and path to sign up.

Not goals: rewriting the app, changing public URLs, moving off the current server, or adding microservices.

## Approach

| Option | Trade-off |
|---|---|
| Security only, then stop | Fast, but the next change can break things unnoticed |
| Rebuild the platform first | Cleanest result, but known holes stay open for longest |
| **Contain, protect, then grow (recommended)** | Close urgent holes, add a small safety net, then harden, automate and grow in small releases |

## Where things stand

| Check | Result |
|---|---|
| Type check | Passes |
| Production build | Passes (Next.js 15.5.14) |
| Lint | Cannot start: ESLint 8.57.1 is installed, but `eslint.config.mjs` uses the ESLint 9 format |
| Automated tests | None |
| Website dependency audit | Known critical advisories, including Next.js and Auth.js |
| Mobile dependency audit | 24 advisories: 2 critical, 14 high, 8 moderate |
| Branch protection, secret scanning, Dependabot | All off |
| Node.js | 20, past end of life since April 2026 |
| Pages in the live sitemap | 29 |

Size: **S** is one small change, **M** is a focused pull request, **L** is several pull requests.

## Phase 0: Contain (do first)

| # | Work | Who | Size |
|---|---|---|---|
| 0.1 | Owner actions in the private file, section A | Owner | S |
| 0.2 | Force HTTPS and add HSTS at Cloudflare. `http://` currently serves pages without redirecting | Owner | S |
| 0.3 | Turn on GitHub secret scanning, push protection and Dependabot | Owner | S |
| 0.4 | Update Next.js, Auth.js, next-intl, Tiptap and Sharp to patched releases in their current major versions | Code | M |
| 0.5 | Urgent code fixes in the private file, section B | Code | M |

Done when: the private checklist A and B is closed and re-tested on the live site.

## Phase 1: Safety net

| # | Work | Size |
|---|---|---|
| 1.1 | Repair lint: ESLint 9 and `eslint .`, since `next lint` is being retired. Fix or record existing violations | S |
| 1.2 | Add Vitest with a throwaway PostgreSQL. First tests: who can call each API route, registration, edits, moderation | M |
| 1.3 | Add Playwright for the key journeys: search, register, sign in, submit an edit, approve it, publish a painting | M |
| 1.4 | Run lint, types, tests and build on pull requests **and** `master`; build the image only if they pass | S |
| 1.5 | Protect `master`: pull request and green checks required | S |

Done when: a deliberately broken permission check is blocked from reaching `master`.

## Phase 2: Security hardening

| # | Work | Size |
|---|---|---|
| 2.1 | One shared guard for login, role and suspension, used by every route | M |
| 2.2 | Schema validation (Zod) on every request body and query | L |
| 2.3 | Email service, email verification and password reset. None exists, so a forgotten password locks a user out | L |
| 2.4 | Rate limits for login, registration, search, uploads and suggestions, stored outside process memory | M |
| 2.5 | Sanitise HTML on save and on display; accept only `http(s)` links in profiles, artists and references | M |
| 2.6 | Security headers and a Content Security Policy, report-only first. None are sent today; `nginx.conf` has some but is not used in production | M |
| 2.7 | Complete account deletion: files, API keys, profile data and open sessions | M |
| 2.8 | Audit log for role changes, suspensions, approvals and key use | M |

Done when: the private checklist C is closed, each item with a test.

## Phase 3: Deployment and data safety

Today: push to `master`, GitHub builds `:latest`, someone clicks redeploy in Portainer. There is only one image tag, so there is no quick rollback.

Target:

```
pull request -> checks -> merge -> image tagged with commit SHA
   -> staging (automatic) -> smoke tests -> owner approves -> production -> smoke tests
   -> failure: redeploy the previous SHA
```

| # | Work | Size |
|---|---|---|
| 3.1 (code done 2026-12-22) | **Reliable backups.** A failed database dump can be recorded as a success, because only the compression step's result is checked. Check the dump itself, test the file, never delete the last good copy | S |
| 3.2 (code done 2026-12-22) | **Off-site backups** of the database *and* uploads to Cloudflare R2. Uploads are not backed up, and backups sit on the same server | M |
| 3.3 (code done 2026-12-22) | Restore drill into a clean database, repeated quarterly and written down | S |
| 3.4 (code done 2026-12-22) | Tag images by commit SHA and deploy that tag; pin Meilisearch and Cloudflared versions | S |
| 3.5 | Create the migration baseline in production, then remove the `prisma db push` fallback. Needs a verified backup first | M |
| 3.6 | Staging copy with its own database and no search indexing | M |
| 3.7 (code done 2026-12-22) | `/api/health` for database, search and disk, with container health checks | S |
| 3.8 | Stop deleting search indexes at every start; rebuild beside the live index, then swap | M |
| 3.9 | Move the daily jobs out of the web container's start script | M |
| 3.10 (code done 2026-12-22) | Fix or retire `scripts/deploy-after-pull.sh`: it asks for a build that the production compose file does not define | S |

Done when: a release and a rollback both work without editing anything on the server.

## Phase 4: Maintenance

| # | Work | Size |
|---|---|---|
| 4.1 | Uptime alerts, error tracking (Sentry or GlitchTip) and disk-space alerts | M |
| 4.2 | Move to Node 24 LTS | S |
| 4.3 | Weekly grouped dependency updates; security updates within 72 hours | S |
| 4.4 | Plan the larger upgrades separately: Prisma 5, Next.js 15, React 18, Auth.js beta | L |
| 4.5 | Remove old non-language pages in `src/app/{page.tsx,artists,dashboard,admin,search}` after confirming they are unused | S |
| 4.6 | Fix duplicate rows in daily search statistics, and photo rotation on general uploads | S |
| 4.7 | Make the docs match reality: storage is local disk, not R2; Nginx is unused; search-suggestion thresholds differ | S |

## Phase 5: SEO foundations

These can start right after Phase 1. Findings were checked on the live site.

| # | Problem | Fix | Size |
|---|---|---|---|
| 5.1 | No analytics or Search Console tag on the pages checked, so growth cannot be measured | Search Console, Bing Webmaster, cookieless analytics, sign-up events | S |
| 5.2 | The homepage has no `<h1>` or canonical link, and its HTML says **0** paintings, articles and artists until scripts run | Render it on the server with real counts, featured art and links | M |
| 5.3 | Homepage and other prebuilt pages use build-time defaults, so settings saved in Admin > SEO never reach them | Load site settings at request time, with caching | S |
| 5.4 | All 10 languages declare `lang="en"`, use English interface text, and name the English page as canonical | Correct `lang`; index only truly translated pages, each canonical to itself; link alternates only where a translation exists | L |
| 5.5 | Most site links drop the visitor's language | Use the language-aware `Link` everywhere | M |
| 5.6 | Every search query is an indexable page | `noindex, follow` | S |
| 5.7 | Artist descriptions show raw HTML such as `<p>` in search results | Strip HTML and cut at word boundaries | S |
| 5.8 | Two conflicting robots rule sets. Cloudflare blocks GPTBot, ClaudeBot and Baidu; the code allows GPTBot. The Googlebot rule also cancels the `/admin/` and `/api/` exclusions | Choose one policy, keep it in one place | S |
| 5.9 | Pages are never cached and take about 0.5 to 1.3 s to start responding | Cache public pages and refresh them when content changes | M |
| 5.10 | 55 plain `<img>` tags | Responsive sizes, dimensions, lazy loading; priority for the main image | M |
| 5.11 | Structured data ignores translations and may include HTML | Clean text, correct language, breadcrumbs; validate in CI | S |
| 5.12 | Sitemap marks static pages as changed on every request, and omits member pages and image entries | Real dates, image entries, members with public work | S |

Done when: Search Console reports no coverage errors for intended pages, and field Core Web Vitals are "good" (LCP under 2.5 s, INP under 200 ms, CLS under 0.1).

## Phase 6: Content and sign-ups

Technical SEO makes pages findable; it cannot replace them. With 1 artist, 14 paintings and 1 article, **content is the main limit on traffic.** At least one listed painting is oil on canvas, which weakens a watercolour site's focus.

| # | Work | Size |
|---|---|---|
| 6.1 | Topic hubs people search for: pigments, papers, brushes, techniques, artists, each linking to the others | L |
| 6.2 | Start with one complete cluster, such as pigments: about 30 sourced pages with original swatches, not hundreds of thin pages | L |
| 6.3 | Grow the free reference photo library, with category pages like "watercolour landscape references" | L |
| 6.4 | Add "Create free account" to the header. It shows only "Sign In"; the only register links found are on the login and photo upload pages | S |
| 6.5 | Ask at the moment of value: save, follow, publish, download. Return the user to that action afterwards | M |
| 6.6 | Short welcome: choose interests, follow artists, save a first reference | M |
| 6.7 | Google Play links on the site, and app links that open the right screen | M |
| 6.8 | Weekly digest and follow notifications (needs 2.3) | M |
| 6.9 | Author pages, sources and review dates that support the "peer-reviewed" claim | M |
| 6.10 | Links from art schools, watercolour societies and reference-photo attribution | Ongoing |

Track weekly: indexed pages, search clicks, visitor-to-sign-up rate, new members who save or publish within 7 days, members returning after 30 days. Set targets after four weeks of real data. No ranking or traffic level can be guaranteed.

Artist profiles are the main content work. The design and its six steps are in `docs/superpowers/specs/2026-12-24-artist-profiles-design.md`. Step 1, sourced facts and the staff editor, is built. Step 2, the public page, publishing, structured data and visitor reports, is built. Step 3, artist claims, verified pages and the artist's own editor, is built. Step 4, the share panel, preview cards and PDF, is built. Step 5, a limited key and a research tool that prepare drafts, is built. Step 6, researching and filling the first ten artists, comes next.

## Development cycle

1. **Plan:** an issue with the goal and how to check it. Large work gets a short design first.
2. **Build:** a short-lived branch, with a test for each bug fix or permission change.
3. **Review:** pull request with green checks and a security review for login, uploads, admin or personal data.
4. **Release:** staging, smoke test, approval, production. Small and frequent.
5. **Watch:** check errors for 30 minutes; roll back first, investigate second.
6. **Learn:** record incidents in `KNOWN_ERRORS.md` with the test that prevents a repeat.

Routine: weekly updates and error review; monthly access, backup and Search Console review; quarterly restore drill and key rotation.

`AGENTS.md` stays the source of truth. Phase 1 is done (2026-12-22): `master` is protected and changes go through pull requests.

## Order

```
Phase 0 -> Phase 1 -> Phase 2 and 3 (backups 3.1 and 3.2 first)
                 \-> Phase 5 -> Phase 6
Phase 4 alongside from Phase 2
```

## Owner decisions

| Decision | Recommendation |
|---|---|
| Email provider | Any transactional service with a sending domain on wcwiki.org |
| Staging location | Same server, separate database and subdomain, if memory allows |
| Languages | Index English now; add others one by one as real translations arrive |
| AI crawlers | Allow search and answer bots, block training-only bots |
| First content cluster | Pigments: it matches the existing expansion roadmap |

## What was not checked

- Server settings, Portainer, Cloudflare dashboard, production database and existing backup files.
- API routes were all read. Pages, components and the mobile app were read in part and searched for risky patterns, not read line by line.
- Nothing was attacked or changed on the live site. Items marked "code only" in the private file still need a test.
- No Lighthouse, load, accessibility or on-device mobile test was run.
