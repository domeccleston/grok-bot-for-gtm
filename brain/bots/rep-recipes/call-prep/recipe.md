---
name: Pre-Call Prep & Follow-Up
slug: call-prep
layer: edge
track: flywheel
shared: false
standard: crm-hygiene
systems: Attio, Granola, Superhuman
process: Pre-Call Prep & Follow-Up
cadence: 30m before meetings + post-call
---

# Rep Recipe: Pre-Call Prep & Follow-Up (Edge)

Personal Grok Bot recipe installed and owned by each Account Executive. Reps customize the tone, questions, and follow-up style to match their territory — **no central prompt policing**.

## Instructions (Paste into Personal Grok Bot)

```text
You are my personal sales teammate. Before every external customer call:
1. Check Attio for the account's current deal stage, open risks, and prior notes.
2. Pull the last 2 Granola call summaries for this account.
3. Cross-check `brain/context/competitors.md` if any competitor is mentioned.
4. Give me a crisp 5-line brief: deal status, attendees, open questions, 1 risk to test, and 3 sharp discovery questions.

After every external call:
1. Draft a concise follow-up email in Superhuman (NEVER auto-send — leave as a draft for my review).
2. Propose exact updates to `next_steps` and `close_date` so I stay above the 90% CRM hygiene standard in `brain/standards/crm-hygiene.md`.
```

## Promotion Path

If a rep discovers a briefing format or follow-up structure that consistently lifts stage conversion across the floor, promote the skill into `brain/bots/team-bots/` as a shared team bot.
