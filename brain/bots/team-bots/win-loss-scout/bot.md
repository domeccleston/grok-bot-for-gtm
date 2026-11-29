---
name: Scout
slug: win-loss-scout
layer: core
track: flywheel
shared: true
stage: Production
owner: Alex Rivera
standard: outbound-bar
systems: Attio, Granola, Slack
process: Win / Loss & Competitor Digest
cadence: Every 2h (Mon-Thu) + Weekly Fri Digest
---

# Team Bot: Scout — Win / Loss Intelligence (Graduated via Flywheel)

Originally built as a personal rep call-review routine, **Scout** proved high leverage on the sales floor and graduated into a shared team bot.

## Charter

- **What it owns**: Scans completed customer calls in Granola, cross-verifies Closed Won / Closed Lost status against Attio, and publishes a Friday competitor & objection digest to leadership and the sales floor.
- **Feedback loop**: Feeds recurring pricing/competitor themes back into `brain/context/competitors.md` via pull request.
