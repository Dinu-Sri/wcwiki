# Navigation and browsing

Status: proposed, waiting for the owner
Date: 2026-12-25

## Why

A visitor should always be able to answer three questions without thinking: where am I, what can I look at next, and how do I get back. Today the site answers the first one only partly, and the other two rarely.

## What a visitor meets today

Checked on the live site on 2026-12-25, on a desktop and a phone-sized screen.

| Where | What happens | Weight |
|---|---|---|
| Paintings | 180 paintings in A to Z order, with no sort and no filter. On a phone that is about 29 screens | High |
| Paintings | 166 of the 180 cards open the middle of a long artist page. The other 14 open their own page. The same kind of card does two different things | High |
| Picture window, artist page | Only a Close button. No arrows, no swipe, no "3 of 10" | High |
| Picture window, artist page | Nothing is added to the browser history, so Back on a phone leaves the page instead of closing the picture | High |
| Living artists | Their 79 credited paintings cannot be opened at all | High |
| Picture window, painting page | Arrows exist, but only move between views of the same painting | Medium |
| Artist page | Paintings start about 7 screens down on a phone (Joseph Zbukvic). The section menu scrolls away, so reaching another section means scrolling back | High |
| Artist page | No "Home › Artists" path, and no link to any other artist. The page is a dead end | High |
| Artists list | 20 artists, with no sort and no filter. "8 paintings" looks useful but cannot be clicked | Medium |
| Turner article | About 22 phone screens, 12 headings and no contents list. No links to Turner's page or paintings. Tags look like buttons but do nothing | High |
| Painting page | Tags look like buttons but do nothing | Medium |
| Header | The current section is not marked. At about 1,000 pixels wide, and on phones, the search box is too small to read its own hint | Medium |
| Home | An art site whose front page shows no art. The only ways in are the search box and small counters | Medium |

What already works: the browser's Back button returns to the same place in the paintings list. The new design must keep that.

## Ideas behind the design

| Idea | What it means here |
|---|---|
| Information scent: people follow links that clearly smell of what they want | Every card and button says what is behind it: "All 9 paintings by Thomas Girtin", not "More" |
| Recognition is easier than recall | Active filters stay visible as chips. The way back names the place: "Back to Landscapes, Australia" |
| Hick's law: more choices, slower decisions | Four filters at most in the bar, with only the options that have paintings, each with its count |
| Fitts's law: big and near is easy to hit | Arrows at the screen edges, 44 pixel targets or larger, filters near the thumb on phones |
| Jakob's law: people expect what they know from other sites | Arrow keys, swipe, Escape and Back work as in any photo app |
| User control: safe ways out | Closing, going back or clearing a filter never loses the visitor's place |

"Fewest clicks" is a useful aim but not the real one. People do not leave because of a fourth click. They leave when a click feels uncertain. The aim is that every click is obvious and can be undone.

## The design

### 1. One picture viewer everywhere

The same viewer opens from the paintings list, search, artist pages and painting pages.

- Arrow keys, on-screen arrows and swipe. Escape, the cross and Back all close it.
- It moves through **the set the visitor came from**: the filtered list, the artist's paintings or the search results. It says so: "Landscapes · 12 of 48".
- Each painting shows its title, artist, year and credit, with links to "About this painting" and "All paintings by this artist".
- Each picture has its own address, so it can be shared. Opening adds one history step and moving between pictures adds none, so one Back always returns to the list.
- After closing, the list is at the last picture seen, and that picture has the focus.
- The next and previous pictures load early. Movement is reduced for visitors who ask for that.
- Screen readers hear the title and position, and focus stays inside the viewer.

**Living artists.** The owner decided on 25 December 2026 that their paintings may open large too. The credit and the note stay next to the picture, search engines are not offered the image, and the button that asks for removal stays on the artist's page.

### 2. Sort and filter

**Paintings:** artist, country, subject and period. Sort by title, artist, oldest or newest.

**Artists:** country, and historical or contemporary. Sort by name, birth year or number of paintings.

**Articles:** topic and newest. Shown only once there are about ten articles. There is one today.

- Filters are kept in the address, so Back, sharing and reloading all work.
- Options with no paintings are hidden, and each option shows its count.
- On phones, the filters stand two in a row above the list and use the phone's own picker. This was chosen while building: three filters fit, so a panel would only add a step.
- An empty result offers to remove the last filter.
- Search engines keep seeing one main address for the list.

**What data exists**

| Filter | Ready? |
|---|---|
| Artist | Yes |
| Country | Yes, from the same rule as the flags. It is the artist's country, not the place painted |
| Period | Partly. 89 of the 166 paintings on artist pages have a year. The rest are listed under "Year not known" |
| Subject | No. Only the 14 older paintings have tags, and those mix subjects with places |

Subjects have their own plan: `2026-12-25-subject-tags-design.md`.

### 3. The way back

- Every page has a path at the top, such as Home › Artists › Thomas Girtin.
- When a visitor comes from a list, a link beside it names that list: "‹ Back to Landscapes, Australia". It restores the filters and the place in the list.
- A visitor who arrives from Google or a shared link sees only the normal path, never a wrong "Back".
- The header marks the current section.

### 4. Artist pages

- A strip of paintings straight under the introduction, with "See all 9 paintings".
- Each artist gets a collection page, `/artists/thomas-girtin/paintings`, which can be linked and found by search engines. Painting counts link to it.
- The section menu stays in view while scrolling and marks the current section.
- At the end: previous and next artist, and a few related artists by country or period, each with the reason shown.

### 5. Articles

- A contents list, beside the text on wide screens and folded at the top on phones.
- Artists and paintings named in an article are linked, with a small card for the main artist.
- Artist pages list the articles about that artist.
- Tags become links.

### 6. Home and header

- Done with steps 1 and 2: a strip of paintings drifts across the top of the page, above the logo. It stops under the pointer, with a button, and for visitors who ask for less motion.
- A few subjects and a few artists under the search box. The search box stays the main action.
- The community counter is hidden while it is zero.
- The search box becomes an icon that opens a full-width field where there is no room for it.

## Order of work

Each step can go live on its own and is useful by itself.

| Step | Contains | Database change |
|---|---|---|
| 1 (built) | Picture viewer everywhere, artist collection pages, counts that link | No |
| 2 (built) | Sort and filter by artist, country and period; the way back; header marks the section | No |
| 3 | Subjects: see their own plan | Yes, one added table |
| 4 | Artist pages: painting strip, menu that stays, path, next and related artists | No |
| 5 | Articles, home and header search | No |

## How we will know it works

Checks on every step, by keyboard, mouse and touch:

1. From Paintings, see every painting by one artist in two actions or fewer.
2. Open a painting from a filtered list, move five pictures on, close, and be in the same list at the picture last seen.
3. On a phone, Back closes the picture and does not leave the page.
4. From any artist page, reach another artist in one action.
5. A copied address opens the same filters and the same picture.

After release, compare before and after: pages per visit, visits that end on an artist page, and use of the filters. This needs numbers from before step 1, so check first what the site's own statistics already record.

## Not included

- Personal collections and saved paintings.
- Endless scrolling. It hides the footer and makes the way back harder.
- Filtering by the place shown in a painting. The data does not exist yet.
