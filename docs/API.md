# wcWIKI Content API v1

Base URL: `https://wcwiki.org/api/v1`

## Authentication

All requests require a Bearer token in the `Authorization` header:

```
Authorization: Bearer wk_your_api_key_here
```

API keys are created by the Super Admin in **Admin → API Keys**. Each key has specific permissions:

| Permission | Description |
|-----------|-------------|
| `read` | List and retrieve resources |
| `write` | Create and update resources |
| `delete` | Delete resources |
| `profiles` | Prepare artist profiles as drafts and send them to review. Works only while the owner of the key is active staff |
| `references` | List, publish and correct painting reference photos, credited to any photographer. Works only while the owner of the key is active staff |

The full API key is only shown once at creation time.

---

## Response Format

All responses follow this shape:

```json
{
  "data": { ... },     // Single item or array
  "total": 100,        // For list endpoints
  "limit": 20,
  "offset": 0
}
```

Error responses:

```json
{
  "error": "Description of the error"
}
```

---

## Artists

### List Artists

```
GET /api/v1/artists?limit=20&offset=0&search=monet
```

**Query Parameters:**
- `limit` (int, max 100, default 20)
- `offset` (int, default 0)
- `search` (string, searches name and nationality)

**Permission:** `read`

### Get Artist

```
GET /api/v1/artists/{id_or_slug}
```

Returns artist with list of their paintings.

**Permission:** `read`

### Create Artist

```
POST /api/v1/artists
Content-Type: application/json

{
  "name": "J.M.W. Turner",           // required
  "bio": "English Romantic painter...",
  "nationality": "British",
  "birthYear": 1775,
  "deathYear": 1851,
  "styles": ["Watercolor", "Romanticism"],
  "image": "/uploads/artists/turner.webp",
  "website": "https://example.com",
  "socialLinks": { "instagram": "@turner" },
  "references": [{"title": "Wikipedia", "url": "..."}]
}
```

Slug is auto-generated from `name`.

**Permission:** `write`

### Update Artist

```
PATCH /api/v1/artists/{id}
Content-Type: application/json

{
  "bio": "Updated biography text...",
  "styles": ["Watercolor", "Romanticism", "Landscape"]
}
```

**Updatable fields:** `name`, `bio`, `nationality`, `birthYear`, `deathYear`, `styles`, `image`, `website`, `socialLinks`, `references`

**Permission:** `write`

### Delete Artist

```
DELETE /api/v1/artists/{id}
```

**Warning:** Also deletes all paintings by this artist (cascade).

**Permission:** `delete`

---

## Paintings

### List Paintings

```
GET /api/v1/paintings?limit=20&offset=0&search=sunset&artistId=clxyz123
```

**Query Parameters:**
- `limit`, `offset`, `search` (title/medium)
- `artistId` — filter by artist

**Permission:** `read`

### Get Painting

```
GET /api/v1/paintings/{id_or_slug}
```

**Permission:** `read`

### Create Painting

```
POST /api/v1/paintings
Content-Type: application/json

{
  "title": "The Fighting Temeraire",  // required
  "artistId": "clxyz123",             // required
  "description": "Oil on canvas...",
  "medium": "Watercolor",
  "surface": "Paper",
  "width": 91.4,
  "height": 122.0,
  "year": 1839,
  "tags": ["seascape", "ship"],
  "images": ["/uploads/paintings/temeraire.webp"],
  "sourceUrl": "https://example.com/source",
  "attribution": "Public domain"
}
```

**Permission:** `write`

### Update Painting

```
PATCH /api/v1/paintings/{id}
Content-Type: application/json

{
  "description": "Updated description...",
  "tags": ["seascape", "ship", "sunset"]
}
```

**Updatable fields:** `title`, `description`, `medium`, `surface`, `width`, `height`, `year`, `tags`, `images`, `sourceUrl`, `attribution`

**Permission:** `write`

### Delete Painting

```
DELETE /api/v1/paintings/{id}
```

**Permission:** `delete`

---

## Articles

### List Articles

