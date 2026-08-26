# wcWIKI Mobile App — V1 UI/UX Specification

**Document type:** Detailed UI/UX implementation specification  
**Primary use:** Give this file together with the generated UI mockup images to a coding agent/development team  
**Platform priority:** Android first  
**Future platform:** iOS  
**Web ecosystem:** Existing wcWIKI Next.js system  
**Product:** wcWIKI — The Home of Watercolor  
**Status:** V1 UI source-of-direction document

---

# 1. Purpose of This Document

This document defines the complete user-interface architecture required for **wcWIKI Mobile V1**.

It should be used together with:

1. The master platform blueprint:
   - `WCWIKI_MOBILE_WEB_PLATFORM_BLUEPRINT.md`
2. The generated high-fidelity mockups for the five main screens:
   - Home
   - Discover
   - Studio
   - Community
   - You
3. The wcWIKI logo/brand assets
4. The current wcWIKI website and existing Next.js system

The coding agent should study the five generated mockup images before implementing the UI.

Those images establish the intended visual language.

This Markdown file defines:

- all V1 screens
- the purpose of each screen
- layout hierarchy
- information priority
- navigation relationships
- CTAs
- reusable UI components
- visual behavior
- empty/loading/error states
- mobile interaction principles
- private/public distinctions
- screen-to-screen flows
- future-safe placeholders
- implementation priorities

The goal is to ensure the app is built as one coherent product rather than as a collection of independently designed screens.

---

# 2. Product UI Philosophy

wcWIKI should feel like:

> **a watercolor studio + art encyclopedia + curated reference library + artist community**

It should NOT feel like:

- a generic social media app
- an admin dashboard
- a SaaS application
- a marketplace
- a Wikipedia clone
- a generic photo editor
- a collection of unrelated tools

The product must communicate three characteristics simultaneously:

### Calm
The interface should not compete with the artwork.

### Trusted
Knowledge and approved references must clearly feel curated and verified.

### Creative
The product should feel designed for practicing artists.

---

# 3. Permanent Mobile Navigation

The primary navigation is fixed for the foreseeable future:

```text
HOME | DISCOVER | STUDIO | COMMUNITY | YOU
```

These are the five permanent top-level destinations.

Do not add additional bottom-navigation tabs in V1.

Do not redesign these into:

- hamburger navigation
- six or seven tabs
- a central social feed
- a giant floating Studio button

without explicit product approval.

---

# 4. Meaning of the Five Main Destinations

## 4.1 Home

**Role:** Personal watercolor companion.

Home tells the user what they can meaningfully continue, learn, study, or discover now.

It is not a social feed.

---

## 4.2 Discover

**Role:** Encyclopedia + curated discovery.

Contains:

- Learn
- References
- Artists
- Artworks
- Search

---

## 4.3 Studio

**Role:** Artist study workspace.

Contains tools for analyzing and preparing references.

The image should be more visually important than the controls.

---

## 4.4 Community

**Role:** Watercolor salon/community.

Contains artist work, painting journeys, and meaningful interaction.

It should not imitate Instagram's visual hierarchy.

---

## 4.5 You

**Role:** Personal watercolor identity + private workspace.

Contains:

- public profile identity
- works
- journeys
- projects
- studies
- saved content
- contributions
- settings

---

# 5. Visual Source of Truth

The five generated high-fidelity images should be treated as the primary visual references for V1.

The coding agent must infer reusable styling from them.

## Main visual references

### Screen A — Home
Defines:

- header treatment
- logo treatment
- warm paper background
- card radius
- card shadow
- editorial typography
- teal accent
- gold trust indicator
- section headings
- content spacing
- bottom navigation

### Screen B — Discover
Defines:

- search bar
- category tabs
- filter chips
- image-grid cards
- reference-card metadata

### Screen C — Studio
Defines:

- darker working surface
- segmented controls
- value selector
- slider
- tool buttons
- primary/secondary Studio actions
- light bottom navigation against dark workspace

### Screen D — Community
Defines:

- community page header
- Featured/Following/Recent tabs
- art-first post cards
- profile/avatar presentation
- Painting Journey indicator
- subtle interaction controls

### Screen E — You
Defines:

- personal profile composition
- stats
- artwork grid
- private utility lists
- contribution area
- settings entry point

When this specification and a generated image disagree about purely visual detail, prefer the generated image unless doing so creates a functional/accessibility problem.

---

# 6. Global Design Direction

## 6.1 Overall feeling

Target:

```text
Modern art book
+
Watercolor sketchbook
+
Quiet gallery
+
Practical studio
```

Avoid:

```text
SaaS dashboard
+
social engagement machine
+
heavy gradients
+
cartoon UI
```

---

# 7. Brand Application

The wcWIKI logo contains:

- book/page geometry
- organic watercolor motion
- muted gold
- sage
- teal

These should inform the app.

The full logo should not be repeated everywhere.

Recommended use:

- Splash
- Onboarding
- Home header
- Discover header
- Community header
- About screen
- subtle avatar/verification badge where justified

Use the logo mark alone where compactness is required.

---

# 8. Color Direction

Exact production colors should be extracted/refined from brand assets.

Conceptual system:

```text
surface.canvas       warm paper white
surface.card         near white
surface.subtle       soft warm gray
surface.studio       deep neutral charcoal

text.primary         near-black charcoal
text.secondary       muted gray
text.tertiary        soft gray

brand.teal           main interaction color
brand.tealSoft       subtle backgrounds
brand.gold           curation/trust/accent
brand.sage           secondary watercolor accent

border.subtle        warm gray
status.success       accessible green
status.warning       accessible amber
status.error         accessible red
```

Approximate intent only:

```text
Canvas:  #F8F7F2
Text:    #20201E
Teal:    #56898A
Gold:    #D8B566
```

Do not scatter literal color values throughout screen code.

Use design tokens.

---

# 9. Typography Direction

Recommended hierarchy:

## Display/editorial
Elegant serif.

Used for:

- Home greeting
- page titles
- article titles
- artist names
- artwork titles
- reference titles

## UI/body
Highly readable sans-serif.

Used for:

- metadata
- labels
- buttons
- navigation
- settings
- forms
- Studio controls

Possible font strategy:

```text
Editorial: Source Serif 4 or equivalent
UI: Inter / Manrope / equivalent
```

