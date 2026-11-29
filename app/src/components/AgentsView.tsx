import * as React from "react";
import {
  ArrowRight,
  Bot,
  Kanban,
  LayoutGrid,
  Table as TableIcon,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AgentOnboarding, GtmAgent } from "@/data/demo-data";

interface AgentsViewProps {
  agents: GtmAgent[];
  search: string;
  onSelectAgent: (agent: GtmAgent) => void;
}

export function agentOnboardingVariant(status: AgentOnboarding) {
  if (status === "Production") return "success";
  if (status === "Pilot") return "info";
  if (status === "Shadow") return "warning";
  return "secondary";
}

function stageDotColor(status: AgentOnboarding) {
  if (status === "Production") return "bg-emerald-500";
  if (status === "Pilot") return "bg-blue-500";
  if (status === "Shadow") return "bg-amber-500";
  return "bg-zinc-400";
}

const RAMP_STAGES: {
  status: AgentOnboarding;
  label: string;
  hint: string;
}[] = [
  { status: "Shadow", label: "Shadow (Built)", hint: "Built · not yet running" },
  { status: "Onboarding", label: "Onboarding", hint: "Initial setup" },
  { status: "Pilot", label: "Pilot", hint: "Active trial & tuning" },
  { status: "Production", label: "Production", hint: "Running in daily workflow" },
];