```
GET /api/v1/articles?limit=20&offset=0&search=technique&status=APPROVED
```

**Query Parameters:**
- `limit`, `offset`, `search` (title/tags)
- `status` — `DRAFT`, `PENDING`, `APPROVED`, `REJECTED`

**Permission:** `read`

### Get Article

```
GET /api/v1/articles/{id_or_slug}
```

**Permission:** `read`

### Create Article

```
POST /api/v1/articles
Content-Type: application/json

{
  "title": "Watercolor Techniques for Beginners",  // required
  "body": "<p>Rich HTML content...</p>",            // required
  "coverImage": "/uploads/articles/cover.webp",
  "tags": ["technique", "beginner"],
  "excerpt": "A comprehensive guide to...",
  "language": "en",
  "status": "APPROVED",
  "references": [{"title": "Source", "url": "..."}]
}
```

Articles default to `DRAFT` status. Set `status: "APPROVED"` to publish immediately.

**Embedding images in article body:** Use standard HTML `<img>` tags in the `body` field:

```html
<figure>
  <img src="/uploads/articles/my-image.webp" alt="Description" style="max-width:100%;" />
  <figcaption>Caption text</figcaption>
</figure>
```

Upload the image first via `POST /api/v1/upload`, then use the returned `url` in your HTML.

**Permission:** `write`

### Update Article

```
PATCH /api/v1/articles/{id}
Content-Type: application/json

{
  "body": "<p>Updated content...</p>",
  "coverImage": "/uploads/articles/new-cover.webp",
  "status": "APPROVED"
}
```

Setting `status` to `APPROVED` auto-sets `publishedAt`.

**Updatable fields:** `title`, `body`, `coverImage`, `tags`, `excerpt`, `language`, `references`, `status`

**Permission:** `write`

### Delete Article

```
DELETE /api/v1/articles/{id}
```

**Permission:** `delete`

---

## Media / Upload

### Upload Image

Upload an image file from your local machine. Returns the hosted URL.

```
POST /api/v1/upload
Content-Type: multipart/form-data

Form fields:
  file       — (required) The image file (JPEG, PNG, WebP, GIF, AVIF, max 10MB)
  subfolder  — (optional) Where to store: "paintings", "articles", "general", "profiles" (default: "general")
  alt        — (optional) Alt text for the image
```

**Response (201):**

```json
{
  "data": {
    "id": "clxyz123",
    "url": "/uploads/paintings/my-image_1711234567890.webp",
    "width": 800,
    "height": 600,
    "size": 45230,
    "format": "webp"
  }
}
```

Images are automatically converted to WebP, resized to max 2000px width, quality 80.

**Permission:** `write`

**Example (curl):**

```bash
curl -X POST http://your-server/api/v1/upload \
  -H "Authorization: Bearer wk_your_key" \
  -F "file=@/path/to/painting.jpg" \
  -F "subfolder=paintings" \
  -F "alt=Sunset watercolor painting"
```

**Example (Node.js):**

```javascript
import fs from 'fs';

const form = new FormData();
const blob = new Blob([fs.readFileSync('painting.jpg')], { type: 'image/jpeg' });
form.append('file', blob, 'painting.jpg');
form.append('subfolder', 'paintings');
form.append('alt', 'Sunset watercolor');

const res = await fetch('http://your-server/api/v1/upload', {
  method: 'POST',
  headers: { 'Authorization': 'Bearer wk_your_key' },
  body: form,
});
const { data } = await res.json();
console.log(data.url); // /uploads/paintings/painting_1711234567890.webp
```

### List Uploaded Media

```
GET /api/v1/upload?limit=20&offset=0&subfolder=paintings
```

**Query Parameters:**
- `limit` (int, max 100, default 20)
- `offset` (int, default 0)
- `subfolder` — filter by folder (e.g., `paintings`, `articles`, `general`)

**Response:**

