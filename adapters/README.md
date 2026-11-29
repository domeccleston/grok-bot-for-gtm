# Data Source Adapters

Adapters implement the read-only observability layer of the **Centralised Core**. Each adapter lives in its own folder under `adapters/<id>/index.mjs` and exports a single object conforming to `GtmAdapter` (see `adapters/types.d.ts`).

## Included Adapters

| Adapter | Layer | Env Vars | Snapshot Output |
| --- | --- | --- | --- |
| `grok` | `agents` | `GROK_COOKIES_PATH`, optional `GROK_TEAM_ID` | `.local/snapshots/grok.json` |
| `attio` | `crm` | `ATTIO_API_KEY` | `.local/snapshots/attio.json` |
| `polytomic` | `core-data` | `POLYTOMIC_API_KEY` | `.local/snapshots/polytomic.json` |

## Running Sync

```bash
# List all adapters and whether they are configured in .env
npm run sync -- --list

# Pull all configured adapters
npm run sync

# Pull specific adapters only
npm run sync -- --only attio,polytomic
```

## Adding a New Adapter (e.g. HubSpot, Salesforce, Hightouch, Gong, Slack)

1. Copy `adapters/_template/index.mjs` to `adapters/<your-source>/index.mjs`.
2. Implement `isConfigured(env)`, `pull(ctx)` (strictly read-only), and `normalize(snapshot, brain)`.
3. Register it in `adapters/registry.mjs`.
4. Add its env var to `.env.example` and run `npm run sync -- --only <your-source>`.
