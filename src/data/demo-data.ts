export type FieldStatus = "Trusted" | "Untrusted" | "Unused" | "Deprecated";
export type SchemaVerdict =
  | "Lean"
  | "Healthy"
  | "Degraded"
  | "Excessive"
  | "Discovered"
  | "Overlap"
  | "Unconnected";
export type PersonOnboarding = "Onboarded" | "Ramping" | "New Hire";
export type AgentOnboarding = "Production" | "Pilot" | "Shadow" | "Onboarding";
export type ProcessMode = "Automated" | "Agent-Assisted" | "Manual";
export type ProcessOwnership = "core" | "edge";
export type AgentTrack = "flywheel" | "direct-central";
export type AiAdoptionTier = "High" | "Medium" | "Low";

export interface BrainStandard {
  slug: string;
  title: string;
  owner: string;
  layer: ProcessOwnership;
  meta: Record<string, string | number | boolean>;
  summary: string | null;
  filePath: string;
}

export interface BrainBotDoc {
  slug: string;
  name: string;
  layer: ProcessOwnership;
  track: AgentTrack;
  shared: boolean;
  stage: AgentOnboarding | null;
  owner: string | null;
  standard: string | null;
  systems: string[];
  process: string | null;
  cadence: string | null;
  summary: string | null;
  filePath: string;
}

export interface BrainSummary {
  standards: BrainStandard[];
  repRecipes: BrainBotDoc[];
  teamBots: BrainBotDoc[];
}

export interface SystemField {
  id: string;
  name: string;
  type: string;
  isCustom?: boolean;
  status: FieldStatus;
  populationPct: number | null;
  usedBy?: string[];
}

export interface SystemEntity {
  name: string;
  recordCount: number;
  sampled?: boolean;
  countLabel?: string;
  fields: SystemField[];
}

export interface GtmSystem {
  id: string;
  name: string;
  category: string;
  owner: string | null;
  schemaConnected?: boolean;
  verdict: SchemaVerdict;
  totalFields: number | null;
  avgPopulationPct: number | null;
  seatsConnected?: number | null;
  totalSeats?: number;
  verdictSummary: string;
  pos: { col: number; row: number } | null;
  previewFieldsOverride?: SystemField[];
  observedSignals?: { label: string; meta: string }[];
  entities: SystemEntity[];
}

export interface SystemIntegration {
  id: string;
  sourceId: string;
  targetId: string;
  label: string;
  owner: string | null;
  direction: "One-way" | "Bi-directional";
  mechanism: string;
  cadence: string;
  nature: string;
  status: "Healthy" | "Degraded" | "Unowned";
  mappings: { sourceField: string; targetField: string; transform?: string }[];
}

export interface GtmPerson {
  id: string;
  name: string;
  email?: string;
  initials: string;
  grokRole?: string;
  role: string | null;
  group?:
    | "AE"
    | "Account Director"
    | "Leadership"
    | "RevOps / GTM Eng"
    | "External"
    | "Unassigned";
  reportsTo?: string | null;
  dealContext?: string | null;
  tenureDays: number | null;
  onboardingStatus: PersonOnboarding | null;
  inAttioWorkspace?: boolean;
  quotaAttainmentPct?: number | null;
  openPipelineUsd: number;
  openDeals?: number;
  closedWonUsd: number;
  wonDeals?: number;
  winRatePct: number | null;
  hygienePct?: number | null;
  hygieneTargetPct?: number;
  missingNextStep?: number;
  missingCloseDate?: number;
  staleDeals?: number;
  aiTier: AiAdoptionTier;
  events30d?: number;
  aiActionsPerWeek: number;
  aiToolsUsed?: string[];
  processes: string[];
  ownedSystems: string[];
  ownedAgents: string[];
}

export interface GtmAgent {
  id: string;
  name: string;
  platform: string;
  shared?: boolean;
  track?: AgentTrack;
  promotionCandidate?: boolean;
  brainDocPath?: string | null;
  standardSlug?: string | null;
  createdAt?: string | null;
  tenureDays: number | null;
  onboardingStatus: AgentOnboarding;
  owner: string;
  ownerInitials: string;
  process: string;
  systems: string[];
  runs30d: number;
  tokens30d?: number;
  successRatePct?: number;
  outcomeMetric: string;
  scope: string | null;
  routines: {
    name: string;
    cadence?: string;
    runs30d: number;
    totalTokens?: number;
  }[];
}

export interface GtmProcess {
  id: string;
  name: string;
  area: "Inbound" | "Sales" | "Deal Desk" | "Post-Sale" | "RevOps";
  ownership: ProcessOwnership;
  mode: ProcessMode;
  owner: string;
  agentName: string | null;
  sharedAgent?: boolean;
  systems: string[];
  cadence?: string;
  runs30d?: number;
  tokens30d?: number;
  slaPct?: number;
  source?: string;
  standardSlug?: string;
  boundaryWarning?: string;
  notes?: string;
  steps?: { label: string; actor: "Human" | "Agent" }[];
}

export interface ModelMeta {
  mode: "live" | "demo";
  teamName: string;
  attioWorkspace: string | null;
  connectedSources: string[];
  grokPulledAt: string | null;
  attioPulledAt: string | null;
  polytomicPulledAt: string | null;
  ownerOptions: string[];
  attioDealsCount?: number;
  attioSeatsAssigned?: number;
  totalGrokBots?: number;
  sharedGrokBots?: number;
  hygieneTargetPct?: number;
}

