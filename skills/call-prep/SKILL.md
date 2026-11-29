---
name: call-prep
description: Assemble a pre-call brief from CRM and recent call notes, and draft a post-call follow-up email without auto-sending.
owner: Sales Leadership
systems: Attio, Granola, Superhuman
---

# Call Prep & Follow-Up

Use this skill before external prospect or customer calls, and right after a call finishes.

## Before a call

1. Look up the account and active deal in Attio (`stage`, `value`, `owner`, `next_steps`, `close_date`).
2. Pull the 2 most recent call notes or transcripts for the account (Granola or Gong).
3. If any competitor is mentioned in notes or CRM, check `context/competitors.md`.
4. Return a short brief:
   - **Deal snapshot**: stage, value, target close date, last next step.
   - **Who's in the room**: attendee names, titles, and prior stances.
   - **Open gaps**: missing qualification info or unresolved risks.
   - **3 questions to ask**: concrete, account-specific questions.

## After a call

1. Draft a concise follow-up email in Superhuman or Gmail as a **draft only** — never send automatically.
2. Suggest exact updates to `next_steps` and `close_date` in Attio and ask for confirmation before writing.
