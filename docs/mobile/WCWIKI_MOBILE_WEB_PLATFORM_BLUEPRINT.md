# wcWIKI Mobile + Web Platform Blueprint

**Document purpose:** Long-term product, UX, architecture, data, API, synchronization, community, contribution, and phased implementation blueprint for wcWIKI.

**Primary audience:** Coding agents, product designers, mobile/web developers, backend developers, and future contributors.

**Status:** Master blueprint / source of direction  
**Initial delivery target:** Android first  
**Future clients:** iOS and Next.js web  
**Core rule:** Build a small V1 without making architectural choices that block the long-term community platform.

---

# 1. Executive Summary

wcWIKI should be developed as **the home of watercolor**, not as a small reference utility and not as a generic social network.

The platform should eventually connect:

1. **Watercolor knowledge**
2. **Painting references**
3. **Artist study tools**
4. **Personal painting projects**
5. **Artist identities and profiles**
6. **Community artwork**
7. **Learning and practice**
8. **Community contributions**
9. **Peer review and curation**
10. **Search and discovery across the entire watercolor ecosystem**

The initial Android application must remain clean and simple. However, the database, APIs, authentication model, content model, navigation model, and object relationships must be designed so that future versions can grow into a large worldwide watercolor community without requiring a total rebuild.

The permanent mobile navigation should therefore be:

**Home | Discover | Studio | Community | You**

The permanent product loop is:

**Discover → Learn → Reference → Study → Paint → Share → Connect → Contribute → wcWIKI becomes better → Discover**

The web application and mobile applications must operate on a **single platform backend and shared data model**. Changes made on the Android app, iOS app, or Next.js website should ultimately be reflected everywhere.

---

# 2. Product North Star

## 2.1 Long-term vision

Build the world's most useful watercolor-specific knowledge, learning, reference, creation, and artist community platform.

A user should eventually be able to:

- Learn a watercolor concept.
- Explore artists and master paintings.
- Find a legally usable painting reference.
- Study the reference with artist-specific tools.
- Create a painting project.
- Record value studies, palettes, notes, and work-in-progress.
- Finish the painting.
- Publish the painting and its process.
- Connect with other watercolor artists.
- Learn from how other artists approached similar subjects.
- Contribute references or verified knowledge.
- Participate in challenges and discussions.
- Build a meaningful artist profile.
- Help improve wcWIKI itself.

The platform must feel watercolor-specific at every stage.

## 2.2 Product positioning

Recommended positioning:

> **wcWIKI — The Home of Watercolor**

Supporting idea:

> Learn. Discover. Study. Paint. Share. Contribute.

Existing wcWIKI principles such as **Artists Building for Artists**, peer review, human verification, and accessible knowledge should remain central to the brand.

## 2.3 What wcWIKI is not

wcWIKI should not become:

- A generic image editor.
- A clone of Instagram.
- A generic LMS.
- A random AI art application.
- A Pinterest clone.
- A generic social network that happens to contain watercolor images.
- A marketplace-first product.
- A feature collection with no coherent user journey.
- An encyclopedia wrapped in a mobile WebView.

Every major feature should answer at least one of these questions:

- Does it help someone learn watercolor?
- Does it help someone find useful watercolor knowledge or inspiration?
- Does it help someone study or create a watercolor painting?
- Does it help watercolor artists meaningfully connect?
- Does it help improve the shared watercolor knowledge/reference ecosystem?

If not, it probably does not belong in the core product.

---

# 3. Foundational Product Principles

## 3.1 Simple surface, deep system

The interface should remain simple even when the platform becomes technically sophisticated.

Do not expose database taxonomy, moderation complexity, graph relationships, or system internals directly to normal users.

## 3.2 Artwork first

Large imagery should dominate screens where artwork or references matter.

Avoid dense dashboards, excessive cards, unnecessary borders, and decorative UI.

## 3.3 Human-verified knowledge remains a trust layer

Community contribution does not mean uncontrolled publishing.

Knowledge contributions should follow:

**Draft → Submit → Review → Revision if needed → Verified/Published**

Community artwork may publish more freely, but encyclopedia knowledge and approved references require stronger validation.

## 3.4 Community should revolve around making and learning

Social behavior should be designed around:

- Artwork
- Painting process
- References
- Techniques
- Studies
- Questions
- Critique
- Challenges
- Contributions

Do not optimize the product around empty engagement mechanics.

## 3.5 Every object should connect to useful next actions

Examples:

- Technique article → **Try a study**
- Reference → **Open in Studio**
- Studio study → **Attach to Project**
- Project → **Publish Painting Journey**
- Artwork → **View Reference**
- Artwork → **View Techniques**
- Artist → **View Works**
- Pigment → **View Paintings Using This**
- Reference → **View Community Paintings Made From This**
- Knowledge article → **Related community discussions**

## 3.6 Build entities, not pages

Do not model the platform as a collection of website pages.

Model persistent entities such as:

- User
- Member Profile
- Encyclopedic Artist
- Article
- Technique
- Reference
- Catalog Artwork
- Community Artwork
- Painting Project
- Study
- Palette
- Collection
- Comment
- Contribution
- Review
- Challenge

Pages and app screens are simply different views of these entities.

## 3.7 API-first cross-platform behavior

The web and mobile apps must not maintain separate business logic.

The backend should expose stable application services through versioned APIs.

---

# 4. Platform Pillars

The long-term platform has five product pillars.

## 4.1 Learn

Contains:

- Encyclopedia articles
- Techniques
- Materials
- Pigments
- Paper
- Brushes
- Composition
- Color theory
- Value
- Water control
- Artist biographies
- Historical movements
- Master paintings
- Short learning paths
- Guided studies
- Glossary

## 4.2 Discover

Contains:

- Painting references
- Artists
- Master artworks
- Community artworks
- Knowledge
- Collections
- Themes
- Subjects
- Techniques
- Trending/featured community content
- Challenges
- Search

## 4.3 Create

Primarily delivered through **Studio** and **Painting Projects**.

Examples:

- Crop/composition
- Grid
- Grayscale
- Value simplification
- Notan
- Color picker
- Palette extraction
- Flip
- Perspective guides
- Shape simplification
- Color temperature analysis
- Pigment/palette tools
- Future AI-assisted study tools
- Project notes
- WIP photos
- Painting journey

## 4.4 Connect

Contains:

- Profiles
- Following
- Artwork
- Appreciation/reactions
- Comments
- Critique
- Challenges
- Groups
- Discussions
- Events
- Local communities
- Exhibitions
- Mentors/teachers
- Notifications

## 4.5 Contribute

Contains:

- Reference uploads
- Knowledge submissions
- Corrections
- Citations/sources
- Artist information
- Translations
- Metadata improvements
- Curation
- Peer review
- Moderation
- Community reporting

---

# 5. Core Product Flywheel

The desired behavior is:

```text
DISCOVER
   ↓
LEARN
   ↓
FIND REFERENCE
   ↓
STUDY
   ↓
PAINT
   ↓
SHARE
   ↓
CONNECT
   ↓
CONTRIBUTE
   ↓
wcWIKI BECOMES MORE USEFUL
   ↓
MORE DISCOVERY
```

A successful feature should ideally strengthen this flywheel.

---

# 6. Primary User Types

Do not force these into rigid account roles. Most are behavioral personas.

## 6.1 Beginner

Needs:

- Simple learning
- Reference ideas
- Guided exercises
- Clear tools
- Encouragement
- Safe community exposure

## 6.2 Learning artist

Needs:

- Deeper technique content
- Value/composition tools
- Project tracking
- Useful critique
- Saved collections

## 6.3 Practicing artist

Needs:

- Good references
- Studio utilities
- Publishing
- Artist profile
- Community network
- Process documentation

## 6.4 Professional artist

Needs:

- Portfolio-quality profile
- Recognition
- Technical contribution
- Education/mentorship potential
- Events/exhibitions later
- Verified identity later

## 6.5 Teacher

Needs:

- Shareable learning content
- Demonstrations
- Guided exercises
- Collections
- Student references
- Challenges/classes later

## 6.6 Reference contributor / photographer

Needs:

- Upload workflow
- Permission/license control
- Attribution
- Usage information
- Approval status

## 6.7 Knowledge contributor

Needs:

- Drafts
- Sources
- Submission workflow
- Reviewer feedback
- Contribution history

## 6.8 Curator / reviewer

Needs:

- Review queues
- Metadata tools
- Revision requests
- Audit history

---

# 7. Permanent Mobile Information Architecture

Use five primary bottom navigation destinations:

```text
Home | Discover | Studio | Community | You
```

These should remain stable across versions.

Do not add more bottom tabs as new features appear.

---

# 8. Home

## 8.1 Purpose

Home is a personalized launch surface, not a content category.

It should answer:

> What is the most useful thing for this artist to do now?

## 8.2 V1 Home modules

Possible order:

1. Greeting / identity
2. Continue learning
3. Reference for you
4. Quick study
5. Featured article/artist
6. Selected community artwork
7. Recent project
8. Recently saved item

Only show modules with real content.

## 8.3 Future Home modules

- Continue painting
- Following activity
- Weekly challenge
- Recommended artist
- Recommended technique
- Upcoming event
- Reviewer queue
- Contribution feedback
- Local watercolor community activity

## 8.4 Personalization rule

V1 personalization may be basic:

- Selected interests
- Recent activity
- Saved categories

Do not build a complex ML recommender in V1.

---

# 9. Discover

## 9.1 Purpose

A unified discovery surface for all watercolor knowledge and inspiration.

Suggested top structure:

```text
Discover
[ Search wcWIKI... ]

Learn | References | Artists | Artworks
```

Later categories may include:

- Collections
- Materials
- Challenges

## 9.2 Global search

Search should eventually return mixed entity types.

Example query: `trees`

Possible grouped response:

```text
Knowledge
- Painting Trees in Watercolor
- Negative Painting for Foliage

References
- 85 tree references

Artists
- Artists strongly associated with landscape

Master Artworks
- Historical watercolor paintings

Community Art
- Recent tree paintings

Techniques
- Dry Brush
- Negative Painting
```

