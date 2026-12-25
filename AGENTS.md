# AGENTS.md — wcWIKI Production AI Agent Instructions

> **STATUS: PRODUCTION-LIVE** • Updated 2026-06-06
> This is the **single source of truth** for all AI agents working on this codebase.
> All derived files (`.github/copilot-instructions.md`, `ai/AI_CONTEXT.generated.md`)
> are synced from this file. When in doubt, this file wins.

---

## 1. Production-First Mandate

This is a **production SaaS project** — NOT a local-only prototype. Every change you make
must be designed for the live production environment at **wcwiki.org**.

### Hard Rules

| Rule | Detail |
|------|--------|
| **NO hardcoded localhost** | Never write `http://localhost:3000` in source code. Use `process.env.NEXTAUTH_URL`, `NEXT_PUBLIC_BASE_URL`, or relative URLs. |
| **NO hardcoded file paths** | Never write `/Users/...`, `C:\...`, `/home/...`, or `/opt/wcwiki` in source. Use env vars or relative paths. |
| **NO secrets in code** | Never write passwords, API keys, tokens, or connection strings in source. Use env vars only. |
| **Environment variables only** | All configuration comes from environment variables. Reference `.env.example` for the full list. |
| **Preserve existing features** | Do not rewrite or remove working features unless explicitly asked. Improve incrementally. |
| **No unnecessary rewrites** | Refactor only when there is a clear bug, performance issue, or user-requested change. |
| **Document DB changes** | Any Prisma schema change must include migration steps in the commit message and `docs/TASK_LOG.md`. |

---

## 2. Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 15.5.31 |
| Language | TypeScript | 5 (strict) |
| Runtime | Node.js (Docker) | 20-alpine |
| Database | PostgreSQL | 16-alpine |
| ORM | Prisma | 5.22.0 |
| Search | Meilisearch | v1.12 |
| Auth | NextAuth.js v5 | 5.0.0-beta.32 |
| OAuth | Google OAuth + email/password (bcryptjs) | — |
| Styling | Tailwind CSS | 3.4.17 |
| i18n | next-intl | 4.17.4 |
| Rich Text | Tiptap | 3.35.3 |
| Image Storage | Cloudflare R2 (S3-compatible) | — |
| Image Processing | Sharp | 0.34.5 |
| Charts | Recharts | 3.8.1 |
| Reverse Proxy | Nginx | latest-alpine |
| Tunnel | Cloudflare Tunnel (cloudflared) | latest |
| Orchestration | Portainer (VPS) | latest |
| CI/CD | GitHub Actions + GHCR | — |

**10 Supported Locales**: en, zh, ja, ko, es, fr, ru, tr, ta, si

---

## 3. Architecture

```
┌──────────────┐     git push      ┌──────────┐     pull & redeploy      ┌────────────────────┐
│  Local Dev   │ ─────────────────►│  GitHub   │ ◄───────────────────────│  VPS (Portainer)   │
│  (VS Code)   │                   │  Repo     │                         │  Docker Stacks     │
└──────────────┘                   └──────────┘                         └────────────────────┘
```

### Production Services (docker-compose.prod.yml)

| Service | Container | Port | Notes |
|---------|----------|------|-------|
| `app` | `wcwiki-app` | 3000 (internal) / 3001 (server only, not public) | Next.js standalone server |
| `postgres` | `wcwiki-postgres` | 5432 | PostgreSQL 16 with health check |
| `meilisearch` | `wcwiki-meilisearch` | 7700 | Meilisearch v1.12 |
| `tunnel` | `wcwiki-tunnel` | — | Cloudflare Tunnel daemon |
| `nginx` | (external) | 443/80 | SSL termination + reverse proxy |

### Docker Image
- **Registry**: `ghcr.io/dinu-sri/wcwiki:latest`
- **Build**: Multi-stage (deps → builder → runner)
- **Entrypoint**: `entrypoint.sh` → `prisma migrate deploy` → fallback `prisma db push --skip-generate` if production is not baselined → Meilisearch sync → daily cron → `node server.js`
- **User**: `nextjs:nodejs` (1001:1001, non-root)