export function AgentsView({ agents, search, onSelectAgent }: AgentsViewProps) {
  const [view, setView] = React.useState<"fleet" | "ramp" | "table">("fleet");
  const [tableFilter, setTableFilter] = React.useState<
    "all" | "shared" | AgentOnboarding
  >("all");

  const searchFiltered = agents.filter((a) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.owner.toLowerCase().includes(q) ||
      a.process.toLowerCase().includes(q) ||
      a.systems.some((s) => s.toLowerCase().includes(q))
    );
  });

  const sharedAgents = searchFiltered.filter((a) => a.shared);
  const personalAgents = searchFiltered.filter((a) => !a.shared);

  const squadMap = new Map<
    string,
    { owner: string; initials: string; agents: GtmAgent[]; totalRuns: number }
  >();
  for (const a of personalAgents) {
    const existing = squadMap.get(a.owner);
    if (existing) {
      existing.agents.push(a);
      existing.totalRuns += a.runs30d;
    } else {
      squadMap.set(a.owner, {
        owner: a.owner,
        initials: a.ownerInitials,
        agents: [a],
        totalRuns: a.runs30d,
      });
    }
  }
  const squads = [...squadMap.values()].sort(
    (a, b) => b.totalRuns - a.totalRuns || b.agents.length - a.agents.length
  );

  const tableRows = searchFiltered.filter((a) => {
    if (tableFilter === "shared" && !a.shared) return false;
    if (
      tableFilter !== "all" &&
      tableFilter !== "shared" &&
      a.onboardingStatus !== tableFilter
    ) {
      return false;
    }
    return true;
  });

  const count = (s: AgentOnboarding) =>
    searchFiltered.filter((a) => a.onboardingStatus === s).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={view}
          onValueChange={(v) => setView(v as "fleet" | "ramp" | "table")}
        >
          <TabsList>
            <TabsTrigger value="fleet" className="gap-1.5">
              <LayoutGrid className="size-3" />
              Fleet Map
            </TabsTrigger>
            <TabsTrigger value="ramp" className="gap-1.5">
              <Kanban className="size-3" />
              Ramp Board
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5">
              <TableIcon className="size-3" />
              Table ({searchFiltered.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" /> Production (
            {count("Production")})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-blue-500" /> Pilot (
            {count("Pilot")})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" /> Shadow (
            {count("Shadow")})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-zinc-400" /> Onboarding (
            {count("Onboarding")})
          </span>
        </div>
      </div>

      {/* VIEW 1: FLEET MAP */}
      {view === "fleet" && (
        <Card className="overflow-hidden">
          <div
            className="space-y-6 bg-zinc-50/70 p-5"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border bg-background px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-2xs">
                  <Users className="size-3 text-muted-foreground" />
                  Shared Team Agents ({sharedAgents.length})
                </div>
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  Team-wide bots shared across the workspace
                </span>
              </div>

              {sharedAgents.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {sharedAgents.map((a) => {
                    const isShadow = a.onboardingStatus === "Shadow";
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => onSelectAgent(a)}
                        className={`flex flex-col justify-between rounded-lg border p-3.5 text-left shadow-xs transition-all hover:border-foreground/50 hover:shadow-sm cursor-pointer ${
                          isShadow
                            ? "border-dashed border-amber-300 bg-amber-50/40"
                            : "border-foreground/20 bg-background ring-1 ring-foreground/5"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="flex size-7 shrink-0 items-center justify-center rounded-md border bg-muted/60 text-foreground">
                                <Bot className="size-3.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold leading-tight">
                                  {a.name}
                                </div>
                                <div className="truncate text-[10.5px] text-muted-foreground">
                                  Owner: {a.owner}
                                </div>
                              </div>
                            </div>
                            <Badge
                              variant={agentOnboardingVariant(a.onboardingStatus)}
                              className="shrink-0 px-1.5 py-0 text-[9.5px]"
                            >
                              {a.onboardingStatus}
                            </Badge>
                          </div>

                          <div className="mt-2.5 text-[11px] leading-snug text-foreground/90">
                            {a.process}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2">
                          <div className="flex flex-wrap gap-1 min-w-0">
                            {a.systems.slice(0, 3).map((s) => (
                              <Badge
                                key={s}
                                variant="outline"
                                className="px-1.5 py-0 text-[9.5px] font-normal"
                              >
                                {s}
                              </Badge>
                            ))}
                          </div>
                          <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground tabular">
                            {a.runs30d > 0
                              ? `${a.runs30d} runs`
                              : a.tenureDays !== null
                                ? `${a.tenureDays}d`
                                : "Interactive"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed bg-background/80 px-4 py-3 text-xs text-muted-foreground">
                  No shared team bots match the current search.
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-dashed pt-5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border bg-background px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Personal Rep & Ops Agents by Owner ({personalAgents.length})
                </div>
                <span className="font-mono text-[10.5px] text-muted-foreground">
                  Click any agent to inspect routines or update stage
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {squads.map((squad) => (
                  <div
                    key={squad.owner}
                    className="flex flex-col rounded-lg border bg-background/95 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2 border-b bg-muted/35 px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[10px] font-semibold">
                          {squad.initials}
                        </span>
                        <span className="truncate text-xs font-semibold">
                          {squad.owner}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-muted-foreground tabular">
                        <span>{squad.agents.length} bots</span>
                        <span>·</span>
                        <span className="font-medium text-foreground">
                          {squad.totalRuns} runs
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-2 p-2.5">
                      {squad.agents.map((a) => {
                        const isShadow = a.onboardingStatus === "Shadow";
                        return (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onSelectAgent(a)}
                            className={`w-full rounded-md border px-2.5 py-2 text-left transition-all hover:border-foreground/50 cursor-pointer ${
                              isShadow
                                ? "border-dashed border-amber-300 bg-amber-50/35"
                                : "border-border bg-background hover:bg-muted/20"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`size-1.5 shrink-0 rounded-full ${stageDotColor(
                                    a.onboardingStatus
                                  )}`}
                                />
                                <span className="truncate text-xs font-medium">
                                  {a.name}
                                </span>
                              </div>
                              <div className="flex shrink-0 items-center gap-1.5">
                                {a.runs30d > 0 ? (
                                  <span className="font-mono text-[10.5px] font-medium text-foreground tabular">
                                    {a.runs30d}/30d
                                  </span>
                                ) : (
                                  <Badge
                                    variant={agentOnboardingVariant(
                                      a.onboardingStatus
                                    )}
                                    className="px-1.5 py-0 text-[9px]"
                                  >
                                    {a.onboardingStatus}
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="mt-1 truncate text-[10.5px] text-muted-foreground">
                              {a.process}
                            </div>

                            {a.systems.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {a.systems.slice(0, 3).map((s) => (
                                  <span
                                    key={s}
                                    className="rounded border bg-muted/40 px-1.5 py-0 text-[9px] text-muted-foreground"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* VIEW 2: RAMP BOARD */}
      {view === "ramp" && (
        <Card className="overflow-hidden">
          <div
            className="bg-zinc-50/70 p-5"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {RAMP_STAGES.map((col, idx) => {
                const items = searchFiltered.filter(
                  (a) => a.onboardingStatus === col.status
                );
                return (
                  <div key={col.status} className="flex flex-col space-y-2.5">
                    <div className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 shadow-2xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`size-2 shrink-0 rounded-full ${stageDotColor(
                              col.status
                            )}`}
                          />
                          <span className="truncate text-xs font-semibold">
                            {col.label}
                          </span>
                          <Badge
                            variant="secondary"
                            className="px-1.5 py-0 font-mono text-[10px]"
                          >
                            {items.length}
                          </Badge>
                        </div>
                        <div className="mt-0.5 text-[10px] text-muted-foreground">
                          {col.hint}
                        </div>
                      </div>
                      {idx < RAMP_STAGES.length - 1 && (
                        <ArrowRight className="hidden size-3.5 shrink-0 text-muted-foreground/60 xl:block" />
                      )}
                    </div>

                    <div className="space-y-2">
                      {items.length > 0 ? (
                        items.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onSelectAgent(a)}
                            className={`w-full rounded-lg border p-3 text-left shadow-2xs transition-all hover:border-foreground/50 hover:shadow-xs cursor-pointer ${
                              col.status === "Shadow"
                                ? "border-dashed border-amber-300 bg-amber-50/35"
                                : "border-border bg-background"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="truncate text-xs font-semibold">
                                {a.name}
                              </div>
                              {a.shared && (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 px-1.5 py-0 text-[9px]"
                                >
                                  Shared
                                </Badge>
                              )}
                            </div>

                            <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                              {a.process}
                            </div>

                            {a.systems.length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1">
                                {a.systems.slice(0, 3).map((s) => (
                                  <Badge
                                    key={s}
                                    variant="outline"
                                    className="px-1.5 py-0 text-[9px] font-normal"
                                  >
                                    {s}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-[10.5px] text-muted-foreground">
                              <span className="truncate">{a.owner}</span>
                              <span className="shrink-0 font-mono tabular">
                                {a.runs30d > 0
                                  ? `${a.runs30d} runs`
                                  : a.tenureDays !== null
                                    ? `${a.tenureDays}d`
                                    : "Idle"}
                              </span>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="rounded-lg border border-dashed bg-background/70 px-3 py-4 text-center text-[11px] text-muted-foreground">
                          No agents in {col.label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* VIEW 3: TABLE */}
      {view === "table" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", `All (${searchFiltered.length})`],
                ["shared", `Shared (${sharedAgents.length})`],
                ["Production", `Production (${count("Production")})`],
                ["Pilot", `Pilot (${count("Pilot")})`],
                ["Shadow", `Shadow (${count("Shadow")})`],
                ["Onboarding", `Onboarding (${count("Onboarding")})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTableFilter(val)}
                className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  tableFilter === val
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Agent</TableHead>
                    <TableHead className="text-right">Tenure</TableHead>
                    <TableHead>Onboarding</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Process</TableHead>
                    <TableHead>Performance</TableHead>
                    <TableHead className="pr-4 text-right">30d Runs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableRows.map((a) => (
                    <TableRow
                      key={a.id}
                      onClick={() => onSelectAgent(a)}
                      className="cursor-pointer"
                    >
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-6 items-center justify-center rounded-md border bg-muted/60 text-muted-foreground">
                            <Bot className="size-3.5" />
                          </span>
                          <div>
                            <div className="font-medium leading-tight">
                              {a.name}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {a.platform}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular text-muted-foreground">
                        {a.tenureDays !== null ? `${a.tenureDays}d` : "n/a"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={agentOnboardingVariant(a.onboardingStatus)}
                          >
                            {a.onboardingStatus}
                          </Badge>
                          {a.shared && (
                            <Badge
                              variant="outline"
                              className="text-[10px] px-1.5 py-0"
                            >
                              Shared
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {a.owner}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {a.process}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {a.outcomeMetric}
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-xs tabular">
                        {a.runs30d}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
