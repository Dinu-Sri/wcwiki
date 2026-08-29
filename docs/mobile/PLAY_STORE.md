# Play Store listing — wcWIKI Android

Use this when opening `mobile/android` in Android Studio and uploading a **signed Android App Bundle**.

Play Console accepts an **AAB**, not a debug-signed APK. Sideload testing uses the APK on the Desktop.

## App identity

| Field | Value |
|---|---|
| Package | `org.wcwiki.app` |
| Version name | `0.1.5` |
| Version code | `6` |
| Category | Art & Design / Education |
| Content rating | Everyone (community paintings are public art; no chat rooms) |
| Target SDK | 36 |
| Min SDK | 24 |
| Ads | No |
| In-app purchases | No |

Privacy policy URL (required): `https://wcwiki.org/privacy`

Closed-testing policy answers (UGC, block/report, reviewer admin, Data safety): `docs/mobile/PLAY_COMPLIANCE.md`.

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

Biometric / fingerprint permissions may appear from Android Keystore. The app does **not** collect fingerprint or face data.

## Permissions justification

The release binary must **not** request:

- `CAMERA` (users pick an existing photo; they do not take pictures in-app)
- `RECORD_AUDIO`
- `SYSTEM_ALERT_WINDOW`
- broad storage / `READ_MEDIA_*`

Photo access is only through the system picker when the user taps upload or Studio.

Expected permissions: `INTERNET`, `ACCESS_NETWORK_STATE`.

## Store listing copy (short)

**Title:** wcWIKI

**Short description:** Watercolor encyclopedia, painting references, Studio tools, and community studies.

**Full description:**  
wcWIKI is a watercolor knowledge app. Browse encyclopedia artists, paintings, and articles. Study approved painting references in Studio (values, notan, crop, squint, masses). Publish a finished painting from a reference. Follow other painters. Studio studies stay on the device and belong only to the signed-in account.

## Account / UGC policy answers

- Users can create an account: **Yes**
- Users can delete the account in-app: **Yes** (Settings → Delete account)
- User-generated content: **Yes** (published paintings and comments)
- Users can report content: **Yes** (Report on each painting)
- Users can block/follow: follow is supported; report covers abuse
- Target audience: **18+** or **All ages** with UGC — prefer **18+** if Play asks, because community uploads are public
- Ads: **No**
- Families policy: do **not** enroll in Designed for Families unless you add child-specific controls

## Signing (keep private)

The Play **upload keystore** lives outside git:

- Keystore: `Desktop/wcwiki/keys/wcwiki-upload.jks`
- Alias: `wcwiki-upload`
- Passwords: `Desktop/wcwiki/keys/PLAY-SIGNING-KEEP-PRIVATE.txt`

Back this folder up offline. If the upload key is lost after Play App Signing is enabled, Google can reset it from Play Console. If you never enrolled in Play App Signing and lose the key, you cannot update the app.

Release builds in `mobile/android` read `mobile/android/keystore.properties` (copied from `keys/`, gitignored with the whole `android/` folder).

## Android Studio — generate the Play AAB

1. Uninstall any older sideload (`0.1.3` / `0.1.4` debug-signed) before installing a newly signed APK.
2. Open Android Studio → **File → Open** → `wcwiki/mobile/android`.
3. Let Gradle sync. JDK: Android Studio embedded JBR 17/21 (not Oracle JDK 24).
4. **Build → Generate Signed App Bundle / APK** → **Android App Bundle**.
5. Key store path: `Desktop/wcwiki/keys/wcwiki-upload.jks`.
6. Use the alias and passwords from the private text file.
7. Build variant: **release**.
8. Upload the `.aab` in Play Console → Production / Internal testing.
9. Turn on **Play App Signing** (Google holds the app signing key; you keep the upload key).

Command-line equivalent (same keystore):

```
cd mobile/android
gradlew.bat bundleRelease -PreactNativeArchitectures=arm64-v8a
```

Output: `mobile/android/app/build/outputs/bundle/release/app-release.aab`

## What testers should confirm

1. New account does **not** see another account’s Studio studies or projects on the same phone.
2. Owner can delete a published painting (web and app).
3. Long-press deletes a Studio study / project.
4. Settings → Delete account signs the user out and they cannot log in again.
5. App works without Expo / Metro (release APK).
6. App does not prompt for Camera, Microphone, or All files access.

## Upload artifacts

| File | Use |
|---|---|
| Desktop `wcwiki-0.1.5.apk` | Sideload on a phone for QA (signed with the upload key) |
| Desktop `wcwiki-0.1.5.aab` | Play Console upload |

Do **not** upload a debug-keystore APK to production.