---

## 4. Environment Variables

All of these must be set in production (Portainer stack env vars) and defined in `.env.example`.
**Never commit real values.**

### Database
| Variable | Example | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `postgresql://wcwiki:PASSWORD@postgres:5432/wcwiki?schema=public` | Prisma DB connection |

### Meilisearch
| Variable | Example | Purpose |
|----------|---------|---------|
| `MEILISEARCH_HOST` | `http://meilisearch:7700` | Meilisearch URL |
| `MEILISEARCH_API_KEY` | (master key) | Meilisearch master key |

### NextAuth
| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXTAUTH_URL` | `https://wcwiki.org` | Canonical base URL |
| `NEXTAUTH_SECRET` | (random string) | Session encryption secret |
| `GOOGLE_CLIENT_ID` | (OAuth ID) | Google OAuth web client (website + mobile ID token audience) |
| `GOOGLE_CLIENT_SECRET` | (OAuth secret) | Google OAuth secret (website only; never put in the mobile app) |
| `GOOGLE_CLIENT_ID_ANDROID` | (optional) | Extra Google ID token audience for Android |
| `APP_JWT_SECRET` | (random string) | Signs Expo app access tokens. Falls back to `NEXTAUTH_SECRET` if unset. |

### Public
| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_BASE_URL` | `https://wcwiki.org` | Public-facing base URL |

### OpenAI
| Variable | Example | Purpose |
|----------|---------|---------|
| `OPENAI_API_KEY` | (secret key) | Enables AI metadata suggestions for painting reference uploads |
| `OPENAI_VISION_MODEL` | `gpt-5.4-mini` | Optional model override for painting reference metadata suggestions |
| `OPENAI_METADATA_DAILY_LIMIT` | `10` | Optional per-user daily limit for painting reference AI suggestions |

### App Diagnostics
| Variable | Example | Purpose |
|----------|---------|---------|
| `APP_LOG_DIR` | `/app/uploads/logs` | Optional JSONL application log directory. Defaults to `./uploads/logs`. SUPER_ADMIN users can read recent entries through `/api/admin/logs`. |

### Cloudflare R2 (Image Storage)
| Variable | Example | Purpose |
|----------|---------|---------|
| `R2_ACCOUNT_ID` | (account ID) | Cloudflare account |
| `R2_ACCESS_KEY_ID` | (access key) | R2 access key |
| `R2_SECRET_ACCESS_KEY` | (secret key) | R2 secret key |
| `R2_BUCKET_NAME` | `wcwiki-images` | R2 bucket name |
| `R2_PUBLIC_URL` | `https://images.wcwiki.org` | Public image base URL |

