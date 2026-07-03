# The Litigation Brief V2

A composed, actionable morning Brief for Kenyan litigation practices. Runs entirely on CoWork. No external page, no external API.

## What it is

Two halves that talk only through an Airtable table:

- A CoWork scheduled task (Haiku, weekday mornings) reads the docket, composes one editor's note in the firm's voice, and writes a row to the Daily Briefs table.
- A self-contained CoWork artifact (the "Broadsheet") reads that frozen note plus the live docket through `window.cowork.callMcpTool`, renders the redesigned masthead, and fires write-back actions (complete, snooze, mark mail handled, review draft reply).

The masthead is Style 4: firm name leads in light serif with a copper-italic ampersand, "The Litigation Brief" as a tracked-caps publication label beneath, flanked by thin rules.

## How /setup-brief works

Run `/setup-brief` once per firm inside CoWork. The command:

1. Pings the Airtable MCP and discovers the firm's litigation base.
2. Maps the Deadlines, Tasks, and Matters tables and their field IDs.
3. Creates the Daily Briefs table if it does not exist (Date, Editor Note, Status, Composed At, Edition No, Source Health).
4. Captures server UUIDs for Airtable, Gmail, and Calendar (absent integrations get sentinel values).
5. Asks for firm display name, edition voice, and timezone.
6. Writes all token values to `/tmp/brief-ids.json` and runs `apply-ids.js` to produce the firm's artifact.
7. Substitutes the same tokens into the composer prompt and registers a weekday-morning CoWork scheduled task on Haiku.

After setup, the first edition composes automatically the next weekday morning. The artifact is ready to pin in CoWork immediately.

## Commands

```bash
# Run from store/plugins/kenya-litigation-template/scripts/

# Inline logic.js into brief-template.html (run after editing logic.js)
node brief/build-template.js

# Write preview.html with mock data injected (no CoWork needed)
node brief/render-preview.js

# Run all unit tests
cd /Users/astalavista/Desktop/Claude/store/plugins/kenya-litigation-template/scripts && node --test brief/*.test.js

# Substitute tokens at install time (called by /setup-brief)
node brief/apply-ids.js assets/brief-template.html /tmp/brief-ids.json /tmp/brief-<firm-slug>.html
```

## Files

| File | Role |
|---|---|
| `logic.js` | Pure data-shaping functions (UMD). Single source of truth. |
| `logic.test.js` | `node --test` unit tests for logic.js. |
| `mock-data.js` | Sample docket, calendar, mail, and Daily Briefs row for preview and tests. |
| `build-template.js` | Inlines logic.js into the template between markers. |
| `render-preview.js` | Writes preview.html with mock data and demo token values. |
| `apply-ids.js` | Install-time substitution: tokens to real IDs and firm config. |
| `apply-ids.test.js` | Tests for substitution and absent-integration sentinel handling. |
| `TOKENS.md` | Full token reference with expected Airtable field types. |
| `../assets/brief-template.html` | The Broadsheet artifact template (inlined logic, ID tokens). |
| `../assets/brief-composer-prompt.md` | Morning composer prompt for Haiku (tokens; run as scheduled task). |
| `../../commands/setup-brief.md` | Per-firm provisioning command. |

## Mugambi port note

The Brief is designed for sequential porting. When Mugambi is ready:

- `logic.js` carries over unchanged (pure functions, no CoWork dependency).
- Style 4 CSS and the masthead markup carry over directly.
- The voice is a passed-in string (`__EDITION_VOICE__` token) so it configures per firm.
- The CoWork-specific shim (`window.cowork.callMcpTool`) is the only layer that needs replacing.
