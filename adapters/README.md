# Data Source Adapters

Read-only snapshot pullers that feed live data into `app/`. Each adapter lives in `adapters/<id>/index.mjs` and exports `{ id, name, layer, snapshotFile, isConfigured, pull, normalize }`.

| Adapter | Env Var(s) | Snapshot |
| --- | --- | --- |
| `grok` | `GROK_COOKIES_PATH`, optional `GROK_TEAM_ID` | `.local/snapshots/grok.json` |
| `attio` | `ATTIO_API_KEY` | `.local/snapshots/attio.json` |
| `polytomic` | `POLYTOMIC_API_KEY` | `.local/snapshots/polytomic.json` |

## Usage

```bash
npm run sync:list                # Show configured adapters
npm run sync                     # Pull all configured adapters
npm run sync -- --only attio     # Pull a specific adapter
```

## Adding an adapter

Copy `adapters/_template/index.mjs` to `adapters/<name>/index.mjs`, implement `isConfigured`, `pull`, and `normalize`, and register it in `adapters/registry.mjs`.