### Production-Only
| Variable | Example | Purpose |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | (secure password) | PostgreSQL password (docker-compose.prod.yml) |
| `MEILI_MASTER_KEY` | (master key) | Meilisearch master key (prod compose) |
| `CF_TUNNEL_TOKEN` | (tunnel token) | Cloudflare Tunnel authentication |
| `CRON_SECRET` | (random string) | Enables daily aggregation cron job |
| `WCWIKI_TAG` | `latest` or `sha-<commit>` | Image to run. Set to an earlier `sha-` tag to roll back |
| `BACKUP_S3_ENDPOINT`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY_ID`, `BACKUP_S3_SECRET_ACCESS_KEY` | (private R2 bucket) | Optional off-site backups. Never the public image bucket |

---

## 5. Local Development

### Prerequisites
- Node.js 20+
- Docker Desktop (for PostgreSQL + Meilisearch)
- Git

### Quick Start
```bash
cd wcwiki
cp .env.example .env.local      # Edit .env.local with your values
docker compose up -d             # Start PostgreSQL + Meilisearch
npm ci                           # Install dependencies
npx prisma db push               # Push schema to local DB
npm run dev                      # Start dev server at http://localhost:3000
```

### Useful Commands
| Command | Purpose |
|---------|---------|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build check |
| `npm run lint` | Run ESLint. Errors fail the build; warnings are known debt |
| `npm run typecheck` | Check TypeScript, including the tests |
| `npm test` | Fast tests, no services needed |
| `npm run test:db` | API tests on a real database. Needs `TEST_DATABASE_URL` |
| `npm run test:e2e` | Browser tests on the production build. Needs `E2E_DATABASE_URL`, Chrome and `npm run build` first |
| `npm run db:push` | Push Prisma schema to DB (no migration file) |
| `npm run db:migrate` | Interactive Prisma migration |
| `npm run db:seed` | Seed sample data |
| `npm run db:studio` | Open Prisma Studio GUI |
| `npm run search:reindex` | Reindex all data to Meilisearch |
| `docker compose up -d` | Start dev DB + Meilisearch |
| `docker compose down` | Stop dev services |

---

## 6. Change Impact Checklist

For EVERY code change you propose, answer these questions explicitly:

### Must-Answer Questions
- [ ] **Environment Variables**: Does this need new or changed env vars?
- [ ] **Dependencies**: Does `package.json` change? Run `npm ci` on deploy?
- [ ] **Database Migration**: Does `schema.prisma` change? Run `prisma migrate dev --name <name>` and review the generated SQL. Use local `db push` only for throwaway development databases.
- [ ] **Container Rebuild**: Does the Docker image need rebuilding? (`docker compose build app`)
- [ ] **Portainer Redeploy**: Does the Portainer stack need updating? ("Update the stack" → "Re-pull and redeploy")
- [ ] **Cache Clear**: Does Next.js build cache, Meilisearch index, or browser cache need clearing?
- [ ] **Worker/Queue Restart**: Does the daily aggregation cron need restarting?
- [ ] **Cron Update**: Does `daily-aggregate.js` or its schedule change?
- [ ] **Meilisearch Reindex**: Do search indexes need rebuilding? (`npm run search:reindex`)
- [ ] **Nginx Reload**: Does `nginx.conf` change? (`nginx -s reload`)

### Required Commit Message Format
```
<type>: <description>

ENV: <new or changed env vars, or "none">
DB: <migration steps, or "none">
REDEPLOY: <yes/no - does Portainer need redeploy?>
ROLLBACK: <how to undo this change>
```

---

## 7. Deployment Steps (Standard)

### Local → GitHub
```bash
npm run lint                 # Must pass
npm run typecheck            # Must pass
npm test                     # Must pass
npm run build                # Must succeed
git add .
git commit -m "feat: ..."   # Follow format above
git push -u origin HEAD      # From a branch; master refuses direct pushes
gh pr create --base master   # Merge once the checks pass
```

### GitHub → VPS (Portainer)
1. GitHub Actions runs every check, then builds & pushes `ghcr.io/dinu-sri/wcwiki:latest` and `:sha-<commit>` on master push. If a check fails, no image is built
2. SSH to VPS: `ssh user@vps`
3. `cd /opt/wcwiki && git pull origin master`
4. In Portainer UI → Stacks → wcwiki → "Update the stack" → "Re-pull image and redeploy"
5. Or CLI: `docker compose -f docker-compose.prod.yml pull app && docker compose -f docker-compose.prod.yml up -d app`
6. Verify: `https://wcwiki.org/api/health` shows `ok` and the new commit in `version`

### Rollback
```bash
git revert <commit-hash>
git push -u origin HEAD      # From a branch; master refuses direct pushes
gh pr create --base master   # Merge once the checks pass
# Then redeploy via Portainer as above
```

---

## 8. Supporting Documentation

| File | Purpose |
|------|---------|
| `docs/DEPLOYMENT_WORKFLOW.md` | Step-by-step deploy/rollback checklist |
| `docs/PRODUCTION_RULES.md` | Hard rules for production code |
| `docs/KNOWN_ERRORS.md` | Catalog of known issues & workarounds |
| `docs/TASK_LOG.md` | Running log of all changes with rollback notes |
| `docs/SYSTEM_OVERVIEW.md` | Complete system overview for research/planning AI agents |
| `docs/BACKUP_AND_RESTORE.md` | Backups, off-site copies and how to restore |
| `docs/API.md` | Content API v1 reference |
| `docs/SEARCH-RULES.md` | Search engine architecture & auto-suggest rules |
| `docs/mobile/` | Mobile app specs, UI mockups, and Expo notes |
| `ai/start-session.prompt.md` | Reusable session starter for any AI assistant |
| `ai/AI_CONTEXT.generated.md` | Auto-generated context summary (from this file) |
| `.github/copilot-instructions.md` | GitHub Copilot-specific rules (synced from this file) |