export const DEMO_BRAIN: BrainSummary = {
  standards: [
    {
      slug: "crm-hygiene",
      title: "CRM Hygiene & Deal Stage Exit Criteria",
      owner: "VP Sales",
      layer: "edge",
      meta: {
        target_hygiene_pct: 90,
        stale_deal_days: 14,
        require_next_step: true,
        require_close_date: true,
      },
      summary:
        "Clean CRM data is an accountability standard owned by every AE (>= 90% hygiene, 14d stale threshold), supported by personal Grok Bot routines.",
      filePath: "brain/standards/crm-hygiene.md",
    },
    {
      slug: "outbound-bar",
      title: "Outbound Volume & Personalization Standard",
      owner: "VP Sales",
      layer: "edge",
      meta: {
        weekly_accounts_per_ae: 15,
        require_account_thesis: true,
      },
      summary:
        "Minimum 15 researched ICP accounts per AE per week using centralised warehouse enrichment and rep-owned messaging.",
      filePath: "brain/standards/outbound-bar.md",
    },
    {
      slug: "pricing-and-proposals",
      title: "Pricing, Discounting & Proposal Guardrails",
      owner: "VP Sales",
      layer: "edge",
      meta: {
        max_ae_discount_pct: 15,
        max_vp_discount_pct: 25,
        proposal_turnaround_hours: 24,
      },
      summary:
        "Proposals belong at the decentralised edge (<24h SLA), backed by <=15% AE discount autonomy and Deal Desk routing above 15%.",
      filePath: "brain/standards/pricing-and-proposals.md",
    },
  ],
  repRecipes: [
    {
      slug: "call-prep",
      name: "Pre-Call Prep & Follow-Up",
      layer: "edge",
      track: "flywheel",
      shared: false,
      stage: null,
      owner: null,
      standard: "crm-hygiene",
      systems: ["Attio", "Granola", "Superhuman"],
      process: "Pre-Call Prep & Follow-Up",
      cadence: "30m before meetings + post-call",
      summary:
        "Personal Grok Bot recipe for 5-line pre-call briefs, Superhuman follow-up drafts (never auto-sent), and CRM hygiene suggestions.",
      filePath: "brain/bots/rep-recipes/call-prep/recipe.md",
    },
    {
      slug: "crm-hygiene-helper",
      name: "Rep CRM Hygiene Helper",
      layer: "edge",
      track: "flywheel",
      shared: false,
      stage: null,
      owner: null,
      standard: "crm-hygiene",
      systems: ["Attio", "Granola", "Slack"],
      process: "CRM Hygiene & Account Upkeep",
      cadence: "Daily (17:00 local)",
      summary:
        "End-of-day rep routine reviewing open Attio deals against crm-hygiene.md and proposing confirmed updates.",
      filePath: "brain/bots/rep-recipes/crm-hygiene-helper/recipe.md",
    },
    {
      slug: "proposal-drafter",
      name: "Proposal & Order Form Drafter",
      layer: "edge",
      track: "flywheel",
      shared: false,
      stage: null,
      owner: null,
      standard: "pricing-and-proposals",
      systems: ["Attio", "Notion", "Stripe"],
      process: "Proposals & Order Forms",
      cadence: "On demand (<24h SLA)",
      summary:
        "Decentralised quote and order-form drafting guided by pricing-and-proposals.md instead of a fragile central CPQ app.",
      filePath: "brain/bots/rep-recipes/proposal-drafter/recipe.md",
    },
  ],
  teamBots: [
    {
      slug: "crm-hygiene-monitor",
      name: "Pipeline Guard",
      layer: "core",
      track: "direct-central",
      shared: true,
      stage: "Production",
      owner: "Morgan Taylor",
      standard: "crm-hygiene",
      systems: ["Attio", "Notion", "Slack"],
      process: "CRM Hygiene Monitoring (Daily Slack Alert)",
      cadence: "Daily (08:30) + Every 4h",
      summary:
        "Direct central track ops monitor inspecting Attio deals daily against crm-hygiene.md and posting anomalies to Slack.",
      filePath: "brain/bots/team-bots/crm-hygiene-monitor/bot.md",
    },
    {
      slug: "win-loss-scout",
      name: "Scout",
      layer: "core",
      track: "flywheel",
      shared: true,
      stage: "Production",
      owner: "Alex Rivera",
      standard: "outbound-bar",
      systems: ["Attio", "Granola", "Slack"],
      process: "Win / Loss & Competitor Digest",
      cadence: "Every 2h (Mon-Thu) + Weekly Fri Digest",
      summary:
        "Graduated from floor discovery into a shared team bot publishing weekly win/loss and competitor digests.",
      filePath: "brain/bots/team-bots/win-loss-scout/bot.md",
    },
    {
      slug: "deal-desk",
      name: "Deal Desk",
      layer: "core",
      track: "flywheel",
      shared: true,
      stage: "Production",
      owner: "Morgan Taylor",
      standard: "pricing-and-proposals",
      systems: ["Notion", "Attio", "Stripe"],
      process: "Pricing & Discount Approvals",
      cadence: "On demand",
      summary:
        "Graduated team bot validating quotes against pricing-and-proposals.md and routing >15% exceptions for approval.",
      filePath: "brain/bots/team-bots/deal-desk/bot.md",
    },
  ],
};