```json
{
  "data": [
    {
      "id": "clxyz123",
      "url": "/uploads/paintings/image_123.webp",
      "filename": "original-name.jpg",
      "alt": "Description",
      "width": 800,
      "height": 600,
      "size": 45230,
      "format": "webp",
      "subfolder": "paintings",
      "createdAt": "2026-03-28T10:00:00.000Z"
    }
  ],
  "total": 7,
  "limit": 20,
  "offset": 0
}
```

**Permission:** `read`

### Delete Media

```
DELETE /api/v1/media/{id}
```

Deletes the media file from storage and removes the database record.

**Permission:** `delete`

---

Manage translations for artists, paintings, and articles. Supports manual and machine (Google Translate) translation.

**Translation statuses:** `MACHINE`, `IN_REVIEW`, `APPROVED`, `REJECTED`

**Translatable fields per entity type:**
- **ARTIST:** `name`, `bio`
- **PAINTING:** `title`, `description`
- **ARTICLE:** `title`, `excerpt`, `body`

### List Translations

```
GET /api/v1/translations?entityType=ARTICLE&locale=si&status=APPROVED&limit=20&offset=0
```

**Query Parameters:**
- `entityType` — `ARTIST`, `PAINTING`, or `ARTICLE`
- `entityId` — filter by specific entity ID
- `locale` — language code (e.g., `si` for Sinhala)
- `status` — `MACHINE`, `IN_REVIEW`, `APPROVED`, `REJECTED`
- `limit` (int, max 100, default 20)
- `offset` (int, default 0)

**Permission:** `read`

### Get Translation

```
GET /api/v1/translations/{id}
```

Returns a single translation record with translator and reviewer info.

**Permission:** `read`

### Create/Update Translations (Manual)

```
POST /api/v1/translations
Content-Type: application/json

{
  "entityType": "ARTICLE",
  "entityId": "clxyz123",
  "locale": "si",
  "translations": {
    "title": "ජල වර්ණ පින්තාරු කිරීමේ ඉතිහාසය",
    "excerpt": "පැරණි අත්පිටපත් සිට නවීන..."
  }
}
```

**Required fields:** `entityType`, `entityId`, `locale`, `translations`

Translations are saved with status `IN_REVIEW` and need admin approval before they appear on the public site.

Segment keys (`body_0`, `body_1`, ...) are supported for paragraph-level article body translations.

**Permission:** `write`

### Create Translations (Machine)

```
POST /api/v1/translations
Content-Type: application/json

{
  "entityType": "ARTICLE",
  "entityId": "clxyz123",
  "locale": "si",
  "useMachine": true
}
```

Automatically translates all fields using Google Translate. Saved with status `MACHINE`.

**Permission:** `write`

### Update Translation

```
PATCH /api/v1/translations/{id}
Content-Type: application/json

{
  "value": "Updated translation text...",
  "status": "APPROVED"
}
```

**Updatable fields:** `value`, `status`

Setting status to `APPROVED` or `REJECTED` auto-sets `reviewedAt`.

**Permission:** `write`

### Delete Translation

```
DELETE /api/v1/translations/{id}
```

**Permission:** `delete`

### Example: Machine translate + approve (Node.js)

```javascript
const API = 'http://your-server/api/v1';
const KEY = 'wk_your_key';
const headers = { 'Authorization': `Bearer ${KEY}`, 'Content-Type': 'application/json' };

// 1. Machine translate an article to Sinhala
const result = await (await fetch(`${API}/translations`, {
  method: 'POST',
  headers,
  body: JSON.stringify({
    entityType: 'ARTICLE',
    entityId: 'clxyz123',
    locale: 'si',
    useMachine: true,
  }),
})).json();
console.log('Translated:', result.data);

// 2. List machine translations for review
const list = await (await fetch(
  `${API}/translations?entityType=ARTICLE&entityId=clxyz123&locale=si&status=MACHINE`,
  { headers }
)).json();

// 3. Approve a translation
for (const t of list.data) {
  await fetch(`${API}/translations/${t.id}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'APPROVED' }),
  });
}
```

---

## Rate Limits

Currently no rate limits are enforced. Be respectful with usage.

## MeiliSearch Sync

All create/update/delete operations on Artists, Paintings, and Articles automatically sync to MeiliSearch for instant search indexing.

## Error Codes

| Code | Meaning |
|------|---------|
| 400 | Bad request (missing required fields) |
| 401 | Invalid or missing API key |
| 403 | Missing required permission |
| 404 | Resource not found |
| 500 | Internal server error |

---

## Common Workflows

### Upload an image and attach it to a painting

```bash
# Step 1: Upload the image
curl -X POST http://your-server/api/v1/upload \
  -H "Authorization: Bearer wk_your_key" \
  -F "file=@sunset-painting.jpg" \
  -F "subfolder=paintings" \
  -F "alt=Sunset over the sea"