## 9.3 Search filters

Future filters:

- Entity type
- Subject
- Difficulty
- Orientation
- Color
- Technique
- Artist
- Date/period
- Region
- Reference permission
- Community / encyclopedia
- Verified only

Do not expose all filters in V1.

---

# 10. Studio

## 10.1 Purpose

Studio is the expandable watercolor study/tool environment.

It should be treated as a permanent platform within the app, not a single screen.

## 10.2 Studio input sources

A user can start from:

- wcWIKI approved reference
- Device photo
- Saved reference
- Existing painting project
- Future: community-shared reference
- Future: camera capture

## 10.3 V1 tools

Implement:

1. Crop / composition
2. Grid
3. Grayscale
4. Value study
5. Notan
6. Color picker
7. Horizontal flip

Optional only if easy:

- Rotate
- Aspect presets

## 10.4 Future tools

Potential tool groups:

### Composition
- Rule of thirds
- Golden ratio
- Dynamic symmetry
- Crop presets
- Focal point annotation

### Value
- 2-value Notan
- 3-value map
- 5-value map
- 7-value map
- Threshold control
- Manual value grouping

### Color
- Color picker
- Dominant palette
- Harmony
- Temperature map
- Saturation map
- Pigment approximation
- Palette planning

### Drawing
- Grid
- Perspective
- Edge detection
- Shape simplification
- Proportion measurements

### Watercolor planning
- Wash planning
- Preserve-white mask planning
- Edge map
- Hard/soft edge study

### Future AI assistance
- Composition suggestions
- Study questions
- Critique guidance
- Technique recommendation
- Palette explanation

AI must never silently replace human-verified encyclopedia content.

## 10.5 Studio architecture rule

Every tool should implement a common tool interface conceptually:

```ts
interface StudioTool {
  id: string
  name: string
  inputTypes: StudioAssetType[]
  outputType: StudioAssetType
  supportsOffline: boolean
  settingsSchema: unknown
  process(input, settings): Promise<StudioResult>
}
```

The actual implementation may differ, but the architectural principle must remain.

This lets new tools be added without rebuilding Studio navigation.

## 10.6 Non-destructive editing

Studio operations should be non-destructive.

Store:

- source asset
- operation/tool
- settings
- generated preview/output

Do not overwrite the original reference.

---

# 11. Painting Project — The Core Creation Object

A **Painting Project** should become one of the most important objects in the platform.

A project connects learning, references, tools, notes, process, and final artwork.

## 11.1 Example project

```text
Project: Rainy Colombo Street

Reference
↓
Crop / Composition
↓
3-Value Study
↓
Palette
↓
Notes
↓
Work in Progress Photos
↓
Final Painting
↓
Publish
```

## 11.2 Project fields

Minimum future-ready fields:

- id
- owner_user_id
- title
- description
- status
- visibility
- reference_id nullable
- custom_reference_media_id nullable
- final_artwork_id nullable
- created_at
- updated_at
- completed_at
- published_at

Possible status:

- draft
- planning
- painting
- completed
- archived

Visibility:

- private
- unlisted
- public

## 11.3 Project steps

Use flexible step records:

- reference
- composition
- value_study
- notan
- palette
- note
- wip_image
- final_image
- custom

This supports future tool expansion.

---

# 12. Painting Journey

The community differentiator should be the ability to share not only the final image but **how the painting was developed**.

Example public view:

```text
Rainy Colombo
by Artist Name

[ Final Painting ]

Reference
[ image ]

Composition Study
[ image ]

3-Value Study
[ image ]

Palette
- Ultramarine
- Burnt Sienna
- Yellow Ochre

Techniques
- Wet-on-wet
- Dry brush

Artist Notes
...

Appreciate | Comment | Save
```

This is educational content generated naturally by artists while they work.

---

# 13. Community

## 13.1 V1 scope

Keep initial Community intentionally small:

- Community artwork feed
- Artwork detail
- Basic member profile
- Publish a finished painting
- Appreciate
- Save

Comments can be V1.1 if moderation scope is too large for V1.

## 13.2 Future community features

- Follow
- Comments
- Replies
- Critique
- Challenges
- Groups
- Discussions
- Events
- Exhibitions
- Artist collaborations
- Teacher communities
- Local societies

## 13.3 Feed philosophy

Do not create an addictive generic feed as the product center.

Recommended feed types:

- Featured
- Following
- Recent
- Challenges
- Educational/process-rich

V1 can use curated/recent ordering.

Complex ranking is unnecessary early.

## 13.4 Terminology

Consider using **Appreciate** instead of **Like** to maintain art-focused language.

---

# 14. You

The fifth tab should be **You**, not Library.

It becomes the user's personal space and identity.

## 14.1 V1 You

- Profile
- My paintings
- My projects
- Saved references
- Saved knowledge
- Saved artworks
- Recent studies
- Settings

## 14.2 Future You

- Followers/following
- Collections
- Contributions
- Review tasks
- Achievements
- Challenges
- Draft articles
- Reference submissions
- Portfolio
- Exhibitions/events
- Account/privacy

---

# 15. User Identity Architecture

A critical architectural rule:

## Do not treat every "artist" as the same entity.

wcWIKI contains historical/encyclopedic artists as well as registered community members.

Use separate concepts.

## 15.1 User

Authenticated account.

Examples:

- email
- authentication identities
- account status
- system permissions

## 15.2 MemberProfile

Public/community identity belonging to a User.

Examples:

- username
- display name
- avatar
- bio
- country/region optional
- skill level
- interests
- links
- visibility
- profile status

## 15.3 ArtistEntity

Encyclopedic artist record.

Examples:

- J.M.W. Turner
- historical master
- contemporary notable artist

An ArtistEntity does not require an account.

## 15.4 Future artist claim

A living artist may later claim or link an encyclopedic ArtistEntity to their MemberProfile through a verified process.

Model separately:

```text
artist_claim
- artist_entity_id
- user_id
- status
- evidence
- reviewed_by
- reviewed_at
```

This avoids a major future data-model problem.

---

# 16. Roles and Capabilities

Do not rely on one `role` column forever.

Use a permission/capability model.

Possible capabilities:

- member
- publish_community_art
- submit_reference
- submit_knowledge
- reviewer
- curator
- editor
- moderator
- verified_artist
- admin

A user may have multiple capabilities.

Examples:

```text
User A:
member
submit_reference

User B:
member
verified_artist
reviewer

User C:
member
curator
editor
moderator
```

Use roles only as convenient groups of capabilities.

---

# 17. Contribution System

Contribution is a permanent platform subsystem.

## 17.1 Contribution types

- New reference
- Reference metadata correction
- Knowledge article
- Article correction
- Artist correction
- Artwork metadata
- Translation
- Citation/source
- Tag/taxonomy suggestion

## 17.2 Contribution lifecycle

```text
DRAFT
  ↓
SUBMITTED
  ↓
IN REVIEW
  ├──→ CHANGES REQUESTED → RESUBMITTED
  ├──→ REJECTED
  └──→ APPROVED → PUBLISHED
```

## 17.3 Required properties

Every contribution should maintain:

- author
- type
- target entity if applicable
- proposed content/change
- status
- reviewer
- review notes
- timestamps
- version/revision number
- publication link
- audit trail

## 17.4 Do not directly overwrite verified content

A community correction should create a proposed revision.

Approved revisions should become published content through a controlled service.

---

# 18. Reference Library and Licensing

References are one of wcWIKI's most valuable assets.

Treat legal permission metadata as first-class data.

## 18.1 Reference fields

At minimum:

- id
- title
- description
- media_id
- contributor_user_id nullable
- source_type
- source_url/source_note where applicable
- rights_holder
- license_type
- attribution_required
- attribution_text
- painting_permission
- commercial_painting_permission if known
- modification_permission if relevant
- status
- reviewer
- reviewed_at
- subject taxonomy
- orientation
- difficulty
- dominant characteristics
- created_at
- updated_at

## 18.2 Reference status

Suggested:

- draft
- submitted
- under_review
- approved
- rejected
- withdrawn
- archived

Only `approved` references should display the trusted **Approved Painting Reference** indicator.

## 18.3 Never remove original rights data

If a reference image is replaced or metadata edited, retain license/audit history.

## 18.4 Community paintings from a reference

A reference page should eventually show:

> Paintings created from this reference

This creates a powerful learning loop.

---

# 19. Knowledge Model

Do not create one giant `pages` table.

Recommended content objects:

- Article
- Technique
- Material
- Pigment
- Paper
- Brush
- ArtistEntity
- CatalogArtwork
- GlossaryTerm
- LearningCollection

Not all need to be built in V1.

## 19.1 Common metadata

Where useful:

- title
- slug
- summary
- body/content
- publication status
- verification state
- author/contributors
- reviewer
- citations
- tags
- created/updated/published timestamps

## 19.2 Structured relationships

Examples:

```text
Technique ←→ Article
Technique ←→ CatalogArtwork
Technique ←→ CommunityArtwork
Technique ←→ PaintingProject
ArtistEntity ←→ CatalogArtwork
ArtistEntity ←→ Article
Reference ←→ PaintingProject
Reference ←→ CommunityArtwork
Pigment ←→ PaintingProject
Pigment ←→ CommunityArtwork
```

---

# 20. Knowledge Graph Strategy

wcWIKI should behave like a knowledge graph, but PostgreSQL should remain the initial source of truth.

Do not introduce a graph database in V1 unless there is a proven query need.

## 20.1 Source-of-truth model

Use relational tables and explicit join tables.

Examples:

- artwork_techniques
- project_techniques
- artist_artworks
- article_techniques
- project_pigments
- artwork_pigments

## 20.2 Future projection

If discovery becomes graph-heavy, project relational relationships into:

- search index
- recommendation service
- optional graph database

Do not make a graph database an early requirement.

---

# 21. Recommended High-Level Technical Architecture