export const INITIAL_SYSTEMS: GtmSystem[] = [
  {
    id: "hubspot",
    name: "HubSpot",
    category: "Marketing Automation",
    owner: "Morgan Taylor",
    verdict: "Excessive",
    totalFields: 64,
    avgPopulationPct: 34,
    verdictSummary:
      "Excessive schema bloat (64 fields, 28 unused or deprecated)",
    pos: { col: 0, row: 0 },
    entities: [
      {
        name: "Leads",
        recordCount: 18420,
        fields: [
          {
            id: "hs-1",
            name: "email",
            type: "string",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Inbound Router"],
          },
          {
            id: "hs-2",
            name: "lifecycle_stage",
            type: "enum",
            status: "Untrusted",
            populationPct: 71,
            usedBy: ["Inbound Router"],
          },
          {
            id: "hs-3",
            name: "mql_score_v2",
            type: "number",
            status: "Untrusted",
            populationPct: 54,
            usedBy: [],
          },
          {
            id: "hs-4",
            name: "utm_campaign_legacy",
            type: "string",
            status: "Deprecated",
            populationPct: 12,
            usedBy: [],
          },
          {
            id: "hs-5",
            name: "enrichment_employee_band",
            type: "enum",
            status: "Unused",
            populationPct: 4,
            usedBy: [],
          },
          {
            id: "hs-6",
            name: "legacy_crm_lead_id",
            type: "string",
            status: "Deprecated",
            populationPct: 0,
            usedBy: [],
          },
        ],
      },
      {
        name: "Campaigns",
        recordCount: 94,
        fields: [
          {
            id: "hs-7",
            name: "campaign_name",
            type: "string",
            status: "Trusted",
            populationPct: 100,
            usedBy: [],
          },
          {
            id: "hs-8",
            name: "attribution_channel",
            type: "enum",
            status: "Untrusted",
            populationPct: 48,
            usedBy: [],
          },
          {
            id: "hs-9",
            name: "budget_bucket_2025",
            type: "currency",
            status: "Unused",
            populationPct: 3,
            usedBy: [],
          },
        ],
      },
    ],
  },
  {
    id: "attio",
    name: "Attio",
    category: "CRM (System of Record)",
    owner: "Morgan Taylor",
    verdict: "Lean",
    totalFields: 14,
    avgPopulationPct: 88,
    verdictSummary:
      "Lean 14-field deal core; 2 legacy migration fields ready to prune",
    pos: { col: 1, row: 0 },
    entities: [
      {
        name: "Deals",
        recordCount: 273,
        fields: [
          {
            id: "at-1",
            name: "stage",
            type: "status",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Pipeline Guard", "Scout", "CS Handoff"],
          },
          {
            id: "at-2",
            name: "value",
            type: "currency",
            status: "Trusted",
            populationPct: 96,
            usedBy: ["Deal Desk", "Scout"],
          },
          {
            id: "at-3",
            name: "owner",
            type: "actor",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Pipeline Guard"],
          },
          {
            id: "at-4",
            name: "next_steps",
            type: "text",
            status: "Trusted",
            populationPct: 82,
            usedBy: ["Pipeline Guard"],
          },
          {
            id: "at-5",
            name: "close_date",
            type: "date",
            status: "Untrusted",
            populationPct: 56,
            usedBy: ["Pipeline Guard"],
          },
          {
            id: "at-6",
            name: "closed_lost_reason",
            type: "select",
            status: "Untrusted",
            populationPct: 24,
            usedBy: ["Scout"],
          },
          {
            id: "at-7",
            name: "priority",
            type: "select",
            status: "Unused",
            populationPct: 11,
            usedBy: [],
          },
          {
            id: "at-8",
            name: "source_deal_id",
            type: "text",
            status: "Deprecated",
            populationPct: 0,
            usedBy: [],
          },
        ],
      },
      {
        name: "Companies",
        recordCount: 1420,
        fields: [
          {
            id: "at-9",
            name: "domain",
            type: "string",
            status: "Trusted",
            populationPct: 99,
            usedBy: ["Inbound Router", "Expansion Watch"],
          },
          {
            id: "at-10",
            name: "arr_usd",
            type: "currency",
            status: "Trusted",
            populationPct: 94,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "at-11",
            name: "icp_segment",
            type: "select",
            status: "Trusted",
            populationPct: 87,
            usedBy: ["Inbound Router"],
          },
          {
            id: "at-12",
            name: "usage_tier",
            type: "select",
            status: "Untrusted",
            populationPct: 62,
            usedBy: ["Expansion Watch"],
          },
        ],
      },
    ],
  },
  {
    id: "notion",
    name: "Notion",
    category: "Company Wiki & Playbooks",
    owner: "Alex Rivera",
    verdict: "Healthy",
    totalFields: 9,
    avgPopulationPct: 93,
    verdictSummary: "Clean playbook library; 1 security FAQ doc stale (54d)",
    pos: { col: 2, row: 0 },
    entities: [
      {
        name: "Playbooks",
        recordCount: 24,
        fields: [
          {
            id: "no-1",
            name: "playbook_slug",
            type: "string",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Deal Desk", "Inbound Router"],
          },
          {
            id: "no-2",
            name: "pricing_guardrails",
            type: "markdown",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Deal Desk"],
          },
          {
            id: "no-3",
            name: "stage_exit_criteria",
            type: "markdown",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Pipeline Guard"],
          },
          {
            id: "no-4",
            name: "owner",
            type: "person",
            status: "Trusted",
            populationPct: 92,
            usedBy: [],
          },
          {
            id: "no-5",
            name: "security_faq_v1",
            type: "markdown",
            status: "Untrusted",
            populationPct: 75,
            usedBy: [],
          },
        ],
      },
    ],
  },
  {
    id: "granola",
    name: "Granola",
    category: "Call Intelligence",
    owner: "Alex Rivera",
    verdict: "Lean",
    totalFields: 7,
    avgPopulationPct: 96,
    verdictSummary: "Lean call capture; overlaps with legacy call recorder",
    pos: { col: 0, row: 1 },
    entities: [
      {
        name: "Calls",
        recordCount: 618,
        fields: [
          {
            id: "gr-1",
            name: "meeting_summary",
            type: "text",
            status: "Trusted",
            populationPct: 99,
            usedBy: ["Scout", "CS Handoff"],
          },
          {
            id: "gr-2",
            name: "attendee_domains",
            type: "string[]",
            status: "Trusted",
            populationPct: 96,
            usedBy: ["Scout"],
          },
          {
            id: "gr-3",
            name: "competitor_tags",
            type: "string[]",
            status: "Trusted",
            populationPct: 91,
            usedBy: ["Scout"],
          },
          {
            id: "gr-4",
            name: "action_items",
            type: "text[]",
            status: "Trusted",
            populationPct: 98,
            usedBy: ["CS Handoff"],
          },
        ],
      },
    ],
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Billing & Revenue",
    owner: "Elena Vance",
    verdict: "Lean",
    totalFields: 11,
    avgPopulationPct: 99,
    verdictSummary: "Authoritative revenue ledger; zero schema bloat",
    pos: { col: 1, row: 1 },
    entities: [
      {
        name: "Subscriptions",
        recordCount: 164,
        fields: [
          {
            id: "st-1",
            name: "customer_id",
            type: "string",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["CS Handoff"],
          },
          {
            id: "st-2",
            name: "mrr_cents",
            type: "integer",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "st-3",
            name: "plan_tier",
            type: "enum",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Deal Desk"],
          },
          {
            id: "st-4",
            name: "renewal_date",
            type: "date",
            status: "Trusted",
            populationPct: 98,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "st-5",
            name: "legacy_coupon_code",
            type: "string",
            status: "Deprecated",
            populationPct: 4,
            usedBy: [],
          },
        ],
      },
    ],
  },
  {
    id: "amplitude",
    name: "Amplitude",
    category: "Product Analytics",
    owner: "Casey Brooks",
    verdict: "Healthy",
    totalFields: 16,
    avgPopulationPct: 84,
    verdictSummary: "Reliable seat metrics; 3 legacy trial events unused",
    pos: { col: 2, row: 1 },
    entities: [
      {
        name: "Workspaces",
        recordCount: 412,
        fields: [
          {
            id: "am-1",
            name: "org_domain",
            type: "string",
            status: "Trusted",
            populationPct: 98,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "am-2",
            name: "active_seats_7d",
            type: "integer",
            status: "Trusted",
            populationPct: 100,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "am-3",
            name: "seat_utilization_pct",
            type: "number",
            status: "Trusted",
            populationPct: 96,
            usedBy: ["Expansion Watch"],
          },
          {
            id: "am-4",
            name: "activation_v1_flag",
            type: "boolean",
            status: "Unused",
            populationPct: 18,
            usedBy: [],
          },
        ],
      },
    ],
  },
];

