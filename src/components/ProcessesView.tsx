import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Grid2x2,
  Layers,
  Table as TableIcon,
  Workflow,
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
import type {
  GtmProcess,
  ProcessMode,
  ProcessOwnership,
} from "@/data/demo-data";

interface ProcessesViewProps {
  processes: GtmProcess[];
  search: string;
  onSelectProcess: (p: GtmProcess) => void;
}

export function processModeVariant(mode: ProcessMode) {
  if (mode === "Automated") return "success";
  if (mode === "Agent-Assisted") return "info";
  return "secondary";
}

export function ownershipLabel(ownership: ProcessOwnership) {
  return ownership === "core" ? "Core" : "Edge";
}

const FUNNEL_STAGES: {
  area: GtmProcess["area"];
  label: string;
  subtitle: string;
}[] = [
  { area: "Inbound", label: "Inbound", subtitle: "Sourcing, signups & routing" },
  { area: "Sales", label: "Sales", subtitle: "Pipeline, prep & coaching" },
  { area: "Deal Desk", label: "Deal Desk", subtitle: "Proposals, approvals & billing" },
  { area: "Post-Sale", label: "Post-Sale", subtitle: "Handoffs, support & renewals" },
];

function isUnownedProcess(p: GtmProcess) {
  return p.owner.toLowerCase().includes("unowned");
}

function sortStageProcesses(items: GtmProcess[]) {
  const rank = (p: GtmProcess) => {
    if (p.boundaryWarning) return 0;
    if (p.mode === "Manual" && isUnownedProcess(p)) return 1;
    if (p.mode === "Manual") return 2;
    if (p.mode === "Agent-Assisted") return 3;
    return 4;
  };
  return [...items].sort(
    (a, b) => rank(a) - rank(b) || (b.runs30d || 0) - (a.runs30d || 0)
  );
}

function StageMixBar({ items }: { items: GtmProcess[] }) {
  const total = Math.max(items.length, 1);
  const auto = items.filter((p) => p.mode === "Automated").length;
  const assisted = items.filter((p) => p.mode === "Agent-Assisted").length;
  const manual = items.filter((p) => p.mode === "Manual").length;

  return (
    <div className="space-y-1">
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
        {auto > 0 && (
          <div
            className="bg-emerald-500"
            style={{ width: `${(auto / total) * 100}%` }}
          />
        )}
        {assisted > 0 && (
          <div
            className="bg-blue-500"
            style={{ width: `${(assisted / total) * 100}%` }}
          />
        )}
        {manual > 0 && (
          <div
            className="bg-amber-400"
            style={{ width: `${(manual / total) * 100}%` }}
          />
        )}
      </div>
      <div className="flex items-center gap-2 font-mono text-[9.5px] text-muted-foreground tabular">
        <span>{auto} auto</span>
        <span>·</span>
        <span>{assisted} assisted</span>
        <span>·</span>
        <span className={manual > 0 ? "font-medium text-amber-700" : ""}>
          {manual} manual
        </span>
      </div>
    </div>
  );
}

