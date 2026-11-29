import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpCircle,
  Bot,
  FileText,
  GitBranch,
  Layers,
  LayoutGrid,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OverviewView } from "@/components/OverviewView";
import {
  PeopleView,
  aiTierVariant,
  personOnboardingVariant,
} from "@/components/PeopleView";
import { AgentsView, agentOnboardingVariant } from "@/components/AgentsView";
import {
  ProcessesView,
  ownershipLabel,
  processModeVariant,
} from "@/components/ProcessesView";
import {
  SystemsView,
  fieldDotColor,
  verdictBadgeVariant,
} from "@/components/SystemsView";
import {
  ALL_OWNER_OPTIONS,
  DEMO_BRAIN,
  INITIAL_AGENTS,
  INITIAL_INTEGRATIONS,
  INITIAL_PROCESSES,
  INITIAL_SYSTEMS,
  PEOPLE as FALLBACK_PEOPLE,
  formatUsd,
  type AgentOnboarding,
  type BrainSummary,
  type FieldStatus,
  type GtmAgent,
  type GtmPerson,
  type GtmProcess,
  type GtmSystem,
  type ModelMeta,
  type PersonOnboarding,
  type ProcessMode,
  type ProcessOwnership,
  type SystemIntegration,
} from "@/data/demo-data";

type NavKey = "overview" | "people" | "agents" | "processes" | "systems";

const NAV_ITEMS: { key: NavKey; label: string; icon: React.ElementType }[] = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "people", label: "People", icon: Users },
  { key: "agents", label: "Agents", icon: Bot },
  { key: "processes", label: "Processes", icon: GitBranch },
  { key: "systems", label: "Systems", icon: Layers },
];

const PERSON_ONBOARDING_STAGES: PersonOnboarding[] = [
  "Onboarded",
  "Ramping",
  "New Hire",
];

const AGENT_STAGES: AgentOnboarding[] = [
  "Production",
  "Pilot",
  "Shadow",
  "Onboarding",
];

const FIELD_STATUSES: FieldStatus[] = [
  "Trusted",
  "Untrusted",
  "Unused",
  "Deprecated",
];

const PROCESS_MODES: ProcessMode[] = ["Automated", "Agent-Assisted", "Manual"];

