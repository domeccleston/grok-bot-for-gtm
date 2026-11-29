---
name: pricing-check
description: Validate quote tiers, discount limits, and approval paths against company pricing rules before drafting a proposal.
owner: Sales Leadership
systems: Attio, Stripe
---

# Pricing & Proposal Check

Use this skill whenever modeling a quote, drafting an order form, or responding to a discount request.

## Workflow

1. Read `context/pricing.md` first — never rely on memory for tier prices or discount limits.
2. Pull seat count, target tier, term length, and billing contact from Attio.
3. Check the requested discount against the approval table in `context/pricing.md`:
   - Within AE authority (`<= 15%`): draft the quote summary and required give-get terms for rep review.
   - Above AE authority (`> 15%`): do not finalize buyer-facing pricing; prepare a short approval summary (account, ARR, list vs. net, discount %, give-get) for VP Sales.
4. Never send a quote or order form externally without explicit rep sign-off.
