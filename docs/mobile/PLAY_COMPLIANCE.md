# Google Play closed testing — wcWIKI answers

Use this while filling Play Console policy forms. Privacy URL: `https://wcwiki.org/privacy`. Terms: `https://wcwiki.org/terms`. Guidelines: `https://wcwiki.org/community-guidelines`.

## Identity

| Question | Answer |
|---|---|
| Developer account | Personal: Dr. Dinu Sri Madusanka |
| Who built the app | Dr. Dinu Sri Madusanka |
| Funding | Clossyan Technologies Pvt Ltd |
| Package | `org.wcwiki.app` |
| Contact / child-safety POC | contact@wcwiki.org |

## What the app is

Watercolor encyclopedia + Studio study tools + public community (publish a painting, follow, comment, appreciate, save). **No ads, no IAP, no chat/DMs.**

## App access (reviewers)

Play will ask for a login because the app requires an account for community.

1. After this web deploy, on **Users** (`/admin/users`) as super admin, set one member to role **COMMUNITY_ADMIN**.
2. In Play Console → App content → App access:
   - **Regular tester account** (email/password of a normal member) so they can publish, comment, follow, report, and block.
   - **Instructions:** After signing in, open Community. On a painting tap ⋯ → Report painting / Report member / Block member. Long-press a comment to report it. On a profile: Block and Report member.
   - **Moderation account:** same site, sign in as COMMUNITY_ADMIN on **https://wcwiki.org/admin/community** (website, not inside the APK). They can hide paintings, delete comments, dismiss reports, or suspend members.

Do **not** give Play reviewers SUPER_ADMIN. That role can change CMS, backups, and other users’ roles.

## User-generated content form

| Question | Answer |
|---|---|
| Does the app contain UGC? | **Yes** — paintings, comments, profiles, follows |
| Users can communicate? | **Yes** — comments and follow. **No** chat, IM, or video calls |
| Users can share publicly? | **Yes** — published paintings and comments |
| In-app reporting of content? | **Yes** — paintings and comments |
| In-app reporting of users? | **Yes** |
| In-app blocking of users? | **Yes** — hides their posts both ways and drops follows |
| Published terms that forbid objectionable content? | **Yes** — Terms + Community Guidelines, accepted before register/publish |
| Moderation? | **Yes** — community admin queue; hide work, delete comments, suspend |
| CSAM / child sexual exploitation? | Forbidden; removed; reported to NCMEC / relevant authority |
| Age | **13+**. Not directed to children. Do not check Designed for Families |
| Incidental sexual content? | Not the purpose of the app. If it appears, users report it; staff hide it. Default community feed is watercolor paintings only |

## Data safety (short)

No sale of data. No ads. HTTPS only.

Collected for app functionality: name, email, user IDs, photos the user picks, app activity (posts, follows, saves, reports). Photos are public only if the user publishes. Users can delete the account in Settings.

Permissions in the release AAB: `INTERNET`, `NETWORK_STATE`. No Camera / Mic / all-files storage.

## Other common declarations

| Form | Answer |
|---|---|
| Ads | No |
| In-app purchases | No |
| Financial features | No |
| Health | No |
| Government | No |
| News | No |
| COVID | No |
| Target audience | 18+ preferred if asked (UGC). Minimum 13 by terms. Do not include under-13 |
| Photos/videos permission | Photo picker only; no broad gallery permission |
| Account deletion | Yes, in-app |
| Data encryption in transit | Yes |

## After you pull this web image

1. Portainer re-pull so `/privacy`, `/community-guidelines`, report/block APIs, and `/admin/community` exist.
2. Create the COMMUNITY_ADMIN reviewer user.
3. Upload a **new AAB (0.1.6 / versionCode 7)** for closed testing so in-app Block / Report member / Report comment are in the binary Play reviews.
4. Point Privacy policy in the store listing at `https://wcwiki.org/privacy`.
