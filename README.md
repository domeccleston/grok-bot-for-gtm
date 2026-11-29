# Grok Bot for GTM

A GitHub template for running **Decentralized GTM** in practice: a Git-native **GTM Brain** (`brain/`), pluggable read-only **data adapters** (`adapters/`), and an interactive **Operating Model dashboard** (`src/` + `server/`) that shows how Grok Bots fit across your people, standards, processes, and systems.

---

## Philosophy: Decentralized GTM in Practice

1. **Standards first, automation second** — Commercial standards (`brain/standards/*.md`) define the bar, required CRM fields, discount authority, and SLAs *before* automation. The dashboard measures live CRM reality against those exact markdown standards.
2. **Centralise the core, decentralise the edge** — GTM Engineering owns the **Centralised Core** (inbound routing, enrichment, warehouse models, telemetry, and deterministic ops monitors). Reps + personal Grok Bots own the **Decentralised Edge** (CRM hygiene, pre-call prep, proposals, outbound). The dashboard flags both failure modes: *over-centralised edge* (ownerless fragile apps) and *shadow core* (company-wide workflows trapped in unshared personal bots).
3. **The Individual-to-Shared Flywheel (+ Direct Central Track)** — Reps iterate on personal Grok Bot recipes (`brain/bots/rep-recipes/`), winning routines graduate into shared team bots (`brain/bots/team-bots/`), and deterministic ops monitors (e.g., daily Slack CRM-hygiene alerts) start on the Direct Central Track from day one.
4. **Zero chat surveillance** — Personal rep bots stay private. The operating model tracks aggregate AI adoption and real CRM outcomes, never personal rep prompts.

---

## Quick Start (Demo Mode)

Requires Node.js 20+. Runs immediately with the built-in `Acme Corp GTM` scenario and live-parsed `brain/` files:

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:3100](http://127.0.0.1:3100).

What you'll see out of the box:
- **Overview** — 4-pillar KPIs, live standards loaded from `brain/standards/`, boundary alerts, CRM hygiene vs. standard bar, and Grok Bot flywheel status.
- **People** — Interactive multi-level **Org Chart** and **Table** combining reporting lines, CRM outcomes, CRM hygiene compliance, and aggregate Grok AI adoption.
- **Agents** — **Flywheel & Tracks** board (`Rep Routines & Floor Discovery` → `Promotion Candidates` → `Shared Team Bots` + `Direct Central Track`), **Fleet Map**, and **Table** with `brain/bots/` charter coverage.
- **Processes** — **2×2 Core vs. Edge Matrix** (*Traditional Floor*, *Decentralized GTM*, *RevOps Bottleneck*, *Systems-Led Core*), **Lifecycle Map**, and **Table** with automatic boundary violation flags.
- **Systems** — Interactive **3×2 ERD & Data Model** canvas with field-level trust statuses (`Trusted`, `Untrusted`, `Unused`, `Deprecated`), schema fill rates, and unowned Reverse ETL sync alerts.

---

## Repository Structure

```text
├── brain/                              # Git-native GTM Brain (human + agent readable)
│   ├── standards/                      # Standards first, automation second
│   │   ├── crm-hygiene.md              # Frontmatter thresholds read by Attio adapter & UI
│   │   ├── outbound-bar.md             # Target volume & personalization bar
│   │   ├── pricing-and-proposals.md    # Discount authority matrix & turnaround SLA
│   │   └── core-vs-edge.json           # Explicit Core vs. Edge ownership contract
│   ├── bots/
│   │   ├── rep-recipes/                # Edge: shareable personal Grok Bot blueprints
│   │   │   ├── call-prep/recipe.md
│   │   │   ├── crm-hygiene-helper/recipe.md
│   │   │   └── proposal-drafter/recipe.md
│   │   └── team-bots/                  # Shared team bots (Graduated + Direct Central)
│   │       ├── crm-hygiene-monitor/bot.md
│   │       ├── win-loss-scout/bot.md
│   │       └── deal-desk/bot.md
│   ├── org/
│   │   ├── team.json                   # Roles, reporting lines, system owners, Attio config
│   │   └── processes.json              # Canonical processes tagged `core` vs `edge`
│   └── context/
│       ├── icp.md
│       └── competitors.md
│
├── adapters/                           # Pluggable read-only data source adapters
│   ├── types.d.ts                      # Normalized `GtmAdapter` contract
│   ├── registry.mjs                    # Registered adapters
│   ├── run-sync.mjs                    # `npm run sync` CLI
│   ├── grok/index.mjs                  # Grok Dashboard adapter (bots, routines, 30d usage, plugins)
│   ├── attio/index.mjs                 # Attio REST v2 adapter (deals, hygiene vs standards, schema)
│   ├── polytomic/index.mjs             # Polytomic adapter (warehouse models, Reverse ETL syncs)
│   └── _template/index.mjs             # Scaffold for adding HubSpot, Salesforce, Gong, Slack, etc.
│
├── server/
│   ├── brain-loader.mjs                # Parses `brain/` markdown frontmatter + JSON
│   └── operating-model.mjs             # Joins `brain/` + adapter snapshots + `.local/overlay.json`
├── src/                                # React 19 + TypeScript + Tailwind v4 + shadcn/ui dashboard
├── .local/                             # Gitignored runtime state (cookies, snapshots, UI overlays)
└── vite.config.ts                      # Local `/api/operating-model` & `/api/overlay` middleware
```

---

## Connecting Your Live Stack (Adapters)

Click **Use this template** on GitHub to create a private repository for your team, edit `brain/` to reflect your standards and org, and pull read-only snapshots from your live stack.

### 1. Configure `.env`

```bash
cp .env.example .env
```

| Adapter | Layer | Env Var(s) | What It Pulls (Read-Only) |
| --- | --- | --- | --- |
| `grok` | `agents` | `GROK_COOKIES_PATH`, optional `GROK_TEAM_ID` | Members, aggregate 30d usage events, shared vs. personal bots, active routines, connected plugins |
| `attio` | `crm` | `ATTIO_API_KEY` | Deals, pipeline, win rate, CRM hygiene scored against `brain/standards/crm-hygiene.md`, schema fill rates |
| `polytomic` | `core-data` | `POLYTOMIC_API_KEY` | Warehouse/DB connections, Reverse ETL models, field mappings, and failing/unowned syncs |

### 2. Run Sync

```bash
# Check which adapters are configured
npm run sync:list

# Pull all configured adapters into .local/snapshots/
npm run sync

# Or pull specific sources only
npm run sync -- --only attio,polytomic
```

Start or refresh `npm run dev`. As soon as any snapshot exists in `.local/snapshots/`, the dashboard switches automatically to **Live Mode** — working cleanly with Grok-only, Attio-only, or the full Grok + Attio + Polytomic stack. Interactive edits in the slide-over drawers persist locally to `.local/overlay.json`.

### 3. Adding Your Own Adapter

To add HubSpot, Salesforce, Hightouch, Census, Gong, Granola, or Slack:
1. Copy `adapters/_template/index.mjs` to `adapters/<source>/index.mjs`.
2. Implement `isConfigured(env)`, `pull(ctx)`, and `normalize(snapshot, brain, overlay)`.
3. Register it in `adapters/registry.mjs`.

See [adapters/README.md](./adapters/README.md) for details.

---

## License

MIT
