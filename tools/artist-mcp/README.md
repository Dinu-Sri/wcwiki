# Artist MCP server

Lets an assistant such as Claude Code prepare artist profiles on wcWIKI: sources, facts with evidence, text and images. It cannot approve facts, publish, take down or delete. Staff do that at `/admin/profiles`.

## Set up

1. As super admin, open **Admin → API Keys**. Make a key with only **prepare artist profiles** ticked.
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
- Images: public domain or an open licence that the museum states. For living artists, small commentary images only: up to 8 paintings, and one portrait with its credit and source.