export const INITIAL_INTEGRATIONS: SystemIntegration[] = [
  {
    id: "int-hs-attio",
    sourceId: "hubspot",
    targetId: "attio",
    label: "Leads -> Companies & Deals",
    owner: null,
    direction: "Bi-directional",
    mechanism: "Polytomic",
    cadence: "Every 15m",
    nature:
      "Centralised Core Reverse ETL syncing qualified leads into Attio records and writing deal stage back to HubSpot.",
    status: "Unowned",
    mappings: [
      { sourceField: "leads.email", targetField: "people.email" },
      {
        sourceField: "leads.lifecycle_stage",
        targetField: "deals.stage",
        transform: "Enum map (drifting)",
      },
      {
        sourceField: "leads.utm_campaign_legacy",
        targetField: "deals.source_deal_id",
        transform: "Broken (0% fill)",
      },
    ],
  },
  {
    id: "int-attio-notion",
    sourceId: "notion",
    targetId: "attio",
    label: "Playbooks -> Stage Rules",
    owner: "Alex Rivera",
    direction: "One-way",
    mechanism: "MCP",
    cadence: "On demand",
    nature:
      "Team agents read authoritative pricing tiers and stage exit rules before proposing Attio updates.",
    status: "Healthy",
    mappings: [
      {
        sourceField: "playbooks.pricing_guardrails",
        targetField: "deals.value",
        transform: "Discount validation",
      },
      {
        sourceField: "playbooks.stage_exit_criteria",
        targetField: "deals.stage",
        transform: "Stage gate check",
      },
    ],
  },
  {
    id: "int-granola-attio",
    sourceId: "granola",
    targetId: "attio",
    label: "Call Summaries -> Deals",
    owner: "Morgan Taylor",
    direction: "One-way",
    mechanism: "Webhook",
    cadence: "Real-time",
    nature:
      "Matches meeting attendee domains to Attio companies and attaches call summaries and competitor tags.",
    status: "Healthy",
    mappings: [
      {
        sourceField: "calls.attendee_domains",
        targetField: "companies.domain",
        transform: "Domain join",
      },
      {
        sourceField: "calls.meeting_summary",
        targetField: "deals.next_steps",
        transform: "Agent draft",
      },
    ],
  },
  {
    id: "int-stripe-attio",
    sourceId: "stripe",
    targetId: "attio",
    label: "Subscriptions -> Company ARR",
    owner: "Elena Vance",
    direction: "Bi-directional",
    mechanism: "Webhook",
    cadence: "Real-time",
    nature:
      "Reconciles Stripe MRR and renewal dates onto Attio companies; confirms Closed Won.",
    status: "Healthy",
    mappings: [
      {
        sourceField: "subscriptions.mrr_cents",
        targetField: "companies.arr_usd",
        transform: "* 12 / 100",
      },
      {
        sourceField: "subscriptions.plan_tier",
        targetField: "deals.stage",
        transform: "Confirms Closed Won",
      },
    ],
  },
  {
    id: "int-amp-attio",
    sourceId: "amplitude",
    targetId: "attio",
    label: "Product Usage -> Companies",
    owner: null,
    direction: "One-way",
    mechanism: "Polytomic",
    cadence: "Hourly",
    nature:
      "Pushes workspace active seats and utilization tiers into Attio for AE expansion visibility.",
    status: "Unowned",
    mappings: [
      { sourceField: "workspaces.org_domain", targetField: "companies.domain" },
      {
        sourceField: "workspaces.seat_utilization_pct",
        targetField: "companies.usage_tier",
        transform: "Bucket (>80% = High)",
      },
    ],
  },
  {
    id: "int-amp-stripe",
    sourceId: "amplitude",
    targetId: "stripe",
    label: "Active Seats -> Billing Plan",
    owner: "Casey Brooks",
    direction: "One-way",
    mechanism: "Polytomic",
    cadence: "Daily",
    nature:
      "Compares active workspace seats against contracted Stripe seat caps to flag expansion opportunities.",
    status: "Healthy",
    mappings: [
      {
        sourceField: "workspaces.active_seats_7d",
        targetField: "subscriptions.plan_tier",
        transform: "Overage check",
      },
    ],
  },
];

