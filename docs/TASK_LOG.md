# Task Log — wcWIKI

> **Running log of all production changes with rollback notes.**
> Add a new entry for every code change pushed to master.
> Canonical instructions: `AGENTS.md`

---

## Format

| Date | Task | Files Changed | Env Vars | DB Migration | Redeploy | Rollback |
|------|------|--------------|----------|-------------|----------|----------|
| YYYY-MM-DD | Brief description | Key files | Added/Changed | Steps | Yes/No | How to undo |

---

## Log

| Date | Task | Files Changed | Env Vars | DB Migration | Redeploy | Rollback |
|------|------|--------------|----------|-------------|----------|----------|
| 2026-08-27 | Play-ready 0.1.5: strip CAMERA, delete leftover shared Studio files, upload-key signing docs | mobile/app.json, storage.ts, settings, docs/mobile/PLAY_STORE.md | None | None | No web API change | Revert this commit |
| 2026-08-27 | Isolate Studio per account; owner can delete studies, projects, and published paintings; in-app account deletion; Play permission cleanup | mobile/src/studio/storage.ts, AuthProvider, community DELETE, me DELETE, privacy, AndroidManifest, docs/mobile/PLAY_STORE.md | None | None | Yes — web image must include DELETE /community and DELETE /me | Revert this commit |
| 2026-08-27 | Masonry uncropped community galleries, visible publish upload, follower lists, Studio I-painted-this, follow notifications, comments | community masonry/publish/comments, StudioWorkspace, member lists, prisma CommunityComment + notification types, mobile equivalents | None | Additive CommunityComment, commentCount, NotificationType values. `prisma migrate deploy` then non-destructive db push fallback | Yes | Revert this commit; after backup drop CommunityComment and unused enum values |
| 2026-08-26 | Follow members + “I painted this” ranked gallery on each reference (web + app, same tables) | prisma CommunityFollow, `/api/v1/app/{members/:username/follow,me/following,references/:id/paintings}`, web ReferencePaintings/FollowButton, mobile reference/community/member | None | Additive CommunityFollow. `prisma migrate deploy` then non-destructive db push fallback | Yes — web image must include follow + paintings APIs before the phone can vote/follow | Revert this commit; after backup drop CommunityFollow |
| 2026-08-26 | Mobile Studio squint, k-means masses, and crop pan/zoom inside the frame (match web) | mobile/src/studio/{StudioCanvas,StudioViewport,geometry,types,masses}.ts, workspace.tsx | None | None | No web; sideload new APK / Expo to test phone | Revert this commit |
| 2026-08-26 | Web Studio crop frame, pan/zoom in crop, squint blur, and k-means mass map | src/components/studio/StudioWorkspace.tsx, src/lib/studio.ts | None | None | Yes | Revert this commit |
| 2026-08-26 | Add web Studio (values, notan, grid, crop, color, flip) matching the mobile study tools | src/lib/studio.ts, src/components/studio/StudioWorkspace.tsx, src/app/[locale]/studio/[slug]/page.tsx, painting-reference and community Study CTAs | None | None | Yes | Revert this commit |
| 2026-08-26 | Map community works, member profiles, and saves onto the website using the same User/CommunityArtwork tables as the app | src/lib/app-auth.ts (NextAuth session on app API), src/app/[locale]/{community,members}, dashboard, profile username, Header/Footer | None | None (uses 20260826120000_community_artworks) | Yes — web UI + session-aware app API | Revert this commit; mobile API remains |
| 2026-08-26 | Add community artwork publish/feed/appreciate/save/report and public member profiles for the mobile app | prisma/schema.prisma, prisma/migrations/20260826120000_community_artworks/, src/lib/community.ts, src/lib/storage.ts, src/app/api/v1/app/{community,media,members,me,home}/, mobile community/you/home screens, docs/API.md | None | Additive CommunityArtwork + appreciate/save/report tables. `prisma migrate deploy` then non-destructive db push fallback | Yes — web image must include these routes before the phone can publish | Revert commit; after backup drop CommunityReport, CommunitySave, CommunityAppreciate, CommunityArtwork and the two enums |
| 2026-08-26 | Fix production startup: do not add a unique User.username constraint (db push data-loss warning crashed the app) | prisma/schema.prisma, prisma/migrations/20260826090000_app_auth_refresh_tokens/migration.sql, src/lib/app-auth.ts | None | Username is a normal index; uniqueness stays in app code | Yes — site is down until this image is live | Revert this commit only after the previous auth image is no longer needed |
| 2026-08-26 | Add mobile app JWT auth (email/password + Google) and reference saves | prisma/schema.prisma, prisma/migrations/20260826090000_app_auth_refresh_tokens/, src/lib/app-auth.ts, src/app/api/v1/app/auth/*, src/app/api/v1/app/me/*, mobile auth screens, docker-compose.prod.yml, .env.example | APP_JWT_SECRET (falls back to NEXTAUTH_SECRET); optional GOOGLE_CLIENT_ID_ANDROID | Additive: User.username nullable unique + RefreshToken table. `prisma migrate deploy` then existing non-destructive db push fallback | Yes | Revert commit; after backup, drop RefreshToken and User.username if needed |
| 2026-08-26 | Add public `/api/v1/app/*` encyclopedia read API and wire the Expo app to production HTTPS (not Postgres) | src/app/api/v1/app/*, src/lib/app-api.ts, src/lib/reference-taxonomy.ts, mobile/src/api/*, mobile screens, docs/API.md | None | None | Yes — web image must include the new app API before the phone can load live content | Revert this commit; CMS `/api/v1` is unchanged |
| 2026-08-25 | Add Expo mobile app in `mobile/` with 5-tab encyclopedia shell; exclude it from GHCR/Portainer deploys | mobile/, docs/mobile/, .dockerignore, .github/workflows/*, AGENTS.md, eslint.config.mjs, .gitignore | None (mobile uses EXPO_PUBLIC_API_BASE_URL later) | None | No — mobile-only; web image must not rebuild from these paths | Delete `mobile/` and `docs/mobile/`; revert workflow/dockerignore changes |
| 2026-06-11 | Record Painting References progress and define Phase 1B finished-painting upload roadmap | docs/WCWIKI_FUTURE_PROOF_EXPANSION_ROADMAP.md, docs/TASK_LOG.md | None | None | No | Revert this documentation commit |
| 2026-06-11 | Pass OpenAI/log environment variables into production app container and document admin log note | docker-compose.prod.yml, src/app/[locale]/admin/api-keys/page.tsx, docs/DEPLOYMENT_WORKFLOW.md, docs/TASK_LOG.md | OPENAI_API_KEY, OPENAI_VISION_MODEL, OPENAI_METADATA_DAILY_LIMIT, optional APP_LOG_DIR now passed through compose | None | Yes | Revert this commit; ensure any removed env vars are not needed by deployed AI metadata suggestions |
| 2026-06-11 | Fix dashboard Docker prerender failure and add SUPER_ADMIN app log API for OpenAI/reference errors | src/app/dashboard/layout.tsx, src/app/[locale]/dashboard/layout.tsx, src/lib/app-logger.ts, src/app/api/admin/logs/route.ts, src/app/api/painting-references/suggest-metadata/route.ts, src/app/api/painting-references/route.ts, .env.example, AGENTS.md, docs/DEPLOYMENT_WORKFLOW.md | Added optional APP_LOG_DIR | None | Yes | Revert this commit; remove APP_LOG_DIR if set |
| 2026-06-11 | Fix production DYNAMIC_SERVER_USAGE render error from root layout request-bound locale lookup | src/app/layout.tsx, docs/TASK_LOG.md | None | None | Yes | Revert this commit to restore request-derived root html lang |
| 2026-06-11 | Fix painting reference upload UX with per-image metadata, image removal, and clearer AI provider fallback errors | src/components/references/PaintingReferenceUploadForm.tsx, src/app/api/painting-references/route.ts, src/app/api/painting-references/suggest-metadata/route.ts | None | None | Yes | Revert this commit; the previous shared-metadata upload flow will return |
| 2026-06-11 | Fix production Prisma fallback for painting reference short codes and add AI metadata suggestions | prisma/schema.prisma, prisma/migrations/20260607000000_initial_schema/migration.sql, prisma/migrations/20260611110000_reference_shortcode_nonunique/, src/app/api/painting-references/suggest-metadata/route.ts, src/app/api/painting-references/route.ts, src/components/references/PaintingReferenceUploadForm.tsx, .env.example, AGENTS.md, docs/DEPLOYMENT_WORKFLOW.md, docs/KNOWN_ERRORS.md | Added OPENAI_API_KEY; optional OPENAI_VISION_MODEL and OPENAI_METADATA_DAILY_LIMIT | New migration 20260611110000_reference_shortcode_nonunique changes shortCode from unique to indexed; production fallback remains non-destructive db push | Yes | Revert this commit; remove OPENAI env vars if unused; if needed after backup drop PaintingReference_shortCode_idx only after confirming no code uses short redirects |
| 2026-06-11 | Improve Painting Reference attribution, short redirects, upload metadata, lightbox, dashboard saved list, and roadmap next-phase notes | prisma/schema.prisma, prisma/migrations/20260611083000_reference_metadata_shortlinks/, src/app/r/[code]/route.ts, src/app/[locale]/painting-references/*, src/app/api/painting-references/route.ts, src/components/references/*, src/app/[locale]/dashboard/page.tsx, src/app/[locale]/page.tsx, docs/WCWIKI_FUTURE_PROOF_EXPANSION_ROADMAP.md | None | New migration 20260611083000_reference_metadata_shortlinks adds shortCode/country/city/takenAt to PaintingReference | Yes | Revert this commit; if needed after backup drop the added columns and shortCode index |
| 2026-06-10 | Clean homepage painting reference UI labels and remove category filter pills | src/app/[locale]/page.tsx, src/components/layout/Header.tsx, src/components/layout/MobileNav.tsx, src/components/layout/Footer.tsx, src/app/[locale]/admin/layout.tsx, src/app/[locale]/admin/page.tsx, src/app/[locale]/dashboard/page.tsx | None | None | Yes | Revert this UI cleanup commit |
| 2026-06-10 | Add Painting References library MVP with submission, approval, saves, SEO, and sitemap hooks | prisma/schema.prisma, prisma/migrations/20260610090000_painting_references/, src/app/[locale]/painting-references/*, src/app/api/painting-references/*, src/app/api/admin/painting-references/*, src/components/references/*, src/app/sitemap.ts, src/app/llms.txt/route.ts, layout/dashboard/nav files | None | New migration 20260610090000_painting_references; production startup may still use documented non-destructive db push fallback until migration history is repaired | Yes | Revert this commit; if tables were created, remove PaintingReference/ReferenceCategory/ReferenceSave data after backup |
| 2026-06-09 | Document temporary Prisma startup fallback and future migration-history repair plan | AGENTS.md, docs/DEPLOYMENT_WORKFLOW.md, docs/PRODUCTION_RULES.md, docs/KNOWN_ERRORS.md, ai/AI_CONTEXT.generated.md | None | None | No | Revert documentation commit |
| 2026-06-09 | Restore production startup with non-destructive Prisma db push fallback | entrypoint.sh, docs/KNOWN_ERRORS.md | None | Falls back to prisma db push --skip-generate if migrate deploy fails | Yes | Revert commit after production DB migration history is repaired |
| 2026-06-09 | Make Prisma baseline fallback discover migration directory dynamically | entrypoint.sh, docs/KNOWN_ERRORS.md | None | Marks first packaged migration as applied if needed | Yes | Revert commit after production DB is baselined |
| 2026-06-09 | Add Prisma production baseline fallback for P3005 | entrypoint.sh, docs/KNOWN_ERRORS.md | None | Marks existing initial migration as applied if needed | Yes | Revert commit after production DB is baselined |
| 2026-06-09 | Fix SEO sitemap and schema canonical URLs | src/app/sitemap.ts, src/app/robots.ts, src/lib/schema.ts | None | None | Yes | Revert SEO sitemap/schema commit |
| 2026-06-07 | Phase 0 stability: safe migrations, backups, staging DB | entrypoint.sh, prisma/migrations/20260607000000_initial_schema/, scripts/backup-db.sh, docker-compose.yml, package.json | None | Initial migration generated | Yes (entrypoint.sh changed) | Revert commit, restore original entrypoint.sh |
| 2026-06-06 | Complete system overview doc for research AI agents | docs/SYSTEM_OVERVIEW.md | None | None | No | Revert commit |
| 2026-06-06 | AI agent memory system setup | AGENTS.md, .github/copilot-instructions.md, docs/*, .gitignore, .env.example, README.md, .github/workflows/production-check.yml | None (docs only) | None | No | Revert commit |
| — | *(previous changes not logged — start logging from here)* | — | — | — | — | — |

---

## Key

- **ENV: None** = No environment variable changes needed
- **DB: None** = No database migration needed
- **REDEPLOY: No** = No Portainer redeploy needed (docs/config changes only)
- **REDEPLOY: Yes** = Portainer stack needs "Update the stack"
- **REDEPLOY: Image** = New GHCR image must be pulled and deployed

---

*Last updated: 2026-06-11*
