# GTM Brain

This folder is the version-controlled operating system for a **Decentralized GTM** team.

It separates **what leadership expects** (`standards/`), **how reps and shared agents execute** (`bots/`), **who owns what** (`org/`), and **shared commercial truth** (`context/`).

## How the pieces fit together

1. **Standards first (`standards/`)**: Leadership defines the metric, quality bar, SLA, and accountability before any automation is written. Frontmatter fields (e.g. `stale_deal_days: 14`, `target_hygiene_pct: 90`) are read directly by the dashboard and adapters to score live CRM reality against the declared standard.
2. **Centralise the core, decentralise the edge (`standards/core-vs-edge.json`)**: Every GTM workflow is explicitly assigned to either the **Centralised Core** (owned by GTM Engineering: routing, enrichment, scoring, warehouse models, telemetry) or the **Decentralised Edge** (owned by Reps + personal Grok Bots: CRM hygiene, pre-call prep, proposals, outbound).
3. **Individual-to-Shared Flywheel (`bots/`)**:
   - `bots/rep-recipes/`: Copy-paste blueprints for personal rep Grok Bots at the edge. Reps own and iterate on them individually.
   - `bots/team-bots/`: Winning routines graduated from the sales floor into shared team bots, plus **Direct Central** deterministic ops monitors (e.g., daily Slack CRM-hygiene alerts) that start as shared team bots on day one.
4. **Org & Context (`org/`, `context/`)**: Lightweight team roster, process inventory, ICP definitions, and competitor battlecards that both humans and bots reference.