Exact font selection may depend on mobile bundling/performance.

---

# 10. Spacing System

Use a consistent spacing scale.

Recommended:

```text
4
8
12
16
20
24
32
40
48
```

Primary screen horizontal padding should remain consistent.

Avoid arbitrary spacing per screen.

---

# 11. Card Design

V1 cards should generally use:

- warm-white/card surface
- subtle shadow
- thin/subtle border if needed
- moderate rounded corners
- generous image areas
- minimal decorative chrome

Avoid:

- excessive nested cards
- strong shadows
- glass blur
- neon highlights

---

# 12. Watercolor Decorative Elements

Use watercolor brush motifs sparingly.

Appropriate:

- empty states
- onboarding
- header background accent
- section divider
- profile decorative background

Inappropriate:

- every card
- every button
- every tab
- Studio image area

The artwork itself is the main visual content.

---

# 13. Bottom Navigation Specification

Five items:

```text
Home
Discover
Studio
Community
You
```

## Selected state

- teal icon
- teal label
- possibly filled icon treatment

## Unselected

- neutral gray
- outline icon style

## Behavior

Each tab should preserve navigation history when feasible.

Example:

```text
Discover
  → Reference Detail
  → switch to Studio
  → switch back to Discover
```

Return to Reference Detail, not necessarily Discover root.

---

# 14. Header Patterns

Three main header types.

## 14.1 Brand header

Used on:

- Home
- Discover
- Community

Contains:

```text
wcWIKI logo/mark
wcWIKI
optional subtitle
page-level actions
```

---

## 14.2 Page title header

Used on:

- You
- Settings
- Projects
- Studies
- Saved

Contains:

```text
Page title
optional right action
```

---

## 14.3 Detail header

Used on:

- Reference Detail
- Article Detail
- Artist Detail
- Artwork Detail
- Project Detail

Contains:

```text
Back
optional save/share/more
```

May collapse/minimize during scroll.

---

# 15. V1 Screen Inventory

The V1 app requires the following screen/system groups.

```text
A. App Start / Authentication
B. Home
C. Discover
D. References
E. Learn
F. Artists
G. Catalog Artwork
H. Studio
I. Projects
J. Community
K. You
L. Saved / Studies
M. Settings / Offline
N. Shared System States
```

Approximately 40 primary screens/states are described below.

Some are full screens.

Some are sheets/dialogs.

---

# PART A — APP START + AUTHENTICATION

# UI 01 — Splash Screen

## Purpose

Initialize app and establish brand.

## Layout

Center:

```text
wcWIKI logo

The Home of Watercolor
```

Optional subtle watercolor sweep.

Bottom or center:

small non-intrusive loading indicator if startup exceeds a moment.

## System functions

During this screen:

- initialize local DB
- check authentication
- load feature flags
- inspect cached profile
- prepare sync
- detect migration requirements

## Navigation

```text
Authenticated + onboarded
→ Home

Authenticated + onboarding incomplete
→ Onboarding

Unauthenticated
→ Welcome
```

## Do not include

- progress percentage
- marketing carousel
- legal text
- buttons

---

# UI 02 — Welcome Screen

## Purpose

Explain wcWIKI value quickly.

## Layout

Upper:

- brand/logo
- large watercolor artwork/reference visual

Text:

```text
wcWIKI

Learn watercolor.
Find references.
Study before you paint.
Share what you create.
```

Primary:

```text
Get Started
```

Secondary:

```text
I already have an account
```

## Product principle

One powerful introduction is preferred over many tutorial slides.

---

# UI 03 — Artist Experience

## Heading

```text
Where are you in your
watercolor journey?
```

Options:

```text
New to Watercolor
Learning & Practicing
Practicing Artist
Professional Artist
Teacher
```

## Behavior

Single-select.

This is personalization only.

It must NOT assign authorization roles.

## Actions

Primary:

```text
Continue
```

Secondary:

```text
Skip
```

---

# UI 04 — Interests

## Heading

```text
What inspires you?
```

Selectable topics:

```text
Landscape
Urban
Portrait
Botanical
Animals
Still Life
Abstract
Color
Techniques
```

Use visual chips or small image-backed cards.

## Behavior

Multi-select.

Do not force excessive selections.

## Actions

```text
Start Exploring
Skip for now
```

---

# UI 05 — Sign In

## Layout

```text
wcWIKI

Welcome back

Email
[                         ]

Password
[                         ]

Sign In

Continue with Google

Forgot password?

Create an account
```

## Requirements

- password visibility toggle
- inline validation
- keyboard-aware form
- loading state
- error state
- secure credential flow

---

# UI 06 — Create Account

## Fields

```text
Display Name
Username
Email
Password
```

Optional:

- password confirmation depending auth provider

## Username

Show availability inline:

```text
✓ username available
```

or:

```text
Username already taken
```

## CTA

```text
Create wcWIKI Account
```

## Privacy

Do not request unnecessary personal details.

---

# PART B — HOME

# UI 07 — Home Main

**Generated visual exists.**

This generated mockup is the primary visual reference.

## Purpose

Answer:

> What is useful for me to do in wcWIKI right now?

## Section order

Recommended:

```text
Header
Greeting
Continue Painting / Continue Learning
Reference for You
5-Minute Study
Learn
From the Community
Bottom Nav
```

## Header

```text
wcWIKI mark + wordmark
Search
Notifications
```

## Greeting

Example:

```text
Good morning, Upanith
What will you paint today?
```

Greeting may become generic for logged-out users.

## Continue Card

Show either:

- active project
- learning continuation

Do not show multiple large Continue cards.

## Reference for You

Must include:

- large image
- title
- category
- level
- Approved Painting Reference indicator
- CTA:

```text
Study this Reference
```

This is a key conversion point.

## 5-Minute Study

Compact card.

Example:

```text
Simplify this scene into 3 values.
Focus on light, mid, and dark.
```

Action:

```text
Start →
```

## Learn

Two compact editorial learning cards.

## Community preview

Two artwork previews.

Avoid turning Home into Community feed.

---

# UI 08 — Notifications

## Entry

Home notification icon.

## Layout

```text
Notifications
```

Group by date:

```text
Today
Earlier
```

Examples:

