import * as React from "react";
import {
  ArrowRight,
  ArrowUpCircle,
  Bot,
  FileText,
  Kanban,
  LayoutGrid,
  ShieldCheck,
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

const FLYWHEEL_COLUMNS: {
  key: string;
  step: string;
  label: string;
  hint: string;
  dot: string;
  filter: (a: GtmAgent) => boolean;
}[] = [
  {
    key: "discovery",
    step: "02–03",
    label: "Rep Routines & Floor Discovery",
    hint: "Personal Edge bots iterating on the floor",
    dot: "bg-zinc-500",
    filter: (a) => !a.shared && !a.promotionCandidate,
  },
  {
    key: "candidate",
    step: "03→04",
    label: "Promotion Candidates",
    hint: "High-leverage rep routines ready to graduate",
    dot: "bg-amber-500",
    filter: (a) => !a.shared && Boolean(a.promotionCandidate),
  },
  {
    key: "graduated",
    step: "04",
    label: "Shared Team Bots (Graduated)",
    hint: "Winning edge routines promoted to team bots",
    dot: "bg-emerald-500",
    filter: (a) => Boolean(a.shared) && a.track !== "direct-central",
  },
  {
    key: "direct",
    step: "CORE",
    label: "Direct Central Track",
    hint: "Deterministic ops monitors shared on day 1",
    dot: "bg-blue-500",
    filter: (a) => Boolean(a.shared) && a.track === "direct-central",
  },
];

export function AgentsView({ agents, search, onSelectAgent }: AgentsViewProps) {
  const [view, setView] = React.useState<"flywheel" | "fleet" | "table">(
    "flywheel"
  );
  const [tableFilter, setTableFilter] = React.useState<
    "all" | "shared" | "candidates" | AgentOnboarding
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
  const candidateAgents = searchFiltered.filter(
    (a) => !a.shared && a.promotionCandidate
  );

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
    if (tableFilter === "candidates" && !a.promotionCandidate) return false;
    if (
      tableFilter !== "all" &&
      tableFilter !== "shared" &&
      tableFilter !== "candidates" &&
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
          onValueChange={(v) =>
            setView(v as "flywheel" | "fleet" | "table")
          }
        >
          <TabsList>
            <TabsTrigger value="flywheel" className="gap-1.5">
              <Kanban className="size-3" />
              Flywheel & Tracks
            </TabsTrigger>
            <TabsTrigger value="fleet" className="gap-1.5">
              <LayoutGrid className="size-3" />
              Fleet Map
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5">
              <TableIcon className="size-3" />
              Table ({searchFiltered.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" /> Shared (
            {sharedAgents.length})
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
            <ArrowUpCircle className="size-3" /> Promotion candidates (
            {candidateAgents.length})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText className="size-3" /> Documented in brain/ (
            {searchFiltered.filter((a) => Boolean(a.brainDocPath)).length}/
            {searchFiltered.length})
          </span>
        </div>
      </div>

      {/* VIEW 1: INDIVIDUAL-TO-SHARED FLYWHEEL + DIRECT CENTRAL TRACK */}
      {view === "flywheel" && (
        <Card className="overflow-hidden">
          <div
            className="space-y-4 bg-zinc-50/70 p-5"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background px-3 py-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                <span className="text-muted-foreground">01 Sales intent</span>
                <ArrowRight className="size-3 text-muted-foreground/60" />
                <span>02 Rep routines</span>
                <ArrowRight className="size-3 text-muted-foreground/60" />
                <span>03 Floor discovery</span>
                <ArrowRight className="size-3 text-muted-foreground/60" />
                <span className="font-semibold text-foreground">
                  04 Shared bot
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground">
                <ShieldCheck className="size-3 text-emerald-600" />
                Personal bots stay private · Zero chat surveillance
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {FLYWHEEL_COLUMNS.map((col, idx) => {
                const items = searchFiltered.filter(col.filter);
                return (
                  <div key={col.key} className="flex flex-col space-y-2.5">
                    <div className="rounded-lg border bg-background px-3 py-2.5 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`size-2 shrink-0 rounded-full ${col.dot}`}
                          />
                          <span className="font-mono text-[9.5px] text-muted-foreground">
                            {col.step}
                          </span>
                          <span className="truncate text-xs font-semibold">
                            {col.label}
                          </span>
                        </div>
                        <Badge
                          variant="secondary"
                          className="shrink-0 px-1.5 py-0 font-mono text-[10px]"
                        >
                          {items.length}
                        </Badge>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1 text-[10px] text-muted-foreground">
                        <span>{col.hint}</span>
                        {idx < 2 && (
                          <ArrowRight className="hidden size-3 shrink-0 text-muted-foreground/60 xl:block" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      {items.length > 0 ? (
                        items.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => onSelectAgent(a)}
                            className={`w-full rounded-lg border p-3 text-left shadow-2xs transition-all hover:border-foreground/50 hover:shadow-xs cursor-pointer ${
                              a.promotionCandidate && !a.shared
                                ? "border-dashed border-amber-300 bg-amber-50/40"
                                : a.track === "direct-central"
                                  ? "border-blue-200 bg-background"
                                  : "border-border bg-background"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="truncate text-xs font-semibold">
                                {a.name}
                              </div>
                              <Badge
                                variant={agentOnboardingVariant(
                                  a.onboardingStatus
                                )}
                                className="shrink-0 px-1.5 py-0 text-[9px]"
                              >
                                {a.onboardingStatus}
                              </Badge>
                            </div>

                            <div className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                              {a.process}
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              {a.brainDocPath ? (
                                <Badge
                                  variant="outline"
                                  className="px-1.5 py-0 font-mono text-[9px] font-normal text-emerald-700 border-emerald-200 bg-emerald-50/50"
                                >
                                  In brain/
                                </Badge>
                              ) : (
                                <Badge
                                  variant="warning"
                                  className="px-1.5 py-0 text-[9px] font-normal"
                                >
                                  No charter
                                </Badge>
                              )}
                              {a.systems.slice(0, 2).map((s) => (
                                <Badge
                                  key={s}
                                  variant="outline"
                                  className="px-1.5 py-0 text-[9px] font-normal"
                                >
                                  {s}
                                </Badge>
                              ))}
                            </div>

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
                          None in this track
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

      {/* VIEW 2: FLEET MAP (Shared Team Bots top band + Personal Agent Squads by Owner) */}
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
                  Graduated flywheel bots & direct-central ops monitors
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
                            {a.track === "direct-central" && (
                              <Badge
                                variant="info"
                                className="px-1.5 py-0 text-[9px]"
                              >
                                Direct Core
                              </Badge>
                            )}
                            {a.systems.slice(0, 2).map((s) => (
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
                  Personal Edge Agents by Owner ({personalAgents.length})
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
                      {squad.agents.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => onSelectAgent(a)}
                          className={`w-full rounded-md border px-2.5 py-2 text-left transition-all hover:border-foreground/50 cursor-pointer ${
                            a.promotionCandidate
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
                              {a.promotionCandidate && (
                                <Badge
                                  variant="warning"
                                  className="px-1 py-0 text-[8.5px]"
                                >
                                  Promote
                                </Badge>
                              )}
                              {a.runs30d > 0 && (
                                <span className="font-mono text-[10.5px] font-medium text-foreground tabular">
                                  {a.runs30d}/30d
                                </span>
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
                      ))}
                    </div>
                  </div>
                ))}
              </div>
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
                ["candidates", `Promotion Candidates (${candidateAgents.length})`],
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
                    <TableHead>Track</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Process</TableHead>
                    <TableHead>Charter</TableHead>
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
                              {a.shared ? "Shared Team Bot" : "Personal Edge Bot"}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {a.track === "direct-central"
                            ? "Direct Core"
                            : "Flywheel"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={agentOnboardingVariant(a.onboardingStatus)}
                          >
                            {a.onboardingStatus}
                          </Badge>
                          {a.promotionCandidate && !a.shared && (
                            <Badge
                              variant="warning"
                              className="text-[9.5px] px-1.5 py-0"
                            >
                              Promote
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
                      <TableCell className="font-mono text-[11px] text-muted-foreground">
                        {a.brainDocPath ? (
                          <span className="text-emerald-700">In brain/</span>
                        ) : (
                          <span className="text-amber-700">Missing</span>
                        )}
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
