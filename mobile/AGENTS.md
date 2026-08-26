# wcWIKI mobile

Expo app in this folder. Canonical production rules for the website still live in the repo-root `AGENTS.md`.

- Do not put a `wk_` Content API key in this app.
- Talk to `https://wcwiki.org` (or `EXPO_PUBLIC_API_BASE_URL`) through `/api/v1/app/*` once that API exists.
- Keep the five tabs: Home, Discover, Studio, Community, You.
- Do not ship fake community posts, fake study sliders, or dead settings.
- Android first. iOS bundle id is reserved as `org.wcwiki.app`.
- This folder is omitted from Docker / GHCR / Portainer web deploys.