```text
Maya appreciated your painting
Rainy Street

Your reference submission was approved

New wcWIKI article:
Understanding Lost Edges
```

## V1 notification types

- appreciation
- contribution/review status
- important platform/editorial update
- account/system

## Empty state

```text
You're all caught up.
```

---

# PART C — DISCOVER

# UI 09 — Discover Main

**Generated visual exists.**

## Purpose

Unified access to wcWIKI knowledge and visual discovery.

## Header

```text
wcWIKI
Discover
Filter
```

## Search

Large search field:

```text
Search artists, techniques, paintings, references…
```

## Primary Discover tabs

```text
Learn
References
Artists
Artworks
```

## V1 default

Reference-focused behavior is acceptable.

## Reference chips

Example:

```text
For You
Landscape
Urban
Flowers
Portrait
```

## Grid

Two-column.

Card elements:

```text
Image
Title
Category
Difficulty
Save icon
```

The reference image must dominate.

---

# UI 10 — Search Focus

## Entry

Tap global search.

## Layout

```text
← [ search query                × ]
```

Then:

```text
Recent Searches

water control
trees
Joseph Zbukvic

Suggested

Landscape
Values
Wet-on-wet
Urban watercolor
```

## Behavior

Keyboard remains active.

Tap suggestion immediately searches.

Clear recent history option may be added unobtrusively.

---

# UI 11 — Search Results

## Purpose

Reveal wcWIKI as an interconnected knowledge system.

## Top

```text
Trees

All
Learn
References
Artists
Artworks
```

## All result layout

Group by entity:

```text
KNOWLEDGE
Painting Trees in Watercolor
Negative Painting for Foliage
See all

REFERENCES
[ image ][ image ][ image ]
See all

ARTISTS
[ artist rows ]
See all

ARTWORKS
[ image ][ image ]
See all
```

## Important

Do not represent every entity using the same card.

The user should understand what kind of thing each result is.

---

# PART D — LEARN

# UI 12 — Learn Hub

## Entry

Discover → Learn.

## Purpose

Watercolor learning gateway.

## Layout

```text
Learn

[ Search learning... ]

START HERE

Watercolor Basics
Color & Mixing
Water & Washes
Values & Light
Composition
Brush Techniques
Paper & Materials
```

Then modules:

```text
Continue Learning
Featured Technique
Learn from Masters
Recently Added
```

## Design

More editorial than LMS.

Avoid:

- classroom dashboards
- course completion obsession
- excessive progress charts

---

# UI 13 — Article / Technique Detail

## Purpose

Readable knowledge + practical next step.

## Header

```text
←                         Save
```

## Hero

```text
Understanding Lost Edges

Technique · 6 min

[ example image ]
```

## Content layout

Readable narrow body.

Possible sections:

```text
What is a lost edge?
Why artists use it
How to create it
Common mistakes
Examples
```

## Citations

Support an expandable:

```text
Sources & References
```

## Practical CTA

Important:

```text
TRY IT

Practice Lost Edges
with a selected reference

Start Study
```

## Related section

```text
Related Techniques

Wet-on-Wet
Edge Control
Atmospheric Perspective
```

## Save

Save to Learning.

---

# PART E — REFERENCES

# UI 14 — References List

This is represented inside the generated Discover mockup.

If a dedicated route/view is used, retain the same design.

## Filters

V1:

- For You
- Landscape
- Urban
- Flowers
- Portrait

Optional basic filter sheet:

- level
- orientation
- subject

Do not overbuild filters.

---

# UI 15 — Reference Detail

**High-priority secondary screen.**

## Purpose

Convert discovery into actual painting/study.

## Header

```text
←                       Save   ⋯
```

## Hero

Large reference image.

## Identity

```text
Mist over the Hills

✓ Approved Painting Reference

Landscape · Intermediate
```

Gold indicates trusted/approved status.

## Study relevance

```text
Good for studying

Atmospheric perspective
Value separation
Soft edges
Depth
```

## Primary CTA

Very prominent:

```text
Study this Reference
```

This should be the strongest action on the page.

## Secondary actions

```text
Save
Download
Share
```

## About

Short reference information.

## Permission card

Critical.

Example:

```text
PAINTING PERMISSION

✓ Approved to paint from

Attribution
Not required

Commercial painting
See license details
```

This must be human-readable.

## Suggested Studies

Cards/buttons:

```text
3-Value Study
Notan
Composition
```

## Paintings from this Reference

Display community works linked to this reference.

Even if empty in early V1, the structure should exist.

## Similar References

2-column or horizontal image cards.

---

# UI 16 — Reference Full-Screen Viewer

## Entry

Tap hero reference image.

## Layout

Dark/neutral image viewing environment.

```text
←                           ⋯

             IMAGE
```

## Features

- pinch zoom
- pan
- double-tap zoom optional
- controls hide when idle

## Actions

Possible action sheet:

```text
Study this Reference
Save
Download
Reference Information
Share
```

This screen may be used while an artist is physically painting.

Avoid clutter.

---

# PART F — ARTISTS

# UI 17 — Artists List

## Purpose

Discover watercolor artists as encyclopedia entities.

## Layout

```text
Artists

[ Search artists ]

Featured
Historical
Contemporary
```

Artist card:

```text
[ portrait ]

Joseph Zbukvic

Australia

Atmospheric watercolor,
urban landscapes
```

## Important

Do not make every artist card look like a community-profile card.

---

# UI 18 — Artist Detail

This represents `ArtistEntity`, not necessarily a community account.

## Header

```text
←                          Save
```

## Hero

```text
[ portrait ]

Joseph Zbukvic
Australian watercolor artist
```

## Sections

```text
Overview
Known For
Techniques
Selected Artworks
Related Articles
References / Sources
```

## Community account linking

Only show:

```text
View wcWIKI Profile
```

or Follow if the artist has a verified linked MemberProfile.

Do not assume every ArtistEntity can be followed.

---

# PART G — ARTWORKS / CATALOG

# UI 19 — Artworks List

## Entry

Discover → Artworks.

## Tabs

```text
All
Masters
Community
```

V1 may emphasize master/catalog artworks here.

## Layout

Two-column visual gallery.

Card:

```text
[ artwork ]

Artwork Title
Artist Name
Year
```

---

# UI 20 — Catalog Artwork Detail