export const PEOPLE: GtmPerson[] = [
  {
    id: "p-alex",
    name: "Alex Rivera",
    email: "alex@acme.example",
    initials: "AR",
    role: "VP Sales",
    group: "Leadership",
    reportsTo: null,
    tenureDays: 520,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: 108,
    openPipelineUsd: 250000,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: 96,
    hygieneTargetPct: 90,
    aiTier: "High",
    events30d: 940,
    aiActionsPerWeek: 219,
    aiToolsUsed: ["Grok Bot", "Granola", "Notion"],
    processes: [
      "Win / Loss & Competitor Digest",
      "Weekly Forecast Review",
      "Pricing & Discount Approvals",
    ],
    ownedSystems: ["Notion", "Granola"],
    ownedAgents: ["Scout"],
  },
  {
    id: "p-jordan",
    name: "Jordan Lee",
    email: "jordan@acme.example",
    initials: "JL",
    role: "Enterprise AE",
    group: "AE",
    reportsTo: "Alex Rivera",
    tenureDays: 412,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: 124,
    openPipelineUsd: 1240000,
    closedWonUsd: 685000,
    winRatePct: 46,
    hygienePct: 94,
    hygieneTargetPct: 90,
    aiTier: "High",
    events30d: 1120,
    aiActionsPerWeek: 260,
    aiToolsUsed: ["Grok Bot", "Granola", "Superhuman AI"],
    processes: [
      "Pre-Call Prep & Follow-Up Drafts",
      "Proposals & Order Forms",
      "Customer Escalations Triage",
    ],
    ownedSystems: [],
    ownedAgents: [],
  },
  {
    id: "p-sam",
    name: "Sam Chen",
    email: "sam@acme.example",
    initials: "SC",
    role: "Senior AE",
    group: "AE",
    reportsTo: "Alex Rivera",
    tenureDays: 268,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: 106,
    openPipelineUsd: 980000,
    closedWonUsd: 510000,
    winRatePct: 39,
    hygienePct: 91,
    hygieneTargetPct: 90,
    aiTier: "High",
    events30d: 990,
    aiActionsPerWeek: 230,
    aiToolsUsed: ["Grok Bot", "Granola"],
    processes: ["Closed-Won CS Handoff", "Rep CRM Hygiene & Deal Upkeep"],
    ownedSystems: [],
    ownedAgents: [],
  },
  {
    id: "p-priya",
    name: "Priya Nair",
    email: "priya@acme.example",
    initials: "PN",
    role: "Enterprise AE",
    group: "AE",
    reportsTo: "Alex Rivera",
    tenureDays: 154,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: 98,
    openPipelineUsd: 1120000,
    closedWonUsd: 445000,
    winRatePct: 41,
    hygienePct: 82,
    hygieneTargetPct: 90,
    aiTier: "Medium",
    events30d: 460,
    aiActionsPerWeek: 107,
    aiToolsUsed: ["Grok Bot", "Granola"],
    processes: ["EMEA Enterprise Outbound"],
    ownedSystems: [],
    ownedAgents: [],
  },
  {
    id: "p-devon",
    name: "Devon Park",
    email: "devon@acme.example",
    initials: "DP",
    role: "Account Executive",
    group: "AE",
    reportsTo: "Alex Rivera",
    tenureDays: 52,
    onboardingStatus: "Ramping",
    quotaAttainmentPct: 68,
    openPipelineUsd: 690000,
    closedWonUsd: 210000,
    winRatePct: 28,
    hygienePct: 71,
    hygieneTargetPct: 90,
    aiTier: "Low",
    events30d: 145,
    aiActionsPerWeek: 34,
    aiToolsUsed: ["Grok Bot"],
    processes: ["Mid-Market Outbound"],
    ownedSystems: [],
    ownedAgents: [],
  },
  {
    id: "p-chloe",
    name: "Chloe Bennett",
    email: "chloe@acme.example",
    initials: "CB",
    role: "Account Executive",
    group: "AE",
    reportsTo: "Alex Rivera",
    tenureDays: 19,
    onboardingStatus: "New Hire",
    quotaAttainmentPct: null,
    openPipelineUsd: 185000,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: 100,
    hygieneTargetPct: 90,
    aiTier: "Medium",
    events30d: 310,
    aiActionsPerWeek: 72,
    aiToolsUsed: ["Grok Bot", "Notion AI"],
    processes: ["Pre-Call Prep & Follow-Up Drafts"],
    ownedSystems: [],
    ownedAgents: [],
  },
  {
    id: "p-casey",
    name: "Casey Brooks",
    email: "casey@acme.example",
    initials: "CB",
    role: "Account Director",
    group: "Account Director",
    reportsTo: "Alex Rivera",
    tenureDays: 335,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: 114,
    openPipelineUsd: 540000,
    closedWonUsd: 290000,
    winRatePct: 53,
    hygienePct: 95,
    hygieneTargetPct: 90,
    aiTier: "High",
    events30d: 880,
    aiActionsPerWeek: 205,
    aiToolsUsed: ["Grok Bot", "Amplitude"],
    processes: ["Usage Expansion Watch", "Executive QBR Preparation"],
    ownedSystems: ["Amplitude"],
    ownedAgents: [],
  },
  {
    id: "p-morgan",
    name: "Morgan Taylor",
    email: "morgan@acme.example",
    initials: "MT",
    role: "GTM Engineer / RevOps Lead",
    group: "RevOps / GTM Eng",
    reportsTo: "Alex Rivera",
    tenureDays: 290,
    onboardingStatus: "Onboarded",
    quotaAttainmentPct: null,
    openPipelineUsd: 0,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: null,
    hygieneTargetPct: 90,
    aiTier: "High",
    events30d: 1380,
    aiActionsPerWeek: 321,
    aiToolsUsed: ["Grok Bot", "Attio", "Polytomic"],
    processes: [
      "Daily CRM Hygiene Anomaly Monitor",
      "Enterprise Inbound Lead Routing & Scoring",
      "Pricing & Discount Guardrail Approvals",
      "Quarterly Territory Rebalancing",
    ],
    ownedSystems: ["Attio", "HubSpot"],
    ownedAgents: ["Pipeline Guard", "Deal Desk"],
  },
];

