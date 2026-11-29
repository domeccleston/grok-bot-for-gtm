---
name: Deal Desk
slug: deal-desk
layer: core
track: flywheel
shared: true
stage: Production
owner: Morgan Taylor
standard: pricing-and-proposals
systems: Notion, Attio, Stripe
process: Pricing & Discount Approvals
cadence: On demand
---

# Team Bot: Deal Desk — Guardrail Check & Approvals (Graduated via Flywheel)

Graduated into a shared team bot to keep commercial exceptions fast (`< 15m` median approval) while keeping proposal drafting decentralised with reps.

## Charter

- **What it owns**: Validates requested quotes against `brain/standards/pricing-and-proposals.md` and routes `> 15%` discount exceptions to VP Sales with the required give-get checklist.
- **Guardrail**: Zero unapproved policy leaks; every exception logged against the Attio deal ID.