## Feeling

Small museum/catalog page.

## Header

```text
←                         Save
```

## Hero

Large artwork.

## Metadata

```text
Venice from the Lagoon

J.M.W. Turner
1840

Watercolor on paper
```

## Sections

```text
About this Work
Artist
Techniques
Historical Context
Related Artworks
Sources
```

## Future-safe CTA

Can later support:

```text
Study Composition
```

but not required in V1.

---

# PART H — STUDIO

# UI 21 — Studio Landing

## Purpose

Start a study.

## Layout

```text
Studio

Study before you paint.

[ subtle wcWIKI brush motif ]

START WITH

Photo from Device
wcWIKI Reference
Existing Project

Recent Studies
[ ][ ][ ]
```

## Actions

### Photo from Device
Open Android native picker.

### wcWIKI Reference
Open source picker.

### Existing Project
Open project selector.

## Logged-out behavior

Device photo Studio may be allowed without an account.

Sync/project/publication can require login.

---

# UI 22 — Studio Reference Source Picker

## Layout

```text
Choose Reference

[ Search ]

Saved
Recent
Browse
```

Grid of reference thumbnails.

## Behavior

Tap immediately opens selected reference into Studio.

---

# UI 23 — Studio Workspace

**Generated visual exists.**

This mockup is the main implementation reference.

## Purpose

Perform visual analysis.

## Visual hierarchy

The image must dominate.

The UI exists around the reference—not the other way around.

## Layout

```text
Header

Large image

Original | Values | Notan

2 | 3 | 5 | 7

Threshold slider

Crop | Grid | Color | Flip

Save Study

Add to Project

Bottom Nav
```

## Workspace colors

Use dark neutral background around image/tools where color judgment benefits.

Bottom nav remains light in the generated design.

## Core V1 modes

```text
Original
Values
Notan
```

## Values

Selector:

```text
2
3
5
7
```

3 selected by default only if appropriate.

## Threshold

Slider with immediate preview update.

## Core tools

```text
Crop
Grid
Color
Flip
```

## Primary

```text
Save Study
```

## Secondary

```text
Add to Project
```

---

# UI 24 — Studio Tool Bottom Sheet

Reusable component.

Do not navigate to a whole new page for every tool.

## Grid sheet

```text
Grid

Off
2×2
3×3
4×4
Custom

Opacity
─────●─────

Line Weight
──●────────
```

## Crop sheet

```text
Crop

Free
Original
1:1
4:3
3:2
16:9

Reset
Apply
```

## Color sheet

```text
Selected Color

●

HEX
#849B8F

RGB
132 · 155 · 143

Value
4 / 10
```

## Flip

Can be immediate rather than sheet-based.

---

# UI 25 — Save Study Sheet

## Layout

```text
Save Study

3-Value Study

[ preview ]

Save to

○ Save Only
○ New Painting Project
○ Rainy Street
○ Misty Landscape

Save
```

## Behavior

If Save Only:
create synced/private Study where appropriate.

If project:
attach.

If New Painting Project:
open quick create.

---

# UI 26 — New Painting Project Quick Sheet

## Layout

```text
New Painting Project

Project Name
[ Mist Over the Hills ]

Reference
Mist over the Hills ✓

Study
3-Value Study ✓

Create Project
```

Do not ask advanced project details here.

---

# PART I — PAINTING PROJECTS

# UI 27 — Projects List

## Entry

You → Painting Projects.

## Header

```text
Painting Projects

Active
Completed

+ New Project
```

## Card

```text
[ thumbnail ]

Rainy Colombo

Painting

Reference ✓
Value Study ✓
Final Painting —

Updated today

Continue →
```

## Completed cards

Show subtle completion indicator.

---

# UI 28 — Project Detail

**High-priority secondary screen.**

## Purpose

Private creative workspace.

## Header

```text
← Rainy Colombo                ⋯
```

## Hero

Reference or project cover.

## Status

```text
Painting
In Progress
```

## Reference

```text
REFERENCE
[ image ]
Mist over the Hills
```

## Studies

```text
STUDIES

[ 3-Value ]
[ Notan ]
[ Grid ]
```

## Notes

```text
NOTES

Keep the distant buildings lighter...
```

## WIP

```text
WORK IN PROGRESS

[ photo ]
[ photo ]

+ Add WIP Photo
```

## Primary contextual action

If not completed:

```text
Add Final Painting
```

If final attached:

```text
Complete Project
```

---

# UI 29 — Edit Project

## Fields

```text
Project Title

Description / Notes

Status
Planning
Painting
Completed

Visibility
Private
Unlisted
Public
```

## V1 default

Private.

Publishing a community artwork should be explicit.

Never publish projects automatically.

---

# UI 30 — Add WIP / Progress

## Layout

```text
Add Progress

[ Add Photo ]

Stage

○ Sketch
○ First Wash
○ Midway
○ Finishing
○ Other

Note
[                         ]

Add to Project
```

If V1 scope requires simplification:

use only:

- photo
- note

while retaining `stage` in the future data model if appropriate.

---

# UI 31 — Complete Project

## Emotional role

This is a meaningful completion moment.

Avoid over-gamification.

## Layout

```text
Complete Painting

[ final painting ]

Rainy Colombo

You finished your painting.

Mark Completed
```

Secondary:

```text
Complete & Share
```

---

# PART J — COMMUNITY

# UI 32 — Community Main

**Generated visual exists.**

## Purpose

Discover and learn from watercolor artists.

## Header

```text
wcWIKI
Community
Share/Plus
```

## Tabs

```text
Featured
Following
Recent
```

V1 can initially activate only relevant tabs.

## Post card

Required hierarchy:

```text
Artist
Artwork
Artwork title
short note
Painting Journey indicator if available
Reference link if available
Appreciate
Save
Comment count
```

The painting should remain dominant.

## Engagement

Keep numbers visually secondary.

---

# UI 33 — Community Artwork Detail

**High-priority secondary screen.**

## Header

```text
←                             ⋯
```

## Artist identity

```text
Maya Chen
@mayawatercolors          Follow
```

## Artwork

Large.

## Metadata

```text
Rainy Street

Artist note...
```

## Actions

```text
Appreciate
Save
```

## Painting Journey

If attached:

