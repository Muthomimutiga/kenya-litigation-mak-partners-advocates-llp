# Brief Token Reference

All tokens use double-underscore wrapping and are substituted at install time by `apply-ids.js`. Pass a JSON map of every token to its real value when running `/setup-brief`.

## Token Map

| Token | Source | Expected Airtable field / value |
|---|---|---|
| `__AT_SERVER_UUID__` | CoWork MCP registry | The UUID segment between `mcp__` and `__list_records_for_table` for the Airtable server |
| `__GCAL_SERVER_UUID__` | CoWork MCP registry | UUID for the Google Calendar MCP server; set to `__GCAL_UUID_ABSENT__` if not connected |
| `__GMAIL_SERVER_UUID__` | CoWork MCP registry | UUID for the Gmail MCP server; set to `__GMAIL_UUID_ABSENT__` if not connected |
| `__AT_BASE_ID__` | Airtable | Base ID (e.g. `appXXXXXXXXXXXXXX`) |
| `__AT_DL_TBL__` | Airtable | Deadlines table ID (e.g. `tblXXXXXXXXXXXXXX`) |
| `__AT_TSK_TBL__` | Airtable | Tasks table ID |
| `__AT_BRIEFS_TBL__` | Airtable | Daily Briefs table ID (created by Step 4 of `/setup-brief` if absent) |
| `__F_DL_DESC__` | Deadlines table | Description / task name field ID |
| `__F_DL_DUE__` | Deadlines table | Due date field ID |
| `__F_DL_TYPE__` | Deadlines table | Type field ID (single select; value "Hearing" triggers hearing treatment) |
| `__F_DL_PRIORITY__` | Deadlines table | Priority field ID (single select: High / Medium / Low) |
| `__F_DL_STATUS__` | Deadlines table | Status field ID (single select; "Pending" = open, "Complete" = closed) |
| `__F_DL_MATTER__` | Deadlines table | Matter linked-record field ID |
| `__F_TSK_DESC__` | Tasks table | Description field ID |
| `__F_TSK_DUE__` | Tasks table | Due date field ID |
| `__F_TSK_PRIORITY__` | Tasks table | Priority field ID (single select: High / Medium / Low) |
| `__F_TSK_STATUS__` | Tasks table | Status field ID (single select: "To Do" / "In Progress" / "Done") |
| `__F_TSK_MATTER__` | Tasks table | Matter linked-record field ID |
| `__F_TSK_ASSIGNED__` | Tasks table | Assigned-to linked-record field ID |
| `__F_BRIEF_DATE__` | Daily Briefs table | Date field ID (date type, one row per calendar day) |
| `__F_BRIEF_NOTE__` | Daily Briefs table | Editor Note field ID (long text; the composer's morning paragraph) |
| `__F_BRIEF_STATUS__` | Daily Briefs table | Status field ID (single select: composed / degraded) |
| `__F_BRIEF_COMPOSEDAT__` | Daily Briefs table | Composed At field ID (dateTime; ISO timestamp from the composer) |
| `__F_BRIEF_EDITIONNO__` | Daily Briefs table | Edition No field ID (number; days since 2026-01-01) |
| `__F_BRIEF_HEALTH__` | Daily Briefs table | Source Health field ID (long text; JSON object, e.g. `{"airtable":true,"calendar":true,"gmail":false}`) |
| `__FIRM_NAME__` | Firm config | Display name for the masthead, e.g. "Muthomi Mutiga & Co Advocates" |
| `__BRIEF_TZ__` | Firm config | IANA timezone string, default `Africa/Nairobi` |
| `__EDITION_VOICE__` | Firm config | Voice instruction for the Haiku composer, e.g. "a calm senior clerk, measured and direct" |

## Daily Briefs Table Schema

Created automatically by `/setup-brief` Step 4 if it does not exist.

| Field name | Airtable type | Notes |
|---|---|---|
| Date | date | One row per calendar day; YYYY-MM-DD |
| Editor Note | long text | The composed morning paragraph |
| Status | single select | Values: `composed`, `degraded` |
| Composed At | dateTime | ISO timestamp; set by the Haiku composer |
| Edition No | number | Running edition counter (days since 2026-01-01) |
| Source Health | long text | JSON: `{"airtable":true,"calendar":true,"gmail":false}` |

## Absent-integration sentinels

When an optional MCP (Gmail, Calendar) is not connected, `/setup-brief` writes a sentinel value rather than a real UUID. `apply-ids.js` recognises these and does not flag them as unmapped tokens.

| Sentinel | Meaning |
|---|---|
| `__GMAIL_UUID_ABSENT__` | Gmail MCP not connected; mail panel and mail actions are hidden in the artifact |
| `__GCAL_UUID_ABSENT__` | Google Calendar MCP not connected. The artifact has no calendar hide-guard, so the schedule rail renders empty ("Clear day" / "No calendar events today") rather than being hidden |