function ProcessCard({
  process,
  onClick,
}: {
  process: GtmProcess;
  onClick: () => void;
}) {
  const unowned = isUnownedProcess(process);
  const hasViolation = Boolean(process.boundaryWarning);
  const isManual = process.mode === "Manual";
  const isAuto = process.mode === "Automated";

  const cardStyle =
    unowned || hasViolation
      ? "border-dashed border-red-300 bg-red-50/40 hover:border-red-400"
      : isManual
        ? "border-dashed border-amber-300 bg-amber-50/35 hover:border-amber-400"
        : isAuto
          ? "border-border border-l-2 border-l-emerald-500 bg-background hover:border-foreground/50"
          : "border-border border-l-2 border-l-blue-500 bg-background hover:border-foreground/50";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg border p-3 text-left shadow-2xs transition-all hover:shadow-xs cursor-pointer ${cardStyle}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold leading-snug">{process.name}</div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge variant="outline" className="px-1.5 py-0 text-[9px] font-mono">
            {ownershipLabel(process.ownership)}
          </Badge>
          <Badge
            variant={
              unowned
                ? "danger"
                : isManual
                  ? "warning"
                  : processModeVariant(process.mode)
            }
            className="px-1.5 py-0 text-[9px]"
          >
            {unowned ? "Unowned" : process.mode}
          </Badge>
        </div>
      </div>

      {hasViolation && (
        <div className="mt-1.5 flex items-start gap-1.5 rounded border border-red-200 bg-red-50/80 px-2 py-1 text-[10px] leading-snug text-red-800">
          <AlertTriangle className="mt-0.5 size-3 shrink-0 text-red-600" />
          <span>{process.boundaryWarning}</span>
        </div>
      )}

      {/* Owner + Agent line */}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
        <span
          className={`inline-flex items-center gap-1 ${
            unowned ? "font-medium text-red-700" : "text-muted-foreground"
          }`}
        >
          {unowned && <AlertTriangle className="size-3 shrink-0 text-red-600" />}
          {process.owner}
        </span>

        {process.agentName && (
          <>
            <span className="text-muted-foreground/50">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-foreground">
              <Bot className="size-2.5 text-muted-foreground" />
              {process.agentName}
            </span>
            {process.sharedAgent === false && (
              <Badge variant="warning" className="px-1 py-0 text-[8.5px]">
                Personal
              </Badge>
            )}
          </>
        )}
      </div>

      {/* Footer: Systems chips + 30d runs */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
        <div className="flex flex-wrap gap-1 min-w-0">
          {process.systems.length > 0 ? (
            process.systems.slice(0, 3).map((s) => (
              <span
                key={s}
                className="rounded border bg-background/90 px-1.5 py-0 text-[9px] text-muted-foreground"
              >
                {s}
              </span>
            ))
          ) : (
            <span className="text-[9.5px] text-muted-foreground">
              {process.source || "Internal"}
            </span>
          )}
        </div>
        <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular">
          {process.runs30d !== undefined && process.runs30d > 0
            ? `${process.runs30d}/30d`
            : isManual
              ? "Manual"
              : "Active"}
        </span>
      </div>
    </button>
  );
}