```text
PAINTING JOURNEY

Reference
[ image ]

3-Value Study
[ image ]

Palette
...

WIP
[ image ]
```

## Techniques

```text
Wet-on-wet
Dry Brush
```

## Reference

```text
Mist over the Hills →
```

## Comments

Can be added in V1 if moderation is ready.

If not, the UI can omit comments rather than shipping an unsafe incomplete system.

---

# UI 34 — Publish Painting

## Purpose

Fast and low-friction community publishing.

## Layout

```text
Share Your Painting

[ Add Final Painting ]

Title
[                         ]

Tell us about it
[                         ]

Painting Project
Rainy Colombo ✓

Reference
Mist over the Hills ✓

Techniques
+ Add Technique

Visibility
Public

Publish
```

## Metadata principle

Do NOT require all possible artist metadata.

Optional later:

- pigments
- paper
- brushes
- dimensions
- palette
- location

---

# UI 35 — Publish Success

## Layout

```text
Your painting is now
part of wcWIKI.

[ artwork preview ]

View Painting

Share

Done
```

## Tone

Quiet celebration.

No confetti overload.

---

# UI 36 — Public Member Profile

MemberProfile, not ArtistEntity.

## Layout

```text
←

[ avatar ]

Maya Chen
@mayawatercolors

Watercolor artist
Landscape · Urban

Follow
```

Stats:

```text
24 Works
8 Journeys
```

Tabs:

```text
Works
Journeys
Collections
```

Gallery below.

## Privacy

Never show:

- private projects
- saved references
- private studies
- private collections
- account settings

---

# UI 37 — Report Content Sheet

## Entry

Artwork/profile/context menu.

## Layout

```text
Report this artwork

Copyright

Spam

Not watercolor / irrelevant

Harassment or inappropriate content

Other

Submit Report
```

## Behavior

Do not immediately tell the reporter the content was removed.

Show:

```text
Thank you. We'll review this report.
```

---

# PART K — YOU

# UI 38 — You Main

**Generated visual exists.**

## Purpose

Artist identity + private personal watercolor space.

## Header

```text
You                        Settings
```

## Profile

```text
Avatar

Maya Chen
@mayawatercolors

Watercolor artist • Landscapes • Urban

Edit Profile
```

## Stats

Prioritize meaningful activity:

```text
24 Works
8 Journeys
12 Contributions
```

Do not prioritize follower count at top.

## Profile tabs

```text
Works
Journeys
Collections
```

## Artwork grid

Two columns.

## Private section

```text
YOUR WATERCOLOR SPACE

Painting Projects
Saved References
Saved Learning
Studies
Saved Artworks
```

## Contribution section

```text
CONTRIBUTE TO wcWIKI

Submit a Painting Reference
Suggest a Correction
```

These may open web or future V1 contribution flows depending implementation readiness.

---

# UI 39 — Edit Profile

## Layout

```text
Edit Profile

[ avatar ]
Change Photo

Display Name

Username

Bio

Artist Level

Interests

Country / Region
Optional

Website
Optional

Save Changes
```

## Guidelines

Country/region optional.

No precise location by default.

Do not request unnecessary demographic data.

---

# PART L — SAVED + STUDIES

# UI 40 — Saved Content Hub

## Entry

You → relevant saved item.

Can support tabs:

```text
Saved

References
Learning
Artworks
Artists
```

## References

Two-column visual grid.

## Learning

Editorial rows/cards.

## Artworks

Image grid.

## Artists

Artist rows.

Use one common Saved architecture instead of inventing separate unrelated screens.

---

# UI 41 — Studies Library

## Layout

```text
Studies

All
Values
Notan
Grid
Color
```

Study card:

```text
[ study preview ]

3-Value Study

Mist over the Hills

Today
```

## Sort

Default:

Most Recent.

---

# UI 42 — Study Detail

## Layout

```text
←                            ⋯

3-Value Study

[ study image ]

Source
Mist over the Hills

Created
24 Aug 2026

Settings
3 Values
Threshold 58%

Open in Studio

Add to Project
```

---

# PART M — SETTINGS / OFFLINE

# UI 43 — Settings

## Layout

```text
Settings

ACCOUNT
Profile
Email & Sign In

APP
Appearance
Language
Downloads
Sync

NOTIFICATIONS
Notification Preferences

PRIVACY
Privacy
Blocked Users

ABOUT
About wcWIKI
Terms
Privacy Policy
Help

Sign Out
```

## V1 implementation

Only show settings that actually function.

Do not show dead toggles.

---

# UI 44 — Downloads / Offline Content

## Layout

```text
Offline Content

Downloaded References
14 references
328 MB
Manage

Downloaded Learning
6 articles

Download over Wi-Fi only       ON
```

## Purpose

Artists may work in low-connectivity environments.

Offline use is strategically valuable.

---

# UI 45 — Notification Preferences

If V1 notifications exist.

## Groups

```text
Community
Appreciations
Comments
Follows

Contributions
Review updates
Approval results

wcWIKI
New learning content
Important announcements
```

Push/email can be separate later.

---

# UI 46 — Appearance

If implemented in V1.

Options:

```text
System
Light
Dark
```

Studio dark workspace is independent from global appearance.

The app does not need an elaborate theme editor.

---

# PART N — SHARED SYSTEM UI STATES

# UI 47 — Empty State

Reusable visual system.

Example for Saved References:

```text
No saved references yet.

[ subtle watercolor sweep ]

Find something beautiful
to paint.

Explore References
```

## Principles

- explain what is empty
- show a meaningful next action
- use decorative watercolor sparingly

---

# UI 48 — Offline State

Use a small banner:

```text
Offline
You're viewing saved content.
```

For queued writes:

```text
Saved on this device.
We'll sync it when you're online.
```

Avoid scary full-screen errors for normal offline use.

---

# UI 49 — Syncing State

Usually subtle.

Example:

```text
Syncing…
3 changes remaining
```

Could live:

- in You
- project header
- global small status area

Do not make users manually trigger sync during normal operation.

---

# UI 50 — Error State

Example:

```text
We couldn't load this reference.

Check your connection
and try again.

Try Again
```

Error copy should identify the failed object whenever possible.

Avoid generic:

```text
Something went wrong
```

when more useful information is available.

---

# UI 51 — Loading Skeleton

