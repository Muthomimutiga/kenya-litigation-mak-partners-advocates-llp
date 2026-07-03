# Scheduled Tasks Setup

This plugin uses two scheduled tasks. After installing the plugin, run `/setup-brief` to register
these tasks automatically. Or copy the prompts below and create them manually via the Schedule skill.

> **Note:** Task 1 below is the Brief composer that replaced the old daily email briefing. The visual
> Litigation Brief (the Broadsheet artifact) now serves as the firm's morning read, the composer
> writes the frozen editor's note into Airtable each morning; the Broadsheet reads it. There is no
> longer a daily briefing email. `/setup-brief` registers Task 1 automatically during install.

---

## Task 1: Daily Brief Composer

**Model**: `claude-haiku-4-5`

**Schedule**: 6:30 AM, Monday through Friday (cron: `30 6 * * 1-5`)

**Note**: `/setup-brief` registers this task automatically during install, substituting your firm's
IDs and voice into the prompt below. Re-run `/setup-brief` to update voice, schedule, or masthead.

**Prompt** (tokens substituted at install by `/setup-brief`):

```
# Daily Litigation Brief — Morning Composer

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

Print one line: `Brief composed for __FIRM_NAME__ — [today], edition [N].`
```

---

## Task 2: Monday Weekly Review

**Schedule**: 7:30 AM, Mondays only (cron: `30 7 * * 1`)

**Note**: On Mondays, this runs IN ADDITION to the Brief composer, not instead of it. The composer
runs at 6:30 AM; the weekly review is a separate, longer email sent at 7:30 AM.

**Prompt**:

```
Run the /briefing weekly command for the Kenya Litigation Manager.

Pull from Airtable:
- This week's hearings (Monday to Friday)
- This week's non-hearing deadlines
- Next week's hearings
- Next week's non-hearing deadlines
- All overdue items
- Active matters with no deadlines in the next 30 days

Format and send the weekly review email to all team members in the Team Members table.

Subject line: Weekly Review — Week of [DD MONTH YYYY]

After sending, show a brief summary in the chat.
```

---

## How to Create These in CoWork

Run `/setup-brief` to provision everything automatically: it creates the Daily Briefs table, generates
the firm-specific Broadsheet artifact, and registers Task 1 with your IDs and voice already substituted.

For Task 2, ask Claude: "Create a scheduled task called 'Monday Weekly Review' to run at 7:30 AM on
Mondays" and paste the prompt from Task 2 above.