export default function App() {
  const [nav, setNav] = React.useState<NavKey>("overview");
  const [search, setSearch] = React.useState("");

  const [meta, setMeta] = React.useState<ModelMeta>({
    mode: "demo",
    teamName: "Acme Corp GTM",
    attioWorkspace: null,
    connectedSources: [],
    grokPulledAt: null,
    attioPulledAt: null,
    polytomicPulledAt: null,
    ownerOptions: ALL_OWNER_OPTIONS,
  });

  const [brain, setBrain] = React.useState<BrainSummary>(DEMO_BRAIN);
  const [people, setPeople] = React.useState<GtmPerson[]>(FALLBACK_PEOPLE);
  const [agents, setAgents] = React.useState<GtmAgent[]>(INITIAL_AGENTS);
  const [processes, setProcesses] =
    React.useState<GtmProcess[]>(INITIAL_PROCESSES);
  const [systems, setSystems] = React.useState<GtmSystem[]>(INITIAL_SYSTEMS);
  const [integrations, setIntegrations] =
    React.useState<SystemIntegration[]>(INITIAL_INTEGRATIONS);

  const [selectedPersonId, setSelectedPersonId] = React.useState<string | null>(
    null
  );
  const [selectedAgentId, setSelectedAgentId] = React.useState<string | null>(
    null
  );
  const [selectedProcessId, setSelectedProcessId] = React.useState<
    string | null
  >(null);
  const [selectedSystemId, setSelectedSystemId] = React.useState<string | null>(
    null
  );
  const [selectedIntegrationId, setSelectedIntegrationId] = React.useState<
    string | null
  >(null);

  const applyServerModel = React.useCallback((data: any) => {
    if (!data) return;
    if (data.brain) setBrain(data.brain);
    if (!data.systems) return;
    setMeta(data.meta);
    setPeople(data.people);
    setAgents(data.agents);
    setProcesses(data.processes);
    setSystems(data.systems);
    setIntegrations(data.integrations);
  }, []);

  React.useEffect(() => {
    document.title = `${meta.teamName} · Grok Bot for GTM`;
  }, [meta.teamName]);

  React.useEffect(() => {
    fetch("/api/operating-model")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) applyServerModel(data);
      })
      .catch(() => {
        // Static build fallback: uses built-in Demo Mode dataset
      });
  }, [applyServerModel]);

  const persistOverlay = async (payload: Record<string, unknown>) => {
    if (meta.mode !== "live") return;
    try {
      const res = await fetch("/api/overlay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const updated = await res.json();
        applyServerModel(updated);
      }
    } catch {
      // Keep optimistic UI state on transient error
    }
  };

  const selectedPerson = people.find((p) => p.id === selectedPersonId) || null;
  const selectedAgent = agents.find((a) => a.id === selectedAgentId) || null;
  const selectedProcess =
    processes.find((p) => p.id === selectedProcessId) || null;
  const selectedSystem = systems.find((s) => s.id === selectedSystemId) || null;
  const selectedIntegration =
    integrations.find((i) => i.id === selectedIntegrationId) || null;

  const systemById = Object.fromEntries(systems.map((s) => [s.id, s]));
  const unownedIntegrations = integrations.filter((i) => !i.owner).length;
  const boundaryWarnings = processes.filter((p) =>
    Boolean(p.boundaryWarning)
  ).length;
  const ownerOptions = meta.ownerOptions.length
    ? meta.ownerOptions
    : ALL_OWNER_OPTIONS;

  const updatePerson = (
    id: string,
    patch: Partial<
      Pick<GtmPerson, "role" | "reportsTo" | "tenureDays" | "onboardingStatus">
    >
  ) => {
    setPeople((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
    void persistOverlay({ kind: "person", id, patch });
  };

  const updateAgentStage = (id: string, onboardingStatus: AgentOnboarding) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, onboardingStatus } : a))
    );
    void persistOverlay({ kind: "agent", id, patch: { onboardingStatus } });
  };

  const updateProcess = (
    id: string,
    patch: Partial<Pick<GtmProcess, "mode" | "ownership">>
  ) => {
    setProcesses((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
    void persistOverlay({ kind: "process", id, patch });
  };

  const updateSystemOwner = (id: string, owner: string) => {
    const resolved = owner === "__none__" ? null : owner;
    setSystems((prev) =>
      prev.map((s) => (s.id === id ? { ...s, owner: resolved } : s))
    );
    void persistOverlay({ kind: "system", id, patch: { owner: resolved } });
  };

  const updateFieldStatus = (
    systemId: string,
    fieldId: string,
    status: FieldStatus
  ) => {
    setSystems((prev) =>
      prev.map((s) =>
        s.id !== systemId
          ? s
          : {
              ...s,
              entities: s.entities.map((ent) => ({
                ...ent,
                fields: ent.fields.map((f) =>
                  f.id === fieldId ? { ...f, status } : f
                ),
              })),
            }
      )
    );
    void persistOverlay({ kind: "field", id: fieldId, status });
  };

  const updateIntegrationOwner = (id: string, owner: string) => {
    const resolved = owner === "__none__" ? null : owner;
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, owner: resolved, status: resolved ? "Healthy" : "Unowned" }
          : i
      )
    );
    void persistOverlay({
      kind: "integration",
      id,
      patch: { owner: resolved },
    });
  };

  const activeTitle =
    NAV_ITEMS.find((i) => i.key === nav)?.label || "Overview";

  const sourceLabel =
    meta.mode === "live"
      ? meta.connectedSources.length
        ? meta.connectedSources.join(" · ")
        : "Live Snapshot"
      : "Demo Data · brain/";

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-[224px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <div className="flex h-12 items-center gap-2.5 border-b border-sidebar-border px-4">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
            {meta.teamName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-xs font-semibold tracking-tight">
              {meta.teamName}
            </div>
            <div className="text-[10px] text-muted-foreground">
              Decentralized GTM
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = nav === item.key;
            const count =
              item.key === "people"
                ? people.length
                : item.key === "agents"
                  ? agents.length
                  : item.key === "processes"
                    ? processes.length
                    : item.key === "systems"
                      ? systems.length
                      : null;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setNav(item.key);
                  setSearch("");
                }}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="size-3.5" />
                  {item.label}
                </span>
                <span className="flex items-center gap-1.5">
                  {item.key === "processes" && boundaryWarnings > 0 && (
                    <span className="size-1.5 rounded-full bg-red-500" />
                  )}
                  {item.key === "systems" && unownedIntegrations > 0 && (
                    <span className="size-1.5 rounded-full bg-amber-500" />
                  )}
                  {count !== null && (
                    <span className="font-mono text-[10px] text-muted-foreground tabular">
                      {count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3.5 text-[11px] text-muted-foreground space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-foreground font-medium">
              <span
                className={`size-1.5 shrink-0 rounded-full ${
                  meta.mode === "live" ? "bg-emerald-500" : "bg-zinc-400"
                }`}
              />
              <span className="truncate">{sourceLabel}</span>
            </span>
            <span className="shrink-0 font-mono text-[10px]">
              {meta.mode === "live" ? "Live" : "Demo"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Brain standards</span>
            <span className="font-mono tabular text-foreground">
              {brain.standards.length}
            </span>
          </div>
          {meta.attioDealsCount !== undefined && (
            <div className="flex items-center justify-between">
              <span>CRM deals</span>
              <span className="font-mono tabular text-foreground">
                {meta.attioDealsCount}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>Integrations</span>
            <span className="font-mono tabular text-foreground">
              {integrations.length}
            </span>
          </div>
          {unownedIntegrations > 0 && (
            <div className="flex items-center justify-between text-amber-700">
              <span>Unowned syncs</span>
              <span className="font-mono font-medium tabular">
                {unownedIntegrations}
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b bg-background/95 px-6 backdrop-blur">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">{meta.teamName}</span>
            <span className="text-muted-foreground/50">/</span>
            <span className="font-medium text-foreground">{activeTitle}</span>
          </div>

          {nav !== "overview" && (
            <div className="relative w-56">
              <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Filter ${activeTitle.toLowerCase()}...`}
                className="pl-8"
              />
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1140px] flex-1 p-6">
          {nav === "overview" && (
            <OverviewView
              brain={brain}
              people={people}
              agents={agents}
              processes={processes}
              systems={systems}
              integrations={integrations}
              onNavigate={setNav}
              onSelectSystem={(s) => setSelectedSystemId(s.id)}
              onSelectAgent={(a) => setSelectedAgentId(a.id)}
              onSelectPerson={(p) => setSelectedPersonId(p.id)}
            />
          )}
          {nav === "people" && (
            <PeopleView
              people={people}
              search={search}
              onSelectPerson={(p) => setSelectedPersonId(p.id)}
            />
          )}
          {nav === "agents" && (
            <AgentsView
              agents={agents}
              search={search}
              onSelectAgent={(a) => setSelectedAgentId(a.id)}
            />
          )}
          {nav === "processes" && (
            <ProcessesView
              processes={processes}
              search={search}
              onSelectProcess={(p) => setSelectedProcessId(p.id)}
            />
          )}
          {nav === "systems" && (
            <SystemsView
              systems={systems}
              integrations={integrations}
              search={search}
              onSelectSystem={(s) => setSelectedSystemId(s.id)}
              onSelectIntegration={(i) => setSelectedIntegrationId(i.id)}
            />
          )}
        </main>
      </div>

      {/* System Data Model Inspector Sheet */}
      <Sheet
        open={Boolean(selectedSystem)}
        onOpenChange={(open) => !open && setSelectedSystemId(null)}
      >
        <SheetContent className="max-w-[520px]">
          {selectedSystem && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-6">
                  <SheetTitle>{selectedSystem.name}</SheetTitle>
                  <Badge variant={verdictBadgeVariant(selectedSystem.verdict)}>
                    {selectedSystem.verdict}
                  </Badge>
                </div>
                <SheetDescription>
                  {selectedSystem.category}
                  {selectedSystem.totalFields !== null
                    ? ` · ${selectedSystem.totalFields} fields`
                    : ""}
                  {selectedSystem.avgPopulationPct !== null
                    ? ` · ${selectedSystem.avgPopulationPct}% avg population`
                    : selectedSystem.seatsConnected !== null &&
                        selectedSystem.seatsConnected !== undefined
                      ? ` · ${selectedSystem.seatsConnected}/${selectedSystem.totalSeats || 10} Grok seats`
                      : ""}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      System Owner
                    </label>
                    <Select
                      value={selectedSystem.owner || "__none__"}
                      onValueChange={(v) =>
                        updateSystemOwner(selectedSystem.id, v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Unowned</SelectItem>
                        {ownerOptions.map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Status
                    </div>
                    <div className="mt-1 text-xs font-medium">
                      {selectedSystem.verdictSummary}
                    </div>
                  </div>
                </div>

                {selectedSystem.entities.length === 0 ? (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Observed Live Signals (No Schema Connected)
                    </div>
                    <div className="divide-y rounded-md border">
                      {(selectedSystem.observedSignals || []).map((sig) => (
                        <div
                          key={sig.label}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <span>{sig.label}</span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {sig.meta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  selectedSystem.entities.map((ent) => (
                    <div key={ent.name} className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                        <span>{ent.name}</span>
                        <span className="font-mono tabular">
                          {ent.recordCount.toLocaleString()}
                          {ent.sampled ? "+ sampled" : ""}{" "}
                          {ent.countLabel || "records"}
                        </span>
                      </div>
                      <div className="divide-y rounded-md border">
                        {ent.fields.map((f) => (
                          <div
                            key={f.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`size-1.5 rounded-full ${fieldDotColor(f.status)}`}
                                />
                                <span className="font-mono font-medium truncate">
                                  {f.name}
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  {f.type}
                                </span>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {f.populationPct !== null && (
                                <span className="w-8 text-right font-mono text-[11px] text-muted-foreground tabular">
                                  {f.populationPct}%
                                </span>
                              )}
                              <Select
                                value={f.status}
                                onValueChange={(v) =>
                                  updateFieldStatus(
                                    selectedSystem.id,
                                    f.id,
                                    v as FieldStatus
                                  )
                                }
                              >
                                <SelectTrigger className="h-7 w-[104px] text-[11px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {FIELD_STATUSES.map((st) => (
                                    <SelectItem key={st} value={st}>
                                      {st}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}

                <Separator />

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Connected Integrations
                  </div>
                  <div className="divide-y rounded-md border">
                    {integrations
                      .filter(
                        (i) =>
                          i.sourceId === selectedSystem.id ||
                          i.targetId === selectedSystem.id
                      )
                      .map((edge) => (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => {
                            setSelectedSystemId(null);
                            setSelectedIntegrationId(edge.id);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted/50 cursor-pointer"
                        >
                          <div>
                            <div className="font-medium">
                              {systemById[edge.sourceId]?.name || edge.sourceId}{" "}
                              →{" "}
                              {systemById[edge.targetId]?.name || edge.targetId}
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                              {edge.label} · {edge.mechanism}
                            </div>
                          </div>
                          {edge.owner ? (
                            <span className="text-[11px] text-muted-foreground">
                              {edge.owner}
                            </span>
                          ) : (
                            <Badge variant="warning">Unowned</Badge>
                          )}
                        </button>
                      ))}
                    {integrations.filter(
                      (i) =>
                        i.sourceId === selectedSystem.id ||
                        i.targetId === selectedSystem.id
                    ).length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        No integrations logged for this system.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Integration Detail Sheet */}
      <Sheet
        open={Boolean(selectedIntegration)}
        onOpenChange={(open) => !open && setSelectedIntegrationId(null)}
      >
        <SheetContent>
          {selectedIntegration && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-6">
                  <SheetTitle className="flex items-center gap-1.5">
                    {systemById[selectedIntegration.sourceId]?.name ||
                      selectedIntegration.sourceId}
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                    {systemById[selectedIntegration.targetId]?.name ||
                      selectedIntegration.targetId}
                  </SheetTitle>
                  {!selectedIntegration.owner && (
                    <Badge variant="warning">
                      <AlertTriangle className="size-3" />
                      Unowned
                    </Badge>
                  )}
                </div>
                <SheetDescription>
                  {selectedIntegration.label} · {selectedIntegration.mechanism}{" "}
                  ({selectedIntegration.direction})
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Integration Owner
                  </label>
                  <Select
                    value={selectedIntegration.owner || "__none__"}
                    onValueChange={(v) =>
                      updateIntegrationOwner(selectedIntegration.id, v)
                    }
                  >
                    <SelectTrigger
                      className={
                        !selectedIntegration.owner
                          ? "border-amber-400 bg-amber-50/40"
                          : ""
                      }
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        No owner assigned
                      </SelectItem>
                      {ownerOptions.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Direction
                    </div>
                    <div className="mt-0.5 font-medium">
                      {selectedIntegration.direction}
                    </div>
                  </div>
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Cadence
                    </div>
                    <div className="mt-0.5 font-mono font-medium">
                      {selectedIntegration.cadence}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Nature of Integration
                  </div>
                  <p className="text-xs leading-relaxed text-foreground">
                    {selectedIntegration.nature}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Data Model Mapping ({selectedIntegration.mappings.length})
                  </div>
                  {selectedIntegration.mappings.length > 0 ? (
                    <div className="divide-y rounded-md border">
                      {selectedIntegration.mappings.map((m, idx) => (
                        <div
                          key={`${m.sourceField}-${m.targetField}-${idx}`}
                          className="px-3 py-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-1 font-mono text-[11px] break-all">
                            <span>{m.sourceField}</span>
                            <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
                            <span className="font-medium">{m.targetField}</span>
                          </div>
                          {m.transform && (
                            <div className="mt-0.5 text-[11px] text-muted-foreground">
                              {m.transform}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-md border px-3 py-2.5 text-xs text-muted-foreground">
                      No field-level mappings synced yet.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Person Detail Sheet */}
      <Sheet
        open={Boolean(selectedPerson)}
        onOpenChange={(open) => !open && setSelectedPersonId(null)}
      >
        <SheetContent>
          {selectedPerson && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-6">
                  <SheetTitle>{selectedPerson.name}</SheetTitle>
                  {selectedPerson.onboardingStatus && (
                    <Badge
                      variant={personOnboardingVariant(
                        selectedPerson.onboardingStatus
                      )}
                    >
                      {selectedPerson.onboardingStatus}
                    </Badge>
                  )}
                </div>
                <SheetDescription>
                  {selectedPerson.role ||
                    selectedPerson.grokRole ||
                    "Role not set"}
                  {selectedPerson.email ? ` · ${selectedPerson.email}` : ""}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="flex items-center gap-1.5 rounded-md border bg-muted/30 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                  <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" />
                  <span>
                    CRM outcomes & aggregate AI usage only · Zero personal chat
                    surveillance
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Open Pipe
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular">
                      {formatUsd(selectedPerson.openPipelineUsd)}
                    </div>
                  </div>
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Closed Won
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular">
                      {formatUsd(selectedPerson.closedWonUsd)}
                    </div>
                  </div>
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      AI / Week
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular">
                      {selectedPerson.aiActionsPerWeek.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Reports To (Org Chart)
                    </label>
                    <Select
                      value={selectedPerson.reportsTo || "__top__"}
                      onValueChange={(v) =>
                        updatePerson(selectedPerson.id, {
                          reportsTo: v === "__top__" ? null : v,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__top__">Top level</SelectItem>
                        {ownerOptions
                          .filter((o) => o !== selectedPerson.name)
                          .map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Onboarding Status
                    </label>
                    <Select
                      value={selectedPerson.onboardingStatus || "__unset__"}
                      onValueChange={(v) =>
                        updatePerson(selectedPerson.id, {
                          onboardingStatus:
                            v === "__unset__" ? null : (v as PersonOnboarding),
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__unset__">Not set</SelectItem>
                        {PERSON_ONBOARDING_STAGES.map((st) => (
                          <SelectItem key={st} value={st}>
                            {st}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Role
                    </label>
                    <Input
                      value={selectedPerson.role || ""}
                      placeholder="Set role..."
                      onChange={(e) =>
                        updatePerson(selectedPerson.id, {
                          role: e.target.value || null,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Tenure (days)
                    </label>
                    <Input
                      type="number"
                      value={selectedPerson.tenureDays ?? ""}
                      placeholder="Not set"
                      onChange={(e) =>
                        updatePerson(selectedPerson.id, {
                          tenureDays:
                            e.target.value === ""
                              ? null
                              : Math.max(0, Number(e.target.value)),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Standards Compliance & AI Usage
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={aiTierVariant(selectedPerson.aiTier)}>
                      {selectedPerson.aiTier} adoption
                    </Badge>
                    {selectedPerson.events30d !== undefined && (
                      <Badge variant="outline" className="font-mono">
                        {selectedPerson.events30d.toLocaleString()} events / 30d
                      </Badge>
                    )}
                    {selectedPerson.hygienePct !== null &&
                      selectedPerson.hygienePct !== undefined && (
                        <Badge
                          variant={
                            selectedPerson.hygienePct >=
                            (selectedPerson.hygieneTargetPct || 90)
                              ? "success"
                              : "warning"
                          }
                          className="font-mono"
                        >
                          {selectedPerson.hygienePct}% CRM hygiene (bar:{" "}
                          {selectedPerson.hygieneTargetPct || 90}%)
                        </Badge>
                      )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Responsible Processes
                  </div>
                  {selectedPerson.processes.length > 0 ? (
                    <div className="divide-y rounded-md border">
                      {selectedPerson.processes.map((pr) => (
                        <div key={pr} className="px-3 py-2 text-xs font-medium">
                          {pr}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-md border px-3 py-2 text-xs text-muted-foreground">
                      No processes assigned yet.
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Shared Agents Owned
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedPerson.ownedAgents.length ? (
                        selectedPerson.ownedAgents.map((a) => (
                          <Badge key={a} variant="secondary">
                            {a}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Owned Systems
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedPerson.ownedSystems.length ? (
                        selectedPerson.ownedSystems.map((s) => (
                          <Badge key={s} variant="outline">
                            {s}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Agent Detail Sheet */}
      <Sheet
        open={Boolean(selectedAgent)}
        onOpenChange={(open) => !open && setSelectedAgentId(null)}
      >
        <SheetContent>
          {selectedAgent && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-6">
                  <SheetTitle>{selectedAgent.name}</SheetTitle>
                  <Badge
                    variant={agentOnboardingVariant(
                      selectedAgent.onboardingStatus
                    )}
                  >
                    {selectedAgent.onboardingStatus}
                  </Badge>
                  {selectedAgent.track === "direct-central" && (
                    <Badge variant="info">Direct Core</Badge>
                  )}
                </div>
                <SheetDescription>
                  {selectedAgent.platform}
                  {selectedAgent.tenureDays !== null
                    ? ` · Tenure: ${selectedAgent.tenureDays} days`
                    : ""}
                  {` · Owner: ${selectedAgent.owner}`}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {selectedAgent.promotionCandidate && !selectedAgent.shared && (
                  <div className="flex items-start gap-2 rounded-md border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs text-amber-900">
                    <ArrowUpCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    <div>
                      <div className="font-semibold">
                        Flywheel Promotion Candidate
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug">
                        This unshared personal routine is delivering team-level
                        leverage. Document its charter in{" "}
                        <code className="font-mono">brain/bots/team-bots/</code>{" "}
                        and promote it to a shared team bot.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Tenure
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular">
                      {selectedAgent.tenureDays !== null
                        ? `${selectedAgent.tenureDays}d`
                        : "n/a"}
                    </div>
                  </div>
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      30d Runs
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold tabular">
                      {selectedAgent.runs30d}
                    </div>
                  </div>
                  <div className="rounded-md border p-2.5">
                    <div className="text-[11px] text-muted-foreground">
                      Visibility
                    </div>
                    <div className="mt-0.5 text-sm font-semibold">
                      {selectedAgent.shared ? "Shared" : "Personal"}
                    </div>
                  </div>
                </div>

                <div className="rounded-md border p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <FileText className="size-3" />
                    GTM Brain Charter / Recipe
                  </div>
                  <div className="mt-1 font-mono text-[11px]">
                    {selectedAgent.brainDocPath ? (
                      <span className="text-emerald-700">
                        {selectedAgent.brainDocPath}
                      </span>
                    ) : (
                      <span className="text-amber-700">
                        Not yet documented in brain/bots/
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-medium text-muted-foreground">
                    Onboarding Status
                  </label>
                  <Select
                    value={selectedAgent.onboardingStatus}
                    onValueChange={(v) =>
                      updateAgentStage(selectedAgent.id, v as AgentOnboarding)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {AGENT_STAGES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Scope / Charter
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {selectedAgent.scope || "No description set in Grok Bot."}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Active Routines ({selectedAgent.routines.length})
                  </div>
                  {selectedAgent.routines.length ? (
                    <div className="divide-y rounded-md border">
                      {selectedAgent.routines.map((r) => (
                        <div
                          key={r.name}
                          className="flex items-center justify-between px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-medium">{r.name}</div>
                            {r.cadence && (
                              <div className="text-[11px] text-muted-foreground">
                                {r.cadence}
                              </div>
                            )}
                          </div>
                          <span className="font-mono tabular">
                            {r.runs30d} runs
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-md border px-3 py-2 text-xs text-muted-foreground">
                      No scheduled routines recorded in the last 30 days.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Process Detail Sheet */}
      <Sheet
        open={Boolean(selectedProcess)}
        onOpenChange={(open) => !open && setSelectedProcessId(null)}
      >
        <SheetContent>
          {selectedProcess && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-6">
                  <SheetTitle>{selectedProcess.name}</SheetTitle>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {ownershipLabel(selectedProcess.ownership)}
                  </Badge>
                  <Badge variant={processModeVariant(selectedProcess.mode)}>
                    {selectedProcess.mode}
                  </Badge>
                </div>
                <SheetDescription>
                  {selectedProcess.area} · Owner: {selectedProcess.owner}
                  {selectedProcess.cadence
                    ? ` · ${selectedProcess.cadence}`
                    : ""}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                {selectedProcess.boundaryWarning && (
                  <div className="flex items-start gap-2 rounded-md border border-dashed border-red-300 bg-red-50/50 p-3 text-xs text-red-900">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600" />
                    <div>
                      <div className="font-semibold">
                        Core / Edge Boundary Violation
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug">
                        {selectedProcess.boundaryWarning}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Ownership Boundary
                    </label>
                    <Select
                      value={selectedProcess.ownership}
                      onValueChange={(v) =>
                        updateProcess(selectedProcess.id, {
                          ownership: v as ProcessOwnership,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="edge">
                          Edge (Rep + Grok Bot)
                        </SelectItem>
                        <SelectItem value="core">
                          Core (GTM Eng / Ops)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Execution Mode
                    </label>
                    <Select
                      value={selectedProcess.mode}
                      onValueChange={(v) =>
                        updateProcess(selectedProcess.id, {
                          mode: v as ProcessMode,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROCESS_MODES.map((m) => (
                          <SelectItem key={m} value={m}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {selectedProcess.standardSlug && (
                  <div className="rounded-md border p-2.5 text-xs">
                    <div className="text-[11px] text-muted-foreground">
                      Governing Standard
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-foreground">
                      brain/standards/{selectedProcess.standardSlug}.md
                    </div>
                  </div>
                )}

                {selectedProcess.notes && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Architectural Note
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {selectedProcess.notes}
                    </p>
                  </div>
                )}

                {selectedProcess.steps && selectedProcess.steps.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-muted-foreground">
                      Steps
                    </div>
                    <div className="divide-y rounded-md border">
                      {selectedProcess.steps.map((s, idx) => (
                        <div
                          key={s.label}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <span>
                            <span className="mr-2 font-mono text-[10px] text-muted-foreground">
                              0{idx + 1}
                            </span>
                            {s.label}
                          </span>
                          <Badge
                            variant={
                              s.actor === "Agent" ? "info" : "secondary"
                            }
                          >
                            {s.actor}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProcess.runs30d !== undefined && (
                  <div className="rounded-md border p-3 text-xs flex justify-between">
                    <span className="text-muted-foreground">30d Runs</span>
                    <span className="font-mono font-semibold tabular">
                      {selectedProcess.runs30d}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Systems Touched
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedProcess.systems.length > 0 ? (
                      selectedProcess.systems.map((sys) => (
                        <Badge key={sys} variant="outline">
                          {sys}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        None specified
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