# Returns: { "data": { "url": "/uploads/paintings/sunset_123.webp", ... } }

# Step 2: Attach it to the painting
curl -X PATCH http://your-server/api/v1/paintings/PAINTING_ID \
  -H "Authorization: Bearer wk_your_key" \
  -H "Content-Type: application/json" \
  -d '{"images": ["/uploads/paintings/sunset_123.webp"]}'
```

### Upload an image and set it as article cover + inline

```bash
# Step 1: Upload
curl -X POST http://your-server/api/v1/upload \
  -H "Authorization: Bearer wk_your_key" \
  -F "file=@brushes.jpg" \
  -F "subfolder=articles"
# Returns: { "data": { "url": "/uploads/articles/brushes_123.webp", ... } }

# Step 2: Set as cover image
curl -X PATCH http://your-server/api/v1/articles/ARTICLE_ID \
  -H "Authorization: Bearer wk_your_key" \
  -H "Content-Type: application/json" \
  -d '{"coverImage": "/uploads/articles/brushes_123.webp"}'

# Step 3: Insert into article body (include existing body + new img)
curl -X PATCH http://your-server/api/v1/articles/ARTICLE_ID \
  -H "Authorization: Bearer wk_your_key" \
  -H "Content-Type: application/json" \
  -d '{"body": "<figure><img src=\"/uploads/articles/brushes_123.webp\" /></figure><p>Rest of article...</p>"}'
```

### Create a full article with images (Node.js)

```javascript
import fs from 'fs';

const API = 'http://your-server/api/v1';
const KEY = 'wk_your_key';
const headers = { 'Authorization': `Bearer ${KEY}` };

// 1. Upload cover image
const form = new FormData();
form.append('file', new Blob([fs.readFileSync('cover.jpg')], { type: 'image/jpeg' }), 'cover.jpg');
form.append('subfolder', 'articles');
const upload = await (await fetch(`${API}/upload`, { method: 'POST', headers, body: form })).json();

// 2. Create article with cover and inline image
const article = await (await fetch(`${API}/articles`, {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'My Article',
    coverImage: upload.data.url,
    body: `<h2>Introduction</h2><p>Text here...</p>
           <figure><img src="${upload.data.url}" alt="Cover" style="max-width:100%" /></figure>
           <p>More text...</p>`,
    tags: ['watercolor', 'tutorial'],
    status: 'APPROVED',
  }),
})).json();