export const INITIAL_AGENTS: GtmAgent[] = [
  {
    id: "ag-pipeline",
    name: "Pipeline Guard",
    platform: "Grok Bot",
    shared: true,
    track: "direct-central",
    promotionCandidate: false,
    brainDocPath: "brain/bots/team-bots/crm-hygiene-monitor/bot.md",
    standardSlug: "crm-hygiene",
    tenureDays: 118,
    onboardingStatus: "Production",
    owner: "Morgan Taylor",
    ownerInitials: "MT",
    process: "Daily CRM Hygiene Anomaly Monitor",
    systems: ["Attio", "Notion", "Slack"],
    runs30d: 310,
    successRatePct: 98,
    outcomeMetric: "Hygiene 64% -> 90% in 60d",
    scope:
      "Direct central track ops monitor: wakes up daily at 08:30, inspects Attio deals against brain/standards/crm-hygiene.md, and posts anomalies to Slack.",
    routines: [
      { name: "Morning CRM hygiene check", cadence: "Daily (08:30)", runs30d: 30 },
      { name: "Stage 1 stale alert", cadence: "Every 4h", runs30d: 280 },
    ],
  },
  {
    id: "ag-scout",
    name: "Scout",
    platform: "Grok Bot",
    shared: true,
    track: "flywheel",
    promotionCandidate: false,
    brainDocPath: "brain/bots/team-bots/win-loss-scout/bot.md",
    standardSlug: "outbound-bar",
    tenureDays: 94,
    onboardingStatus: "Production",
    owner: "Alex Rivera",
    ownerInitials: "AR",
    process: "Win / Loss & Competitor Digest",
    systems: ["Attio", "Granola", "Slack"],
    runs30d: 184,
    successRatePct: 98,
    outcomeMetric: "Graduated from rep routine · 31 themes",
    scope:
      "Graduated via the individual-to-shared flywheel. Tracks win/loss patterns and competitor moves from Granola calls verified against Attio closed deals.",
    routines: [
      {
        name: "Customer insight scan",
        cadence: "Every 2h (Mon-Thu)",
        runs30d: 168,
      },
      { name: "Friday win/loss digest", cadence: "Weekly", runs30d: 4 },
      {
        name: "Closed-won verification",
        cadence: "On Attio webhook",
        runs30d: 12,
      },
    ],
  },
  {
    id: "ag-deal-desk",
    name: "Deal Desk",
    platform: "Grok Bot",
    shared: true,
    track: "flywheel",
    promotionCandidate: false,
    brainDocPath: "brain/bots/team-bots/deal-desk/bot.md",
    standardSlug: "pricing-and-proposals",
    tenureDays: 76,
    onboardingStatus: "Production",
    owner: "Morgan Taylor",
    ownerInitials: "MT",
    process: "Pricing & Discount Guardrail Approvals",
    systems: ["Notion", "Attio", "Stripe"],
    runs30d: 96,
    successRatePct: 99,
    outcomeMetric: "14m median approval · 0 policy leaks",
    scope:
      "Checks proposed quotes against brain/standards/pricing-and-proposals.md and routes >15% discounts for VP Sales sign-off.",
    routines: [
      { name: "Discount guardrail check", cadence: "On request", runs30d: 78 },
      {
        name: "Order form term verify",
        cadence: "On Commit stage",
        runs30d: 18,
      },
    ],
  },
  {
    id: "ag-handoff",
    name: "CS Handoff",
    platform: "Grok Bot",
    shared: false,
    track: "flywheel",
    promotionCandidate: true,
    brainDocPath: null,
    standardSlug: "crm-hygiene",
    tenureDays: 61,
    onboardingStatus: "Pilot",
    owner: "Sam Chen",
    ownerInitials: "SC",
    process: "Closed-Won CS Handoff",
    systems: ["Attio", "Granola", "Stripe"],
    runs30d: 42,
    successRatePct: 95,
    outcomeMetric: "Promotion candidate · 100% SLA (<4h)",
    scope:
      "Built by Sam as a personal routine; now handles company-wide Closed-Won kickoff briefs. Ready to graduate into brain/bots/team-bots/ as a shared team bot.",
    routines: [
      { name: "Kickoff brief builder", cadence: "On Closed Won", runs30d: 26 },
      { name: "30-day pilot check", cadence: "Weekly", runs30d: 16 },
    ],
  },
  {
    id: "ag-call-prep",
    name: "Call Prep Companion",
    platform: "Grok Bot",
    shared: false,
    track: "flywheel",
    promotionCandidate: false,
    brainDocPath: "brain/bots/rep-recipes/call-prep/recipe.md",
    standardSlug: "crm-hygiene",
    tenureDays: 38,
    onboardingStatus: "Production",
    owner: "Jordan Lee",
    ownerInitials: "JL",
    process: "Pre-Call Prep & Follow-Up Drafts",
    systems: ["Attio", "Granola", "Superhuman"],
    runs30d: 164,
    successRatePct: 96,
    outcomeMetric: "Edge rep recipe · 164 briefs/30d",
    scope:
      "Personal edge bot installed from brain/bots/rep-recipes/call-prep/. Drafts 5-line pre-call briefs and Superhuman follow-ups for Jordan's review.",
    routines: [
      {
        name: "Pre-call brief & follow-up draft",
        cadence: "30m before meetings",
        runs30d: 164,
      },
    ],
  },
  {
    id: "ag-expansion",
    name: "Expansion Watch",
    platform: "Grok Bot",
    shared: false,
    track: "flywheel",
    promotionCandidate: true,
    brainDocPath: null,
    standardSlug: "crm-hygiene",
    tenureDays: 16,
    onboardingStatus: "Shadow",
    owner: "Casey Brooks",
    ownerInitials: "CB",
    process: "Usage Expansion Watch",
    systems: ["Amplitude", "Stripe", "Attio"],
    runs30d: 64,
    successRatePct: 94,
    outcomeMetric: "7 upsell signals · floor discovery",
    scope:
      "Floor discovery routine monitoring Amplitude seat utilization against Stripe plans; strong candidate for promotion once validated.",
    routines: [
      {
        name: "Weekly seat saturation scan",
        cadence: "Weekly (Tue)",
        runs30d: 64,
      },
    ],
  },
  {
    id: "ag-proposal",
    name: "Proposal Drafter",
    platform: "Grok Bot",
    shared: false,
    track: "flywheel",
    promotionCandidate: false,
    brainDocPath: "brain/bots/rep-recipes/proposal-drafter/recipe.md",
    standardSlug: "pricing-and-proposals",
    tenureDays: 9,
    onboardingStatus: "Onboarding",
    owner: "Jordan Lee",
    ownerInitials: "JL",
    process: "Proposals & Order Forms (Edge)",
    systems: ["Attio", "Notion", "Stripe"],
    runs30d: 14,
    successRatePct: 92,
    outcomeMetric: "Replacing legacy central CPQ app",
    scope:
      "Rep-owned proposal routine built from brain/bots/rep-recipes/proposal-drafter/ to replace the fragile legacy central CPQ app.",
    routines: [{ name: "Order summary draft", cadence: "On demand", runs30d: 14 }],
  },
];