```text
                    ┌──────────────────────┐
                    │     PostgreSQL       │
                    │  canonical platform  │
                    │       database       │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │   Domain Services    │
                    │ auth/content/social  │
                    │ projects/contribute  │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼─────────────────┐
              │                                  │
     ┌────────▼────────┐                ┌────────▼────────┐
     │ Next.js Web App │                │ Versioned API   │
     │ server/web UX   │                │   /api/v1/*     │
     └─────────────────┘                └────────┬────────┘
                                                │
                               ┌────────────────┼──────────────┐
                               │                │              │
                         Android App        iOS App       Future Clients
```

There should be **one business/domain layer**.

Do not implement a rule once in the mobile app and a second time in the web application.

---

# 22. Next.js Backend Strategy

The current Next.js application can initially act as both:

1. Web application
2. Platform API host

Use Next.js App Router Route Handlers for external mobile-facing endpoints.

Recommended convention:

```text
/api/v1/...
```

Examples:

```text
/api/v1/auth/...
/api/v1/me
/api/v1/profiles/...
/api/v1/articles/...
/api/v1/references/...
/api/v1/artists/...
/api/v1/catalog-artworks/...
/api/v1/community/artworks/...
/api/v1/projects/...
/api/v1/studies/...
/api/v1/collections/...
/api/v1/contributions/...
/api/v1/search
/api/v1/feed
/api/v1/sync
```

## 22.1 Route Handler responsibility

Route handlers should be thin.

A route handler should:

1. Parse request
2. Authenticate
3. Authorize
4. Validate payload
5. Call domain/application service
6. Serialize response
7. Return status/error

Do not place core business logic directly in route files.

Bad:

```text
route.ts
  ├─ 300 lines SQL
  ├─ permission logic
  ├─ media handling
  └─ notification logic
```

Good:

```text
route.ts
  ↓
ProjectService.createProject(...)
  ↓
repositories / policy / jobs
```

## 22.2 Web actions

The Next.js website may use Server Actions for web-specific interactions if desired.

However:

**Mobile clients must use the stable external API.**

Do not design mobile functionality that requires calling Next.js Server Actions.

---

# 23. API Design Principles

## 23.1 Versioning

Begin with:

```text
/api/v1/
```

Breaking changes require:

```text
/api/v2/
```

Do not break old mobile clients simply because the website was updated.

## 23.2 JSON

Use JSON for normal data operations.

Media should use direct/presigned object-storage uploads rather than sending huge image bodies through the normal API whenever possible.

## 23.3 Stable IDs

Use non-sequential, globally unique identifiers for externally visible objects.

UUID/ULID-style IDs are appropriate.

Do not expose assumptions such as database row ordering to clients.

## 23.4 Dates

Use ISO-8601 timestamps in UTC.

Example:

```json
{
  "createdAt": "2026-08-24T13:05:22Z"
}
```

## 23.5 Pagination

Prefer cursor pagination for feeds and large lists.

Example:

```json
{
  "data": [...],
  "page": {
    "nextCursor": "opaque-token",
    "hasMore": true
  }
}
```

Avoid page-number pagination for rapidly changing feeds.

## 23.6 Standard error shape

Example:

```json
{
  "error": {
    "code": "REFERENCE_NOT_APPROVED",
    "message": "This reference cannot be published yet.",
    "fieldErrors": null,
    "requestId": "..."
  }
}
```

The mobile app should branch on machine-readable `code`, not English text.

## 23.7 Idempotency

Mutation endpoints that may be retried from offline queues should accept a client-generated idempotency key or mutation ID.

Example header:

```text
Idempotency-Key: <client-generated-id>
```

This prevents duplicate projects/comments/uploads after reconnect.

---

# 24. Example API Surface

This is a conceptual contract. Adjust routes to existing code conventions.

## 24.1 Authentication / identity

```text
GET    /api/v1/me
PATCH  /api/v1/me/profile
GET    /api/v1/profiles/:username
```

Authentication-provider-specific login/refresh routes depend on the selected auth solution.

## 24.2 Discover

```text
GET /api/v1/discover
GET /api/v1/search?q=...
GET /api/v1/artists
GET /api/v1/artists/:id
GET /api/v1/articles
GET /api/v1/articles/:id-or-slug
GET /api/v1/catalog-artworks
GET /api/v1/catalog-artworks/:id
```

## 24.3 References

```text
GET  /api/v1/references
GET  /api/v1/references/:id
POST /api/v1/references/:id/save
DELETE /api/v1/references/:id/save
```

Future:

```text
POST /api/v1/reference-submissions
PATCH /api/v1/reference-submissions/:id
POST /api/v1/reference-submissions/:id/submit
```

## 24.4 Projects

```text
GET    /api/v1/projects
POST   /api/v1/projects
GET    /api/v1/projects/:id
PATCH  /api/v1/projects/:id
DELETE /api/v1/projects/:id

POST   /api/v1/projects/:id/steps
PATCH  /api/v1/projects/:id/steps/:stepId
DELETE /api/v1/projects/:id/steps/:stepId
```

## 24.5 Community artworks

```text
GET    /api/v1/community/artworks
POST   /api/v1/community/artworks
GET    /api/v1/community/artworks/:id
PATCH  /api/v1/community/artworks/:id
DELETE /api/v1/community/artworks/:id

POST   /api/v1/community/artworks/:id/appreciations
DELETE /api/v1/community/artworks/:id/appreciations

POST   /api/v1/community/artworks/:id/save
DELETE /api/v1/community/artworks/:id/save
```

Future:

```text
GET  /api/v1/community/artworks/:id/comments
POST /api/v1/community/artworks/:id/comments
```

## 24.6 Collections

```text
GET    /api/v1/collections
POST   /api/v1/collections
PATCH  /api/v1/collections/:id
DELETE /api/v1/collections/:id

POST   /api/v1/collections/:id/items
DELETE /api/v1/collections/:id/items/:itemId
```

## 24.7 Contributions

```text
GET   /api/v1/contributions/mine
POST  /api/v1/contributions
GET   /api/v1/contributions/:id
PATCH /api/v1/contributions/:id
POST  /api/v1/contributions/:id/submit
```

Reviewer endpoints should be separately authorized.

---

# 25. Authentication and Session Strategy

The mobile apps and website need a common user identity.

## 25.1 Requirement

A user who creates an account on web must be able to log into mobile and see the same:

- profile
- saved items
- projects
- artwork
- contributions
- future following/network

## 25.2 Mobile authentication

Do not make the mobile application depend only on browser cookies.

Use a mobile-compatible authentication flow providing secure app credentials/tokens.

Exact implementation should adapt to the current wcWIKI authentication provider.

Requirements:

- Short-lived access credential/token
- Secure refresh strategy
- Token revocation
- Device/session management eventually
- Server-side authorization on every protected operation
- Secure device storage
- Never store plaintext passwords

## 25.3 Social login

Future options:

- Google
- Apple
- email/password or magic link

Apple sign-in becomes particularly relevant for iOS distribution if other third-party login mechanisms are offered.

## 25.4 Authorization

Authentication answers:

> Who is the user?

Authorization answers:

> Is this user permitted to do this operation?

Every protected Route Handler and server mutation must enforce authorization server-side.

Never trust UI hiding as access control.

---

# 26. Database Strategy

Recommended initial database: **PostgreSQL**.

If wcWIKI already uses a reliable relational database, preserve it rather than migrating only for architectural aesthetics.

## 26.1 Core tables/domain areas

### Identity
- users
- member_profiles
- user_capabilities
- sessions/auth-provider tables
- artist_claims later

### Encyclopedia
- articles
- techniques
- artist_entities
- catalog_artworks
- citations
- article_versions
- article_contributors

### References
- references
- reference_licenses
- reference_tags
- reference_reviews

### Creation
- painting_projects
- project_steps
- studies
- palettes
- palette_colors
- project_techniques
- project_materials

### Community
- community_artworks
- artwork_media
- artwork_techniques
- appreciations
- comments
- follows
- reports

### Personal organization
- saves
- collections
- collection_items

### Contributions
- contributions
- contribution_revisions
- contribution_reviews

### Taxonomy
- tags
- subjects
- categories
- entity relationships/join tables

### Platform
- notifications
- media
- audit_events
- moderation_actions
- feature_flags

Not all tables need to exist on day one.

---

# 27. Critical Data Modeling Rules

## 27.1 Separate catalog artwork from community artwork

A museum/historical/master artwork and a user-uploaded community painting have different provenance, moderation, and data requirements.

Keep separate canonical entities:

- `catalog_artworks`
- `community_artworks`

They can be combined in search/discovery responses.

## 27.2 Separate account from public profile

Do not put all account security fields into a public artist profile record.

## 27.3 Separate reference media from media file

A media object is a technical asset.

A Reference is a domain object with permission, provenance, subject, and review state.

## 27.4 Use status fields

Any user-contributed/public content should support moderation lifecycle.

## 27.5 Soft deletion where appropriate

For community/public content, prefer reversible moderation/deactivation states over immediately destroying records.

Security/privacy deletion requirements may still require permanent deletion through controlled workflows.

---

# 28. Media Architecture

wcWIKI will become image-heavy.

Do not store image binaries directly in the relational database.

Use object storage compatible with your deployment environment.

Examples conceptually:

- S3-compatible storage
- managed object storage
- CDN-backed object service

## 28.1 Media table

Store metadata:

```text
media
- id
- owner_user_id nullable
- storage_key
- mime_type
- width
- height
- bytes
- checksum
- status
- purpose
- created_at
```

## 28.2 Image derivatives

Generate appropriate sizes:

- tiny placeholder
- thumbnail
- feed
- detail
- high-resolution/authorized original

Do not load full-resolution painting images in scrolling feeds.

## 28.3 Upload flow

Recommended:

```text
Mobile
  ↓
Request upload authorization
  ↓
API returns signed upload target
  ↓
Mobile uploads directly to object storage
  ↓
Mobile confirms upload
  ↓
Backend validates/processes
  ↓
Media status = ready
```

## 28.4 Security

Validate:

- MIME type
- extension
- actual file signature
- file size
- dimensions
- decompression limits

Strip unnecessary EXIF metadata from public derivatives, especially precise GPS information.

