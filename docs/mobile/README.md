# wcWIKI Mobile

Encyclopedia-first Android app. Lives in `mobile/` of the web GitHub repo, but is **omitted from GHCR / Portainer deploys**.

## Visual references

| File | Screen |
|------|--------|
| `ui-design-references/home.png` | Home |
| `ui-design-references/discover.png` | Discover |
| `ui-design-references/studio.png` | Studio (later; launch uses a limited viewer) |
| `ui-design-references/community.png` | Community (later; launch uses encyclopedia artworks) |
| `ui-design-references/you.png` | You |

Specs:

- `WCWIKI_MOBILE_V1_UI_UX_SPECIFICATION.md`
- `WCWIKI_MOBILE_WEB_PLATFORM_BLUEPRINT.md`

## Run locally

```bash
cd mobile
npm start
```

Then open on an Android emulator or device with Expo Go.

## Deploy isolation

- `.dockerignore` excludes `mobile/` and `docs/mobile/`
- `docker-image.yml` and `production-check.yml` ignore those paths
- `mobile-ci.yml` typechecks Expo on `mobile/**` changes only
