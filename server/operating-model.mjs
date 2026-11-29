import fs from "node:fs";
import path from "node:path";
import { ADAPTERS } from "../adapters/registry.mjs";
import { loadBrain } from "./brain-loader.mjs";

const SERVER_DIR = path.dirname(new URL(import.meta.url).pathname);
const REPO_ROOT = path.resolve(SERVER_DIR, "..");
const DEFAULT_LOCAL_DIR = path.join(REPO_ROOT, ".local");

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

export function loadOverlay(localDir = DEFAULT_LOCAL_DIR) {
  return (
    readJson(path.join(localDir, "overlay.json")) || {
      people: {},
      agents: {},
      processes: {},
      customProcesses: [],
      systems: {},
      fields: {},
      integrations: {},
    }
  );
}

export function saveOverlay(overlay, localDir = DEFAULT_LOCAL_DIR) {
  fs.mkdirSync(localDir, { recursive: true });
  fs.writeFileSync(
    path.join(localDir, "overlay.json"),
    JSON.stringify(overlay, null, 2),
    "utf8"
  );
}

function initialsOf(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function inferAiTier(weeklyActions) {
  if (weeklyActions >= 200) return "High";
  if (weeklyActions >= 50) return "Medium";
  return "Low";
}

function slugify(input = "") {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function findSnapshot(adapter, localDir) {
  const primary = path.join(localDir, "snapshots", adapter.snapshotFile);
  if (fs.existsSync(primary)) return readJson(primary);
  // Fallback for legacy flat filenames in .local/
  const legacy = path.join(localDir, `${adapter.id}-snapshot.json`);
  if (fs.existsSync(legacy)) return readJson(legacy);
  return null;
}

/**
 * Composes the unified Operating Model from:
 *   1. `brain/` (standards, Core vs. Edge boundary, bot charters/recipes, org & processes)
 *   2. Every adapter in `adapters/registry.mjs` that has a local snapshot in `.local/snapshots/`
 *   3. `.local/overlay.json` (interactive edits made in the dashboard)
 *
 * Returns `null` when zero live snapshots exist (so the frontend renders Demo Mode
 * enriched with `/api/brain`).
 */
export function buildOperatingModel(options = {}) {
  const repoRoot = options.repoRoot || REPO_ROOT;
  const localDir = options.localDir || DEFAULT_LOCAL_DIR;
  const brain = options.brain || loadBrain(repoRoot);
  const overlay = loadOverlay(localDir);

  const contributions = [];
  const connectedSources = [];
  const pulledAtBySource = {};

  for (const adapter of ADAPTERS) {
    const snap = findSnapshot(adapter, localDir);
    if (!snap) continue;
    connectedSources.push(adapter.name.split(" ")[0]);
    pulledAtBySource[adapter.id] = snap.pulledAt || null;
    contributions.push({
      adapter,
      data: adapter.normalize(snap, brain, overlay),
    });
  }

  if (contributions.length === 0) {
    return null;
  }

  const grokContrib = contributions.find((c) => c.adapter.id === "grok")?.data;
  const attioContrib = contributions.find((c) => c.adapter.id === "attio")?.data;

  // 1. Merge Agents
  const agents = [...(grokContrib?.agents || [])];
  agents.sort(
    (a, b) =>
      Number(b.shared) - Number(a.shared) ||
      Number(b.promotionCandidate || 0) - Number(a.promotionCandidate || 0) ||
      (b.runs30d || 0) - (a.runs30d || 0) ||
      (b.tenureDays || 0) - (a.tenureDays || 0)
  );

  // 2. Merge Processes (brain/org/processes.json + live Grok routines + overlay custom)
  const brainProcesses = (brain.processes || []).map((pr) => {
    const pOv = overlay.processes?.[pr.id] || {};
    return {
      sharedAgent: false,
      source: "GTM Brain",
      systems: [],
      ownership: pr.ownership || "edge",
      ...pr,
      area: pOv.area || pr.area || "RevOps",
      mode: pOv.mode || pr.mode || "Manual",
    };
  });

  const adapterProcesses = contributions.flatMap((c) => c.data.processes || []);
  const customProcesses = (overlay.customProcesses || []).map((cp) => ({
    ownership: "edge",
    ...cp,
    runs30d: 0,
    tokens30d: 0,
    sharedAgent: false,
    source: "Added manually",
  }));

  const processes = [
    ...brainProcesses,
    ...adapterProcesses,
    ...customProcesses,
  ];

  // 3. Merge People (prefer Grok member list, fall back to Attio members)
  const peopleCfg = brain.team?.people || {};
  const repOutcomes = attioContrib?.repOutcomes || {};
  const attioEmails = new Set(
    (attioContrib?.members || []).map((m) => (m.email || "").toLowerCase())
  );

  const sourceMembers =
    grokContrib?.members?.length > 0
      ? grokContrib.members
      : attioContrib?.members || [];

  const hygieneStd = brain.standardsBySlug?.["crm-hygiene"]?.meta || {};
  const targetHygienePct = Number(hygieneStd.target_hygiene_pct || 90);

  const people = sourceMembers.map((m) => {
    const id = String(m.id);
    const pOv = overlay.people?.[id] || {};
    const cfg = peopleCfg[m.name] || {};
    const dealsInfo = repOutcomes[m.name] || {
      openDeals: 0,
      openPipelineUsd: 0,
      wonDeals: 0,
      closedWonUsd: 0,
      lostDeals: 0,
      missingNextStep: 0,
      missingCloseDate: 0,
      staleDeals: 0,
    };

    const closedTotal = dealsInfo.wonDeals + dealsInfo.lostDeals;
    const winRatePct =
      closedTotal > 0
        ? Math.round((dealsInfo.wonDeals / closedTotal) * 100)
        : null;
    const hygienePct =
      dealsInfo.openDeals > 0
        ? Math.round(
            (1 -
              (dealsInfo.missingNextStep + dealsInfo.missingCloseDate) /
                (dealsInfo.openDeals * 2)) *
              100
          )
        : null;

    const events30d = Number(m.events30d || 0);
    const weeklyActions = Math.round(events30d / 4.3);
    const aiTier = inferAiTier(weeklyActions);

    return {
      id,
      name: m.name,
      email: m.email,
      initials: initialsOf(m.name),
      grokRole: m.grokRole || "Member",
      role: pOv.role !== undefined ? pOv.role : cfg.role ?? null,
      group: cfg.group || "Unassigned",
      reportsTo:
        pOv.reportsTo !== undefined ? pOv.reportsTo : cfg.reportsTo ?? null,
      dealContext: cfg.dealContext || null,
      tenureDays:
        pOv.tenureDays !== undefined ? pOv.tenureDays : cfg.tenureDays ?? null,
      onboardingStatus:
        pOv.onboardingStatus !== undefined
          ? pOv.onboardingStatus
          : cfg.onboardingStatus ?? null,
      inAttioWorkspace: attioEmails.has((m.email || "").toLowerCase()),
      openPipelineUsd: dealsInfo.openPipelineUsd,
      openDeals: dealsInfo.openDeals,
      closedWonUsd: dealsInfo.closedWonUsd,
      wonDeals: dealsInfo.wonDeals,
      winRatePct,
      hygienePct,
      hygieneTargetPct: targetHygienePct,
      missingNextStep: dealsInfo.missingNextStep,
      missingCloseDate: dealsInfo.missingCloseDate,
      staleDeals: dealsInfo.staleDeals || 0,
      aiTier,
      events30d,
      aiActionsPerWeek: weeklyActions,
      processes: processes
        .filter((pr) => pr.owner === m.name)
        .map((pr) => pr.name),
      ownedSystems: [],
      ownedAgents: agents
        .filter((a) => a.owner === m.name && a.shared)
        .map((a) => a.name),
    };
  });

  const groupRank = {
    Leadership: 0,
    AE: 1,
    "Account Director": 2,
    "RevOps / GTM Eng": 3,
    Unassigned: 4,
    External: 5,
  };
  people.sort(
    (a, b) =>
      (groupRank[a.group] ?? 9) - (groupRank[b.group] ?? 9) ||
      b.openPipelineUsd + b.closedWonUsd - (a.openPipelineUsd + a.closedWonUsd) ||
      b.events30d - a.events30d
  );

  // 4. Merge Systems across adapters + discovered Grok plugins
  const totalSeats = Math.max(people.length, 1);
  const systemOwnersCfg = brain.team?.systemOwners || {};
  const sysOwner = (id, fallback = null) =>
    overlay.systems?.[id]?.owner !== undefined
      ? overlay.systems[id].owner
      : systemOwnersCfg[id] !== undefined
        ? systemOwnersCfg[id]
        : fallback;

  const systemsMap = new Map();
  const pluginSeatsById = grokContrib?.pluginSeatsById || {};

  // Adapter systems (Attio first so schema takes priority over Polytomic/Plugin discovery)
  for (const c of contributions) {
    for (const sys of c.data.systems || []) {
      const existing = systemsMap.get(sys.id);
      if (existing && existing.schemaConnected && !sys.schemaConnected) {
        continue;
      }
      systemsMap.set(sys.id, {
        ...sys,
        owner: sysOwner(sys.id, sys.owner ?? null),
        totalSeats,
        seatsConnected:
          pluginSeatsById[sys.id]?.seats ?? sys.seatsConnected ?? null,
      });
    }
  }

  // Remaining discovered Grok plugins
  for (const [sysId, info] of Object.entries(pluginSeatsById)) {
    if (systemsMap.has(sysId)) continue;
    const relatedAgents = agents.filter((a) =>
      a.systems.some((s) => slugify(s) === sysId)
    );
    systemsMap.set(sysId, {
      id: sysId,
      name: info.title,
      category: info.category,
      owner: sysOwner(sysId),
      schemaConnected: false,
      verdict: "Discovered",
      totalFields: null,
      avgPopulationPct: null,
      seatsConnected: info.seats,
      totalSeats,
      verdictSummary: `${info.seats}/${totalSeats} Grok seats connected${relatedAgents.length ? ` · used by ${relatedAgents.length} bot${relatedAgents.length > 1 ? "s" : ""}` : ""}`,
      pos: null,
      observedSignals: [
        {
          label: "Grok connector installs",
          meta: `${info.seats}/${totalSeats} seats`,
        },
        ...relatedAgents.slice(0, 3).map((a) => ({
          label: `Bot: ${a.name}`,
          meta: a.runs30d > 0 ? `${a.runs30d} runs/30d` : a.onboardingStatus,
        })),
      ],
      entities: [],
    });
  }

  // 5. Merge Integrations
  const integrations = contributions.flatMap((c) => c.data.integrations || []);

  // 6. Auto-position top 6 primary systems on the 3x2 ERD canvas
  const allSystems = [...systemsMap.values()];
  const edgeDegree = {};
  for (const edge of integrations) {
    edgeDegree[edge.sourceId] = (edgeDegree[edge.sourceId] || 0) + 1;
    edgeDegree[edge.targetId] = (edgeDegree[edge.targetId] || 0) + 1;
  }

  allSystems.sort((a, b) => {
    const score = (s) =>
      (s.pos ? 1000 : 0) +
      (s.schemaConnected ? 200 : 0) +
      (edgeDegree[s.id] || 0) * 50 +
      (s.seatsConnected || 0) * 5;
    return score(b) - score(a);
  });

  const usedSlots = new Set(
    allSystems.filter((s) => s.pos).map((s) => `${s.pos.col},${s.pos.row}`)
  );
  const slotOrder = [
    { col: 1, row: 0 },
    { col: 0, row: 0 },
    { col: 2, row: 0 },
    { col: 0, row: 1 },
    { col: 1, row: 1 },
    { col: 2, row: 1 },
  ];
  for (const sys of allSystems) {
    if (sys.pos) continue;
    const nextSlot = slotOrder.find(
      (slot) => !usedSlots.has(`${slot.col},${slot.row}`)
    );
    if (!nextSlot) break;
    sys.pos = nextSlot;
    usedSlots.add(`${nextSlot.col},${nextSlot.row}`);
  }

  for (const p of people) {
    p.ownedSystems = allSystems
      .filter((s) => s.owner === p.name)
      .map((s) => s.name);
  }

  const teamName =
    brain.team?.teamName ||
    grokContrib?.teamName ||
    attioContrib?.teamName ||
    "Grok Bot Deployment";

  return {
    meta: {
      mode: "live",
      teamName,
      attioWorkspace: attioContrib?.attioWorkspace || null,
      connectedSources,
      grokPulledAt: pulledAtBySource.grok || null,
      attioPulledAt: pulledAtBySource.attio || null,
      polytomicPulledAt: pulledAtBySource.polytomic || null,
      ownerOptions: people.map((p) => p.name),
      totalGrokBots: grokContrib?.totalBots,
      sharedGrokBots: agents.filter((a) => a.shared).length,
      attioDealsCount: attioContrib?.dealsCount,
      attioSeatsAssigned: attioContrib?.crmSeatsAssigned,
      hygieneTargetPct: targetHygienePct,
    },
    brain: {
      standards: brain.standards,
      coreVsEdge: brain.coreVsEdge,
      repRecipes: brain.repRecipes,
      teamBots: brain.teamBots,
      contextDocs: brain.contextDocs,
    },
    people,
    agents,
    processes,
    systems: allSystems,
    integrations,
  };
}