Preserve required copyright metadata in the domain database.

---

# 29. Mobile Technology Recommendation

Because:

- Android is first
- iOS is explicitly planned
- the web application uses Next.js/TypeScript
- contracts and validation can be shared

Recommended first option:

## React Native + Expo + TypeScript

This provides a practical path to Android and iOS while allowing shared TypeScript packages with the Next.js system.

Use the latest stable compatible versions at implementation time rather than hard-pinning this blueprint to a future-obsolete version.

## 29.1 Why

Benefits:

- Single mobile codebase
- TypeScript ecosystem
- Shared API contracts
- Shared validation schemas
- Shared design tokens
- Shared utility logic
- Good Android/iOS support
- Ability to introduce native modules where Studio processing needs them

## 29.2 Studio performance rule

Do not force computationally expensive image processing through slow JavaScript loops.

Hide image processing behind a `StudioEngine` abstraction.

Initial simple functions can use maintained native/GPU-capable libraries.

Advanced future tools can be implemented through:

- native modules
- GPU-capable rendering
- platform-specific implementations

without changing the rest of the app.

## 29.3 Alternative

A fully native Kotlin Android application is acceptable if Android will remain strategically dominant, but it increases duplication when iOS is added.

Flutter is also viable, but sharing TypeScript contracts and developer context with the existing Next.js stack becomes less direct.

For this platform, **React Native/Expo is the default recommendation unless an existing team constraint strongly favors another stack.**

---

# 30. Recommended Monorepo Structure

If practical, place web/mobile/shared packages into a workspace/monorepo.

Concept:

```text
wcwiki/
├── apps/
│   ├── web/                 # Existing Next.js application
│   └── mobile/              # Expo React Native app
│
├── packages/
│   ├── contracts/           # API DTOs / schemas
│   ├── api-client/          # Typed API client
│   ├── domain-shared/       # Pure shared domain helpers only
│   ├── design-tokens/       # typography, spacing, semantic colors
│   ├── validation/          # shared validation where safe
│   └── test-fixtures/       # shared mock data
│
├── tooling/
│   ├── eslint/
│   ├── typescript/
│   └── scripts/
│
└── package.json
```

If the existing Next.js repo cannot safely become a monorepo immediately, keep repositories separate and publish/share a versioned contracts package.

## 30.1 Do not over-share UI

Do not try to force web and mobile to use identical UI components.

Share:

- contracts
- schemas
- design tokens
- constants
- API client
- pure business helpers

Do not blindly share:

- Next.js components
- DOM logic
- mobile navigation components
- platform-specific media code

---

# 31. Suggested Next.js Server Project Structure

Conceptual:

```text
apps/web/src/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── references/
│   │       ├── projects/
│   │       ├── community/
│   │       └── ...
│   └── ...
│
├── server/
│   ├── auth/
│   ├── policies/
│   ├── services/
│   │   ├── ReferenceService.ts
│   │   ├── ProjectService.ts
│   │   ├── CommunityArtworkService.ts
│   │   └── ContributionService.ts
│   ├── repositories/
│   ├── media/
│   ├── jobs/
│   └── search/
│
└── lib/
```

The exact folder names may follow the current codebase.

The important rule is separation:

```text
HTTP/UI
↓
Application Service
↓
Policy/Domain Logic
↓
Repository
↓
Database/Storage
```

---

# 32. Mobile App Structure

Conceptual:

```text
apps/mobile/
├── app/ or src/navigation/
│   ├── home/
│   ├── discover/
│   ├── studio/
│   ├── community/
│   └── you/
│
├── src/
│   ├── features/
│   │   ├── auth/
│   │   ├── discover/
│   │   ├── references/
│   │   ├── learning/
│   │   ├── studio/
│   │   ├── projects/
│   │   ├── community/
│   │   ├── profile/
│   │   └── collections/
│   │
│   ├── data/
│   │   ├── api/
│   │   ├── local/
│   │   ├── repositories/
│   │   └── sync/
│   │
│   ├── components/
│   ├── design/
│   ├── hooks/
│   ├── state/
│   └── utils/
```

Organize primarily by **feature/domain**, not by one enormous global components folder.

---

# 33. Offline-First Mobile Strategy

Artists may use wcWIKI in studios, workshops, or locations with poor connectivity.

Core reading and current-project functions should degrade gracefully offline.

## 33.1 Local database

Use a persistent local database such as SQLite for mobile domain/cache data.

The UI should read primarily from the local data layer for cached/offline-capable domains.

## 33.2 Cache candidates

Cache:

- current user profile
- saved references metadata
- downloaded reference metadata
- saved knowledge
- active projects
- project studies
- collection metadata
- recent community items
- pending writes

Images can use disk/file cache.

## 33.3 Offline-capable operations

V1 should aim for:

- View downloaded references
- Use Studio on local/downloaded image
- View cached saved articles
- Create/edit private project
- Create studies
- Add notes

Network may be required for:

- Public publishing
- Community feed refresh
- New global search
- Moderation
- Following/comments

## 33.4 Write queue

For appropriate mutations:

```text
User performs action
↓
Save locally
↓
Create pending mutation
↓
UI updates optimistically
↓
Network available
↓
Send mutation with idempotency key
↓
Server acknowledges
↓
Mark local mutation synced
```

## 33.5 Conflict handling

Recommended initial policies:

### Personal project metadata
Use `updatedAt` plus server version.

If conflict is simple, newest intentional edit can win.

For risky conflicts, preserve both and prompt the user.

### Public content
Server is authoritative after publication.

### Reactions/saves
Treat as idempotent state changes.

### Comments
Create-only with client mutation ID.

## 33.6 Sync cursor

Provide a user-scoped delta endpoint later:

```text
GET /api/v1/sync?cursor=<opaque>
```

Response:

```json
{
  "changes": {
    "profile": [],
    "projects": [],
    "saves": [],
    "collections": [],
    "notifications": []
  },
  "nextCursor": "..."
}
```

Do not download the whole database on every app start.

---

# 34. Sync Architecture Across Web, Android, and iOS

The backend database is the canonical network truth.

```text
Android local DB ─┐
                  │
iOS local DB ─────┼── API ── Domain Services ── PostgreSQL
                  │
Next.js Web ──────┘
```

## 34.1 User expectation

If an artist:

1. Saves a reference on web
2. Opens Android
3. Refreshes/syncs

the reference must appear in Saved.

If they:

1. Start a project on Android
2. Sync
3. Open web

the project must appear there.

## 34.2 Server versioning

Mutable syncable records should include:

- id
- createdAt
- updatedAt
- version or revision number where needed
- deleted/tombstone state where needed

## 34.3 Tombstones

For syncable deletions, a temporary deletion record/tombstone may be necessary so offline clients learn that an object was deleted.

---

# 35. Search Architecture

Search is strategically important because wcWIKI spans many entity types.

## 35.1 V1

Use the existing search if adequate.

Otherwise a PostgreSQL-based full-text search can be sufficient initially.

## 35.2 Unified result type

Return normalized search result cards:

```ts
type SearchResult = {
  id: string
  type:
    | 'article'
    | 'technique'
    | 'reference'
    | 'artist'
    | 'catalog_artwork'
    | 'community_artwork'
    | 'profile'
  title: string
  subtitle?: string
  image?: MediaSummary
  urlKey?: string
  metadata?: Record<string, unknown>
}
```

## 35.3 Future dedicated index

When scale or ranking requirements justify it, introduce a dedicated search engine without changing the public search API.

---

# 36. Feed and Recommendation Architecture

Do not build a heavy recommendation engine in V1.

## 36.1 V1 feed inputs

Possible score/ordering:

- editorial featured
- recent approved
- interests/category match
- followed users later
- content diversity

## 36.2 Future ranking signals

- followed creators
- subject interest
- saved references
- completed studies
- techniques learned
- artwork interactions
- geographic relevance where explicitly enabled
- challenge participation

Avoid designing for rage/compulsion engagement.

---

# 37. Notification Architecture

Not needed heavily in V1, but prepare the domain.

Notification types may later include:

- comment
- reply
- appreciation milestone
- follow
- challenge
- contribution review
- changes requested
- contribution approved
- reference approved
- featured artwork
- project reminder
- community announcement

Model notification events independently from push delivery.

Concept:

```text
Domain Event
↓
Notification record
↓
Delivery preferences
↓
Push / Email / In-app
```

The user must be able to control notification categories later.

---

# 38. Moderation and Trust

A large community requires moderation from the beginning.

Even if V1 has few moderation features, every public user-generated object should support:

- status
- owner
- timestamps
- reports
- moderation action
- audit information

## 38.1 Community artwork status

Suggested:

- draft
- processing
- published
- hidden
- removed
- under_review

## 38.2 Reports

Future report reasons:

- copyright
- not watercolor/relevant
- harassment
- spam
- inappropriate content
- impersonation
- misinformation
- other

## 38.3 Moderation actions

- dismiss report
- hide content
- remove content
- warn user
- restrict publishing
- suspend account
- escalate

## 38.4 Audit

Administrative/moderation actions should generate audit events.

---

# 39. Human-Verified / AI Policy Architecture

wcWIKI's trust positioning is important.

Recommended platform rule:

## 39.1 Encyclopedia content

AI may assist:

- formatting
- translation drafts
- summarization for editors
- metadata suggestions

But publication remains attributable to human review.

## 39.2 Community work

If AI-generated or heavily AI-generated visual artwork is allowed at all, it should never be ambiguously presented as traditional watercolor.

A formal community policy should be decided before large-scale public posting.

## 39.3 Reference library

AI-generated images should not silently appear as human-approved real-world painting references.

Keep provenance explicit.

## 39.4 AI tools

Future AI study/critique tools should be clearly labeled as assistance, not authoritative art judgment.

---

# 40. Privacy and Copyright

## 40.1 Minimum privacy principles

- Collect only necessary data.
- Make profile visibility understandable.
- Do not publish exact location by default.
- Strip public image geolocation metadata unless intentionally retained.
- Allow account deletion.
- Support content deletion/privacy workflows.
- Maintain required legal/audit records only where justified.

