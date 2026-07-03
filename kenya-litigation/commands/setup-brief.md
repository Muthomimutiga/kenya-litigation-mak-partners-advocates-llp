# /setup-brief — Install the Litigation Brief

Run once to install the daily Brief for your firm. Re-run to update voice, schedule, or masthead.

## Step 1 — Verify Airtable
Ping the Airtable MCP. If it fails, tell the user to connect Airtable in CoWork settings and stop. Note whether Gmail and Calendar MCPs are connected (optional enrichment).

## Step 2 — Locate the base
`search_bases` for the firm's litigation base; confirm with the user; store `AT_BASE_ID`.

## Step 3 — Discover tables and fields
`list_tables_for_base`. Map the Deadlines, Tasks, Matters, Team tables and their field IDs to the tokens in `scripts/brief/TOKENS.md` (Conventions section of the plan). If a required field is missing, list it and stop.

## Step 4 — Provision Daily Briefs
If no "Daily Briefs" table exists, create it with fields: Date (date), Editor Note (long text), Status (single select: composed, degraded), Composed At (dateTime), Edition No (number), Source Health (long text). Store its table + field IDs.

## Step 5 — Retrieve server UUIDs
Capture the Airtable server UUID (between `mcp__` and `__list_records_for_table`). Capture the Gmail and Calendar UUIDs if connected; otherwise set `__GMAIL_SERVER_UUID__` and `__GCAL_SERVER_UUID__` to `__GMAIL_UUID_ABSENT__` / `__GCAL_UUID_ABSENT__`.

## Step 6 — Capture firm config
Ask: firm display name (for the masthead), edition voice (default: "a calm senior clerk, measured and direct"), timezone (default Africa/Nairobi), morning time (default 06:30 weekdays).

Map the answers to tokens:
- firm display name → `__FIRM_NAME__`
- edition voice → `__EDITION_VOICE__`
- timezone → `__BRIEF_TZ__`

## Step 7 — Generate and register the artifact
Write the FULL token map to `/tmp/brief-ids.json`: the three server UUIDs from Step 5, the base id and all table/field ids from Steps 2-4, and `__FIRM_NAME__` / `__BRIEF_TZ__` / `__EDITION_VOICE__` from Step 6. Every `__TOKEN__` that appears in the template must have a value.

Then generate the artifact DIRECTLY into the CoWork session outputs so CoWork registers it as a live artifact (the same mechanism the conveyancing tracker uses):

```
cd ${CLAUDE_PLUGIN_ROOT}/scripts && node artifact/apply-ids.js assets/artifact-template.html /tmp/brief-ids.json /sessions/${SESSION_ID}/mnt/outputs/the-litigation-brief.html
```

If `apply-ids` errors with "unmapped token", a token was missed in the map — add it and re-run. On success, tell the user the artifact "The Litigation Brief" is ready and to open it INSIDE CoWork (not a browser); it connects live to the base every time it opens.

## Step 8 — Register the morning composer
Using the same `/tmp/brief-ids.json` token map (which includes `__EDITION_VOICE__`), run:
`cd ${CLAUDE_PLUGIN_ROOT}/scripts && node brief/apply-ids.js assets/brief-composer-prompt.md /tmp/brief-ids.json /tmp/brief-composer-<firm-slug>.md`
Create a CoWork scheduled task (weekday morning at the chosen time, model `claude-haiku-4-5`) with that substituted prompt as the body. Remove the old daily email task if present.

## Step 9 — Confirm
Tell the user: the Brief is generated, the Daily Briefs table is created, and the morning composer is scheduled. Tomorrow morning the first edition composes automatically.
