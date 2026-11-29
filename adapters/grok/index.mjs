import fs from "node:fs";
import path from "node:path";
import { slugify, titleCase } from "../env.mjs";

const SYSTEM_KEYWORDS = [
  ["attio", "Attio"],
  ["hubspot", "HubSpot"],
  ["salesforce", "Salesforce"],
  ["slack", "Slack"],
  ["notion", "Notion"],
  ["granola", "Granola"],
  ["gong", "Gong"],
  ["stripe", "Stripe"],
  ["linear", "Linear"],
  ["pylon", "Pylon"],
  ["zendesk", "Zendesk"],
  ["intercom", "Intercom"],
  ["superhuman", "Superhuman"],
  ["gmail", "Gmail"],
  ["snowflake", "Snowflake"],
  ["postgres", "PostgreSQL"],
  ["amplitude", "Amplitude"],
  ["ashby", "Ashby"],
  ["retool", "Retool"],
  ["apollo", "Apollo.io"],
];

const PLUGIN_CATALOG = {
  attio: { id: "attio", name: "Attio", category: "CRM (System of Record)" },
  hubspot: { id: "hubspot", name: "HubSpot", category: "Marketing & CRM" },
  salesforce: { id: "salesforce", name: "Salesforce", category: "CRM (System of Record)" },
  "notion-workspace": { id: "notion", name: "Notion", category: "Wiki & Ops Backend" },
  notion: { id: "notion", name: "Notion", category: "Wiki & Ops Backend" },
  slack: { id: "slack", name: "Slack", category: "Comms & Bot Surface" },
  gmail: { id: "gmail", name: "Gmail", category: "Email" },
  gong: { id: "gong", name: "Gong", category: "Call Intelligence" },
  granola: { id: "granola", name: "Granola", category: "Call Intelligence" },
  stripe: { id: "stripe", name: "Stripe", category: "Billing & Revenue" },
  linear: { id: "linear", name: "Linear", category: "Product & Issue Tracking" },
  amplitude: { id: "amplitude", name: "Amplitude", category: "Product Analytics" },
  google_calendar: { id: "gcal", name: "Google Calendar", category: "Scheduling" },
};