## 40.2 Artwork ownership

Uploading artwork should not transfer ownership to wcWIKI.

Terms should grant the platform only the rights needed to host/display/process the content.

## 40.3 Reference permissions

Reference permission must be explicit and machine-readable in the database.

---

# 41. Design System Direction

## 41.1 Visual feeling

Target:

- Contemporary art book
- Gallery catalog
- Watercolor sketchbook
- Calm educational companion

Avoid:

- SaaS dashboard look
- excessive gradients
- excessive glass effects
- cartoonish generic icons
- over-rounded everything
- heavy shadows
- visual clutter

## 41.2 Base palette

Use semantic tokens rather than hard-coded UI colors.

Conceptual tokens:

```text
surface.canvas
surface.paper
surface.raised
text.primary
text.secondary
text.muted
border.subtle
accent.primary
accent.soft
status.success
status.warning
status.error
```

The brand can use warm paper whites and one restrained watercolor-inspired accent.

## 41.3 Typography

Use:

- highly readable mobile body font
- elegant but restrained heading treatment
- clear numeric/value UI for Studio

Do not sacrifice readability for artistic styling.

## 41.4 Spacing

Define an 8-point-oriented spacing system.

Example:

```text
4
8
12
16
24
32
48
```

## 41.5 Touch targets

All interactive mobile controls must meet comfortable accessibility/touch target dimensions.

## 41.6 Accessibility

Support:

- font scaling
- screen reader labels
- sufficient contrast
- non-color-only state communication
- meaningful image alt descriptions where appropriate
- reduced-motion preference

---

# 42. Core Screen Map

The full long-term app can become large, but V1 should implement a focused screen set.

## 42.1 Global

- Splash/bootstrap
- Onboarding
- Sign in
- Create account
- Global search
- Notifications placeholder/future
- Media viewer

## 42.2 Home

- Home
- Continue learning destination
- Recommended reference destination
- Recent project destination

## 42.3 Discover

- Discover landing
- Search results
- Learn list
- Article detail
- Technique detail
- References list
- Reference detail
- Artists list
- Artist detail
- Catalog artwork detail

## 42.4 Studio

- Studio landing
- Source picker
- Studio workspace
- Tool settings sheet
- Save study
- Attach/create project

## 42.5 Project

- Project detail
- Edit project
- Project steps
- Add WIP
- Complete project
- Publish flow

Some project screens can wait until V1.1 if necessary, but the entity should exist.

## 42.6 Community

- Community landing/feed
- Community artwork detail
- Publish artwork
- Member profile
- Appreciation action

## 42.7 You

- Own profile
- Edit profile
- My artworks
- My projects
- Saved
- Collections
- Settings

---

# 43. Navigation Behavior

## 43.1 Bottom tabs

Bottom tabs remain:

- Home
- Discover
- Studio
- Community
- You

## 43.2 Preserve tab history

Each tab should preserve its own navigation context where feasible.

Example:

User:
1. Browses References
2. Opens Reference A
3. switches to Studio
4. switches back to Discover

They should ideally return to Reference A instead of Discover root.

## 43.3 Deep linking

Design routes so content can be linked from:

- website
- notifications
- messages
- QR codes
- external social media

Examples conceptually:

```text
wcwiki.org/reference/:slug-or-id
wcwiki.org/artwork/:id
wcwiki.org/artist/:slug
wcwiki.org/u/:username
wcwiki.org/project/:id   # only if permitted
```

Mobile deep links should resolve to equivalent native screens.

---

# 44. Onboarding

Do not create a long questionnaire.

Recommended initial sequence:

## Screen 1

```text
wcWIKI

Learn watercolor.
Find references.
Study before you paint.
Share what you create.
```

## Screen 2

What best describes you?

- New to watercolor
- Learning
- Practicing artist
- Professional artist
- Teacher

This is profile/preference data, not a permission role.

## Screen 3

What interests you?

Multi-select:

- Landscape
- Portrait
- Urban
- Botanical
- Animals
- Still life
- Abstract
- Color
- Techniques

## Screen 4

Enter app.

Account creation may be requested at an appropriate save/sync/publish point if anonymous browsing is allowed.

---

# 45. V0 — Foundation Release / Architecture Milestone

Before building many visible features, establish foundations.

## V0 goals

- Mobile project boots on Android.
- Shared API contract strategy exists.
- `/api/v1` foundation exists.
- Authentication works end-to-end.
- User/profile schema is future-safe.
- Local mobile DB exists.
- API client exists.
- Design tokens exist.
- Five-tab shell exists.
- Feature flags exist.
- Error/logging conventions exist.
- Media loading/cache approach exists.

## V0 acceptance criteria

1. User can authenticate.
2. Android can call `/api/v1/me`.
3. User profile shown in app is the same account as web.
4. App can persist a small local record.
5. Logout clears protected local credentials.
6. API errors use standard shape.
7. No business rule exists only inside a screen component.

---

# 46. V1.0 — First Public Android MVP

The objective is not to demonstrate every future capability.

It is to establish the complete wcWIKI loop in its smallest credible form.

## 46.1 Home

Implement:

- Greeting
- Featured/recommended reference
- Featured learning content
- Selected community work
- Recent/saved content where available

## 46.2 Discover

Implement:

- Unified Discover landing
- Search
- Learn/articles
- References
- Artists
- Catalog/master artworks
- Detail screens

## 46.3 References

Implement:

- Browse
- Basic filters/categories
- Reference detail
- Approved-reference status
- Save
- Open in Studio
- Optional offline download

## 46.4 Studio

Implement:

- Source from reference
- Source from device
- Crop
- Grid
- Grayscale
- 2-value Notan
- 3/5/7 value study if technically practical
- Color picker
- Flip
- Save study locally/account

## 46.5 Projects

Minimum:

- Create project from reference or Studio
- Project title
- Attach source/reference
- Attach study
- Add notes
- Mark complete

Public Painting Journey can be later.

## 46.6 Community

Minimum:

- Browse published community paintings
- Artwork detail
- Basic member profile
- Publish final painting
- Appreciate
- Save

Comments may be moved to V1.1 if moderation capacity is insufficient.

## 46.7 You

Implement:

- Profile
- My artwork
- My projects
- Saved content
- Settings
- Logout

## 46.8 Sync

Required:

- Profile sync
- Saves sync
- Project metadata sync
- Published artwork sync

## 46.9 V1 non-goals

Do not implement yet:

- Groups
- Events
- Full challenges
- Marketplace
- Direct messaging
- Complex follower recommendations
- Live streaming
- Long-form course LMS
- Advanced AI critique
- Dozens of Studio tools
- Graph database
- Microservice decomposition

---

# 47. V1.1 — Stability + Social Foundation

Priorities:

- Comments
- Replies if needed
- Follow/unfollow
- Following feed
- Better profiles
- More reliable offline sync
- Better project editor
- Push notification foundation
- Report content
- Moderation dashboard basics
- Performance optimization
- Accessibility fixes
- Crash/usage feedback improvements

Acceptance target:

A user can meaningfully recognize and return to other artists, not just isolated artworks.

---

# 48. V1.5 — Painting Journey + Contribution Foundation

This is strategically important.

## 48.1 Painting Journey

Enable a completed project to publish:

- final work
- source/reference
- selected studies
- palette
- techniques
- notes
- WIP

## 48.2 Contribution

Add:

- Submit reference
- Reference status
- Reviewer queue
- Review notes
- Approval/rejection
- Contribution history

Optional:

- Simple knowledge correction submissions

## 48.3 Collections

Allow users to create named collections:

- Landscapes to paint
- Value study examples
- Favorite Turner works
- Techniques to practice

---

# 49. V2 — Community Expansion

Potential features:

- Weekly/monthly challenges
- Critique mode
- Rich following
- Artist discovery
- Community discussions
- Groups
- Teacher-led collections
- Curators
- Knowledge contributions
- Translation contributions
- Verified artist process
- Advanced moderation
- Rich notifications
- Better recommendation systems

---

# 50. V3+ — Global Watercolor Ecosystem

Potential strategic directions:

- Events/exhibitions
- Watercolor societies
- Artist maps with explicit privacy controls
- Teacher profiles
- Workshops
- Advanced pigment/material database
- Palette/pigment intelligence
- Studio Pro tools
- Optional subscription layer
- Institutional/museum partnerships
- Reference licensing partnerships
- Educational institutions
- Community-curated learning paths
- Multilingual encyclopedia
- API/ecosystem access where appropriate

Do not pre-build these now.

Only preserve architectural flexibility.

---

# 51. Feature Flags

Any feature likely to evolve or roll out gradually should be feature-flagged.

Examples:

```text
community_comments
following
painting_journey
reference_submission
knowledge_contribution
advanced_value_tool
ai_critique
challenges
```

Benefits:

- staged rollout
- beta testing
- quick disable
- platform-specific availability
- easier migration

---

# 52. API Compatibility Rules

The coding agent must follow these rules.

1. Never rename/remove an existing public API field without migration/versioning.
2. Add optional fields rather than breaking older clients where possible.
3. New enum values must not crash old clients.
4. Unknown fields should be ignored by clients.
5. Unknown enum values should have safe fallback behavior.
6. Mobile release cadence is slower than web deployment; server changes must respect old app versions.
7. API deprecations must be explicit.
8. Keep business rules server-side.

---

# 53. Schema Migration Rules

Every database change must be migration-based.

Do not:

- manually alter production schema without a recorded migration
- delete columns immediately after client change
- repurpose a column to a different meaning

Recommended breaking-field migration:

1. Add new field.
2. Write both fields temporarily if needed.
3. Backfill.
4. Update clients.
5. Observe old-client usage.
6. Stop old writes.
7. Remove only after safe deprecation period.

---

# 54. Background Jobs

As the platform grows, some operations should not block API requests.

Examples:

- image derivative generation
- media safety checks
- search indexing
- email
- push notifications
- feed fan-out if ever required
- contribution publication processing
- EXIF stripping
- analytics aggregation

Initially, a simple durable job queue is enough.

Do not introduce many microservices just for jobs.

