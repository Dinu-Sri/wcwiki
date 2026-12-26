# Artist MCP server

Lets an assistant such as Claude Code prepare artist profiles on wcWIKI: sources, facts with evidence, text and images. It cannot approve facts, publish profiles, take down or delete. Staff do that at `/admin/profiles`.

It can also add reference photos, credited to the person who took them. Visitors see these at once. Main admins delete unwanted ones at `/admin/references`.

## Set up

1. As super admin, open **Admin → API Keys**. Make a key with only **prepare artist profiles** ticked. Also tick **publish reference photos** if the assistant may add photos.
2. Save the key in `.wcwiki/key.txt` in your home folder. Never put it in this repository or in a chat.
3. Run `npm ci` once in this repository, then restart the assistant here. `.mcp.json` starts the server.

To stop the tool, disable the key in the admin panel.

| Setting | Use |
|---|---|
| `WCWIKI_KEY_FILE` | Another place for the key |
| `WCWIKI_API_KEY` | The key itself, instead of a file |
| `WCWIKI_URL` | Another site, for testing. It must use https, except on this computer |

## Rules for research

- Add a source only after reading it. Quote its exact words.
- Wikipedia, blogs and shops are leads. Find the source behind them.
- Give sources that repeat the same text one `originGroup`.
- When sources disagree, add the other version with `CONTRADICTS` and `otherValue`.
- Write original text, using only facts that have evidence.
- For living artists use the birth year only, unless the artist published the full date.
- Images: public domain or an open licence that the museum states. For living artists, commentary images only: up to 8 paintings, and one portrait with its credit and source.

## Rules for reference photos

- Only photos whose photographer agreed to share them under CC BY 4.0. Put that person in `credit`.
- No recognisable private people, other artists' paintings, posters, tickets or car plates.
- Name a place only when the album, the photo's data or a clear landmark tells it.
- The site stores no camera data, so the exact position of a photo is never published.
