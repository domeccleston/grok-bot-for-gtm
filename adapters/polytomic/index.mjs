import { slugify, titleCase } from "../env.mjs";

const SYSTEM_CATALOG = {
  attio: { id: "attio", name: "Attio", category: "CRM (System of Record)" },
  hubspot: { id: "hubspot", name: "HubSpot", category: "Marketing & CRM" },
  salesforce: { id: "salesforce", name: "Salesforce", category: "CRM (System of Record)" },
  postgresql: { id: "postgresql", name: "PostgreSQL", category: "Product Database" },
  snowflake: { id: "snowflake", name: "Snowflake", category: "Analytics Warehouse" },
  bigquery: { id: "bigquery", name: "BigQuery", category: "Analytics Warehouse" },
  redshift: { id: "redshift", name: "Redshift", category: "Analytics Warehouse" },
  stripe: { id: "stripe", name: "Stripe", category: "Billing & Revenue" },
  amplitude: { id: "amplitude", name: "Amplitude", category: "Product Analytics" },
  apollo: { id: "apollo", name: "Apollo.io", category: "Prospecting & Enrichment" },
  gong: { id: "gong", name: "Gong", category: "Call Intelligence" },
  gsheets: { id: "google-sheets", name: "Google Sheets", category: "Spreadsheets" },
};