---

# 55. Event-Oriented Domain Hooks

Use internal domain events for actions that cause secondary effects.

Example:

```text
CommunityArtworkPublished
  ├─ index in search
  ├─ notify followers later
  ├─ update profile count
  └─ analytics event
```

The publishing service should not contain hard-coded knowledge of every future side effect.

Other events:

- ProjectCompleted
- ReferenceApproved
- ContributionSubmitted
- ContributionApproved
- UserFollowed
- CommentCreated
- ChallengeJoined

This can initially be implemented in-process or through a queue.

---

# 56. Analytics

Track product learning, not just vanity metrics.

## 56.1 V1 event examples

- app_opened
- discover_opened
- search_performed
- reference_viewed
- reference_saved
- reference_opened_in_studio
- studio_tool_used
- study_saved
- project_created
- project_completed
- artwork_published
- artwork_appreciated
- article_viewed

## 56.2 Key product metrics

Possible:

- Reference → Studio conversion
- Studio → Saved study
- Study → Project
- Project → Completed
- Completed → Published
- Viewer → Contributor
- Weekly active creators
- Weekly active learners
- Saved references used in a project
- Painting journeys viewed
- Contribution approval rate

Do not over-focus on time-in-app.

A user who finds a reference and goes away to paint may represent success.

---

# 57. Security Requirements

## 57.1 General

- Validate every API input.
- Authorize every protected server action.
- Rate-limit sensitive/public mutation endpoints.
- Protect login and password reset.
- Never expose server secrets in mobile/web client bundles.
- Do not trust client-supplied user IDs.
- Use signed media upload authorization.
- Sanitize user-generated rich text.
- Escape/render Markdown safely.
- Protect against mass assignment.
- Log important security events.
- Rotate credentials.

## 57.2 Object-level authorization

Example:

```text
PATCH /projects/abc
```

must verify that authenticated user owns `abc` or has explicit moderation authority.

Never accept:

```json
{
  "ownerUserId": "someone-else"
}
```

as sufficient authorization.

## 57.3 Admin interfaces

Admin/reviewer functionality should have explicit capability checks.

Do not rely only on hidden routes.

---

# 58. Performance Targets

No exact numbers are permanently mandated here, but the product should follow these principles:

- App shell loads quickly.
- Cached screens render without waiting for network.
- Feed thumbnails are optimized.
- Full-resolution image only when explicitly needed.
- Studio actions provide immediate preview/feedback.
- Long lists virtualize.
- Search requests debounce.
- Infinite feeds use cursor pagination.
- Background sync does not block navigation.
- Database queries use appropriate indexes.

---

# 59. Observability

From V1:

- API request IDs
- structured server logs
- mobile crash reporting
- web error reporting
- API error metrics
- media processing failure logs
- sync failure logs

Later:

- queue monitoring
- slow query monitoring
- moderation analytics
- search quality metrics

Do not log sensitive credentials or private artwork contents unnecessarily.

---

# 60. Testing Strategy

## 60.1 Unit tests

Prioritize:

- permission policies
- contribution state transitions
- reference approval logic
- project ownership
- API validation
- sync conflict helpers
- Studio value-mapping algorithms

## 60.2 Integration tests

Test:

- API + database
- authentication
- project creation
- publishing
- media registration
- moderation
- sync

## 60.3 Contract tests

Ensure mobile API responses continue to match shared contracts.

## 60.4 Mobile UI tests

Critical journeys:

1. Sign in
2. Find reference
3. Open Studio
4. Save study
5. Create project
6. Publish painting
7. Save artwork
8. Profile sync

## 60.5 Migration tests

Production-like data should survive migrations.

---

# 61. CI/CD Direction

Every pull request should ideally run:

- formatting
- lint
- type check
- unit tests
- API/contract tests
- web build
- Android mobile validation/build where practical
- database migration validation

Production deployment should separate:

- schema migration
- server/API rollout
- mobile release

Remember: mobile users may remain on older app versions.

---

# 62. Environments

Maintain clear environments:

- local
- development
- staging
- production

Mobile builds must know which API environment they target.

Never point development builds at production accidentally.

Use configuration/environment variables, not hard-coded URLs throughout code.

---

# 63. Localization

The long-term community is global.

Build UI strings so localization is possible.

Do not scatter hard-coded user-facing text throughout business logic.

Encyclopedia content localization is a separate domain problem from UI translation.

Future model may include:

- article language
- translation source
- translator/contributor
- translation verification state

---

# 64. Community Content Model

## 64.1 CommunityArtwork

Suggested conceptual fields:

```text
id
ownerUserId
title
description
media[]
projectId?
referenceId?
visibility
status
createdAt
updatedAt
publishedAt
```

Relationships:

- techniques
- pigments
- paper/material
- subject/tags

Do not require all technical metadata for basic publishing.

Allow progressive enrichment.

## 64.2 Appreciation

Unique relationship:

```text
user_id + artwork_id
```

Repeated taps should not create duplicates.

## 64.3 Follow

Unique:

```text
follower_user_id + followed_user_id
```

Prevent following self.

## 64.4 Comments

Store:

- author
- artwork
- body
- parent_comment_id optional
- moderation status
- timestamps

Limit deeply nested replies.

---

# 65. Collection/Saving Model

Do not create separate unrelated bookmark tables for every entity if a clean typed-save model can serve them safely.

Concept:

```text
save
- user_id
- entity_type
- entity_id
- created_at
```

However, if the ORM/database makes polymorphic integrity unsafe, use explicit tables or a validated service layer.

Collections may contain multiple supported entity types:

- reference
- article
- artwork
- artist
- technique

---

# 66. Studio Data Model

A Studio result should not automatically become a public media object.

Separate:

- local-only transient output
- synced private study
- public project artifact

Conceptual `study`:

```text
id
ownerUserId
projectId?
sourceMediaId?
sourceReferenceId?
toolType
settingsJson
outputMediaId?
visibility
createdAt
updatedAt
```

Settings JSON is acceptable for tool-specific non-critical configuration, but important searchable data should eventually be normalized if required.

---

# 67. Studio UX Rules

1. Image occupies most of screen.
2. Hide unnecessary chrome.
3. Tool switches are immediate.
4. Original is always recoverable.
5. No destructive save.
6. Clear before/after toggle.
7. Export/save requires explicit action.
8. Tools should work without account when technically possible, but sync/publishing can require login.
9. Do not watermark a user's private working image unnecessarily.
10. Respect image quality.

---

# 68. Reference Detail UX

Reference detail should eventually contain:

- Large image
- Title
- Approved Painting Reference indicator
- Creator/photographer
- permission summary
- subject
- difficulty
- learning relevance
- save
- download/offline
- **Study this reference**
- related references
- paintings made from this reference

The strongest CTA should be:

**Study this reference**

not generic "Open".

---

# 69. Knowledge Detail UX

Article screens should not feel like desktop Wikipedia.

Use:

- readable narrow text
- useful images
- expandable citations
- related entities
- practical callouts

End with actions such as:

- Try this technique
- Find a reference
- Open guided study
- See paintings using this technique
- Save

---

# 70. Community Artwork Detail UX

The artwork should dominate.

Then progressively show:

1. artist
2. title
3. appreciation/save
4. process/journey
5. reference
6. techniques
7. materials/palette
8. notes
9. comments
10. related work

Do not place follower counts and engagement numbers above the artwork.

---

# 71. Profile UX

Profile should function as an artist identity, not merely account settings.

Possible long-term header:

```text
Avatar
Display Name
@username
Short bio
Artist level / verified status if applicable

Works | Journeys | Collections | Contributions
```

Optional profile fields:

- country/region
- preferred subjects
- website
- social links
- teaching/professional links

Never require sensitive personal information.

---

# 72. Contribution Reputation

Do not introduce a complex public points system initially.

Internally track:

- accepted contributions
- rejected contributions
- review quality
- moderation history

Later, meaningful badges may include:

- Reference Contributor
- Knowledge Contributor
- Reviewer
- Curator
- Verified Artist

Badges should represent trust/contribution, not arbitrary gamification.

---

# 73. Challenges — Future Design

A Challenge is a useful future community object.

Fields:

- title
- description
- host
- start/end
- reference collection optional
- theme
- rules
- status
- submissions
- featured entries

Examples:

- 3-Value Week
- Paint the Same Reference
- Urban Rain
- Monochrome Landscape

Challenges strengthen learning + creation + community simultaneously.

---

# 74. API Response DTO Rule

Do not send raw database rows directly to clients.

Use API DTOs.

Reasons:

- hide internal columns
- maintain compatibility
- normalize media URLs
- authorization-aware fields
- easier migrations
- safer API

Example:

```ts
type ReferenceDetailDTO = {
  id: string
  title: string
  description?: string
  image: MediaDTO
  approval: {
    status: 'approved'
    label: string
  }
  permissions: {
    canPaintFrom: boolean
    attributionRequired: boolean
    summary: string
  }
  savedByMe: boolean
  tags: TagDTO[]
}
```

---

# 75. Shared Contracts

The Next.js and mobile code should share contracts where appropriate.

Good shared package content:

- API request types
- API response types
- enum definitions
- validation schemas
- error codes
- event names
- feature flag names

Do not share secrets or server-only database models.

Example:

```text
packages/contracts/
  references.ts
  projects.ts
  community.ts
  profile.ts
  search.ts
  errors.ts
```

---

# 76. API Client

Create a typed mobile API client.

Concept:

```text
api.references.list()
api.references.get(id)
api.references.save(id)

api.projects.create(input)
api.projects.update(id, input)

api.community.artworks.list()
api.community.artworks.publish(input)
```

Central client responsibilities:

- base URL
- authentication header
- token refresh
- timeout
- retry rules
- error normalization
- request ID
- idempotency key

Screens should not manually construct fetch requests everywhere.

---

# 77. Repository Layer on Mobile

UI should not directly depend on network responses.

Concept:

```text
Screen
↓
Feature hook/view model
↓
Repository
├── Local database
└── API client
```

Example:

