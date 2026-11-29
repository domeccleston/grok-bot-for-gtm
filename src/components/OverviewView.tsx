import {
  AlertTriangle,
  ArrowUpCircle,
  ArrowUpRight,
  BookOpen,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { aiTierVariant } from "@/components/PeopleView";
import { agentOnboardingVariant } from "@/components/AgentsView";
import { verdictBadgeVariant } from "@/components/SystemsView";
import type {
  BrainSummary,
  GtmAgent,
  GtmPerson,
  GtmProcess,
  GtmSystem,
  SystemIntegration,
} from "@/data/demo-data";

interface OverviewViewProps {
  brain: BrainSummary;
  people: GtmPerson[];
  agents: GtmAgent[];
  processes: GtmProcess[];
  systems: GtmSystem[];
  integrations: SystemIntegration[];
  onNavigate: (
    tab: "overview" | "people" | "agents" | "processes" | "systems"
  ) => void;
  onSelectSystem: (sys: GtmSystem) => void;
  onSelectAgent: (agent: GtmAgent) => void;
  onSelectPerson: (person: GtmPerson) => void;
}

function formatStandardHighlight(
  meta: Record<string, string | number | boolean>
): string {
  if (meta.target_hygiene_pct) {
    return `≥ ${meta.target_hygiene_pct}% hygiene · ${meta.stale_deal_days || 14}d stale bar`;
  }
  if (meta.max_ae_discount_pct) {
    return `≤ ${meta.max_ae_discount_pct}% AE auth · <${meta.proposal_turnaround_hours || 24}h SLA`;
  }
  if (meta.weekly_accounts_per_ae) {
    return `${meta.weekly_accounts_per_ae} accts/wk · thesis required`;
  }
  return "Active standard";
}

export function OverviewView({
  brain,
  people,
  agents,
  processes,
  systems,
  integrations,
  onNavigate,
  onSelectSystem,
  onSelectAgent,
  onSelectPerson,
}: OverviewViewProps) {
  const internalPeople = people.filter((p) => p.group !== "External");
  const highAiPeople = internalPeople.filter((p) => p.aiTier === "High").length;
  const onboardedPeople = internalPeople.filter(
    (p) => p.onboardingStatus === "Onboarded"
  ).length;
  const sharedAgents = agents.filter((a) => a.shared).length;
  const promotionCandidates = agents.filter(
    (a) => !a.shared && a.promotionCandidate
  ).length;
  const automatedProcs = processes.filter((p) => p.mode === "Automated").length;
  const assistedProcs = processes.filter(
    (p) => p.mode === "Agent-Assisted"
  ).length;
  const manualProcs = processes.filter((p) => p.mode === "Manual").length;
  const edgeProcs = processes.filter((p) => p.ownership === "edge").length;
  const coreProcs = processes.filter((p) => p.ownership === "core").length;
  const boundaryWarnings = processes.filter((p) =>
    Boolean(p.boundaryWarning)
  ).length;
  const totalProcsSafe = Math.max(processes.length, 1);
  const unownedIntegrations = integrations.filter((i) => !i.owner).length;
  const flaggedSystems = systems.filter(
    (s) => s.verdict === "Degraded" || s.verdict === "Excessive"
  ).length;

  const hygieneStd = brain.standards.find((s) => s.slug === "crm-hygiene");
  const hygieneTarget = Number(hygieneStd?.meta?.target_hygiene_pct || 90);

  return (
    <div className="space-y-5">
      {/* 4 Core Pillar Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate("people")}
          className="text-left cursor-pointer"
        >
          <Card className="transition-colors hover:border-foreground/40">
            <CardHeader className="flex-row items-center justify-between pb-1.5">
              <span className="text-xs text-muted-foreground">People</span>
              <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                {Math.round(
                  (highAiPeople / Math.max(internalPeople.length, 1)) * 100
                )}
                % high AI
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {internalPeople.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {onboardedPeople} onboarded ·{" "}
                {internalPeople.length - onboardedPeople} ramping / TBC
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("agents")}
          className="text-left cursor-pointer"
        >
          <Card className="transition-colors hover:border-foreground/40">
            <CardHeader className="flex-row items-center justify-between pb-1.5">
              <span className="text-xs text-muted-foreground">Agents</span>
              {promotionCandidates > 0 ? (
                <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                  {promotionCandidates} to promote
                </Badge>
              ) : (
                <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                  {sharedAgents} shared
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {agents.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {sharedAgents} shared team · {agents.length - sharedAgents}{" "}
                personal edge
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("processes")}
          className="text-left cursor-pointer"
        >
          <Card className="transition-colors hover:border-foreground/40">
            <CardHeader className="flex-row items-center justify-between pb-1.5">
              <span className="text-xs text-muted-foreground">Processes</span>
              {boundaryWarnings > 0 ? (
                <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
                  {boundaryWarnings} boundary alert
                </Badge>
              ) : (
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                  {Math.round(
                    ((automatedProcs + assistedProcs) / totalProcsSafe) * 100
                  )}
                  % AI
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {processes.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {coreProcs} core · {edgeProcs} edge · {manualProcs} manual
              </div>
            </CardContent>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("systems")}
          className="text-left cursor-pointer"
        >
          <Card className="transition-colors hover:border-foreground/40">
            <CardHeader className="flex-row items-center justify-between pb-1.5">
              <span className="text-xs text-muted-foreground">Systems</span>
              {unownedIntegrations > 0 ? (
                <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                  {unownedIntegrations} unowned sync
                </Badge>
              ) : (
                <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                  Owned
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {systems.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {integrations.length} integrations · {flaggedSystems} degraded /
                flagged
              </div>
            </CardContent>
          </Card>
        </button>
      </div>

      {/* GTM Brain Standards Strip (Standards first, automation second) */}
      {brain.standards.length > 0 && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex items-center gap-2">
              <BookOpen className="size-3.5 text-muted-foreground" />
              <CardTitle>GTM Brain Standards</CardTitle>
              <Badge variant="outline" className="font-mono text-[10px]">
                brain/standards/
              </Badge>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              Standards first, automation second · {brain.repRecipes.length} rep
              recipes · {brain.teamBots.length} team charters
            </span>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              {brain.standards.map((std) => (
                <div
                  key={std.slug}
                  className="rounded-md border bg-muted/20 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">
                      {std.title}
                    </span>
                    <Badge
                      variant="outline"
                      className="shrink-0 font-mono text-[9.5px]"
                    >
                      {std.layer === "core" ? "Core" : "Edge"}
                    </Badge>
                  </div>
                  <div className="font-mono text-[10.5px] font-medium text-foreground">
                    {formatStandardHighlight(std.meta)}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
                    <span>Owner: {std.owner}</span>
                    <span className="font-mono">{std.filePath}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Process Automation & Boundary + Systems Health */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle>Decentralized GTM Boundary</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("processes")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              2×2 Matrix <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="bg-emerald-600"
                style={{
                  width: `${(automatedProcs / totalProcsSafe) * 100}%`,
                }}
              />
              <div
                className="bg-blue-500"
                style={{
                  width: `${(assistedProcs / totalProcsSafe) * 100}%`,
                }}
              />
              <div
                className="bg-zinc-300"
                style={{ width: `${(manualProcs / totalProcsSafe) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-md border p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="size-2 rounded-full bg-emerald-600" />
                  Automated
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular">
                  {automatedProcs}
                </div>
              </div>
              <div className="rounded-md border p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="size-2 rounded-full bg-blue-500" />
                  Assisted
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular">
                  {assistedProcs}
                </div>
              </div>
              <div className="rounded-md border p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="size-2 rounded-full bg-zinc-400" />
                  Manual
                </div>
                <div className="mt-1 font-mono text-base font-semibold tabular">
                  {manualProcs}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-medium text-muted-foreground">
                Boundary violations & manual bottlenecks
              </div>
              {processes
                .filter((p) => Boolean(p.boundaryWarning) || p.mode === "Manual")
                .slice(0, 4)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNavigate("processes")}
                    className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors hover:border-foreground/40 cursor-pointer ${
                      p.boundaryWarning
                        ? "border-dashed border-red-300 bg-red-50/40"
                        : ""
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0 font-medium">
                      {p.boundaryWarning && (
                        <AlertTriangle className="size-3 shrink-0 text-red-600" />
                      )}
                      <span className="truncate">{p.name}</span>
                    </span>
                    <Badge
                      variant="outline"
                      className="shrink-0 font-mono text-[9.5px]"
                    >
                      {p.ownership === "core" ? "Core" : "Edge"}
                    </Badge>
                  </button>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Centralised Core · Systems & Data Health</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("systems")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Open ERD <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">System</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="text-right">Fields</TableHead>
                  <TableHead className="text-right">Filled</TableHead>
                  <TableHead className="pr-4">Health</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {systems.slice(0, 8).map((sys) => {
                  const unownedEdge = integrations.some(
                    (i) =>
                      !i.owner &&
                      (i.sourceId === sys.id || i.targetId === sys.id)
                  );
                  return (
                    <TableRow
                      key={sys.id}
                      onClick={() => onSelectSystem(sys)}
                      className="cursor-pointer"
                    >
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{sys.name}</span>
                          {unownedEdge && (
                            <span title="Has unowned integration">
                              <AlertTriangle className="size-3 text-amber-600" />
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {sys.owner || "Unowned"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular">
                        {sys.totalFields !== null ? sys.totalFields : "n/a"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular">
                        {sys.avgPopulationPct !== null
                          ? `${sys.avgPopulationPct}%`
                          : sys.seatsConnected !== null &&
                              sys.seatsConnected !== undefined
                            ? `${sys.seatsConnected}/${sys.totalSeats || 10}`
                            : "n/a"}
                      </TableCell>
                      <TableCell className="pr-4">
                        <Badge variant={verdictBadgeVariant(sys.verdict)}>
                          {sys.verdict}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* People (Standards Compliance + AI) + Agents Flywheel */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Team · Standards vs. AI Enablement</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("people")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Org Chart <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Person</TableHead>
                  <TableHead className="text-right">
                    CRM Bar ({hygieneTarget}%)
                  </TableHead>
                  <TableHead>Grok AI</TableHead>
                  <TableHead className="pr-4 text-right">Pipeline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {internalPeople.slice(0, 6).map((p) => {
                  const meetsBar =
                    p.hygienePct !== null &&
                    p.hygienePct !== undefined &&
                    p.hygienePct >= (p.hygieneTargetPct || hygieneTarget);
                  return (
                    <TableRow
                      key={p.id}
                      onClick={() => onSelectPerson(p)}
                      className="cursor-pointer"
                    >
                      <TableCell className="pl-4 font-medium">
                        {p.name}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular">
                        {p.hygienePct !== null && p.hygienePct !== undefined ? (
                          <span
                            className={
                              meetsBar
                                ? "font-medium text-emerald-700"
                                : "font-medium text-amber-700"
                            }
                          >
                            {p.hygienePct}%
                          </span>
                        ) : (
                          <span className="text-muted-foreground">n/a</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={aiTierVariant(p.aiTier)}>
                          {p.aiTier}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-xs tabular">
                        {p.openPipelineUsd > 0
                          ? `$${Math.round(p.openPipelineUsd / 1000)}k`
                          : "n/a"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Grok Bot Flywheel & Core Monitors</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("agents")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Flywheel <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Agent</TableHead>
                  <TableHead>Track</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="pr-4 text-right">30d Runs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.slice(0, 6).map((a) => (
                  <TableRow
                    key={a.id}
                    onClick={() => onSelectAgent(a)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        {a.name}
                        {a.promotionCandidate && !a.shared && (
                          <span title="Candidate to graduate to shared team bot">
                            <ArrowUpCircle className="size-3 text-amber-600" />
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {a.track === "direct-central"
                          ? "Direct Core"
                          : a.shared
                            ? "Shared"
                            : "Edge"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={agentOnboardingVariant(a.onboardingStatus)}>
                        {a.onboardingStatus}
                      </Badge>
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
    </div>
  );
}