console.log('Created:', article.data.slug);
```

---

# Painting references (staff only)

The first three accept the website session of staff, or an API key with the `references` permission.

| Method | Path under `/api/admin/painting-references` | Notes |
|---|---|---|
| GET | `/` | Every photo with status, credit and place |
| POST | `/` | Form data: `file` (10 MB at most) and `details`, JSON with `title`, `credit`, `category`, and optional `description`, `tags`, `country`, `city`, `takenAt`, `creditUrl`. Visible at once. The same title and credit again gives 409 |
| PUT | `/{id}` | Any of the same details as JSON |
| PATCH | `/{id}` | Session only: `{ action: "approve" }` or `{ action: "reject", reason }` |
| DELETE | `/{id}` | Session of a main admin only. Also deletes the picture files |

# Artist profiles (staff only)

These routes use the website session. The routes that read, create and change profiles, sources, facts, evidence and images also accept an API key with the `profiles` permission whose owner is active staff. A key cannot approve facts, publish, delete, or add images with the rights `ARTIST_PROVIDED` or `PERMITTED`. They answer 401 without a session and 403 unless the account is `APPROVER` or `SUPER_ADMIN`. Success is `{ data }`. Failure is `{ error, reasons? }`. An ID that belongs to another profile gives 404.

| Method | Path under `/api/admin/profiles` | Notes |
|---|---|---|
| GET | `/` | All profiles with `live`, and `facts` and `blocked` counts |
| POST | `/` | `{ artistId }` or `{ name, kind }`. `kind` is `LIVING` or `HISTORICAL` |
| GET | `/{id}` | Sources, images, facts with evidence and `verdict`, `live`, and `problems` that stop publishing |
| PATCH | `/{id}` | Any of `name`, `kind`, `summary`, `biography`, `questions`, `state` (`DRAFT` or `IN_REVIEW`). Optional `before` holds the text the writer started from: 409 if it was replaced since. Text names a source as `[source:<id>]` |
| DELETE | `/{id}` | Removes the profile, its history and its image files. 409 while the page is public |
| POST | `/{id}/publish` | `{ seen }`, the `updatedAt` of the profile on screen. Makes the profile public. 409 when it is not in review, has changed or, with `reasons`, is not ready |
| DELETE | `/{id}/publish` | `{ reason }`. Takes the page down and restores the artist details from before |
| POST | `/{id}/sources` | `level` (`OFFICIAL`, `BOOK`, `PRESS`, `ARTIST`, `LEAD`), `title`, `readAt`, and `url` or `isbn`. Optional `publisher`, `author`, `publishedOn`, `archivedUrl`, `originGroup`. The same page, the same book, or a shared `originGroup` (another source's ID or any name) counts as one source |
| PATCH / DELETE | `/{id}/sources/{sourceId}` | DELETE gives 409 while the text uses the source |
| POST | `/{id}/facts` | `{ kind, value }`. The fields of each kind are in `src/lib/profiles/values.ts` |
| PATCH / DELETE | `/{id}/facts/{factId}` | One of `{ value }`, `{ position }`, `{ status }`. Approving also needs `seen`, the `updatedAt` of the profile on screen, and gives 409 when the profile has changed or, with `reasons`, when sources are missing. |
| POST | `/{id}/facts/approve` | `{ seen }`. Approves every proposed fact that has enough sources. Staff only, never a key |
| POST | `/{id}/facts/{factId}/evidence` | `sourceId`, `stance` (`SUPPORTS` or `CONTRADICTS`), `quote`. Optional `locator`, `otherValue`, `originalRecord` |
| DELETE | `/{id}/facts/{factId}/evidence/{evidenceId}` | |
| POST | `/{id}/images` | Form data: `file` (10 MB at most) and `details` as JSON. 409 after 8 commentary paintings or 1 commentary portrait. A commentary portrait needs a credit and `sourceUrl`, not a note |
| PATCH / DELETE | `/{id}/images/{imageId}` | The right cannot change. Remove the image and add it again. `{ cover }` alone chooses the page header: a free painting at least 1200 px wide |
| PUT | `/{id}/images/{imageId}` | Form data: `file`, a larger copy of the same picture. The image keeps its ID and details. Visitors see the old file until the next publish. 400 when it is not larger or has another shape |

Visitors report problems, and staff answer them:

| Method | Path | Notes |
|---|---|---|
| GET | `/api/artists/{slug}/card` | Public. The 1200 by 630 JPEG for link previews. 404 without a published page |
| GET | `/api/artists/{slug}/pdf` | Public. The published page as an A4 PDF. 404 without a published page |
| POST | `/api/profile-reports` | No session needed. `{ slug, kind, message, name?, email? }`. `kind` is `MISTAKE`, or `REMOVE_IMAGE` with `imageId` and `email`, which hides a commentary image at once unless staff already kept it. 429 after 5 mistakes or 16 removal requests an hour from one address, or, for mistakes only, while 20 are open on one page |
| GET | `/api/admin/profile-reports` | Staff only. Open reports, oldest first |
| PATCH | `/api/admin/profile-reports/{id}` | Staff only. `{ action }`: `close` for a mistake, `keep` or `remove` for an image |

Artists claim a page about them, and staff answer:

| Method | Path | Notes |
|---|---|---|
| POST | `/api/artist-claims` | Any member. `{ artistId, proof, proofUrl, correction?, message?, confirmed: true }`. `proof` is `WEBSITE_CODE`, `ACCOUNT_MESSAGE`, `WEBSITE_EMAIL` or `REPRESENTATIVE`, which needs a `message`. 409 when the page has an owner or the account already keeps one |
| GET | `/api/artist-claims` | Staff only. Open claims, oldest first. `?answered=true` gives the last 100 answered. `?mine=true` gives any member the state of their own last claim |
| PATCH | `/api/artist-claims/{id}` | Staff only. `{ action: "approve" }` or `{ action: "decline", note }`. Approving needs a published page of a living artist without an owner. Staff cannot approve their own claim |
| DELETE | `/api/artist-claims/{id}` | Staff only. `{ reason }`. Ends the verification. What the artist added disappears from the page |
| GET | `/api/admin/profiles/{id}/owner` | Staff only. Who keeps the page, their paintings and recent changes, or null |
| POST | `/api/admin/profiles/{id}/undo` | Staff only. `{ changeId }` undoes a change by the artist |
| GET | `/api/admin/artist-requests` | Staff only. Open requests, oldest first, with `dueAt` (7 days) and `late` |
| PATCH | `/api/admin/artist-requests/{id}` | Staff only. `{ action: "accept" \| "decline", answer? }`. Declining needs an answer. Accepting changes only the draft |

A verified artist edits their own part. The page comes from the session, so no route takes its ID. 403 when the account keeps no page, and 429 after 60 changes an hour:

| Method | Path under `/api/my-page` | Notes |
|---|---|---|
| GET | `/` | The artist's part, paintings, facts, requests and last 50 changes |
| PATCH | `/` | `{ part, before }`. `part` is `{ statement, links, workshops, contact }`. `before` is the part the editor started from: 409 when it is no longer the saved one |
| POST | `/paintings` | Form data: `file`, `title`, `year`, `note`, `permission=yes`. 24 paintings at most |
| PATCH / DELETE | `/paintings/{id}` | `{ title, year, note }`, `{ cover }` or `{ move: "earlier" \| "later" }`. A removed painting is kept for 30 days so that it can be restored |
| POST | `/undo` | `{ changeId }` |
| POST | `/requests` | `{ kind: "NEW_FACT", factKind, value, message?, proofUrl? }` or `{ kind: "DISPUTE", factId, message, proofUrl? }`. 30 open at most |

While an artist has a published profile or a connected account, `/api/edits`, approving an older proposal, and `PATCH` or `DELETE /api/v1/artists/{id}` answer 409.

---

# wcWIKI App API (mobile)

Base URL: `https://wcwiki.org/api/v1/app`