```text
ReferenceRepository
- listCachedReferences()
- refreshReferences()
- saveReference()
- getReference()
```

This enables offline use and easier testing.

---

# 78. State Management

Use local/component state for local UI.

Use repository/query/cache mechanisms for server data.

Do not place the entire application into one enormous global state store.

Global state should be limited to genuinely global concerns such as:

- auth/session
- active theme/settings
- feature flags
- network/sync state

---

# 79. Public vs Private Objects

Every creation-oriented object should have explicit visibility semantics.

Examples:

### Project
- private
- unlisted
- public

### Study
- private by default
- optionally shared through project

### Artwork
- draft
- public
- unlisted if supported

Never accidentally expose private project assets simply because the media URL exists.

---

# 80. Media URL Access

Public derivatives may use CDN URLs.

Private originals should use authorization-controlled/signed access where required.

Do not assume "unguessable URL" means private.

---

# 81. Deletion Behavior

## Personal draft
Can be deleted easily.

## Published community artwork
Use a controlled deletion/unpublish flow.

## Comment
Support removal while preserving moderation/audit semantics where legally appropriate.

## Reference
Approved references should normally be withdrawn/archived rather than silently disappearing from historical relationships.

## User deletion
Define:

- account deletion
- public profile handling
- authored community content handling
- knowledge contribution attribution requirements
- legally required retention

before broad public launch.

---

# 82. URL and Slug Strategy

Use stable IDs internally.

Human-readable slugs are useful for web SEO.

Example:

```text
/artist/jmw-turner
/reference/misty-hill-country-01
/articles/understanding-watercolor-values
```

API calls should not rely exclusively on mutable titles.

A slug may change; stable ID should remain.

---

# 83. SEO and Web Integration

The Next.js website remains extremely important for public discovery.

Public entities should have web pages where appropriate:

- articles
- artists
- catalog artworks
- references
- public community artworks
- public profiles

Mobile-exclusive creation tools can deep-link to public web results.

The mobile app should complement—not replace—the SEO value of the web encyclopedia.

---

# 84. Web/Mobile Feature Parity

Do not require every feature to launch simultaneously on all platforms.

Use a capability matrix.

Example:

| Feature | Web | Android V1 | iOS future |
|---|---|---|---|
| Browse articles | Yes | Yes | Yes |
| References | Yes | Yes | Yes |
| Studio | Limited/optional | Yes | Yes |
| Projects | Yes later | Yes | Yes |
| Community | Yes | Yes | Yes |
| Reviewer dashboard | Yes | No | No |

Admin/reviewer workflows are often better on web.

The same data/API can support different UX.

---

# 85. Admin and Reviewer Web Console

Do not attempt to perform every moderation task on mobile.

Build web-first administrative surfaces for:

- reference approvals
- knowledge reviews
- report moderation
- user restrictions
- featured content
- taxonomy
- contribution history
- audit events

This can live inside protected Next.js routes.

---

# 86. Future Scalability

Start as a modular monolith.

Do not start with microservices.

Potential future extraction boundaries, only when necessary:

- media processing
- search
- notifications
- recommendation/feed
- heavy Studio cloud processing

Because the public API contract is already stable, services can be extracted later.

---

# 87. Coding Agent Rules — Mandatory

The coding agent must treat this section as high priority.

## 87.1 Product rules

1. Do not redesign the permanent five-tab navigation without explicit approval.
2. Do not turn Community into a generic social feed.
3. Maintain human-verification status for trusted knowledge/reference content.
4. Keep Studio image-first and uncluttered.
5. Preserve the Learn → Reference → Study → Paint → Share loop.
6. Treat Painting Project as a first-class object.
7. Keep CommunityArtwork separate from CatalogArtwork.
8. Keep User/MemberProfile separate from ArtistEntity.
9. Make contribution/review status explicit.
10. Do not remove licensing/provenance metadata.

## 87.2 Architecture rules

1. Mobile accesses backend through versioned API.
2. Next.js and mobile reuse domain rules, not duplicate them.
3. Route handlers stay thin.
4. Validate all external input.
5. Authorize all protected mutations.
6. API never returns raw database models directly.
7. Use migrations for schema changes.
8. Do not break V1 API contracts silently.
9. Keep offline/sync concerns out of UI components.
10. Media stored outside relational database.
11. Use globally stable IDs.
12. Large lists use cursor pagination.
13. Mutations intended for offline retry support idempotency.
14. Never trust a client-supplied owner ID.
15. Keep feature work modular.

## 87.3 UX rules

1. Maximum clarity over feature density.
2. Large artwork/reference imagery.
3. Avoid unnecessary cards.
4. Avoid excessive modals.
5. Use bottom sheets/toolbars appropriately for Studio.
6. Preserve user context when switching tabs.
7. Accessible touch targets.
8. Offline state must be understandable, not alarming.
9. Avoid forced account creation before value is demonstrated where practical.
10. Never hide core permission/license information behind obscure legal text.

---

# 88. Coding Agent Implementation Workflow

For every feature, the agent should follow:

## Step 1 — Identify domain object

Example:
"Save a Reference" concerns User + Reference + Save.

## Step 2 — Define/verify contract

Request and response types.

## Step 3 — Define server policy

Who can perform it?

## Step 4 — Implement service logic

No UI dependency.

## Step 5 — Implement repository/database change

Migration if needed.

## Step 6 — Implement Route Handler

Thin adapter.

## Step 7 — Add shared contract/API client method

## Step 8 — Add mobile repository/local behavior

Include offline behavior where applicable.

## Step 9 — Build UI

Only after the data path is stable.

## Step 10 — Tests

At minimum permissions/service/API behavior.

## Step 11 — Analytics event if meaningful

## Step 12 — Documentation/update blueprint deviation if necessary

---

# 89. Definition of Done for a Cross-Platform Feature

A feature is not complete merely because a button works.

Check:

- [ ] Domain behavior defined
- [ ] Database migration created if required
- [ ] Permissions enforced server-side
- [ ] API contract defined
- [ ] API error cases defined
- [ ] Next.js behavior works if feature exists on web
- [ ] Mobile API client added
- [ ] Offline/caching behavior decided
- [ ] Loading state
- [ ] Empty state
- [ ] Error state
- [ ] Accessibility
- [ ] Analytics where appropriate
- [ ] Tests
- [ ] Old clients not broken
- [ ] Media/privacy implications checked
- [ ] Moderation implications checked for public content

---

# 90. Example End-to-End User Journey

## Journey A — Beginner paints first wcWIKI reference

1. Open app.
2. Home recommends beginner landscape.
3. Tap reference.
4. See Approved Painting Reference.
5. Tap **Study this reference**.
6. Studio opens.
7. Select grayscale.
8. Select 3 values.
9. Save study.
10. App asks:
   - Add to existing project
   - Create project
11. Create "First Mountain Study".
12. Paint offline.
13. Return to project.
14. Upload final photo.
15. Mark completed.
16. Publish.
17. Community artwork is linked to:
   - profile
   - reference
   - project journey
   - study
18. Another artist opens the reference.
19. They see this painting under:
   **Paintings made from this reference**.

This is the product flywheel functioning correctly.

---

# 91. Example Contribution Journey

## Journey B — User contributes a reference

1. Community member opens Contribute.
2. Select **Painting Reference**.
3. Upload photo.
4. Enter:
   - creator
   - ownership
   - permission
   - attribution
   - subject
5. Save draft.
6. Submit.
7. Contribution becomes `submitted`.
8. Reviewer checks image and rights.
9. Reviewer requests clarification or approves.
10. On approval:
    - Reference becomes published/approved.
    - Contributor receives notification.
    - Reference appears in Discover.
    - Reference shows contributor attribution.
11. Future paintings link back to the reference.

---

# 92. Example Knowledge Contribution Journey

1. User notices incorrect statement.
2. Tap **Suggest correction**.
3. Existing section and proposed revision are stored separately.
4. User provides explanation/source.
5. Submit.
6. Reviewer compares revision.
7. Approve/reject/request changes.
8. Publication service creates a new verified revision.
9. Audit/contributor history remains available.

Never overwrite verified text directly from the community form.

---

# 93. Example Cross-Device Sync Journey

1. User signs into wcWIKI.org.
2. Saves 3 references.
3. Android app signs into same account.
4. Sync pulls those saves.
5. User downloads one reference.
6. Creates project offline.
7. Creates value study offline.
8. Connectivity returns.
9. Pending project mutation uploads.
10. Media uploads.
11. Server acknowledges.
12. User opens web.
13. Project and study appear.
14. User edits project title on web.
15. Android later syncs new title.

This must be an architectural acceptance scenario.

---

# 94. Suggested Initial API Error Codes

Examples:

```text
AUTH_REQUIRED
SESSION_EXPIRED
FORBIDDEN
NOT_FOUND
VALIDATION_FAILED
RATE_LIMITED

PROFILE_USERNAME_TAKEN

REFERENCE_NOT_APPROVED
REFERENCE_PERMISSION_MISSING
REFERENCE_NOT_FOUND

PROJECT_NOT_FOUND
PROJECT_NOT_OWNED
PROJECT_VERSION_CONFLICT

MEDIA_UPLOAD_INVALID
MEDIA_PROCESSING_FAILED

ARTWORK_NOT_FOUND
ARTWORK_NOT_PUBLISHABLE

CONTRIBUTION_NOT_EDITABLE
CONTRIBUTION_ALREADY_SUBMITTED

SYNC_CURSOR_INVALID
```

Maintain a documented registry.

---

# 95. Feature Priority Matrix

## Must protect now even if feature comes later

Architecture must account for:

- User profile
- ArtistEntity separation
- Projects
- Studies
- Reference licensing
- Community artwork
- Contribution statuses
- Media provenance
- Stable API
- Cross-device sync
- Moderation states

## Can safely wait

- Groups
- Events
- Marketplace
- Advanced recommendations
- Graph database
- Direct messaging
- Livestream
- Subscription complexity
- AI critique
- Institutional APIs

---

# 96. First Development Epics

Recommended order.

## Epic 0 — Platform contract