---

## 9. Update Process

When stack, deployment, environment variables, known errors, or architecture changes:

1. Update `AGENTS.md` (this file) first
2. Sync changes to `.github/copilot-instructions.md`
3. Update affected docs in `docs/`
4. Log the change in `docs/TASK_LOG.md`
5. Commit all doc changes in the same commit as the code change

---

## 10. Key Production Facts

- **Domain**: wcwiki.org (Cloudflare Tunnel → Nginx → Next.js:3000)
- **VPS path**: `/opt/wcwiki`
- **Git branch**: `master` (not `main`). It is protected, for admins too: every change needs a pull request whose "Lint, types and tests" and "Compose files and secrets" checks pass. Renaming those jobs in `production-check.yml` blocks all merges until the protection rule is updated
- **Image registry**: `ghcr.io/dinu-sri/wcwiki:latest`
- **DB migrations**: `entrypoint.sh` runs `prisma migrate deploy` on every container start. Because the live DB predates migration history, startup currently falls back to `prisma db push --skip-generate` if deploy fails. This fallback is non-destructive (no `--accept-data-loss`) and should remain documented until production migration history is repaired in a maintenance window. Avoid schema changes that make `db push` require `--accept-data-loss`.
- **First migration**: `prisma/migrations/20260607000000_initial_schema/` — full DDL snapshot of all 19 models
- **Schema changes**: Run `npx prisma migrate dev --name <name>` to generate a new migration; review the generated SQL; test on staging DB (`docker compose up postgres-staging` + `npm run db:staging-migrate`); then commit and deploy
- **Search sync**: Auto-runs on container start via `sync-meilisearch.js`
- **Daily cron**: `daily-aggregate.js` runs in background; requires `CRON_SECRET` to function
- **Content API auth**: `Authorization: Bearer wk_<api_key>` header
- **Content encoding**: Use HTML entities in article body, ASCII-only in excerpts (PowerShell Unicode bug)
- **Image uploads**: Max 10MB, auto-convert to WebP, stored in Cloudflare R2
- **Painting reference AI suggestions**: Upload form can call OpenAI vision only when the user clicks the suggestion button. Requires `OPENAI_API_KEY`; defaults to `OPENAI_VISION_MODEL=gpt-5.4-mini`; images are resized and sent with low detail; `OPENAI_METADATA_DAILY_LIMIT` defaults to 10 per user per day.
- **Admin role**: No email address gets a role automatically. Grant the first admin with `node scripts/grant-admin.js <email>` inside the app container.
- **Google linking**: Linking Google to a local account whose email was never verified clears its password and ends its older sessions (`src/lib/account-linking.ts`).
- **Edit proposals**: Only fields listed in `src/lib/editable-fields.ts` can be changed through `/api/edits`.
- **Artist profiles**: Staff build them at `/admin/profiles`. Staff means `APPROVER` or `SUPER_ADMIN`, never `EDITOR`, because the public can apply for that role. The public page shows only the copy saved at the last publish (`ArtistProfile.published`), never the draft.
- **Fact sourcing**: `src/lib/profiles/rules.ts` decides if a fact has enough sources, and `values.ts` holds the fields of each kind of fact. Every write to a profile goes through `changeProfile` in `staff.ts`, which locks the profile. A change to an approved fact or its evidence returns the fact to proposed.
- **Profile images**: `src/lib/profiles/image-rules.ts` holds the rights rules. At most 8 commentary images per artist, 600 px on the longest side, each with a credit, a source and a note of at least 80 characters. A removal request hides a commentary image at once. Images that are hidden or deleted leave the live page without a new publish, and `/uploads/profiles/*` is cached for one hour only.
- **Published artists**: While an artist has a published profile, `isManagedArtist` in `src/lib/profiles/managed.ts` blocks every other way to change or delete the `Artist` row. Check it in any new route that writes to `Artist`. Taking a page down restores the row to what it was.
- **Verified artists**: `Artist.connectedUserId` is the only thing that says who keeps a page. Only approving a claim (`src/lib/profiles/claims.ts`) sets it, and `isManagedArtist` then also blocks every other way to change the artist. Never take the page from a request: `ownerRoute` in `owner.ts` finds it from the signed-in account.
- **The artist's part**: The statement, links, contact, workshops (`ArtistProfile.artistPart`) and the artist's paintings (`ProfileImage.artistUserId`) go live without review and are joined to the page in `load.ts`. They are never in the published copy or in `loadFull`, and never change `ArtistProfile.updatedAt` or `state`. The page shows them only while `artistPartBy` or `artistUserId` is the connected account, so a later owner never inherits them. Everything else, such as awards and dates, is a request that staff answer.
- **Checking a claim**: Open the artist's website yourself and look for the code there. For a message or an email, the sender must be an account or website we already knew. For a representative, contact the artist through a known address first. A claimed address that is not among the links we know proves nothing by itself.
- **Research key**: An API key with the `profiles` permission can prepare profiles and send them to review, and only while its owner is active staff. It can never approve a fact, publish, take down, delete, or say that a picture was given or permitted by an artist. `writerRoute` in `staff.ts` lets it in; every other staff route uses `staffRoute`. `ProfileChange.via` holds the name of the key.
- **Research tool**: `tools/artist-mcp/server.mjs` is an MCP server that runs on a staff member's own computer with that key. Never put the key in the repository, in `.mcp.json` or in a chat.
- **Cards and PDFs**: `src/lib/profiles/share.ts` decides which images may leave the page: never commentary or permitted images, and no painting for a living artist who has not claimed the page. Files are made once for each version and kept in the temporary folder. Raise `LAYOUT` there when you change how the card or the PDF looks.
- **Artist structured data**: `src/lib/profiles/schema.ts` includes only confirmed facts that the page also shows, and never the image of a commentary painting.
- **Stored HTML**: Always render it through `sanitizeRichHtml`, `highlightHtml` or `jsonLdHtml`. Never pass stored text straight to `dangerouslySetInnerHTML`.
- **Public uploads**: `/uploads/*` serves image files only; `logs/` is never served.
- **Tests erase their database**: `TEST_DATABASE_URL` and `E2E_DATABASE_URL` must be local databases whose names end in `_test`; anything else is refused. They are test-only and never set in production.
- **New API routes**: `tests/db/access.test.ts` calls every route signed out and fails unless it is refused or listed there as public.
- **Backups**: `scripts/backup.js` is the only implementation, used by the nightly job and Admin > Backups. The image uses PostgreSQL 16 tools; keep them in step with the database version.
- **Health**: `/api/health` returns 503 only when the database is down; search or low disk is `degraded`.
- **Image tags**: Each build is pushed as `latest` and `sha-<commit>`. It is only built after lint, types, tests and browser tests pass.
- **Search indexes**: `artists`, `paintings`, `articles`, `suggestions`
- **Auto-suggest**: Uses past DB queries only (not content titles), 3-char min, 2-occurrence min, 90-day window
- **Mobile app**: Expo/React Native lives in `mobile/`. It is committed to this GitHub repo but **must not** be included in the GHCR web image or Portainer stack. `.dockerignore` and GitHub Actions `paths-ignore` enforce that. Android package / iOS bundle: `org.wcwiki.app`. Never put a `wk_` API key or `DATABASE_URL` in the mobile app. The phone talks only to `https://wcwiki.org/api/v1/app/*`. Public encyclopedia reads need no auth. Login uses app JWTs (`APP_JWT_SECRET`) plus Google ID tokens verified against `GOOGLE_CLIENT_ID` / optional `GOOGLE_CLIENT_ID_ANDROID`. Same `User` rows as the website.

---

*This file is the canonical source of truth. When any of the above changes, update this file and sync derived files in the same commit.*
