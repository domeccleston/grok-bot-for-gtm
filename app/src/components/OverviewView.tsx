import { AlertTriangle, ArrowUpRight } from "lucide-react";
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
import {
  aiTierVariant,
  personOnboardingVariant,
} from "@/components/PeopleView";
import { agentOnboardingVariant } from "@/components/AgentsView";
import { verdictBadgeVariant } from "@/components/SystemsView";
import type {
  GtmAgent,
  GtmPerson,
  GtmProcess,
  GtmSystem,
  SystemIntegration,
} from "@/data/demo-data";

interface OverviewViewProps {
  people: GtmPerson[];
  agents: GtmAgent[];
  processes: GtmProcess[];
  systems: GtmSystem[];
  integrations: SystemIntegration[];
  onNavigate: (
    tab: "overview" | "skills" | "people" | "agents" | "processes" | "systems"
  ) => void;
  onSelectSystem: (sys: GtmSystem) => void;
  onSelectAgent: (agent: GtmAgent) => void;
  onSelectPerson: (person: GtmPerson) => void;
}

export function OverviewView({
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
  const prodAgents = agents.filter(
    (a) => a.onboardingStatus === "Production"
  ).length;
  const automatedProcs = processes.filter((p) => p.mode === "Automated").length;
  const assistedProcs = processes.filter(
    (p) => p.mode === "Agent-Assisted"
  ).length;
  const manualProcs = processes.filter((p) => p.mode === "Manual").length;
  const totalProcsSafe = Math.max(processes.length, 1);
  const unownedIntegrations = integrations.filter((i) => !i.owner).length;
  const flaggedSystems = systems.filter(
    (s) => s.verdict === "Degraded" || s.verdict === "Excessive"
  ).length;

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
              <Badge variant="info" className="px-1.5 py-0 text-[10px]">
                {prodAgents} prod
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {agents.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {agents.length - prodAgents} onboarding / pilot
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
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                {processes.length > 0
                  ? `${Math.round(((automatedProcs + assistedProcs) / totalProcsSafe) * 100)}% AI`
                  : "0% AI"}
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular">
                {processes.length}
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground tabular">
                {automatedProcs} auto · {assistedProcs} assisted · {manualProcs}{" "}
                manual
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

      {/* Process Automation Bar + Systems Health */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle>Process Automation Mix</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("processes")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Processes <ArrowUpRight className="size-3" />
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
                Remaining manual processes
              </div>
              {processes.filter((p) => p.mode === "Manual").length > 0 ? (
                processes
                  .filter((p) => p.mode === "Manual")
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {p.owner}
                      </span>
                    </div>
                  ))
              ) : (
                <div className="rounded-md border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
                  No manual processes logged.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Systems & Data Model Health</CardTitle>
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

      {/* People + Agents */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Team & AI Enablement</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("people")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              All people <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Person</TableHead>
                  <TableHead className="text-right">Tenure</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>AI</TableHead>
                  <TableHead className="pr-4 text-right">Pipeline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {internalPeople.slice(0, 6).map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => onSelectPerson(p)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4 font-medium">{p.name}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular text-muted-foreground">
                      {p.tenureDays !== null ? `${p.tenureDays}d` : "n/a"}
                    </TableCell>
                    <TableCell>
                      {p.onboardingStatus ? (
                        <Badge
                          variant={personOnboardingVariant(p.onboardingStatus)}
                        >
                          {p.onboardingStatus}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Unset
                        </span>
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
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle>Team Agents & Onboarding</CardTitle>
            <button
              type="button"
              onClick={() => onNavigate("agents")}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              All agents <ArrowUpRight className="size-3" />
            </button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Agent</TableHead>
                  <TableHead className="text-right">Tenure</TableHead>
                  <TableHead>Onboarding</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="pr-4 text-right">30d Runs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.slice(0, 5).map((a) => (
                  <TableRow
                    key={a.id}
                    onClick={() => onSelectAgent(a)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4 font-medium">{a.name}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular text-muted-foreground">
                      {a.tenureDays !== null ? `${a.tenureDays}d` : "n/a"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={agentOnboardingVariant(a.onboardingStatus)}>
                        {a.onboardingStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {a.owner}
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
