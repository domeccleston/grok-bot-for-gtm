---
name: crm-hygiene
description: Review open deals for missing next steps, past close dates, or stale activity and propose confirmed CRM updates.
owner: RevOps
systems: Attio, Granola, Slack
---

# CRM Hygiene Check

Run daily at end of day (or on demand before pipeline review) to keep open deals accurate without silent background edits.

## Rules

Every open deal in `Discovery` or later must have:
- A dated, buyer-confirmed `next_steps` entry.
- A realistic future `close_date`.
- Recorded activity within the last 14 days.
- An explicit `closed_lost_reason` when moved to Closed Lost.

## Workflow

1. Query my open deals in Attio.
2. Flag any deal missing `next_steps`, missing/past `close_date`, or untouched for 14+ days.
3. For each flagged deal, check recent call notes and email threads from the last 7 days to suggest concrete field values.
4. Present the proposed changes in one short message and wait for confirmation before updating Attio.