function initialsOf(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function daysSince(iso) {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return null;
  return Math.max(0, Math.floor((Date.now() - parsed) / (1000 * 60 * 60 * 24)));
}

function inferSystemsFromText(text = "") {
  const blob = text.toLowerCase();
  const found = [];
  for (const [needle, label] of SYSTEM_KEYWORDS) {
    if (blob.includes(needle) && !found.includes(label)) found.push(label);
  }
  return found;
}

function inferProcessArea(name = "") {
  const lower = name.toLowerCase();
  if (/inbound|lead|signup|sourcing|routing/.test(lower)) return "Inbound";
  if (/pricing|discount|quote|cpq|invoice|billing|deal desk/.test(lower))
    return "Deal Desk";
  if (/handoff|support|ticket|pilot|renewal|expansion|customer|pylon|qbr/.test(lower))
    return "Post-Sale";
  if (/crm|hygiene|sync|triage|ops|territory|migration/.test(lower))
    return "RevOps";
  return "Sales";
}

function looksCoreProcess(name = "") {
  return /handoff|routing|inbound|crm sweep|hygiene|enrichment|scoring|ticket watch|signup/i.test(
    name
  );
}

function resolveCookiesPath(env, repoRoot) {
  const raw = env.GROK_COOKIES_PATH || "./.local/cookies.json";
  return path.isAbsolute(raw) ? raw : path.resolve(repoRoot, raw);
}

function loadCookies(filePath, targetHost = "grok.com") {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Cookies file not found at ${filePath}. Export grok.com cookies JSON to .local/cookies.json or set GROK_COOKIES_PATH in .env.`
    );
  }
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const matching = raw.filter((c) => {
    const d = (c.domain || "").replace(/^\./, "");
    return targetHost === d || targetHost.endsWith(`.${d}`);
  });
  const byName = new Map();
  for (const c of matching) {
    const existing = byName.get(c.name);
    if (!existing || c.domain === targetHost) byName.set(c.name, c);
  }
  const deduped = [...byName.values()];
  const cookieHeader = deduped.map((c) => `${c.name}=${c.value}`).join("; ");
  const csrf = byName.get("cursor-csrf-token")?.value || "";
  return { cookieHeader, csrf };
}

async function postApi(cookieHeader, csrf, endpointPath, body = {}, teamId) {
  const url = `https://grok.com/dashboard${endpointPath}`;
  const headers = {
    cookie: cookieHeader,
    "content-type": "application/json",
    accept: "application/json",
    origin: "https://grok.com",
    referer: "https://grok.com/dashboard/grok-bot",
    "user-agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  };
  if (csrf) headers["x-csrf-token"] = csrf;
  if (teamId) headers["x-cursor-team-id"] = String(teamId);

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { _raw: text.slice(0, 300) };
  }
  return { status: res.status, ok: res.ok, url, json };
}

export const grokAdapter = {
  id: "grok",
  name: "Grok Dashboard",
  layer: "agents",
  snapshotFile: "grok.json",

  isConfigured(env, repoRoot) {
    const p = resolveCookiesPath(env, repoRoot);
    return fs.existsSync(p);
  },

  async pull({ env, repoRoot, log }) {
    const cookiesPath = resolveCookiesPath(env, repoRoot);
    const { cookieHeader, csrf } = loadCookies(cookiesPath, "grok.com");

    const teamsRes = await postApi(cookieHeader, csrf, "/api/dashboard/teams", {});
    const teams = teamsRes.json?.teams || [];
    const teamId = Number(env.GROK_TEAM_ID || teams[0]?.id);
    if (!teamId || Number.isNaN(teamId)) {
      throw new Error(
        `Could not determine Grok team ID (HTTP ${teamsRes.status}). Check your session cookies or set GROK_TEAM_ID in .env.`
      );
    }
    const teamName = teams.find((t) => t.id === teamId)?.name || `Team ${teamId}`;
    log(`Team: ${teamName} (id=${teamId})`);

    // 1. Paginate all bots
    const allBots = [];
    let pageToken = "";
    let pages = 0;
    while (pages < 20) {
      pages++;
      const body = { teamId, pageSize: 100 };
      if (pageToken) body.pageToken = pageToken;
      const res = await postApi(
        cookieHeader,
        csrf,
        "/api/dashboard/list-team-grok-bot-agents-admin",
        body,
        teamId
      );
      if (!res.ok) break;
      const rows = res.json?.rows || [];
      allBots.push(...rows);
      pageToken = res.json?.nextPageToken || "";
      if (!pageToken || rows.length === 0) break;
    }
    log(`Pulled ${allBots.length} bots across ${pages} page(s)`);

    // 2. Pull sharing/access metadata in batches of 50
    const accessByAgentId = {};
    for (let i = 0; i < allBots.length; i += 50) {
      const batch = allBots.slice(i, i + 50).map((b) => b.agentId);
      const accRes = await postApi(
        cookieHeader,
        csrf,
        "/api/dashboard/list-team-grok-bot-agent-access",
        { teamId, agentIds: batch, listsCrossTierPrincipals: true },
        teamId
      );
      if (accRes.ok) {
        const entries =
          accRes.json?.agents ||
          accRes.json?.entries ||
          accRes.json?.access ||
          accRes.json?.rows ||
          [];
        for (const e of Array.isArray(entries) ? entries : []) {
          if (e.agentId) accessByAgentId[e.agentId] = e;
        }
      }
    }

    // 3. Parallel fetch of default bots, routine spend, team spend, usage, plugins, rules
    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

    const [
      defaultBotsRes,
      routineSpendRes,
      spendRes,
      currentUsageRes,
      dailySpendRes,
      pluginPopRes,
      marketplacePluginsRes,
      rulesRes,
    ] = await Promise.all([
      postApi(cookieHeader, csrf, "/api/dashboard/list-team-grok-bot-default-agents", { teamId, pageSize: 100 }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/list-team-grok-bot-routine-spend", { teamId }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/get-team-spend", { teamId, page: 1, pageSize: 100, excludeRemoved: true }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/get-current-period-usage", { teamId, includePooledUsage: true }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/get-daily-spend-by-category", { teamId, periodStartMs: thirtyDaysAgo, periodEndMs: now, groupBy: 1 }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/get-team-plugin-popularity", { teamId }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/list-marketplace-plugins", { pageSize: 200 }, teamId),
      postApi(cookieHeader, csrf, "/api/dashboard/get-team-rules", { teamId }, teamId),
    ]);

    const pluginNames = {};
    const mpPlugins =
      marketplacePluginsRes.json?.plugins ||
      marketplacePluginsRes.json?.items ||
      [];
    for (const p of Array.isArray(mpPlugins) ? mpPlugins : []) {
      if (p.id) {
        pluginNames[String(p.id)] = {
          name: p.name,
          title: p.title,
          categories: p.categories,
        };
      }
    }

    // 4. Aggregate 30d event counts per member (strictly aggregate — zero chat inspection)
    const membersList = spendRes.json?.teamMemberSpend || [];
    const memberUsage30d = {};
    await Promise.all(
      membersList.map(async (m) => {
        try {
          const res = await postApi(
            cookieHeader,
            csrf,
            "/api/dashboard/get-filtered-usage-events",
            {
              teamId,
              userId: m.userId,
              startDate: thirtyDaysAgo,
              endDate: now,
              page: 1,
              pageSize: 1,
            },
            teamId
          );
          if (res.ok) {
            memberUsage30d[String(m.userId)] = {
              events30d: Number(res.json?.totalUsageEventsCount || 0),
            };
          }
        } catch {
          // ignore individual member lookup errors
        }
      })
    );

    log(
      `Members=${membersList.length}, Shared=${Object.keys(accessByAgentId).length}, Routines=${(routineSpendRes.json?.routines || []).length}`
    );

    return {
      pulledAt: new Date().toISOString(),
      team: { id: teamId, name: teamName },
      members: membersList.map((m) => ({
        ...m,
        events30d: memberUsage30d[String(m.userId)]?.events30d ?? 0,
      })),
      allBots,
      accessByAgentId,
      defaultBots: defaultBotsRes.json?.agents || [],
      routineSpend: routineSpendRes.json || {},
      currentPeriodUsage: currentUsageRes.json || {},
      dailySpendByCategory: dailySpendRes.json?.dailySpend || [],
      pluginPopularity: (pluginPopRes.json?.counts || []).map((c) => ({
        ...c,
        plugin: pluginNames[String(c.pluginId)] || null,
      })),
      rules: rulesRes.json || {},
    };
  },

  normalize(snapshot, brain = {}, overlay = {}) {
    const members = snapshot.members || [];
    const allBots = snapshot.allBots || [];
    const accessByAgentId = snapshot.accessByAgentId || {};
    const defaultBots = snapshot.defaultBots || [];
    const rawRoutinesAll = snapshot.routineSpend?.routines || [];

    const botById = Object.fromEntries(allBots.map((b) => [b.agentId, b]));
    const defaultById = Object.fromEntries(defaultBots.map((d) => [d.agentId, d]));

    const excludedOwners = new Set(
      (brain.team?.excludePersonalBotsOf || []).map((x) =>
        String(x).toLowerCase()
      )
    );
    const isExcludedPersonal = (bot, isShared) => {
      if (isShared || !bot) return false;
      const n = (bot.ownerDisplayName || "").toLowerCase();
      const e = (bot.ownerUserEmail || "").toLowerCase();
      return excludedOwners.has(n) || excludedOwners.has(e);
    };

    const routinesRaw = rawRoutinesAll.filter((r) => {
      const bot = botById[r.agentId];
      const isShared = Boolean(
        accessByAgentId[r.agentId] || defaultById[r.agentId]
      );
      return !isExcludedPersonal(bot, isShared);
    });

    const routinesByAgentId = {};
    for (const r of routinesRaw) {
      if (!routinesByAgentId[r.agentId]) routinesByAgentId[r.agentId] = [];
      routinesByAgentId[r.agentId].push({
        automationId: r.automationId,
        name: r.name,
        runs30d: Number(r.runCount || 0),
        totalTokens: Number(r.totalTokens || 0),
      });
    }

    // Index charters & recipes from brain/bots/*
    const brainBotsByName = new Map();
    for (const b of [...(brain.teamBots || []), ...(brain.repRecipes || [])]) {
      if (b.name) brainBotsByName.set(b.name.toLowerCase(), b);
      if (b.slug) brainBotsByName.set(b.slug.toLowerCase(), b);
    }

    const agents = [];
    for (const bot of allBots) {
      const isShared = Boolean(
        accessByAgentId[bot.agentId] || defaultById[bot.agentId]
      );
      if (isExcludedPersonal(bot, isShared)) continue;
      if ((bot.name || "").toUpperCase().startsWith("DELETE")) continue;

      const linkedRoutines = routinesByAgentId[bot.agentId] || [];
      const runs30d = linkedRoutines.reduce((s, r) => s + r.runs30d, 0);
      const tokens30d = linkedRoutines.reduce((s, r) => s + r.totalTokens, 0);
      const def = defaultById[bot.agentId];
      const brainDoc =
        brainBotsByName.get((bot.name || "").toLowerCase()) ||
        brainBotsByName.get(slugify(bot.name || "")) ||
        null;

      const include =
        isShared ||
        Boolean(brainDoc) ||
        linkedRoutines.length > 0 ||
        Boolean(def?.description);
      if (!include) continue;

      const aOv = overlay.agents?.[bot.agentId] || {};
      const coreLikeRoutine = linkedRoutines.some((r) =>
        looksCoreProcess(r.name)
      );
      const promotionCandidate = !isShared && (coreLikeRoutine || runs30d >= 20);

      const defaultStatus =
        brainDoc?.stage ||
        (isShared
          ? runs30d > 0 || def?.description
            ? "Production"
            : "Shadow"
          : promotionCandidate
            ? "Pilot"
            : runs30d > 0
              ? "Production"
              : "Onboarding");

      const ownerName = bot.ownerDisplayName || bot.ownerUserEmail || "Unknown";
      const inferredSystems = brainDoc?.systems?.length
        ? [...brainDoc.systems]
        : inferSystemsFromText(
            `${bot.name || ""} ${def?.description || ""} ${linkedRoutines
              .map((r) => r.name)
              .join(" ")}`
          );

      const tokenLabel =
        tokens30d >= 1e6
          ? `${(tokens30d / 1e6).toFixed(1)}M tok`
          : tokens30d > 0
            ? `${Math.round(tokens30d / 1e3)}k tok`
            : null;

      agents.push({
        id: bot.agentId,
        name: bot.name || "(Unnamed)",
        platform: "Grok Bot",
        shared: isShared,
        track:
          brainDoc?.track ||
          (isShared && !promotionCandidate && coreLikeRoutine
            ? "direct-central"
            : "flywheel"),
        promotionCandidate,
        brainDocPath: brainDoc?.filePath || null,
        standardSlug: brainDoc?.standard || null,
        createdAt: bot.createdAt || null,
        tenureDays: daysSince(bot.createdAt),
        onboardingStatus: aOv.onboardingStatus || defaultStatus,
        owner: ownerName,
        ownerInitials: initialsOf(ownerName),
        process:
          aOv.process ||
          brainDoc?.process ||
          linkedRoutines[0]?.name ||
          bot.name ||
          "Unassigned",
        systems: inferredSystems,
        runs30d,
        tokens30d,
        outcomeMetric: tokenLabel
          ? `${runs30d} runs · ${tokenLabel}`
          : defaultStatus === "Shadow"
            ? "Built · not yet running"
            : isShared
              ? "Shared team bot · interactive usage"
              : "Interactive / on-demand usage",
        scope:
          aOv.scope || brainDoc?.summary || def?.description || null,
        routines: linkedRoutines,
      });
    }

    const processes = routinesRaw.map((r) => {
      const bot = botById[r.agentId];
      const isShared = Boolean(
        accessByAgentId[r.agentId] || defaultById[r.agentId]
      );
      const pOv = overlay.processes?.[r.automationId] || {};
      const nameLower = (r.name || "").toLowerCase();
      const defaultMode =
        /draft|brief|prep|check|triage/.test(nameLower)
          ? "Agent-Assisted"
          : "Automated";
      const isCoreRoutine = isShared || looksCoreProcess(r.name);
      const boundaryWarning =
        !isShared && looksCoreProcess(r.name)
          ? "Shadow core: company-wide routine running inside an unshared personal bot — candidate to graduate to a shared team bot."
          : undefined;

      return {
        id: r.automationId,
        name: r.name,
        area: pOv.area || inferProcessArea(r.name),
        ownership: pOv.ownership || (isCoreRoutine ? "core" : "edge"),
        mode: pOv.mode || defaultMode,
        owner: bot?.ownerDisplayName || bot?.ownerUserEmail || "Unknown",
        agentName: bot?.name || String(r.agentId || "").slice(0, 8),
        sharedAgent: isShared,
        systems: inferSystemsFromText(`${r.name} ${bot?.name || ""}`),
        runs30d: Number(r.runCount || 0),
        tokens30d: Number(r.totalTokens || 0),
        source: "Grok Routine",
        boundaryWarning,
      };
    });

    const pluginSeatsById = {};
    for (const p of snapshot.pluginPopularity || []) {
      const rawSlug = p.plugin?.name || String(p.pluginId || "");
      const known = PLUGIN_CATALOG[rawSlug];
      const id = known?.id || slugify(rawSlug);
      if (!id) continue;
      pluginSeatsById[id] = {
        seats: Number(p.memberInstallCount || 0),
        title: known?.name || p.plugin?.title || titleCase(rawSlug),
        category: known?.category || "Connected App",
      };
    }

    return {
      teamName: snapshot.team?.name || undefined,
      totalBots: allBots.length,
      members: members.map((m) => ({
        id: String(m.userId),
        name: m.name,
        email: m.email,
        grokRole: m.role === "TEAM_ROLE_OWNER" ? "Workspace Owner" : "Member",
        events30d: Number(m.events30d || 0),
      })),
      agents,
      processes,
      pluginSeatsById,
    };
  },
};
