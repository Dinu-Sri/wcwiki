# Play Store listing — wcWIKI Android

Use this when uploading `wcwiki-0.1.4.apk` (or the AAB) in Play Console.

## App identity

| Field | Value |
|---|---|
| Package | `org.wcwiki.app` |
| Version name | `0.1.4` |
| Version code | `5` |
| Category | Art & Design / Education |
| Content rating | Everyone (no UGC chat rooms for minors; community paintings are public art) |
| Target SDK | 36 |
| Min SDK | 24 |
| Ads | No |
| In-app purchases | No |

Privacy policy URL (required): `https://wcwiki.org/privacy`

## Data safety form

Declare **no sale of data**. Data collected:

| Data | Collected | Shared | Purpose | Optional |
|---|---|---|---|---|
| Name | Yes | Public on member profile / paintings | App functionality, account | Required for account |
| Email | Yes | No | Account | Required |
| User IDs | Yes | No | Account | Required |
| Photos | Yes, only when the user picks a file | Public only if they publish a painting | App functionality | Optional |
| App activity (community posts, follows, saves) | Yes | Public posts/follows | App functionality | Optional |

Encryption in transit: **Yes** (HTTPS only, `usesCleartextTraffic=false`).

Users can request deletion: **Yes** — Settings → Delete account, and website profile edit.

## Permissions justification

The release APK must **not** request:

- `RECORD_AUDIO`
- `SYSTEM_ALERT_WINDOW`
- broad storage write

Photo access is only through the system picker when the user taps upload / Studio.

## Store listing copy (short)

**Title:** wcWIKI

**Short description:** Watercolor encyclopedia, painting references, Studio tools, and community studies.

**Full description:**  
wcWIKI is a watercolor knowledge app. Browse encyclopedia artists, paintings, and articles. Study approved painting references in Studio (values, notan, crop, squint, masses). Publish a finished painting from a reference. Follow other painters. Studio studies stay on the device and belong only to the signed-in account.

## What testers should confirm

1. New account does **not** see another account’s Studio studies or projects on the same phone.
2. Owner can delete a published painting (web and app).
3. Long-press deletes a Studio study / project.
4. Settings → Delete account signs the user out and they cannot log in again.
5. App works without Expo / Metro (release APK).

## Upload

Sideload APK for internal testing: Desktop `wcwiki-0.1.4.apk`.

For production Play upload, prefer an **Android App Bundle** from Android Studio: Build → Generate Signed Bundle / APK → Android App Bundle, using a Play App Signing upload keystore (not the debug keystore used for sideload tests).
