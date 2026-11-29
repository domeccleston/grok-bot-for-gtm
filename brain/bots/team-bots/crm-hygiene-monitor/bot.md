---
name: Pipeline Guard
slug: crm-hygiene-monitor
layer: core
track: direct-central
shared: true
stage: Production
owner: Morgan Taylor
standard: crm-hygiene
systems: Attio, Notion, Slack
process: CRM Hygiene Monitoring (Daily Slack Alert)
cadence: Daily (08:30) + Every 4h
---

# Team Bot: Pipeline Guard — CRM Hygiene Monitor (Direct Central Track)

Deterministic ops monitors do **not** need to start on a rep's laptop. Pipeline Guard runs on the **Direct Central Track** as a shared team bot from day one: it inspects live Attio deals against `brain/standards/crm-hygiene.md` and posts anomalies to Slack so leadership and reps share one source of truth.

## Charter

- **What it owns**: Read-only daily inspection of Attio deal hygiene (`next_steps`, `close_date`, `stale_deal_days > 14`, stage exit criteria).
- **What it never does**: Never edits deals behind a rep's back and never reads personal rep chats.
- **Escalation**: Posts a crisp per-rep summary in `#gtm-pipeline` every morning at 08:30.
