# Google Play closed testing — wcWIKI answers

Fill Play Console from this sheet. After Portainer re-pull, these URLs must open without a login:

| Form field | URL |
|---|---|
| Privacy policy | https://wcwiki.org/privacy |
| Terms of use | https://wcwiki.org/terms |
| Community guidelines | https://wcwiki.org/community-guidelines |
| Child safety / CSAE standards | https://wcwiki.org/child-safety |
| Account deletion (web) | https://wcwiki.org/account-deletion |

## Identity

| Question | Answer |
|---|---|
| Developer account | Personal: Dr. Dinu Sri Madusanka |
| Who built the app | Dr. Dinu Sri Madusanka |
| Funding | Clossyan Technologies Pvt Ltd |
| Package | `org.wcwiki.app` |
| Child-safety contact | contact@wcwiki.org (use developer account email if Play asks) |

## App access (required — app has login)

Give Google **two** accounts. Never SUPER_ADMIN.

1. **Member** — email/password of a normal user.  
   After sign-in: Community → a painting → ⋯ → Report painting / Report member / Block. On a comment tap **Report**. On a profile: Block and Report member. Settings → Delete account (do not actually delete the tester login).
2. **Community admin** — same email/password, role `COMMUNITY_ADMIN`.  
   Website only: https://wcwiki.org/admin/community  
   Hide painting, delete comment, dismiss, suspend member.

Create that role after deploy: super-admin → Admin → Users → set role **COMMUNITY_ADMIN**.

## UGC / social

| Question | Answer |
|---|---|
| UGC? | **Yes** (paintings, comments, profiles) |
| Users communicate? | **Yes** — comments + follow. **No** chat, IM, video, anonymous/random chat |
| Public sharing? | **Yes** |
| Report content? | **Yes** — painting and comment |
| Report users? | **Yes** |
| Block users? | **Yes** |
| Terms before posting? | **Yes** — register + publish checkboxes |
| Moderation? | **Yes** — human queue |
| CSAE/CSAM? | Forbidden; removed; reported to NCMEC / authority. URL: `/child-safety` |
| Age | Terms: 13+. In Play **target audience: 18 and over only**. Do **not** tick 13–17 or under 13 (avoids Families policy). |
| Incidental sexual content? | Not the purpose of the app. Report + hide if it appears. No “safe search” toggle needed if you declare no sexual UGC as a feature. |
| Ads / IAP | **No** / **No** |

## Data safety (declare accurately)

Collected, **not sold**, encrypted in transit, user can delete:

- Name, email, user IDs — account
- Photos the user **picks** (Studio or publish) — optional; public only if they publish
- App activity — posts, comments, follows, saves, reports
- Approximate diagnostics — none unless Play collects crashes itself (do not declare Firebase Analytics; we don’t use it)

**Shared:** Google (sign-in with Google — name/email/avatar). Cloudflare R2 stores published images. **Not shared** with advertisers.

**Biometrics:** APK may list `USE_BIOMETRIC` from Android Keystore. Declare **not collected**. We do not use fingerprint/face as a product feature.

**Photos permission form:** we use the system picker, **not** `READ_MEDIA_IMAGES`. If Play asks why photos: “User chooses a photo to study in Studio or to publish a painting.”

## Other App content forms

| Form | Answer |
|---|---|
| Ads | No |
| News | No |
| COVID | No |
| Government | No |
| Health | No |
| Financial | No |
| Data safety independent review | No |
| Account deletion | Yes, in-app **and** https://wcwiki.org/account-deletion |
| Content rating (IARC) | User interaction yes; UGC yes; no real gambling; no drugs; violence no. Complete the questionnaire honestly. |
| Store listing | Short desc, full desc, 1024×500 feature graphic, phone screenshots, privacy URL |
| Photos and videos permissions | Photo picker only; no broad gallery access |

## Still required outside this repo

These are **not** missing from code — they are Console / ops steps:

1. **Portainer re-pull** so the URLs above go live (reviewers will open them).
2. **Create COMMUNITY_ADMIN + member tester logins** and paste them in App access.
3. **New AAB 0.1.6 (versionCode 7)** — 0.1.5 does not include Block / Report member / Report comment. Ask to build it before closed-testing review.
4. Uninstall any sideload APK on the test phone, then install from the Play testing link.
5. IARC rating, Data safety form, store graphics — fill in Console, not in Git.

## What we deliberately do not add

- Chat / DMs (would trigger stricter social/dating child-safety and age-gate rules)
- Under-13 / Designed for Families
- Ads, analytics SDKs, camera, microphone
- Automated CSAM classifiers — small UGC community uses report + human review + legal reporting on actual knowledge
