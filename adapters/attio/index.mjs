import { titleCase } from "../env.mjs";

async function attioFetch(apiKey, endpoint, options = {}) {
  const res = await fetch(`https://api.attio.com/v2${endpoint}`, {
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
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

async function queryRecords(apiKey, objectSlug, maxRecords = 500) {
  const all = [];
  let offset = 0;
  const limit = 100;
  while (all.length < maxRecords) {
    const res = await attioFetch(
      apiKey,
      `/objects/${objectSlug}/records/query`,
      {
        method: "POST",
        body: { limit, offset },
      }
    );
    if (!res.ok) {
      return { ok: false, status: res.status, error: res.json, records: all };
    }
    const batch = res.json?.data || [];
    all.push(...batch);
    if (batch.length < limit) break;
    offset += limit;
  }
  return { ok: true, status: 200, records: all };
}

function inferFieldStatus(slug, pct, isCustom) {
  if (pct === 0) return "Deprecated";
  if (slug.includes("migration") || slug.includes("legacy")) return "Deprecated";
  if (isCustom && pct < 15) return "Unused";
  if (pct < 70) return "Untrusted";
  return "Trusted";
}

function resolveMemberName(member) {
  if (!member) return null;
  const full = [member.first_name, member.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return full || member.email_address || null;
}

function resolveDealOwner(deal, ownerAttr, memberById) {
  const entries = deal.values?.[ownerAttr];
  if (Array.isArray(entries) && entries.length > 0) {
    const first = entries[0];
    if (first?.referenced_actor_id && memberById[first.referenced_actor_id]) {
      return memberById[first.referenced_actor_id];
    }
    if (typeof first?.value === "string" && first.value.trim()) {
      return first.value.trim();
    }
  }
  if (ownerAttr !== "owner") {
    const fallback = deal.values?.owner?.[0];
    if (fallback?.referenced_actor_id && memberById[fallback.referenced_actor_id]) {
      return memberById[fallback.referenced_actor_id];
    }
  }
  return "Unassigned";
}

export const attioAdapter = {
  id: "attio",
  name: "Attio CRM",
  layer: "crm",
  snapshotFile: "attio.json",

  isConfigured(env) {
    return Boolean(env.ATTIO_API_KEY);
  },

  async pull({ env, log }) {
    const apiKey = env.ATTIO_API_KEY;
    if (!apiKey) {
      throw new Error("Missing ATTIO_API_KEY in .env");
    }

    const [selfRes, membersRes, objectsRes, listsRes, webhooksRes] =
      await Promise.all([
        attioFetch(apiKey, "/self"),
        attioFetch(apiKey, "/workspace_members"),
        attioFetch(apiKey, "/objects"),
        attioFetch(apiKey, "/lists"),
        attioFetch(apiKey, "/webhooks"),
      ]);

    const objects = objectsRes.json?.data || [];
    log(
      `Workspace=${selfRes.json?.workspace_slug || "unknown"}, members=${(membersRes.json?.data || []).length}, objects=${objects.length}`
    );

    const attributesByObject = {};
    const statusesByObject = {};
    for (const obj of objects) {
      const slug = obj.api_slug;
      const attrRes = await attioFetch(apiKey, `/objects/${slug}/attributes`);
      const attrs = attrRes.json?.data || [];
      attributesByObject[slug] = attrs;

      for (const a of attrs) {
        if (a.type === "status") {
          const stRes = await attioFetch(
            apiKey,
            `/objects/${slug}/attributes/${a.api_slug}/statuses`
          );
          if (stRes.ok) {
            statusesByObject[`${slug}.${a.api_slug}`] = stRes.json?.data || [];
          }
        }
      }
    }

    const hasDeals = objects.some((o) => o.api_slug === "deals");
    const dealsResult = hasDeals
      ? await queryRecords(apiKey, "deals", 500)
      : { ok: false, records: [] };
    const hasCompanies = objects.some((o) => o.api_slug === "companies");
    const companiesResult = hasCompanies
      ? await queryRecords(apiKey, "companies", 200)
      : { ok: false, records: [] };
    const hasPeople = objects.some((o) => o.api_slug === "people");
    const peopleResult = hasPeople
      ? await queryRecords(apiKey, "people", 200)
      : { ok: false, records: [] };

    log(
      `Deals=${dealsResult.records.length}, Companies(sample)=${companiesResult.records.length}, People(sample)=${peopleResult.records.length}`
    );

    function computeFillRates(records, attrs) {
      const out = {};
      for (const a of attrs) {
        let filled = 0;
        for (const r of records) {
          const v = r.values?.[a.api_slug];
          if (Array.isArray(v) && v.length > 0) filled++;
        }
        out[a.api_slug] = {
          filled,
          total: records.length,
          pct:
            records.length > 0 ? Math.round((filled / records.length) * 100) : 0,
        };
      }
      return out;
    }

    return {
      pulledAt: new Date().toISOString(),
      self: selfRes.json,
      workspaceMembers: membersRes.json?.data || [],
      objects: objects.map((o) => ({
        id: o.id?.object_id,
        api_slug: o.api_slug,
        singular_noun: o.singular_noun,
        plural_noun: o.plural_noun,
        attributeCount: (attributesByObject[o.api_slug] || []).length,
        customAttributeCount: (attributesByObject[o.api_slug] || []).filter(
          (a) => !a.is_system_attribute
        ).length,
        attributes: (attributesByObject[o.api_slug] || []).map((a) => ({
          api_slug: a.api_slug,
          title: a.title,
          type: a.type,
          is_system_attribute: a.is_system_attribute,
          is_archived: a.is_archived,
          is_required: a.is_required,
        })),
      })),
      statusesByObject,
      lists: listsRes.json?.data || [],
      webhooks: webhooksRes.json?.data || [],
      deals: dealsResult.records,
      companiesCountSample: companiesResult.records.length,
      peopleCountSample: peopleResult.records.length,
      fillRatesByObject: {
        deals: computeFillRates(dealsResult.records, attributesByObject.deals || []),
        companies: computeFillRates(
          companiesResult.records,
          attributesByObject.companies || []
        ),
        people: computeFillRates(
          peopleResult.records,
          attributesByObject.people || []
        ),
      },
    };
  },

  normalize(snapshot, brain = {}, overlay = {}) {
    const deals = snapshot.deals || [];
    const attioMembers = snapshot.workspaceMembers || [];
    const memberById = {};
    for (const m of attioMembers) {
      const id = m.id?.workspace_member_id || m.id;
      const name = resolveMemberName(m);
      if (id && name) memberById[id] = name;
    }

    // Read standards directly from brain/standards/crm-hygiene.md
    const hygieneStd = brain.standardsBySlug?.["crm-hygiene"]?.meta || {};
    const requireNextStep = hygieneStd.require_next_step !== false;
    const requireCloseDate = hygieneStd.require_close_date !== false;
    const staleDays = Number(hygieneStd.stale_deal_days || 14);

    const dealOwnerAttr = brain.team?.attio?.dealOwnerAttribute || "owner";
    const excludedStages = (brain.team?.attio?.excludedStages || []).map((s) =>
      String(s).toLowerCase()
    );

    const repOutcomes = {};
    const nowMs = Date.now();

    for (const d of deals) {
      const owner = resolveDealOwner(d, dealOwnerAttr, memberById);
      const st = d.values?.stage?.[0]?.status?.title || "";
      const stLower = st.toLowerCase();
      if (excludedStages.some((ex) => stLower.includes(ex))) continue;

      const val = Number(d.values?.value?.[0]?.currency_value || 0);
      const hasNext = Boolean(d.values?.next_steps?.[0]?.value?.trim());
      const hasClose = Boolean(d.values?.close_date?.[0]?.value);
      const lastUpdated =
        d.values?.stage?.[0]?.active_from || d.created_at || null;
      const isStale =
        lastUpdated &&
        nowMs - Date.parse(lastUpdated) > staleDays * 24 * 60 * 60 * 1000;

      if (!repOutcomes[owner]) {
        repOutcomes[owner] = {
          openDeals: 0,
          openPipelineUsd: 0,
          wonDeals: 0,
          closedWonUsd: 0,
          lostDeals: 0,
          missingNextStep: 0,
          missingCloseDate: 0,
          staleDeals: 0,
        };
      }

      const r = repOutcomes[owner];
      const isWon = stLower.includes("closed won") || stLower === "won";
      const isLost =
        stLower.includes("closed lost") ||
        stLower.includes("archive") ||
        stLower === "lost";

      if (isWon) {
        r.wonDeals++;
        r.closedWonUsd += val;
      } else if (isLost) {
        r.lostDeals++;
      } else {
        r.openDeals++;
        r.openPipelineUsd += val;
        if (requireNextStep && !hasNext) r.missingNextStep++;
        if (requireCloseDate && !hasClose) r.missingCloseDate++;
        if (isStale) r.staleDeals++;
      }
    }

    // Build Attio system entity & attribute fill rates
    const fillRates = snapshot.fillRatesByObject || {};
    const attioObjects = snapshot.objects || [];
    const entities = ["deals", "companies", "people"]
      .map((slug) => {
        const obj = attioObjects.find((o) => o.api_slug === slug);
        if (!obj) return null;
        const objFill = fillRates[slug] || {};
        const recordCount =
          slug === "deals"
            ? deals.length
            : slug === "companies"
              ? snapshot.companiesCountSample || 0
              : snapshot.peopleCountSample || 0;

        const keySlugs = [
          "stage",
          "value",
          "owner",
          "next_steps",
          "close_date",
          "closed_lost_reason",
          "domains",
          "name",
          "email_addresses",
        ];
        const attrs = [...(obj.attributes || [])].sort((a, b) => {
          const aKey = keySlugs.includes(a.api_slug);
          const bKey = keySlugs.includes(b.api_slug);
          if (aKey !== bKey) return Number(bKey) - Number(aKey);
          return Number(!b.is_system_attribute) - Number(!a.is_system_attribute);
        });

        return {
          name: obj.plural_noun || titleCase(slug),
          recordCount,
          sampled: slug !== "deals",
          fields: attrs.map((a) => {
            const fid = `attio-${slug}-${a.api_slug}`;
            const pct = objFill[a.api_slug]?.pct ?? 0;
            const inferred = inferFieldStatus(
              a.api_slug,
              pct,
              !a.is_system_attribute
            );
            return {
              id: fid,
              name: a.api_slug,
              type: a.type,
              isCustom: !a.is_system_attribute,
              status: overlay.fields?.[fid] || inferred,
              populationPct: pct,
            };
          }),
        };
      })
      .filter(Boolean);

    const dealFields =
      entities.find((e) => e.name.toLowerCase() === "deals")?.fields ||
      entities[0]?.fields ||
      [];
    const dealAvgFill = dealFields.length
      ? Math.round(
          dealFields.reduce((s, f) => s + (f.populationPct || 0), 0) /
            dealFields.length
        )
      : null;
    const dealCustomCount = dealFields.filter((f) => f.isCustom).length;
    const dealLowFillCount = dealFields.filter(
      (f) => f.status === "Unused" || f.status === "Deprecated"
    ).length;

    const workspaceLabel =
      snapshot.self?.workspace_slug || snapshot.self?.workspace_name || "CRM";

    return {
      teamName: snapshot.self?.workspace_name || undefined,
      attioWorkspace: snapshot.self?.workspace_slug || undefined,
      dealsCount: deals.length,
      crmSeatsAssigned: attioMembers.length,
      members: attioMembers.map((m) => ({
        id: String(m.id?.workspace_member_id || m.email_address),
        name: resolveMemberName(m) || "Unknown",
        email: m.email_address || "",
        inCrmWorkspace: true,
      })),
      repOutcomes,
      systems: [
        {
          id: "attio",
          name: "Attio",
          category: `CRM · ${workspaceLabel}`,
          owner: null,
          schemaConnected: true,
          verdict:
            dealLowFillCount >= 10
              ? "Excessive"
              : dealLowFillCount >= 4
                ? "Healthy"
                : "Lean",
          totalFields: dealFields.length,
          avgPopulationPct: dealAvgFill,
          seatsConnected: attioMembers.length,
          verdictSummary: `${dealFields.length} deal fields (${dealCustomCount} custom), ${deals.length} deals, ${attioMembers.length} workspace members`,
          pos: null,
          observedSignals: [
            {
              label: `Deals: ${deals.length} records`,
              meta: `${dealFields.length} fields`,
            },
          ],
          entities,
        },
      ],
    };
  },
};