Use for:

- Discover grids
- Community cards
- Home
- Saved
- Artist lists

The skeleton should reflect final layout dimensions.

Avoid large spinning loaders for list/content pages.

---

# UI 52 — Destructive Confirmation

Used for:

- deleting draft project
- removing study
- unpublishing artwork
- signing out only when needed

Example:

```text
Delete this project?

This removes the project from
your account.

Cancel
Delete
```

Do not use generic "Are you sure?" without explaining the action.

---

# 16. Reusable Component Inventory

The development agent should implement reusable components.

## 16.1 Navigation

```text
BottomNavigation
TopBrandHeader
TopPageHeader
TopDetailHeader
BackButton
```

## 16.2 Content cards

```text
ReferenceCard
CommunityArtworkCard
CatalogArtworkCard
ArticleCard
TechniqueCard
ArtistCard
ProjectCard
StudyCard
LearningMiniCard
```

## 16.3 Profile

```text
Avatar
ProfileHeader
PublicProfileStats
OwnProfileStats
FollowButton
```

## 16.4 Trust / metadata

```text
ApprovedReferenceBadge
VerifiedBadge
DifficultyLabel
CategoryChip
TechniqueChip
MetadataRow
LicenseSummaryCard
```

## 16.5 Controls

```text
PrimaryButton
SecondaryButton
TextButton
IconButton
SegmentedTabs
FilterChip
SearchField
Slider
Toggle
FormField
Textarea
```

## 16.6 Studio

```text
StudioCanvas
StudioModeSelector
ValueLevelSelector
StudioToolButton
StudioToolSheet
ColorInspector
GridOverlay
BeforeAfterControl
```

## 16.7 System

```text
EmptyState
ErrorState
OfflineBanner
SyncIndicator
LoadingSkeleton
Toast
BottomSheet
ConfirmationDialog
```

---

# 17. Interaction Rules

## 17.1 Primary CTA

Each major screen should normally have one dominant action.

Examples:

```text
Reference Detail:
Study this Reference

Studio:
Save Study

Project:
Add Final Painting / Complete Project

Publish:
Publish

Article:
Start Study
```

Avoid multiple competing primary buttons.

---

# 18. Button Hierarchy

## Primary

Solid teal.

Used for decisive action.

## Secondary

Outline or softer surface.

## Tertiary

Text-only.

## Trust/verified

Gold is NOT a normal CTA color.

Gold primarily communicates:

- approval
- curation
- contribution/recognition
- special editorial emphasis

---

# 19. Image Handling UI

Images are central.

## Reference cards

Use crop that respects subject.

## Artwork

Avoid text overlays unless absolutely necessary.

## Studio

Preserve original aspect ratio as much as possible.

## Full-screen viewer

Use neutral/dark background.

## Upload

Show:

- preview
- processing state
- failure state
- replace/remove options

---

# 20. Search UI Rules

Search should be available prominently in Discover.

Global search should understand multiple entity types.

Search result types must be identifiable.

Search must not require users to know wcWIKI's taxonomy.

---

# 21. Privacy-Aware UI Rules

## Private by default

- Painting Projects
- Studies
- WIP photos
- device references

## Public only through explicit publishing

- Community Artwork
- Public Painting Journey
- Public profile fields

Never automatically publish a project because the user added a final image.

---

# 22. Public vs Private Profile Difference

## Own You screen

Shows:

```text
Works
Journeys
Collections
Projects
Saved
Studies
Contributions
Settings
```

## Other member profile

Shows only:

```text
Public profile
Works
Journeys
Public Collections
Follow
```

Never accidentally expose private personal-space data.

---

# 23. Approved Reference UI Rule

Only approved references display:

```text
Approved Painting Reference
```

The visual badge should be:

- restrained gold
- clear
- consistent

Do not use the badge for community artwork.

---

# 24. Community Language

Recommended:

```text
Appreciate
```

instead of:

```text
Like
```

This reinforces an art-community tone.

Other terminology:

```text
Painting Journey
Study
Reference
Contribution
Artist Notes
```

Prefer these over generic social terms where appropriate.

---

# 25. Painting Journey UI Model

Painting Journey is one of wcWIKI's key differentiators.

A journey may include:

```text
Final Painting
Reference
Composition
Value Study
Notan
Palette
WIP
Techniques
Notes
```

V1 does not need every step.

The UI must support sparse journeys.

Example:

```text
Final Painting
Reference
3-Value Study
WIP
Artist Notes
```

Do not show empty placeholder blocks publicly.

---

# 26. Project UI Model

Project is private-first.

Typical flow:

```text
Reference
↓
Studio Study
↓
Project
↓
Notes / WIP
↓
Final Painting
↓
Complete
↓
Optional Publish
```

The UI should make this relationship natural.

---

# 27. Main V1 User Flows

# Flow A — Find and Paint a Reference

```text
HOME
↓
Reference for You
↓
REFERENCE DETAIL
↓
Study this Reference
↓
STUDIO
↓
Values
↓
Save Study
↓
Create Project
↓
PROJECT DETAIL
↓
Paint offline
↓
Add WIP
↓
Add Final Painting
↓
Complete
↓
Publish
↓
COMMUNITY ARTWORK
```

This is the primary product loop.

---

# Flow B — Learn and Practice

```text
DISCOVER
↓
LEARN
↓
Technique
↓
ARTICLE DETAIL
↓
Start Study
↓
Suggested Reference
↓
STUDIO
↓
Save Study
```

---

# Flow C — Community Inspiration

```text
COMMUNITY
↓
Artwork
↓
Painting Journey
↓
Reference
↓
REFERENCE DETAIL
↓
Study this Reference
↓
STUDIO
```

This is a major differentiator.

---

# Flow D — Personal Workspace

```text
YOU
↓
Painting Projects
↓
Project
↓
Studies
↓
WIP
↓
Complete
```

Works even if the artist never posts publicly.

---

# Flow E — Search

```text
DISCOVER
↓
Search
↓
Mixed Results
├─ Article
├─ Reference
├─ Artist
└─ Artwork
```

---

# 28. Deep Linking Requirements

Public entities should eventually support equivalent web/native paths.

Conceptually:

```text
/reference/:id-or-slug
/article/:slug
/artist/:slug
/artwork/:id
/u/:username
```

