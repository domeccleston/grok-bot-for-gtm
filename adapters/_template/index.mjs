/**
 * Starter scaffold for adding a new read-only GTM data source adapter
 * (e.g. HubSpot, Salesforce, Hightouch, Gong, Granola, or Slack).
 *
 * 1. Copy this file to `adapters/<source-id>/index.mjs`
 * 2. Implement `isConfigured`, `pull`, and `normalize`
 * 3. Register it in `adapters/registry.mjs`
 */

export const exampleAdapter = {
  id: "example",
  name: "Example Source",
  layer: "crm", // "agents" | "crm" | "core-data" | "comms" | "calls"
  snapshotFile: "example.json",

  isConfigured(env) {
    return Boolean(env.EXAMPLE_API_KEY);
  },

  async pull({ env, log }) {
    const apiKey = env.EXAMPLE_API_KEY;
    if (!apiKey) throw new Error("Missing EXAMPLE_API_KEY in .env");

    log("Fetching read-only metadata...");
    // Fetch strictly read-only endpoints here — never mutate source systems.
    return {
      pulledAt: new Date().toISOString(),
      records: [],
    };
  },

  normalize(snapshot, _brain, _overlay) {
    return {
      systems: [
        {
          id: "example",
          name: "Example System",
          category: "Custom Source",
          owner: null,
          schemaConnected: false,
          verdict: "Discovered",
          totalFields: null,
          avgPopulationPct: null,
          verdictSummary: `Pulled ${(snapshot.records || []).length} records`,
          pos: null,
          observedSignals: [],
          entities: [],
        },
      ],
      integrations: [],
    };
  },
};