- confirm existing wcWIKI stack
- inventory database
- inventory current API/auth
- define `/api/v1`
- define shared contracts
- define user/profile migration strategy

## Epic 1 — Mobile shell

- Expo app
- Android configuration
- five tabs
- design tokens
- navigation
- error/loading foundation
- local DB

## Epic 2 — Authentication/sync identity

- login
- token/session handling
- `/me`
- profile
- logout
- secure storage

## Epic 3 — Discover read API

- articles
- artists
- catalog artwork
- reference list
- reference detail
- search

## Epic 4 — References

- save
- local cache
- offline download
- Studio launch

## Epic 5 — Studio

- image source
- crop
- grid
- grayscale
- Notan
- value study
- color picker
- save study

## Epic 6 — Projects

- create
- edit
- attach reference
- attach study
- notes
- local/offline persistence
- sync

## Epic 7 — Community minimum

- community artwork table/API
- publish
- feed
- detail
- profile
- appreciate
- save
- report foundation

## Epic 8 — Home integration

Build a genuinely useful Home from existing APIs.

## Epic 9 — Production hardening

- performance
- crash reporting
- rate limiting
- moderation tools
- privacy
- terms
- accessibility
- Play Store readiness

---

# 97. Existing wcWIKI Migration Strategy

Before coding, the agent must inspect the current Next.js project and database.

Do not assume this blueprint's table names match the current schema.

Create a mapping:

```text
Current entity/table → Blueprint domain entity
```

For example:

```text
current painting table → CatalogArtwork
current paintingReference → Reference
current artist table → ArtistEntity
current article table → Article
```

Preserve existing URLs and SEO unless there is a deliberate migration plan.

Do not destroy current editorial data to achieve a cleaner theoretical schema.

---

# 98. Backward-Compatible Modernization

If the existing website directly queries database tables from pages/components, gradually introduce services.

Example migration:

```text
OLD
Page → ORM

TRANSITION
Page → ArticleService → ORM
API → ArticleService → ORM

TARGET
Web UI ─┐
        ├→ ArticleService → Repository → DB
API ────┘
```

This lets the website keep working while the mobile API is introduced.

---

# 99. API Documentation

Generate machine-readable API documentation if practical.

OpenAPI is recommended for the public/versioned REST surface.

Benefits:

- typed clients
- agent understanding
- validation
- documentation
- future integrations

The shared TypeScript contracts and OpenAPI schema must not drift.

Choose one canonical generation direction and automate it.

---

# 100. Agent Context Files

To make future coding agents reliable, maintain repository documentation such as:

```text
/docs/architecture.md
/docs/domain-model.md
/docs/api.md
/docs/mobile-sync.md
/docs/community-moderation.md
/docs/reference-licensing.md
/docs/roadmap.md
```

This master blueprint can seed those documents.

Also maintain short, machine-focused project instructions in the repository root explaining:

- permanent navigation
- architectural invariants
- build/test commands
- schema migration rules
- API versioning
- code ownership

---

# 101. Decisions That Should Be Confirmed During V0

The coding agent may inspect the current project and recommend exact choices for:

1. Existing database and ORM
2. Existing authentication provider
3. Existing media storage
4. Existing hosting
5. Existing search mechanism
6. Existing article content format
7. Existing reference permission schema
8. Whether the repo can become a monorepo safely
9. Preferred mobile build/deployment workflow
10. Existing moderation/admin tools

These implementation details may change.

The product/domain principles in this blueprint should not.

---

# 102. Things the Agent Must Not Do Automatically

Without explicit product approval, do not:

- add direct messaging
- add marketplace/payment complexity
- add Stories/Reels
- expose private projects
- publish community edits directly into verified encyclopedia content
- merge community and catalog artwork tables simply because both have images
- merge MemberProfile and ArtistEntity
- remove reference-license metadata
- introduce microservices
- introduce graph database
- introduce AI-generated encyclopedia publishing
- redesign primary tabs
- perform destructive schema migrations
- replace existing stable web URLs
- require always-online Studio usage
- upload private user photos without a clear user action

---

# 103. Product Success Test

At every milestone ask:

### Can a watercolor artist do something meaningfully watercolor-specific here that is difficult to do as coherently on a generic social platform?

Examples of strong answers:

- Find an approved reference and immediately study its values.
- See multiple paintings made from the same reference.
- Learn a technique and open a practical study.
- Show the painting journey rather than only final artwork.
- Connect artwork to palette, reference, and technique.
- Contribute a reference to a trusted community library.
- Correct watercolor knowledge through peer review.

If the answer is merely:

> scroll and like pictures

the product is drifting away from the wcWIKI mission.

---

# 104. Final Architecture Summary

The permanent conceptual architecture is:

```text
                         wcWIKI
                           │
              THE HOME OF WATERCOLOR
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
      LEARN              CREATE             CONNECT
        │                  │                  │
 Knowledge             Studio             Community
 Artists               Projects           Profiles
 Techniques            Studies            Following
 Materials             Journeys           Challenges
        │                  │                  │
        └──────────────────┼──────────────────┘
                           │
                       CONTRIBUTE
                           │
                References / Knowledge
                Corrections / Curation
                           │
                       PEER REVIEW
                           │
                     TRUSTED wcWIKI
```

Permanent mobile shell:

```text
HOME | DISCOVER | STUDIO | COMMUNITY | YOU
```

Cross-platform technical architecture:

```text
                  ┌────────────────────────┐
                  │     Shared Domain      │
                  │ Rules + Data + Policy  │
                  └────────────┬───────────┘
                               │
                         PostgreSQL
                               │
                     Domain/Service Layer
                               │
             ┌─────────────────┼─────────────────┐
             │                 │                 │
          Next.js          /api/v1           Jobs/Media
             │                 │
             │        ┌────────┴────────┐
             │        │                 │
             │     Android             iOS
             │
          Public Web / SEO
```

The central platform entity flow is:

```text
KNOWLEDGE
   ↓
REFERENCE
   ↓
STUDIO STUDY
   ↓
PAINTING PROJECT
   ↓
COMMUNITY ARTWORK / PAINTING JOURNEY
   ↓
PROFILE + COMMUNITY
   ↓
CONTRIBUTION
   ↓
TRUSTED KNOWLEDGE / REFERENCES
```

---

# 105. Final Instruction to Coding Agents

**Do not build the final global community today. Build V1 as a small, elegant watercolor companion sitting on top of a platform architecture that already understands identity, projects, references, studies, artworks, contribution, permissions, synchronization, and community relationships.**

Prefer:

- small UI
- stable entities
- clean APIs
- modular services
- strong provenance
- simple workflows
- reversible decisions

over:

- huge V1 feature count
- premature scale engineering
- generic social features
- tightly coupled screens
- web-only assumptions

The target is not merely to ship an Android application.

The target is to establish the first native client of a long-lived **wcWIKI watercolor ecosystem**.

---

# Appendix A — Recommended V1 Navigation Snapshot

```text
HOME
├─ Continue
├─ Featured Reference
├─ Learn
├─ Community Highlight
└─ Recent Project

DISCOVER
├─ Search
├─ Learn
│  ├─ Articles
│  └─ Techniques
├─ References
├─ Artists
└─ Artworks

STUDIO
├─ Choose Source
│  ├─ Device
│  ├─ Reference
│  └─ Project
├─ Crop
├─ Grid
├─ Grayscale
├─ Notan
├─ Values
├─ Color Picker
└─ Flip

COMMUNITY
├─ Feed
├─ Artwork Detail
├─ Publish
└─ Member Profile

YOU
├─ Profile
├─ Projects
├─ My Artworks
├─ Saved
├─ Studies
└─ Settings
```

---

# Appendix B — Recommended Minimum Domain Relationship Diagram

```text
User
 ├── MemberProfile
 ├── PaintingProject
 │    ├── ProjectStep
 │    ├── Study
 │    └── Final CommunityArtwork
 ├── CommunityArtwork
 ├── Collection
 ├── Save
 ├── Contribution
 ├── Comment
 └── Appreciation

ArtistEntity
 ├── CatalogArtwork
 ├── Article relationships
 └── Technique relationships

Reference
 ├── License
 ├── PaintingProject
 ├── Study source
 └── CommunityArtwork

Article
 ├── Citation
 ├── Technique
 ├── ArtistEntity
 └── CatalogArtwork

Contribution
 ├── Revision
 ├── Review
 └── Published target
```

---

# Appendix C — V1 Release Gate

Do not call V1 production-ready until these are true:

- [ ] Same account works on web and Android
- [ ] Mobile uses versioned API
- [ ] No mobile dependency on browser-only Server Actions
- [ ] Discover reads real wcWIKI data
- [ ] Approved reference provenance is shown
- [ ] Reference opens in Studio
- [ ] Studio preserves original image
- [ ] At least one useful study can be saved
- [ ] Project can be created and synced
- [ ] Community artwork can be published safely
- [ ] Public artwork belongs to a member profile
- [ ] Save state syncs
- [ ] Public user content has moderation status
- [ ] API authorization tests exist
- [ ] Media pipeline does not expose private originals
- [ ] Android handles weak/no connectivity gracefully
- [ ] Crash/error monitoring is enabled
- [ ] Privacy/terms/reporting basics exist
- [ ] Existing wcWIKI web functionality/SEO has not been accidentally broken

---

# Appendix D — Technical Basis Validated for This Blueprint

At the time this blueprint was prepared:

- Current Next.js App Router supports Route Handlers using standard HTTP methods, making it suitable for the first versioned mobile-facing API inside the existing Next.js application.
- Next.js documentation explicitly treats Route Handlers as public-facing API surfaces that require authentication/authorization checks.
- Expo supports monorepo workflows, making a Next.js + Expo + shared TypeScript contract structure practical.
- Expo provides persistent SQLite access for Android/iOS.
- Android's official offline-first architecture guidance recommends a persistent local data source, repositories, synchronization, and queued/lazy writes where appropriate.

These technology choices are implementation recommendations, not permanent product constraints. Use current stable versions and official documentation when the code is implemented.

---

**End of wcWIKI Mobile + Web Platform Blueprint**