If app installed:

open native screen.

If not:

open web equivalent where public.

---

# 29. Screen State Requirements

Every data-driven screen should explicitly support:

```text
Loading
Loaded
Empty
Offline cached
Error
Refreshing
```

Mutation screens should also support:

```text
Submitting
Success
Validation error
Network queued
Conflict if relevant
```

Do not implement only the happy path.

---

# 30. Form UX Rules

- labels remain visible
- validation near field
- keyboard correct for field type
- do not clear form on transient failure
- disable duplicate submission
- preserve draft where appropriate
- explain optional fields
- use native pickers when suitable

---

# 31. Accessibility Requirements

All screens should support:

- accessible labels
- readable contrast
- font scaling
- touch targets
- screen reader descriptions
- non-color-only selected states
- reduced-motion preference
- keyboard/form focus order

Artwork images should use useful descriptions where available.

Decorative watercolor texture should not be read by accessibility services.

---

# 32. Android-Specific UI Considerations

Android V1 should:

- respect system status/navigation areas
- support edge-to-edge layout
- handle keyboard resize correctly
- use Android native back behavior
- support share sheet
- use system photo picker where appropriate
- respect dark/light system settings where implemented
- use Android permission requests only when needed

Avoid asking storage/photo permission before the user actually needs it.

---

# 33. Offline Behavior UI

Offline-first is particularly relevant to:

- downloaded references
- saved articles
- Studio
- projects
- studies

## Offline allowed

```text
Open downloaded reference
Use Studio
Create/edit local project
Save local study
Add note
```

## Online required

```text
Global search
Community refresh
Publish
Follow
Moderation
```

When online operation is attempted offline:

```text
Saved locally.
We'll upload this when you're online.
```

if safe.

Otherwise:

```text
You need an internet connection
to publish this painting.
```

---

# 34. Sync UI Behavior

Sync should normally be invisible.

Only surface status when relevant:

```text
Saved on this device
Syncing
Synced
Needs attention
```

Avoid forcing users to understand technical sync concepts.

---

# 35. Animation / Motion

Use motion sparingly.

Appropriate:

- card transition
- subtle tab indicator
- image zoom
- bottom sheet
- save success
- Studio mode transition

Avoid:

- bouncing buttons
- confetti
- exaggerated parallax
- constant decorative watercolor animation

---

# 36. V1 Design Priority

The five generated screens already cover much of the component language.

The next high-priority visual mockups should be:

1. Reference Detail
2. Article / Technique Detail
3. Search Results
4. Project Detail
5. Community Artwork / Painting Journey Detail
6. Studio Landing
7. Projects List
8. Publish Painting
9. Public Member Profile
10. Artist Detail
11. Catalog Artwork Detail
12. Saved Content
13. Edit Profile
14. Settings

These do not need entirely new design systems.

They should reuse the five established visual anchors.

---

# 37. Recommended Implementation Order

## Phase UI-0 — Design system

Implement:

- colors
- typography
- spacing
- buttons
- cards
- nav
- header
- chips
- tabs
- skeletons
- sheets

---

## Phase UI-1 — Five main screens

Implement:

```text
Home
Discover
Studio
Community
You
```

Use generated images as visual targets.

---

## Phase UI-2 — Core discovery loop

Implement:

```text
Search
Reference Detail
Reference Viewer
Learn
Article Detail
Artist List
Artist Detail
Artwork List
Catalog Artwork Detail
```

---

## Phase UI-3 — Creation loop

Implement:

```text
Studio Landing
Studio Picker
Studio Workspace
Studio Tool Sheets
Save Study
Create Project
Projects
Project Detail
Add WIP
Complete Project
```

---

## Phase UI-4 — Community loop

Implement:

```text
Community Artwork Detail
Publish Painting
Publish Success
Public Member Profile
Report
```

---

## Phase UI-5 — Personal organization

Implement:

```text
Edit Profile
Saved
Studies
Study Detail
Settings
Offline Content
```

---

# 38. UI Acceptance Checklist

Before calling V1 visually complete:

- [ ] Five bottom tabs match generated design direction
- [ ] Home is curated, not feed-like
- [ ] Discover supports mixed content types
- [ ] Reference cards are image-first
- [ ] Reference Detail has dominant Study CTA
- [ ] Approved reference permission is clearly visible
- [ ] Article reading experience feels editorial
- [ ] ArtistEntity page is not confused with MemberProfile
- [ ] Catalog artwork and community artwork feel related but distinct
- [ ] Studio image dominates the workspace
- [ ] Studio controls are non-destructive
- [ ] Save Study works into Projects
- [ ] Projects remain private by default
- [ ] Completion and publishing are separate actions
- [ ] Community artwork prioritizes art over metrics
- [ ] Painting Journey is supported
- [ ] Public profiles never expose private workspace
- [ ] You page contains both identity and private utilities
- [ ] Empty states are designed
- [ ] Offline state is designed
- [ ] Errors are contextual
- [ ] Loading uses skeletons where appropriate
- [ ] Forms work with mobile keyboard
- [ ] Touch targets are accessible
- [ ] UI supports typical Android screen sizes
- [ ] No screen uses arbitrary new colors/styles
- [ ] Gold consistently represents trust/curation/accent
- [ ] Teal consistently represents interaction/selection
- [ ] Artwork/reference imagery remains visually dominant

---

# 39. Coding Agent Rules

The coding agent must follow these UI rules.

## Mandatory

1. Study the provided five generated UI mockups before implementation.
2. Do not invent a new visual language per screen.
3. Use design tokens.
4. Build reusable components.
5. Maintain the five permanent tabs.
6. Keep artwork/reference imagery dominant.
7. Use teal for primary interaction.
8. Use gold sparingly for trust/approved/curation meaning.
9. Keep warm paper-white as the dominant light surface.
10. Keep Studio visually distinct and more neutral/dark.
11. Keep community interaction restrained.
12. Keep projects private by default.
13. Never confuse ArtistEntity with community MemberProfile.
14. Never show Approved Painting Reference badge without real approval state.
15. Never hide licensing/painting permission in an obscure settings page.
16. Do not implement fake/dead UI controls.
17. Every data screen must have loading/error/empty behavior.
18. Use native Android behavior where appropriate.
19. Do not force account creation before basic value unless backend restrictions require it.
20. Do not expose private images/projects through public profile components.