This is the **consumer** API used by the Expo mobile app. It is separate from the CMS Content API above.

- **Do not** put a `wk_` API key in the mobile app.
- Public encyclopedia reads require **no** authentication.
- The mobile app must **not** connect to PostgreSQL. It only calls this HTTPS API.
- The **website** uses the same tables and, from the browser, the same `/api/v1/app/*` mutation routes via the NextAuth session cookie (no JWT required on wcwiki.org). Profiles, published works, saved references, and community appreciates stay in sync.

## Response shape

```json
{
  "data": {},
  "page": { "nextCursor": "20", "hasMore": true, "total": 41, "limit": 20, "offset": 0 }
}
```

Errors:

```json
{
  "error": {
    "code": "REFERENCE_NOT_FOUND",
    "message": "This painting reference was not found.",
    "fieldErrors": null
  }
}
```

## Public endpoints

| Method | Path | Notes |
|--------|------|-------|
| GET | `/home` | Stats, featured approved reference, 2 articles, 2 catalog paintings, 2 community paintings |
| GET | `/references` | Approved painting references. Query: `limit`, `cursor`, `q`, `chip` (`For You`, `Landscape`, `Urban`, `Flowers`, `Portrait`) |
| GET | `/references/{id_or_slug}` | Single approved reference |
| GET | `/articles` | Approved articles |
| GET | `/articles/{id_or_slug}` | Includes `bodyText` |
| GET | `/artists` | Artist encyclopedia records |
| GET | `/artists/{id_or_slug}` | Includes paintings |
| GET | `/paintings` | Catalog artworks |
| GET | `/paintings/{id_or_slug}` | Single artwork |
| GET | `/search?q=` | Grouped results: articles, references, artists, paintings |
| GET | `/suggest?q=` | Past-query auto-suggest (same rules as the website) |
| GET | `/community?tab=` | Public community paintings. `tab`: `featured`, `recent`, `following` (paintings by members you follow; empty if unsigned) |
| GET | `/community/{id_or_slug}` | Single published community painting. Includes `appreciated`/`saved` and author `youFollow` when signed in |
| GET | `/community/{id_or_slug}/comments` | Public comments on a painting |
| GET | `/members/{username}` | Public member profile + published works. Includes `followersCount`, `followingCount`, `youFollow`, `isSelf`. Never includes Studio projects |
| GET | `/members/{username}/followers` | People who follow this member |
| GET | `/members/{username}/following` | People this member follows |
| GET | `/references/{id_or_slug}/paintings` | Community paintings of that approved reference, ranked by `appreciateCount` desc |

