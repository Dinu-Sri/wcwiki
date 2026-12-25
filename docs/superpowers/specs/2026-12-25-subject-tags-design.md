# Subject tags for paintings and references: plan

Date: 25 December 2026. Status: waiting for the owner's decisions at the end.

## Why

Every painting and painting reference should say what is in it, in enough depth to filter, search, relate and build new features on. "Landscape" is not enough. A river with trees and a rough sea are both landscapes to a computer, but not to a painter.

## What exists

| Kind of picture | Tags today |
|---|---|
| Paintings on artist pages | None |
| 14 older paintings | Free text that mixes subjects with places |
| Painting references | Free text, typed by the uploader or suggested by the AI helper on the upload form |

Free text cannot be filtered well: "sea", "ocean" and "seaside" become three separate things.

## One fixed list, in groups

Each tag has a fixed name, belongs to one group and may have a parent. Tagging a picture "Harbour" also finds it under "Sea and coast". New tags are added on purpose, by staff.

| Group | Tags (first version) | How many per picture |
|---|---|---|
| Kind | Landscape, Seascape, City and street, Portrait, Figures, Still life, Flowers and plants, Animals, Interior, Building study, Abstract | 1 or 2 |
| Water | Sea and coast (Open sea, Waves, Beach, Harbour, Cliffs), Fresh water (River, Stream, Lake, Pond, Waterfall, Canal), Wet street, Reflections | Any that are clear |
| Land and plants | Trees, Forest, Mountains, Hills, Fields, Farmland, Garden, Desert, Snow and ice, Rocks, Flowers | Any that are clear |
| Built | Street, Bridge, House, Cottage, Church, Castle, Ruins, Market, Station, Boats, Cars, Trains | Any that are clear |
| Life | One person, Group, Crowd, Child, Horse, Cattle, Birds, Dog, Cat | Any that are clear |
| Light and time | Morning, Midday, Evening, Night, Backlight, Strong shadows, Soft light | 1 or 2 |
| Weather and season | Clear, Clouds, Rain, Mist, Storm, Snow, Spring, Summer, Autumn, Winter | 1 or 2 |
| Colour | Warm, Cool, Muted, Bright, Nearly one colour | 1 or 2 |
| Mood | Calm, Busy, Dramatic, Lonely, Joyful | 0 or 1 |

The place shown is kept apart from the tags, and only when the title, the note or a source names it. It is never guessed from the picture.

## How a picture gets its tags

1. The picture, its title, its note and its year are read together. The context settles what the picture alone cannot: "The Grand Canal" is a canal, not a river.
2. Only names from the list are accepted. Unclear things are left out.
3. Each tag remembers where it came from: assistant, staff, artist or uploader. Staff and artists can change tags, and their choice is never overwritten by the assistant.
4. New uploads get suggested tags on the form. The uploader confirms them.
5. Staff get one screen that shows many pictures with their tags, to check quickly.

## Data

One new table, `PictureTag`: the picture (a painting, a painting on an artist page, or a reference), the tag, where it came from and when. Existing free-text tags stay where they are and are used as hints. Nothing is deleted.

## What it gives us

- Subject filters on Paintings and Painting References, with counts, in the filter bar that already exists.
- Subject pages such as "Watercolour paintings of harbours", which search engines can find.
- "More paintings like this", and references that match a painting.
- Search that understands "river" and also finds streams, if wanted.
- Subjects in the structured data of each artwork.

## Order of work

1. The list, the table and the admin screen.
2. First pass over all pictures, then a staff check.
3. Filters and links on the site.
4. Suggested tags on every upload form.
5. Subject pages, each only when it has enough paintings to be useful.

## Decisions for the owner

1. Who tags new uploads by itself? The upload form already uses an OpenAI key for references. Using it for paintings too costs a little for each picture.
2. Do the assistant's tags show at once, or only after staff check them? Proposed: show at once, because a wrong tag is harmless and quick to fix.