---

# 40. UI Deviation Rule

If implementation constraints require deviation from the generated images:

1. Preserve information hierarchy.
2. Preserve brand styling.
3. Preserve component language.
4. Preserve CTA priority.
5. Preserve accessibility.
6. Document the deviation.

Do not silently redesign the interface.

---

# 41. V1 UI Relationship Diagram

```text
                             APP
                              │
                    Splash / Onboarding
                              │
                    Authentication optional
                              │
      ┌───────────────┬───────┼────────┬───────────────┐
      │               │       │        │               │
     HOME          DISCOVER  STUDIO  COMMUNITY        YOU
      │               │       │        │               │
      │               │       │        │               │
Reference           Search   Source    Artwork        Profile
Quick Study           │      Picker    Detail        Projects
Learning              │       │        Publish       Saved
Community             │    Workspace   Profile       Studies
                      │       │        Report        Settings
             ┌────────┼───────┘
             │
         References
             │
      Reference Detail
             │
        Study in Studio
             │
          Study
             │
          Project
             │
        Final Painting
             │
          Publish
             │
         Community
```

---

# 42. Product Loop Represented by UI

The interface should make this loop feel natural:

```text
DISCOVER
   ↓
LEARN
   ↓
REFERENCE
   ↓
STUDY
   ↓
PROJECT
   ↓
PAINT
   ↓
SHARE
   ↓
COMMUNITY
   ↓
OTHER ARTIST DISCOVERS IT
   ↓
REFERENCE / LEARNING
```

This is more important than individual screen polish.

---

# 43. Final Direction

The V1 app should look simple.

Underneath, the system may already support:

- identity
- projects
- references
- studies
- sync
- community
- knowledge
- contribution

The user should not feel that complexity.

The intended experience is:

> **Open wcWIKI, find something meaningful, learn or study it, go paint, then return when useful.**

Not:

> **Open wcWIKI and spend as much time scrolling as possible.**

The app is successful when it helps artists paint better and participate meaningfully in a trusted watercolor ecosystem.

---

# Appendix A — Complete V1 UI Index

```text
01 Splash
02 Welcome
03 Artist Experience
04 Interests
05 Sign In
06 Create Account

07 Home
08 Notifications

09 Discover
10 Search Focus
11 Search Results

12 Learn Hub
13 Article / Technique Detail

14 References List
15 Reference Detail
16 Reference Full-Screen Viewer

17 Artists List
18 Artist Detail

19 Artworks List
20 Catalog Artwork Detail

21 Studio Landing
22 Studio Reference Source Picker
23 Studio Workspace
24 Studio Tool Bottom Sheet
25 Save Study Sheet
26 New Painting Project Quick Sheet

27 Projects List
28 Project Detail
29 Edit Project
30 Add WIP / Progress
31 Complete Project

32 Community
33 Community Artwork Detail
34 Publish Painting
35 Publish Success
36 Public Member Profile
37 Report Content

38 You
39 Edit Profile

40 Saved Content Hub
41 Studies Library
42 Study Detail

43 Settings
44 Downloads / Offline Content
45 Notification Preferences
46 Appearance

47 Empty State
48 Offline State
49 Syncing State
50 Error State
51 Loading Skeleton
52 Destructive Confirmation
```

---

# Appendix B — Main Generated UI Visual Anchors

The coding agent should be provided with the five generated PNG/JPG images and told:

```text
VISUAL ANCHOR 1:
Home

VISUAL ANCHOR 2:
Discover / References

VISUAL ANCHOR 3:
Studio / Values mode

VISUAL ANCHOR 4:
Community

VISUAL ANCHOR 5:
You / Profile
```

These five images define the overall component style.

Secondary screens should look as though they belong to the same product.

---

# Appendix C — High-Priority Secondary Mockups Still Needed

Recommended next visual-generation set:

```text
1. Reference Detail
2. Article / Technique Detail
3. Search Results
4. Project Detail
5. Community Artwork + Painting Journey
```

Second set:

```text
6. Studio Landing
7. Projects List
8. Publish Painting
9. Public Member Profile
10. Artist Detail
```

Third set if needed:

```text
11. Catalog Artwork Detail
12. Saved Content
13. Edit Profile
14. Settings
15. Onboarding
```

---

# Appendix D — Five Main Screen Summary

## HOME
Personal watercolor companion.

Key components:

```text
Greeting
Continue Painting
Reference for You
Quick Study
Learn
Community Preview
```

---

## DISCOVER
Encyclopedia + reference discovery.

Key components:

```text
Search
Learn / References / Artists / Artworks
Filters
Reference grid
```

---

## STUDIO
Image-analysis workspace.

Key components:

```text
Reference image
Original / Values / Notan
2 / 3 / 5 / 7 values
Threshold
Crop / Grid / Color / Flip
Save Study
Add to Project
```

---

## COMMUNITY
Watercolor salon.

Key components:

```text
Featured / Following / Recent
Artist identity
Artwork
Painting Journey
Reference
Appreciate
Save
```

---

## YOU
Personal watercolor identity + workspace.

Key components:

```text
Profile
Works
Journeys
Collections
Painting Projects
Saved References
Saved Learning
Studies
Saved Artworks
Contributions
Settings
```

---

# Appendix E — Core UI Terminology

Use these terms consistently:

```text
Approved Painting Reference
Study this Reference
Painting Project
Painting Journey
Study
Appreciate
Reference
Artist Notes
Works
Journeys
Collections
Contributions
Your Watercolor Space
```

Avoid inconsistent synonyms unless needed.

Example:

Do not alternate randomly between:

```text
Project
Painting Plan
Artwork Project
Creation
```

Use:

```text
Painting Project
```

as the domain concept.

---

# Appendix F — Final Agent Instruction

> Build wcWIKI V1 as a clean, watercolor-first mobile product using the five supplied high-fidelity mockups as the visual design system. Use this document to implement the missing screens and interaction states consistently. Do not independently redesign screens, alter the permanent five-tab structure, or introduce generic social-app conventions. The interface should remain calm and simple while supporting the deeper wcWIKI architecture defined in the master platform blueprint.

---

**End of wcWIKI Mobile V1 UI/UX Specification**
