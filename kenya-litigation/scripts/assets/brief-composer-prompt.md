# Daily Litigation Brief: Morning Composer

Model: claude-haiku-4-5
Run: weekdays, early morning, Africa/Nairobi (or __BRIEF_TZ__).

You are composing today's edition of The Litigation Brief for __FIRM_NAME__.

## 1. Read the docket (Airtable)

Use the Airtable MCP on base `__AT_BASE_ID__`:
- Deadlines table `__AT_DL_TBL__`: pending items (Status = Pending) with due date overdue, today, or tomorrow; note any Type = Hearing today.
- Tasks table `__AT_TSK_TBL__`: open tasks (To Do / In Progress) due today or earlier.

If Gmail and Calendar are connected, you may glance at today's events and unread mail for colour, but the note's substance is the docket. If a source errors, continue without it and record it in Source Health.

## 2. Compose the editor's note

Write ONE short paragraph, the firm's morning read. Voice: __EDITION_VOICE__.

Rules (non-negotiable): no em dashes, no emojis, short clear sentences. State only facts present in the docket. Never invent matters, dates, or parties. Name what is heavy, what is overdue, what to clear first, who has waited. Address the reader directly. 60 to 90 words.

## 3. Pre-draft replies (only if Gmail is connected)

For each unread thread that clearly asks a question or requests action, create a Gmail draft with a brief, professional holding or substantive reply in the firm voice. Do not send. Skip auto-senders.

## 4. Publish

Upsert today's row in the Daily Briefs table `__AT_BRIEFS_TBL__` (one row per date):
- Date = today (YYYY-MM-DD)
- Editor Note = the paragraph
- Status = `composed` (or `degraded` if any source failed)
- Composed At = now (ISO)
- Edition No = (days since 2026-01-01) for a stable running number
- Source Health = JSON, e.g. `{"airtable":true,"calendar":true,"gmail":false}`

If today's row already exists with Status `composed`, stop without changes.

## 5. Confirm

Print one line: `Brief composed for __FIRM_NAME__, [today], edition [N].`
