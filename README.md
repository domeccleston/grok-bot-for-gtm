# grok-bot-for-gtm

Minimal template repository for running a GTM team on **Grok Bot**: shared skills in git, company context, read-only data adapters, and a lightweight operating-model dashboard.

```text
├── .cursor-plugin/        # Team Marketplace & plugin manifests for Grok Bot
├── .github/CODEOWNERS     # Protects skills/ and context/ from direct edits
├── skills/                # Shared Grok Bot skills (<name>/SKILL.md)
│   ├── call-prep/SKILL.md
│   ├── crm-hygiene/SKILL.md
│   └── pricing-check/SKILL.md
├── context/               # Shared company truth (icp.md, pricing.md, competitors.md)
├── adapters/              # Read-only pullers: grok, attio, polytomic (+ _template)
└── app/                   # Dashboard & read-only Skills viewer
```

## Quick Start

Requires Node.js 20+.

```bash
npm run install:app
npm run dev
```

Open [http://127.0.0.1:3100](http://127.0.0.1:3100). With no local snapshots, the app runs in **Demo Mode** while loading your real `skills/` and `context/` files live from disk.

## Sharing Skills with GTM (Read-Only)

`skills/` uses the standard `SKILL.md` format and is packaged as a plugin via `.cursor-plugin/marketplace.json` and `.cursor-plugin/plugin.json`:

1. **Protect edits**: Update `.github/CODEOWNERS` with your GTM Engineering / RevOps team handle and enable branch protection on `main`.
2. **Distribute to Grok Bot**: Import your forked repo under **Grok Dashboard → Plugins / Team Marketplaces**. Admins can make the plugin optional (1-click install), default, or required; PR merges to `main` keep the team on one version.
3. **Read-only browser for reps**: The **Skills** tab in `app/` bundles `skills/` and `context/` statically at build time (`npm run build` → `app/dist/`). Deploy `app/dist/` to Vercel or GitHub Pages so GTM can browse skills and copy prompts without needing GitHub access or edit permissions.
4. **Ad-hoc install**: Any `SKILL.md` can also be pasted directly into a Grok Bot chat (`"Save this as a skill"`).

## Connecting Live Data (Adapters)

All credentials, snapshots, and UI edits live in `.env` and `.local/` (gitignored).

```bash
cp .env.example .env
npm run sync:list      # Check which adapters are configured
npm run sync           # Pull all configured sources into .local/snapshots/
```

| Adapter | Env Var(s) | What It Pulls (Read-Only) |
| --- | --- | --- |
| `grok` | `GROK_COOKIES_PATH`, optional `GROK_TEAM_ID` | Members, aggregate 30d usage events, shared & personal bots, routines, installed plugins |
| `attio` | `ATTIO_API_KEY` | Deals, pipeline, win rate, CRM hygiene, object/attribute fill rates |
| `polytomic` | `POLYTOMIC_API_KEY` | Warehouse connections, synced models, field mappings, sync status |

Works incrementally with any subset of adapters (`npm run sync -- --only attio,polytomic`). To add another source (HubSpot, Salesforce, Gong, Slack), copy `adapters/_template/index.mjs` and register it in `adapters/registry.mjs`.

## License

MIT
