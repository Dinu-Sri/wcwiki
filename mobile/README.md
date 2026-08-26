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

## Android APK (preview)

```bash
cd mobile
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

That profile writes an installable APK (not a Play Store AAB). Install it on a phone with “unknown sources” allowed.

## First launch scope

Encyclopedia loop plus on-device Studio (values, notan, crop, color, projects). Community publishes finished watercolors to `/api/v1/app/community` (no fake posts). Studio studies stay on-device until the artist publishes.
