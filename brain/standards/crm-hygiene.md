---
slug: crm-hygiene
title: CRM Hygiene & Deal Stage Exit Criteria
owner: VP Sales
layer: edge
target_hygiene_pct: 90
stale_deal_days: 14
require_next_step: true
require_close_date: true
---

# CRM Hygiene & Deal Stage Exit Criteria

**Standard first, automation second.** Clean CRM data is an accountability standard owned by every AE, not a passive by-product of background scraping. Reps use personal Grok Bot routines (`bots/rep-recipes/crm-hygiene-helper`) to hit this bar in minutes per week, while the central monitor (`bots/team-bots/crm-hygiene-monitor`) checks compliance daily.

## Required Fields on Every Open Deal

| Field | Standard | Measured By |
| --- | --- | --- |
| `stage` | Must satisfy exit criteria below before promotion | Attio adapter |
| `value` | Current annualised ARR estimate (`> $0` from Discovery onward) | Attio adapter |
| `next_steps` | Dated, buyer-confirmed next action | Attio hygiene score |
| `close_date` | Realistic target close date (never in the past) | Attio hygiene score |
| `closed_lost_reason` | Required on every Closed Lost deal | Attio schema fill rate |

## Stage Exit Criteria

1. **Qualified (`stage_1`)**: Confirmed ICP fit, buyer problem acknowledged, next meeting booked.
2. **Discovery (`stage_2`)**: Quantified pain, economic buyer / stakeholders mapped, target timeline logged.
3. **Evaluation (`stage_3`)**: Active technical or commercial validation, champion confirmed, success criteria agreed.
4. **Commit (`stage_4`)**: Verbal alignment on scope and pricing, mutual close plan with legal/procurement dates.
5. **Closed Won / Closed Lost**: Signed order form or explicit loss reason recorded.

## Drift Flags

- Any open deal missing `next_steps` or `close_date` counts against the rep's hygiene score (target: **≥ 90%**).
- Any open deal with **0 activity in 14+ days** is flagged stale by the daily Slack hygiene monitor.