export function ProcessesView({
  processes,
  search,
  onSelectProcess,
}: ProcessesViewProps) {
  const [view, setView] = React.useState<"matrix" | "map" | "table">("matrix");
  const [mode, setMode] = React.useState<"all" | ProcessMode>("all");

  const searchFiltered = processes.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.owner.toLowerCase().includes(q) ||
      p.area.toLowerCase().includes(q) ||
      p.ownership.includes(q) ||
      (p.agentName || "").toLowerCase().includes(q) ||
      p.systems.some((s) => s.toLowerCase().includes(q))
    );
  });

  const filtered = searchFiltered.filter(
    (p) => mode === "all" || p.mode === mode
  );

  const revOpsProcesses = sortStageProcesses(
    filtered.filter((p) => p.area === "RevOps")
  );

  const quadrants = {
    edgeManual: sortStageProcesses(
      filtered.filter((p) => p.ownership === "edge" && p.mode === "Manual")
    ),
    edgeAuto: sortStageProcesses(
      filtered.filter((p) => p.ownership === "edge" && p.mode !== "Manual")
    ),
    coreManual: sortStageProcesses(
      filtered.filter((p) => p.ownership === "core" && p.mode === "Manual")
    ),
    coreAuto: sortStageProcesses(
      filtered.filter((p) => p.ownership === "core" && p.mode !== "Manual")
    ),
  };

  const violationCount = searchFiltered.filter((p) =>
    Boolean(p.boundaryWarning)
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            value={view}
            onValueChange={(v) => setView(v as "matrix" | "map" | "table")}
          >
            <TabsList>
              <TabsTrigger value="matrix" className="gap-1.5">
                <Grid2x2 className="size-3" />
                Core vs. Edge (2×2)
              </TabsTrigger>
              <TabsTrigger value="map" className="gap-1.5">
                <Workflow className="size-3" />
                Lifecycle Map
              </TabsTrigger>
              <TabsTrigger value="table" className="gap-1.5">
                <TableIcon className="size-3" />
                Table ({filtered.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ["all", `All (${searchFiltered.length})`],
                [
                  "Manual",
                  `Manual (${searchFiltered.filter((p) => p.mode === "Manual").length})`,
                ],
                [
                  "Agent-Assisted",
                  `Assisted (${searchFiltered.filter((p) => p.mode === "Agent-Assisted").length})`,
                ],
                [
                  "Automated",
                  `Auto (${searchFiltered.filter((p) => p.mode === "Automated").length})`,
                ],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMode(val)}
                className={`rounded-md border px-2 py-1 text-[11px] transition-colors cursor-pointer ${
                  mode === val
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {violationCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-red-700">
              <AlertTriangle className="size-3" />
              {violationCount} boundary warning{violationCount > 1 ? "s" : ""}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" /> Automated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-blue-500" /> Agent-Assisted
          </span>
        </div>
      </div>

      {/* VIEW 1: 2x2 CORE VS EDGE MATRIX (Decentralized GTM Architecture) */}
      {view === "matrix" && (
        <Card className="overflow-hidden">
          <div
            className="space-y-4 bg-zinc-50/70 p-5"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span className="font-mono uppercase tracking-wider text-foreground">
                Automation × Centralisation Boundary
              </span>
              <span>
                Centralise the core (routing, enrichment, monitoring) ·
                Decentralise the edge (reps + Grok Bots)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Top-Left: Decentralised · Manual */}
              <div className="flex flex-col rounded-lg border bg-background/95 p-3.5 shadow-2xs">
                <div className="flex items-start justify-between gap-2 border-b pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="font-mono text-[9.5px]">
                        Edge · Manual
                      </Badge>
                      <span className="text-xs font-semibold">
                        Traditional Sales Floor
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-muted-foreground">
                      High rep agency, manual admin. Support with personal Grok
                      Bot recipes once standards are set.
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {quadrants.edgeManual.length}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2">
                  {quadrants.edgeManual.length > 0 ? (
                    quadrants.edgeManual.map((p) => (
                      <ProcessCard
                        key={p.id}
                        process={p}
                        onClick={() => onSelectProcess(p)}
                      />
                    ))
                  ) : (
                    <div className="rounded-md border border-dashed px-3 py-4 text-center text-[11px] text-muted-foreground">
                      No manual edge workflows
                    </div>
                  )}
                </div>
              </div>

              {/* Top-Right: Decentralised · Automated (Target Decentralized GTM) */}
              <div className="flex flex-col rounded-lg border border-emerald-300/80 bg-emerald-50/20 p-3.5 shadow-2xs">
                <div className="flex items-start justify-between gap-2 border-b border-emerald-200/70 pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="success" className="font-mono text-[9.5px]">
                        Edge · AI-Powered
                      </Badge>
                      <span className="text-xs font-semibold">
                        Decentralized GTM
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-muted-foreground">
                      High-agency reps owning outcomes, multiplied by personal
                      Grok Bots and orchestrated routines.
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {quadrants.edgeAuto.length}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2">
                  {quadrants.edgeAuto.length > 0 ? (
                    quadrants.edgeAuto.map((p) => (
                      <ProcessCard
                        key={p.id}
                        process={p}
                        onClick={() => onSelectProcess(p)}
                      />
                    ))
                  ) : (
                    <div className="rounded-md border border-dashed px-3 py-4 text-center text-[11px] text-muted-foreground">
                      No AI-assisted edge workflows yet
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom-Left: Centralised · Manual */}
              <div className="flex flex-col rounded-lg border border-amber-300/80 bg-amber-50/20 p-3.5 shadow-2xs">
                <div className="flex items-start justify-between gap-2 border-b border-amber-200/70 pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="warning" className="font-mono text-[9.5px]">
                        Core · Manual
                      </Badge>
                      <span className="text-xs font-semibold">
                        RevOps Bottleneck
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-muted-foreground">
                      Ticket queues, brittle ownerless central apps, and manual
                      ops work. Decentralise edge items or automate core ones.
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {quadrants.coreManual.length}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2">
                  {quadrants.coreManual.length > 0 ? (
                    quadrants.coreManual.map((p) => (
                      <ProcessCard
                        key={p.id}
                        process={p}
                        onClick={() => onSelectProcess(p)}
                      />
                    ))
                  ) : (
                    <div className="rounded-md border border-dashed px-3 py-4 text-center text-[11px] text-muted-foreground">
                      No manual core bottlenecks
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom-Right: Centralised · Automated */}
              <div className="flex flex-col rounded-lg border bg-background/95 p-3.5 shadow-2xs">
                <div className="flex items-start justify-between gap-2 border-b pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="info" className="font-mono text-[9.5px]">
                        Core · Automated
                      </Badge>
                      <span className="text-xs font-semibold">
                        Systems-Led Core
                      </span>
                    </div>
                    <p className="mt-1 text-[10.5px] text-muted-foreground">
                      Essential for inbound routing, enrichment, warehouse
                      models, and shared ops monitors — never force onto rep
                      edge workflows.
                    </p>
                  </div>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    {quadrants.coreAuto.length}
                  </Badge>
                </div>
                <div className="mt-3 space-y-2">
                  {quadrants.coreAuto.length > 0 ? (
                    quadrants.coreAuto.map((p) => (
                      <ProcessCard
                        key={p.id}
                        process={p}
                        onClick={() => onSelectProcess(p)}
                      />
                    ))
                  ) : (
                    <div className="rounded-md border border-dashed px-3 py-4 text-center text-[11px] text-muted-foreground">
                      No automated core workflows
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* VIEW 2: GTM LIFECYCLE MAP */}
      {view === "map" && (
        <Card className="overflow-hidden">
          <div
            className="space-y-6 bg-zinc-50/70 p-5"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {FUNNEL_STAGES.map((stage, idx) => {
                const items = sortStageProcesses(
                  filtered.filter((p) => p.area === stage.area)
                );
                return (
                  <div key={stage.area} className="flex flex-col space-y-2.5">
                    <div className="rounded-lg border bg-background p-3 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold">
                            {stage.label}
                          </span>
                          <Badge
                            variant="secondary"
                            className="px-1.5 py-0 font-mono text-[10px]"
                          >
                            {items.length}
                          </Badge>
                        </div>
                        {idx < FUNNEL_STAGES.length - 1 && (
                          <ArrowRight className="hidden size-3.5 shrink-0 text-muted-foreground/60 xl:block" />
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {stage.subtitle}
                      </div>
                      <div className="mt-2">
                        <StageMixBar items={items} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {items.length > 0 ? (
                        items.map((p) => (
                          <ProcessCard
                            key={p.id}
                            process={p}
                            onClick={() => onSelectProcess(p)}
                          />
                        ))
                      ) : (
                        <div className="rounded-lg border border-dashed bg-background/70 px-3 py-4 text-center text-[11px] text-muted-foreground">
                          No matching processes
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-dashed pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <Layers className="size-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold">
                    RevOps & Data Foundation
                  </span>
                  <Badge
                    variant="secondary"
                    className="px-1.5 py-0 font-mono text-[10px]"
                  >
                    {revOpsProcesses.length}
                  </Badge>
                  <span className="text-[10.5px] text-muted-foreground">
                    Supporting Inbound, Sales, Deal Desk & Post-Sale
                  </span>
                </div>
                <div className="w-48">
                  <StageMixBar items={revOpsProcesses} />
                </div>
              </div>

              {revOpsProcesses.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {revOpsProcesses.map((p) => (
                    <ProcessCard
                      key={p.id}
                      process={p}
                      onClick={() => onSelectProcess(p)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed bg-background/70 px-3 py-4 text-center text-[11px] text-muted-foreground">
                  No matching RevOps processes
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* VIEW 3: TABLE */}
      {view === "table" && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Process</TableHead>
                  <TableHead>Boundary</TableHead>
                  <TableHead>Area</TableHead>
                  <TableHead>Execution</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead className="pr-4 text-right">30d Runs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => onSelectProcess(p)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-1.5 font-medium">
                        {p.boundaryWarning && (
                          <AlertTriangle className="size-3.5 shrink-0 text-red-600" />
                        )}
                        <span>{p.name}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {p.cadence || p.source || ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {ownershipLabel(p.ownership)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal">
                        {p.area}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={processModeVariant(p.mode)}>
                        {p.mode}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className={
                        isUnownedProcess(p)
                          ? "font-medium text-red-700"
                          : "text-muted-foreground"
                      }
                    >
                      {p.owner}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {p.agentName ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span>{p.agentName}</span>
                          {p.sharedAgent === false && (
                            <Badge
                              variant="warning"
                              className="text-[9px] px-1 py-0"
                            >
                              Personal
                            </Badge>
                          )}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </TableCell>
                    <TableCell className="pr-4 text-right font-mono text-xs tabular">
                      {p.runs30d !== undefined ? p.runs30d : "n/a"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