async function polyFetch(apiKey, endpoint) {
  const res = await fetch(`https://app.polytomic.com/api${endpoint}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
      "X-Polytomic-Version": "2024-02-08",
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { _raw: text.slice(0, 300) };
  }
  return { status: res.status, ok: res.ok, json };
}

export const polytomicAdapter = {
  id: "polytomic",
  name: "Polytomic Reverse ETL",
  layer: "core-data",
  snapshotFile: "polytomic.json",

  isConfigured(env) {
    return Boolean(env.POLYTOMIC_API_KEY);
  },

  async pull({ env, log }) {
    const apiKey = env.POLYTOMIC_API_KEY;
    if (!apiKey) {
      throw new Error("Missing POLYTOMIC_API_KEY in .env");
    }

    const [connRes, modelRes, syncRes, bulkRes] = await Promise.all([
      polyFetch(apiKey, "/connections"),
      polyFetch(apiKey, "/models"),
      polyFetch(apiKey, "/syncs"),
      polyFetch(apiKey, "/bulk/syncs"),
    ]);

    const connections = connRes.json?.data || [];
    const models = modelRes.json?.data || [];
    const syncs = syncRes.json?.data || [];
    const bulkSyncs = bulkRes.json?.data || [];

    log(
      `Connections=${connections.length}, Models=${models.length}, Syncs=${syncs.length}, BulkSyncs=${bulkSyncs.length}`
    );

    const syncDetails = [];
    for (const s of syncs.slice(0, 30)) {
      const [det, execs] = await Promise.all([
        polyFetch(apiKey, `/syncs/${s.id}`),
        polyFetch(apiKey, `/syncs/${s.id}/executions`),
      ]);
      syncDetails.push({
        ...(det.ok ? det.json?.data || s : s),
        recentExecutions: execs.ok ? (execs.json?.data || []).slice(0, 3) : [],
      });
    }

    return {
      pulledAt: new Date().toISOString(),
      connections,
      models,
      syncs: syncDetails,
      bulkSyncs,
    };
  },

  normalize(snapshot, _brain = {}, overlay = {}) {
    const polyConns = snapshot.connections || [];
    const polyModels = snapshot.models || [];
    const polySyncs = snapshot.syncs || [];
    if (!polyConns.length && !polySyncs.length) {
      return { systems: [], integrations: [] };
    }

    const polyConnById = Object.fromEntries(polyConns.map((c) => [c.id, c]));
    const polyModelById = Object.fromEntries(polyModels.map((m) => [m.id, m]));

    const connTypes = new Map();
    for (const conn of polyConns) {
      const rawType = conn.type?.id || conn.type || slugify(conn.name);
      if (!rawType) continue;
      if (!connTypes.has(rawType)) connTypes.set(rawType, []);
      connTypes.get(rawType).push(conn);
    }

    const systems = [];
    for (const [connType, conns] of connTypes.entries()) {
      const known = SYSTEM_CATALOG[connType];
      const sysId = known?.id || slugify(connType);
      const connIds = new Set(conns.map((c) => c.id));
      const modelsForConn = polyModels.filter((m) =>
        connIds.has(m.connection_id)
      );

      const fieldsByModelId = {};
      let failedSyncs = 0;
      for (const sync of polySyncs) {
        const lastStatus = sync.recentExecutions?.[0]?.status || "unknown";
        const failed = sync.active && lastStatus === "failed";
        let touched = false;
        for (const f of sync.fields || []) {
          const mid = f.source?.model_id;
          if (!mid || !connIds.has(polyModelById[mid]?.connection_id)) continue;
          touched = true;
          if (!fieldsByModelId[mid]) fieldsByModelId[mid] = [];
          const fname = f.source?.field || f.override_value;
          if (!fname || fieldsByModelId[mid].some((x) => x.name === fname))
            continue;
          const fid = `poly-${sysId}-${mid}-${fname}`;
          const defaultStatus = !sync.active
            ? "Unused"
            : failed
              ? "Untrusted"
              : "Trusted";
          fieldsByModelId[mid].push({
            id: fid,
            name: fname,
            type: `→ ${sync.target?.object || "target"}`,
            isCustom: true,
            status: overlay.fields?.[fid] || defaultStatus,
            populationPct: null,
          });
        }
        if (touched && failed) failedSyncs++;
      }

      const entities = modelsForConn
        .map((m) => ({
          name: m.name,
          recordCount: (fieldsByModelId[m.id] || []).length,
          sampled: false,
          countLabel: "synced fields",
          fields: fieldsByModelId[m.id] || [],
        }))
        .sort((a, b) => b.fields.length - a.fields.length);

      const totalSyncedFields = entities.reduce(
        (s, e) => s + e.fields.length,
        0
      );
      const hasConnError = conns.some(
        (c) => String(c.status || "").toLowerCase() === "error"
      );

      systems.push({
        id: sysId,
        name: known?.name || conns[0]?.name || titleCase(connType),
        category: known?.category || "Core Data (Polytomic)",
        owner: null,
        schemaConnected: totalSyncedFields > 0,
        verdict:
          hasConnError || failedSyncs > 0
            ? "Degraded"
            : totalSyncedFields > 0
              ? "Healthy"
              : "Discovered",
        totalFields: totalSyncedFields > 0 ? totalSyncedFields : null,
        avgPopulationPct: null,
        verdictSummary:
          totalSyncedFields > 0
            ? `${modelsForConn.length} Polytomic models · ${totalSyncedFields} synced fields${failedSyncs > 0 ? ` (${failedSyncs} failing)` : ""}`
            : hasConnError
              ? `Polytomic connection error (${conns.length} connection${conns.length > 1 ? "s" : ""})`
              : `Connected in Polytomic (${conns.length} connection${conns.length > 1 ? "s" : ""}, 0 active field syncs)`,
        pos: null,
        previewFieldsOverride:
          totalSyncedFields > 0
            ? entities.flatMap((e) => e.fields).slice(0, 5)
            : undefined,
        observedSignals: [
          {
            label: "Polytomic connections",
            meta: `${conns.length} (${hasConnError ? "Error" : "Healthy"})`,
          },
        ],
        entities,
      });
    }

    // Build Reverse ETL integration edges grouped by (sourceSystem -> targetSystem)
    const pairBuckets = new Map();
    for (const sync of polySyncs) {
      const tgtConn = polyConnById[sync.target?.connection_id];
      const tgtRaw = tgtConn?.type?.id || tgtConn?.type;
      if (!tgtRaw) continue;
      const tgtId = SYSTEM_CATALOG[tgtRaw]?.id || slugify(tgtRaw);

      const srcTypes = new Set();
      for (const f of sync.fields || []) {
        const m = polyModelById[f.source?.model_id];
        const c = m ? polyConnById[m.connection_id] : null;
        const t = c?.type?.id || c?.type;
        if (t) srcTypes.add(t);
      }

      for (const srcRaw of srcTypes) {
        const srcId = SYSTEM_CATALOG[srcRaw]?.id || slugify(srcRaw);
        if (srcId === tgtId) continue;
        const pairKey = `poly-${srcId}-${tgtId}`;
        if (!pairBuckets.has(pairKey)) {
          pairBuckets.set(pairKey, {
            id: pairKey,
            sourceId: srcId,
            targetId: tgtId,
            syncs: [],
          });
        }

        const lastExec = sync.recentExecutions?.[0] || null;
        const mappings = (sync.fields || [])
          .filter((f) => {
            const m = polyModelById[f.source?.model_id];
            const c = m ? polyConnById[m.connection_id] : null;
            return (c?.type?.id || c?.type) === srcRaw;
          })
          .map((f) => ({
            sourceField: `${polyModelById[f.source?.model_id]?.name || srcId}.${f.source?.field || f.override_value}`,
            targetField: `${sync.target?.object || tgtId}.${f.target}`,
            transform: `${sync.name} (${sync.active ? lastExec?.status || "active" : "paused"})`,
          }));

        pairBuckets.get(pairKey).syncs.push({
          name: sync.name,
          active: Boolean(sync.active),
          lastStatus: lastExec?.status || "unknown",
          mappings,
        });
      }
    }

    const integrations = [];
    for (const bucket of pairBuckets.values()) {
      const failedCount = bucket.syncs.filter(
        (s) => s.active && s.lastStatus === "failed"
      ).length;
      const activeCount = bucket.syncs.filter((s) => s.active).length;
      const ov = overlay.integrations?.[bucket.id];
      const owner = ov && ov.owner !== undefined ? ov.owner : null;

      integrations.push({
        id: bucket.id,
        sourceId: bucket.sourceId,
        targetId: bucket.targetId,
        label: `${bucket.syncs.length} Polytomic sync${bucket.syncs.length > 1 ? "s" : ""}${failedCount > 0 ? ` (${failedCount} failing)` : ""}`,
        owner,
        direction: "One-way",
        mechanism:
          failedCount > 0 ? `Polytomic · ${failedCount} err` : "Polytomic",
        cadence: activeCount > 0 ? "Scheduled" : "Paused",
        nature: `Centralised Core Reverse ETL syncing ${bucket.syncs.map((s) => s.name).join(", ")}.`,
        status: failedCount > 0 ? "Degraded" : !owner ? "Unowned" : "Healthy",
        mappings: bucket.syncs.flatMap((s) => s.mappings),
      });
    }

    return { systems, integrations };
  },
};