## Auth endpoints (mobile JWT)

These share the same `User` table as the website. They do **not** use NextAuth cookies or `wk_` keys.

| Method | Path | Notes |
|--------|------|-------|
| POST | `/auth/register` | `{ name, email, password, username? }` → `{ user, accessToken, refreshToken, expiresIn }` |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/google` | `{ idToken }` from Google. Audience must match `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_ID_ANDROID` |
| POST | `/auth/refresh` | `{ refreshToken }` rotates tokens |
| POST | `/auth/logout` | `{ refreshToken }` revokes the refresh token |
| GET | `/me` | Bearer access token required |
| PATCH | `/me` | Update name, username, bio, country, interests |
| GET | `/me/saves` | Saved approved painting references |
| POST | `/references/{id_or_slug}/save` | Save |
| DELETE | `/references/{id_or_slug}/save` | Unsave |
| POST | `/media` | Multipart `file`. Stores under `/uploads/community/`. 10/hour |
| POST | `/community` | Publish `{ title, note?, imagePath, thumbnailPath?, referenceId?, techniques? }` |
| POST / DELETE | `/community/{id}/appreciate` | Appreciate |
| POST / DELETE | `/community/{id}/save` | Save community painting |
| POST | `/community/{id}/report` | `{ reason }` (`spam`, `not-watercolor`, `inappropriate`, `copyright`, `other`) |
| GET | `/me/artworks` | Own published/unlisted paintings |
| GET | `/me/community-saves` | Saved community paintings |
| GET | `/me/following` | Members you follow |
| GET | `/me/followers` | Members who follow you |
| GET / PATCH | `/me/notifications` | Same Notification table as the website bell. PATCH marks all read |
| POST / DELETE | `/members/{username}/follow` | Follow or unfollow a member |
| POST | `/community/{id}/comments` | `{ body }` up to 1000 chars |
| DELETE | `/community/{id}/comments?commentId=` | Own comment, or the painting author |
| DELETE | `/community/{id}` | Owner only. Removes the painting from Community and reference galleries |
| DELETE | `/me` | Deletes community content and anonymizes the account (Play account-deletion requirement) |

Access tokens last 15 minutes. Refresh tokens last 30 days and are stored hashed.

Image URLs in responses are absolute (`https://wcwiki.org/...` or `https://images.wcwiki.org/...`).