export const INITIAL_PROCESSES: GtmProcess[] = [
  {
    id: "proc-inbound-routing",
    name: "Enterprise Inbound Lead Routing & Scoring",
    area: "Inbound",
    ownership: "core",
    mode: "Automated",
    owner: "Morgan Taylor",
    agentName: "Polytomic + Attio",
    sharedAgent: true,
    systems: ["HubSpot", "Attio", "Amplitude"],
    cadence: "Real-time",
    runs30d: 420,
    slaPct: 98,
    standardSlug: "outbound-bar",
    notes:
      "Centralised core: owned by GTM Eng so reps never run duplicate enrichment or conflicting routing flows.",
    steps: [
      { label: "Enrich domain & compute ICP fit score in warehouse", actor: "Agent" },
      { label: "Route qualified lead to territory AE in Attio", actor: "Agent" },
      { label: "Own discovery & tailored follow-up", actor: "Human" },
    ],
  },
  {
    id: "proc-crm-hygiene-monitor",
    name: "Daily CRM Hygiene Anomaly Monitor",
    area: "RevOps",
    ownership: "core",
    mode: "Automated",
    owner: "Morgan Taylor",
    agentName: "Pipeline Guard",
    sharedAgent: true,
    systems: ["Attio", "Notion", "Slack"],
    cadence: "Daily (08:30)",
    runs30d: 310,
    slaPct: 99,
    standardSlug: "crm-hygiene",
    notes:
      "Direct central track: deterministic ops monitor started as a shared team bot on day one.",
    steps: [
      { label: "Check open deals against brain/standards/crm-hygiene.md", actor: "Agent" },
      { label: "Post per-rep hygiene anomalies to #gtm-pipeline", actor: "Agent" },
      { label: "Hold accountability in weekly pipeline review", actor: "Human" },
    ],
  },
  {
    id: "proc-win-loss-digest",
    name: "Win / Loss & Competitor Digest",
    area: "Sales",
    ownership: "core",
    mode: "Automated",
    owner: "Alex Rivera",
    agentName: "Scout",
    sharedAgent: true,
    systems: ["Granola", "Attio"],
    cadence: "Weekly (Fri)",
    runs30d: 184,
    slaPct: 99,
    standardSlug: "outbound-bar",
    notes:
      "Graduated from an individual rep routine into a shared team bot via the flywheel.",
    steps: [
      { label: "Extract competitor & pricing themes from Granola calls", actor: "Agent" },
      { label: "Verify win/loss outcomes against Attio", actor: "Agent" },
      { label: "Publish leadership & floor digest", actor: "Agent" },
    ],
  },
  {
    id: "proc-call-prep",
    name: "Pre-Call Prep & Follow-Up Drafts",
    area: "Sales",
    ownership: "edge",
    mode: "Agent-Assisted",
    owner: "Jordan Lee",
    agentName: "Call Prep Companion",
    sharedAgent: false,
    systems: ["Attio", "Granola", "Superhuman"],
    cadence: "Per customer call",
    runs30d: 164,
    slaPct: 96,
    standardSlug: "crm-hygiene",
    notes:
      "Decentralised edge: owned by reps with personal Grok Bots built from brain/bots/rep-recipes/call-prep/.",
    steps: [
      { label: "Assemble 5-line account brief from Attio + Granola", actor: "Agent" },
      { label: "Run discovery call & lead relationship", actor: "Human" },
      { label: "Draft Superhuman follow-up for rep review", actor: "Agent" },
    ],
  },
  {
    id: "proc-proposal-edge",
    name: "Proposals & Order Forms (Rep Recipe)",
    area: "Deal Desk",
    ownership: "edge",
    mode: "Agent-Assisted",
    owner: "Jordan Lee",
    agentName: "Proposal Drafter",
    sharedAgent: false,
    systems: ["Attio", "Notion", "Stripe"],
    cadence: "On demand (<24h SLA)",
    runs30d: 14,
    slaPct: 95,
    standardSlug: "pricing-and-proposals",
    notes:
      "Decentralised edge: replaces the legacy central CPQ app with rep-owned Grok Bot drafting + central pricing guardrails.",
    steps: [
      { label: "Read brain/standards/pricing-and-proposals.md", actor: "Agent" },
      { label: "Draft order terms within <=15% AE authority", actor: "Agent" },
      { label: "Review & send directly to buyer", actor: "Human" },
    ],
  },
  {
    id: "proc-cs-handoff",
    name: "Closed-Won CS Handoff",
    area: "Post-Sale",
    ownership: "core",
    mode: "Automated",
    owner: "Sam Chen",
    agentName: "CS Handoff",
    sharedAgent: false,
    systems: ["Attio", "Granola", "Stripe"],
    cadence: "On Closed Won",
    runs30d: 42,
    slaPct: 95,
    standardSlug: "crm-hygiene",
    boundaryWarning:
      "Shadow core: company-wide handoff running inside Sam's unshared personal bot — promote to a shared team bot.",
    steps: [
      { label: "Verify Stripe subscription / order form", actor: "Agent" },
      { label: "Compile call history & risks into kickoff brief", actor: "Agent" },
      { label: "Run customer kickoff call", actor: "Human" },
    ],
  },
  {
    id: "proc-cpq-legacy",
    name: "Legacy Central CPQ Order-Form App",
    area: "Deal Desk",
    ownership: "core",
    mode: "Manual",
    owner: "Unowned (Legacy App)",
    agentName: null,
    sharedAgent: false,
    systems: ["Attio", "Stripe"],
    cadence: "Per deal · breaks on template edits",
    standardSlug: "pricing-and-proposals",
    boundaryWarning:
      "Over-centralised edge: ownerless bespoke central app that breaks on edits — sunset in favor of rep Grok Bot recipe.",
    steps: [
      { label: "File RevOps ticket when template breaks", actor: "Human" },
      { label: "Manually export PDF and upload to Drive", actor: "Human" },
    ],
  },
  {
    id: "proc-deal-desk",
    name: "Pricing & Discount Guardrail Approvals",
    area: "Deal Desk",
    ownership: "core",
    mode: "Agent-Assisted",
    owner: "Morgan Taylor",
    agentName: "Deal Desk",
    sharedAgent: true,
    systems: ["Notion", "Attio", "Stripe"],
    cadence: "On demand (>15% discount)",
    runs30d: 96,
    slaPct: 99,
    standardSlug: "pricing-and-proposals",
    steps: [
      { label: "Check requested discount vs pricing-and-proposals.md", actor: "Agent" },
      { label: "Approve or deny >15% exception", actor: "Human" },
      { label: "Log approved terms in Attio", actor: "Agent" },
    ],
  },
  {
    id: "proc-expansion-watch",
    name: "Usage Expansion Watch",
    area: "Post-Sale",
    ownership: "edge",
    mode: "Agent-Assisted",
    owner: "Casey Brooks",
    agentName: "Expansion Watch",
    sharedAgent: false,
    systems: ["Amplitude", "Stripe", "Attio"],
    cadence: "Weekly (Tue)",
    runs30d: 64,
    slaPct: 94,
    standardSlug: "crm-hygiene",
    notes:
      "Floor discovery: Casey's personal routine surfacing >80% seat saturation; candidate to promote to shared team bot.",
    steps: [
      { label: "Detect accounts >80% seat saturation", actor: "Agent" },
      { label: "Draft expansion proposal context", actor: "Agent" },
      { label: "Lead expansion conversation", actor: "Human" },
    ],
  },
  {
    id: "proc-qbr-prep",
    name: "Executive QBR Preparation",
    area: "Post-Sale",
    ownership: "edge",
    mode: "Manual",
    owner: "Casey Brooks",
    agentName: null,
    systems: ["Attio", "Amplitude", "Notion"],
    cadence: "Quarterly",
    slaPct: 86,
    steps: [
      { label: "Pull usage & ROI metrics manually", actor: "Human" },
      { label: "Build QBR deck & present", actor: "Human" },
    ],
  },
  {
    id: "proc-territory-rebalance",
    name: "Quarterly Territory Rebalancing",
    area: "RevOps",
    ownership: "core",
    mode: "Manual",
    owner: "Morgan Taylor",
    agentName: null,
    systems: ["Attio", "HubSpot"],
    cadence: "Quarterly",
    slaPct: 100,
    steps: [
      { label: "Audit account distribution & capacity", actor: "Human" },
      { label: "Reassign Attio territories", actor: "Human" },
    ],
  },
];

export const ALL_OWNER_OPTIONS = [
  "Alex Rivera",
  "Morgan Taylor",
  "Jordan Lee",
  "Sam Chen",
  "Priya Nair",
  "Casey Brooks",
  "Elena Vance",
];

export function formatUsd(n: number): string {
  if (!n) return "$0";
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}
