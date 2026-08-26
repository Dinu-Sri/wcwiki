# wcWIKI mobile

Expo (React Native) app for Android first, iOS later.

This folder is committed to the same GitHub repo as the Next.js website. It is **not** included in the production Docker image or GHCR deploy. See `docs/mobile/README.md`.

## Run

```bash
cd mobile
npm start
```

Press `a` for Android. Use Expo Go or an emulator.

API host defaults to `https://wcwiki.org`. Override later with `EXPO_PUBLIC_API_BASE_URL` when local backend work starts.

## First launch scope

Encyclopedia loop: Home, Discover, article/artist/painting/reference details. Studio and Community tabs stay honest limited surfaces until those products exist.
