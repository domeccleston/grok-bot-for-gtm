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
export type AiAdoptionTier = "High" | "Medium" | "Low";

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
  missingNextStep?: number;
  missingCloseDate?: number;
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
}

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
          { id: "hs-1", name: "email", type: "string", status: "Trusted", populationPct: 100 },
          { id: "hs-2", name: "lifecycle_stage", type: "enum", status: "Untrusted", populationPct: 71 },
          { id: "hs-3", name: "mql_score_v2", type: "number", status: "Untrusted", populationPct: 54 },
          { id: "hs-4", name: "utm_campaign_legacy", type: "string", status: "Deprecated", populationPct: 12 },
          { id: "hs-5", name: "enrichment_employee_band", type: "enum", status: "Unused", populationPct: 4 },
          { id: "hs-6", name: "legacy_crm_lead_id", type: "string", status: "Deprecated", populationPct: 0 },
        ],
      },
      {
        name: "Campaigns",
        recordCount: 94,
        fields: [
          { id: "hs-7", name: "campaign_name", type: "string", status: "Trusted", populationPct: 100 },
          { id: "hs-8", name: "attribution_channel", type: "enum", status: "Untrusted", populationPct: 48 },
          { id: "hs-9", name: "budget_bucket_2025", type: "currency", status: "Unused", populationPct: 3 },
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
          { id: "at-1", name: "stage", type: "status", status: "Trusted", populationPct: 100 },
          { id: "at-2", name: "value", type: "currency", status: "Trusted", populationPct: 96 },
          { id: "at-3", name: "owner", type: "actor", status: "Trusted", populationPct: 100 },
          { id: "at-4", name: "next_steps", type: "text", status: "Trusted", populationPct: 82 },
          { id: "at-5", name: "close_date", type: "date", status: "Untrusted", populationPct: 56 },
          { id: "at-6", name: "closed_lost_reason", type: "select", status: "Untrusted", populationPct: 24 },
          { id: "at-7", name: "priority", type: "select", status: "Unused", populationPct: 11 },
          { id: "at-8", name: "source_deal_id", type: "text", status: "Deprecated", populationPct: 0 },
        ],
      },
      {
        name: "Companies",
        recordCount: 1420,
        fields: [
          { id: "at-9", name: "domain", type: "string", status: "Trusted", populationPct: 99 },
          { id: "at-10", name: "arr_usd", type: "currency", status: "Trusted", populationPct: 94 },
          { id: "at-11", name: "icp_segment", type: "select", status: "Trusted", populationPct: 87 },
          { id: "at-12", name: "usage_tier", type: "select", status: "Untrusted", populationPct: 62 },
        ],
      },
    ],
  },
  {
    id: "notion",
    name: "Notion",
    category: "Company Wiki",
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
          { id: "no-1", name: "playbook_slug", type: "string", status: "Trusted", populationPct: 100 },
          { id: "no-2", name: "pricing_guardrails", type: "markdown", status: "Trusted", populationPct: 100 },
          { id: "no-3", name: "stage_exit_criteria", type: "markdown", status: "Trusted", populationPct: 100 },
          { id: "no-4", name: "owner", type: "person", status: "Trusted", populationPct: 92 },
          { id: "no-5", name: "security_faq_v1", type: "markdown", status: "Untrusted", populationPct: 75 },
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
    verdictSummary: "Lean call capture across active deals",
    pos: { col: 0, row: 1 },
    entities: [
      {
        name: "Calls",
        recordCount: 618,
        fields: [
          { id: "gr-1", name: "meeting_summary", type: "text", status: "Trusted", populationPct: 99 },
          { id: "gr-2", name: "attendee_domains", type: "string[]", status: "Trusted", populationPct: 96 },
          { id: "gr-3", name: "competitor_tags", type: "string[]", status: "Trusted", populationPct: 91 },
          { id: "gr-4", name: "action_items", type: "text[]", status: "Trusted", populationPct: 98 },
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
          { id: "st-1", name: "customer_id", type: "string", status: "Trusted", populationPct: 100 },
          { id: "st-2", name: "mrr_cents", type: "integer", status: "Trusted", populationPct: 100 },
          { id: "st-3", name: "plan_tier", type: "enum", status: "Trusted", populationPct: 100 },
          { id: "st-4", name: "renewal_date", type: "date", status: "Trusted", populationPct: 98 },
          { id: "st-5", name: "legacy_coupon_code", type: "string", status: "Deprecated", populationPct: 4 },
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
          { id: "am-1", name: "org_domain", type: "string", status: "Trusted", populationPct: 98 },
          { id: "am-2", name: "active_seats_7d", type: "integer", status: "Trusted", populationPct: 100 },
          { id: "am-3", name: "seat_utilization_pct", type: "number", status: "Trusted", populationPct: 96 },
          { id: "am-4", name: "activation_v1_flag", type: "boolean", status: "Unused", populationPct: 18 },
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
      "Syncs marketing qualified leads into Attio records and writes deal stage back to HubSpot.",
    status: "Unowned",
    mappings: [
      { sourceField: "leads.email", targetField: "people.email" },
      { sourceField: "leads.lifecycle_stage", targetField: "deals.stage", transform: "Enum map (drifting)" },
      { sourceField: "leads.utm_campaign_legacy", targetField: "deals.source_deal_id", transform: "Broken (0% fill)" },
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
      "Agents read pricing tiers and stage exit criteria before proposing Attio updates.",
    status: "Healthy",
    mappings: [
      { sourceField: "playbooks.pricing_guardrails", targetField: "deals.value", transform: "Discount validation" },
      { sourceField: "playbooks.stage_exit_criteria", targetField: "deals.stage", transform: "Stage gate check" },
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
      { sourceField: "calls.attendee_domains", targetField: "companies.domain", transform: "Domain join" },
      { sourceField: "calls.meeting_summary", targetField: "deals.next_steps", transform: "Agent draft" },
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
      { sourceField: "subscriptions.mrr_cents", targetField: "companies.arr_usd", transform: "* 12 / 100" },
      { sourceField: "subscriptions.plan_tier", targetField: "deals.stage", transform: "Confirms Closed Won" },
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
      { sourceField: "workspaces.seat_utilization_pct", targetField: "companies.usage_tier", transform: "Bucket (>80% = High)" },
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
      { sourceField: "workspaces.active_seats_7d", targetField: "subscriptions.plan_tier", transform: "Overage check" },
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
    openPipelineUsd: 250000,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: 96,
    aiTier: "High",
    events30d: 940,
    aiActionsPerWeek: 219,
    processes: ["Win / Loss & Competitor Digest", "Weekly Forecast Review"],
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
    openPipelineUsd: 1240000,
    closedWonUsd: 685000,
    winRatePct: 46,
    hygienePct: 94,
    aiTier: "High",
    events30d: 1120,
    aiActionsPerWeek: 260,
    processes: ["Pre-Call Prep & Follow-Up Drafts", "Customer Escalations Triage"],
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
    openPipelineUsd: 980000,
    closedWonUsd: 510000,
    winRatePct: 39,
    hygienePct: 91,
    aiTier: "High",
    events30d: 990,
    aiActionsPerWeek: 230,
    processes: ["Closed-Won CS Handoff"],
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
    openPipelineUsd: 1120000,
    closedWonUsd: 445000,
    winRatePct: 41,
    hygienePct: 82,
    aiTier: "Medium",
    events30d: 460,
    aiActionsPerWeek: 107,
    processes: ["EMEA Enterprise Sales"],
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
    openPipelineUsd: 690000,
    closedWonUsd: 210000,
    winRatePct: 28,
    hygienePct: 71,
    aiTier: "Low",
    events30d: 145,
    aiActionsPerWeek: 34,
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
    openPipelineUsd: 185000,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: 100,
    aiTier: "Medium",
    events30d: 310,
    aiActionsPerWeek: 72,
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
    openPipelineUsd: 540000,
    closedWonUsd: 290000,
    winRatePct: 53,
    hygienePct: 95,
    aiTier: "High",
    events30d: 880,
    aiActionsPerWeek: 205,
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
    openPipelineUsd: 0,
    closedWonUsd: 0,
    winRatePct: null,
    hygienePct: null,
    aiTier: "High",
    events30d: 1380,
    aiActionsPerWeek: 321,
    processes: [
      "Daily CRM Hygiene Monitor",
      "Enterprise Inbound Lead Routing",
      "Pricing & Discount Approvals",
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
    tenureDays: 118,
    onboardingStatus: "Production",
    owner: "Morgan Taylor",
    ownerInitials: "MT",
    process: "Daily CRM Hygiene Monitor",
    systems: ["Attio", "Notion", "Slack"],
    runs30d: 310,
    outcomeMetric: "Hygiene 64% -> 90% in 60d",
    scope:
      "Inspects open Attio deals every morning for missing next steps, past close dates, and stale activity, posting anomalies to Slack.",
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
    tenureDays: 94,
    onboardingStatus: "Production",
    owner: "Alex Rivera",
    ownerInitials: "AR",
    process: "Win / Loss & Competitor Digest",
    systems: ["Attio", "Granola", "Slack"],
    runs30d: 184,
    outcomeMetric: "4 weekly digests · 31 deal themes",
    scope:
      "Tracks win/loss patterns and competitor moves from Granola calls verified against Attio closed deals.",
    routines: [
      { name: "Customer insight scan", cadence: "Every 2h (Mon-Thu)", runs30d: 168 },
      { name: "Friday win/loss digest", cadence: "Weekly", runs30d: 4 },
      { name: "Closed-won verification", cadence: "On Attio webhook", runs30d: 12 },
    ],
  },
  {
    id: "ag-deal-desk",
    name: "Deal Desk",
    platform: "Grok Bot",
    shared: true,
    tenureDays: 76,
    onboardingStatus: "Production",
    owner: "Morgan Taylor",
    ownerInitials: "MT",
    process: "Pricing & Discount Approvals",
    systems: ["Notion", "Attio", "Stripe"],
    runs30d: 96,
    outcomeMetric: "14m median approval · 0 policy leaks",
    scope:
      "Checks proposed quotes against pricing rules and routes >15% discounts for VP Sales sign-off.",
    routines: [
      { name: "Discount guardrail check", cadence: "On request", runs30d: 78 },
      { name: "Order form term verify", cadence: "On Commit stage", runs30d: 18 },
    ],
  },
  {
    id: "ag-handoff",
    name: "CS Handoff",
    platform: "Grok Bot",
    shared: false,
    tenureDays: 61,
    onboardingStatus: "Pilot",
    owner: "Sam Chen",
    ownerInitials: "SC",
    process: "Closed-Won CS Handoff",
    systems: ["Attio", "Granola", "Stripe"],
    runs30d: 42,
    outcomeMetric: "100% handoff SLA (<4h)",
    scope:
      "Assembles kickoff briefs from Granola notes and Attio deal fields whenever a deal closes won.",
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
    tenureDays: 38,
    onboardingStatus: "Production",
    owner: "Jordan Lee",
    ownerInitials: "JL",
    process: "Pre-Call Prep & Follow-Up Drafts",
    systems: ["Attio", "Granola", "Superhuman"],
    runs30d: 164,
    outcomeMetric: "164 briefs / 30d",
    scope:
      "Drafts pre-call briefs and Superhuman follow-up emails for review (never auto-sends).",
    routines: [
      { name: "Pre-call brief & follow-up draft", cadence: "30m before meetings", runs30d: 164 },
    ],
  },
  {
    id: "ag-expansion",
    name: "Expansion Watch",
    platform: "Grok Bot",
    shared: false,
    tenureDays: 16,
    onboardingStatus: "Shadow",
    owner: "Casey Brooks",
    ownerInitials: "CB",
    process: "Usage Expansion Watch",
    systems: ["Amplitude", "Stripe", "Attio"],
    runs30d: 64,
    outcomeMetric: "7 upsell signals surfaced",
    scope:
      "Monitors Amplitude seat utilization against Stripe plans and drafts expansion briefs.",
    routines: [
      { name: "Weekly seat saturation scan", cadence: "Weekly (Tue)", runs30d: 64 },
    ],
  },
  {
    id: "ag-proposal",
    name: "Proposal Drafter",
    platform: "Grok Bot",
    shared: false,
    tenureDays: 9,
    onboardingStatus: "Onboarding",
    owner: "Jordan Lee",
    ownerInitials: "JL",
    process: "Proposals & Order Forms",
    systems: ["Attio", "Stripe"],
    runs30d: 14,
    outcomeMetric: "Drafting quotes within 24h SLA",
    scope:
      "Drafts order summaries against company pricing rules before rep review.",
    routines: [{ name: "Order summary draft", cadence: "On demand", runs30d: 14 }],
  },
];

export const INITIAL_PROCESSES: GtmProcess[] = [
  {
    id: "pr-1",
    name: "Enterprise Inbound Lead Routing",
    area: "Inbound",
    mode: "Automated",
    owner: "Morgan Taylor",
    agentName: "Polytomic + Attio",
    sharedAgent: true,
    systems: ["HubSpot", "Attio", "Amplitude"],
    cadence: "Real-time",
    runs30d: 420,
    steps: [
      { label: "Enrich domain & score ICP fit", actor: "Agent" },
      { label: "Route qualified lead to territory AE in Attio", actor: "Agent" },
      { label: "Send tailored outreach", actor: "Human" },
    ],
  },
  {
    id: "pr-2",
    name: "Daily CRM Hygiene Monitor",
    area: "RevOps",
    mode: "Automated",
    owner: "Morgan Taylor",
    agentName: "Pipeline Guard",
    sharedAgent: true,
    systems: ["Attio", "Slack"],
    cadence: "Daily (08:30)",
    runs30d: 310,
    steps: [
      { label: "Scan open deals for missing next steps & close dates", actor: "Agent" },
      { label: "Post daily digest in #gtm-pipeline", actor: "Agent" },
      { label: "Update deal fields", actor: "Human" },
    ],
  },
  {
    id: "pr-3",
    name: "Win / Loss & Competitor Digest",
    area: "Sales",
    mode: "Automated",
    owner: "Alex Rivera",
    agentName: "Scout",
    sharedAgent: true,
    systems: ["Granola", "Attio"],
    cadence: "Weekly (Fri)",
    runs30d: 184,
    steps: [
      { label: "Extract competitor & pricing themes from calls", actor: "Agent" },
      { label: "Verify win/loss outcomes in Attio", actor: "Agent" },
      { label: "Publish Friday digest", actor: "Agent" },
    ],
  },
  {
    id: "pr-4",
    name: "Pre-Call Prep & Follow-Up Drafts",
    area: "Sales",
    mode: "Agent-Assisted",
    owner: "Jordan Lee",
    agentName: "Call Prep Companion",
    sharedAgent: false,
    systems: ["Attio", "Granola", "Superhuman"],
    cadence: "Per customer call",
    runs30d: 164,
    steps: [
      { label: "Compile brief from Attio + recent Granola calls", actor: "Agent" },
      { label: "Run customer call", actor: "Human" },
      { label: "Draft follow-up email for review", actor: "Agent" },
    ],
  },
  {
    id: "pr-5",
    name: "Pricing & Discount Approvals",
    area: "Deal Desk",
    mode: "Agent-Assisted",
    owner: "Morgan Taylor",
    agentName: "Deal Desk",
    sharedAgent: true,
    systems: ["Notion", "Attio", "Stripe"],
    cadence: "On demand",
    runs30d: 96,
    steps: [
      { label: "Check requested discount against pricing tiers", actor: "Agent" },
      { label: "Approve or deny >15% exception", actor: "Human" },
      { label: "Issue quote", actor: "Human" },
    ],
  },
  {
    id: "pr-6",
    name: "Closed-Won CS Handoff",
    area: "Post-Sale",
    mode: "Automated",
    owner: "Sam Chen",
    agentName: "CS Handoff",
    sharedAgent: false,
    systems: ["Attio", "Granola", "Stripe"],
    cadence: "On Closed Won",
    runs30d: 42,
    steps: [
      { label: "Verify Stripe subscription / order form", actor: "Agent" },
      { label: "Compile call history & risks into kickoff brief", actor: "Agent" },
      { label: "Run customer kickoff call", actor: "Human" },
    ],
  },
  {
    id: "pr-7",
    name: "Usage Expansion Watch",
    area: "Post-Sale",
    mode: "Agent-Assisted",
    owner: "Casey Brooks",
    agentName: "Expansion Watch",
    sharedAgent: false,
    systems: ["Amplitude", "Stripe", "Attio"],
    cadence: "Weekly (Tue)",
    runs30d: 64,
    steps: [
      { label: "Detect accounts >80% seat saturation", actor: "Agent" },
      { label: "Draft expansion brief", actor: "Agent" },
      { label: "Lead expansion conversation", actor: "Human" },
    ],
  },
  {
    id: "pr-8",
    name: "Executive QBR Preparation",
    area: "Post-Sale",
    mode: "Manual",
    owner: "Casey Brooks",
    agentName: null,
    systems: ["Attio", "Amplitude", "Notion"],
    cadence: "Quarterly",
    steps: [
      { label: "Pull usage & ROI metrics manually", actor: "Human" },
      { label: "Build QBR deck & present", actor: "Human" },
    ],
  },
  {
    id: "pr-9",
    name: "Quarterly Territory Rebalancing",
    area: "RevOps",
    mode: "Manual",
    owner: "Morgan Taylor",
    agentName: null,
    systems: ["Attio", "HubSpot"],
    cadence: "Quarterly",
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
