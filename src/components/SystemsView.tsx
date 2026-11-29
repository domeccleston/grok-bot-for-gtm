import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Link2,
  User,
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
  FieldStatus,
  GtmSystem,
  SchemaVerdict,
  SystemIntegration,
} from "@/data/demo-data";

interface SystemsViewProps {
  systems: GtmSystem[];
  integrations: SystemIntegration[];
  search: string;
  onSelectSystem: (sys: GtmSystem) => void;
  onSelectIntegration: (integration: SystemIntegration) => void;
}

export function fieldDotColor(status: FieldStatus) {
  if (status === "Trusted") return "bg-emerald-500";
  if (status === "Untrusted") return "bg-amber-500";
  if (status === "Deprecated") return "bg-red-500";
  return "bg-zinc-400";
}

export function fieldBadgeVariant(status: FieldStatus) {
  if (status === "Trusted") return "success";
  if (status === "Untrusted") return "warning";
  if (status === "Deprecated") return "danger";
  return "secondary";
}

export function verdictBadgeVariant(verdict: SchemaVerdict) {
  if (verdict === "Lean") return "success";
  if (verdict === "Healthy") return "info";
  if (verdict === "Excessive" || verdict === "Degraded") return "danger";
  if (verdict === "Overlap" || verdict === "Unconnected") return "warning";
  return "secondary";
}

/** Dynamic 3x2 ERD grid layout (1040 x 580 canvas with 136px horizontal gaps so connector pills never touch cards) */
const CANVAS_W = 1040;
const CANVAS_H = 580;
const COL_X = [18, 398, 778];
const ROW_Y = [20, 334];
const NODE_W = 244;
const NODE_H = 226;

function boxForSystem(sys: GtmSystem) {
  if (!sys.pos) return null;
  return {
    x: COL_X[sys.pos.col] ?? 18,
    y: ROW_Y[sys.pos.row] ?? 20,
    w: NODE_W,
    h: NODE_H,
  };
}

function getConnectorGeometry(
  src: GtmSystem | undefined,
  dst: GtmSystem | undefined
) {
  if (!src || !dst || !src.pos || !dst.pos) return null;
  const s = boxForSystem(src)!;
  const d = boxForSystem(dst)!;

  const sCx = s.x + s.w / 2;
  const sCy = s.y + s.h / 2;
  const dCx = d.x + d.w / 2;
  const dCy = d.y + d.h / 2;

  let x1 = sCx;
  let y1 = sCy;
  let x2 = dCx;
  let y2 = dCy;

  // Same row -> connect left/right sides (or arched channel if skipping middle column)
  if (src.pos.row === dst.pos.row) {
    if (Math.abs(src.pos.col - dst.pos.col) === 1) {
      if (s.x < d.x) {
        x1 = s.x + s.w;
        x2 = d.x;
      } else {
        x1 = s.x;
        x2 = d.x + d.w;
      }
      return {
        path: `M ${x1} ${y1} L ${x2} ${y2}`,
        labelX: (x1 + x2) / 2,
        labelY: (y1 + y2) / 2,
      };
    }
    const arcY = s.y + s.h + 16;
    const path = `M ${sCx} ${s.y + s.h} Q ${(sCx + dCx) / 2} ${arcY + 12}, ${dCx} ${d.y + d.h}`;
    return {
      path,
      labelX: (sCx + dCx) / 2,
      labelY: arcY,
    };
  }

  // Same column -> connect top/bottom
  if (src.pos.col === dst.pos.col) {
    if (s.y < d.y) {
      y1 = s.y + s.h;
      y2 = d.y;
    } else {
      y1 = s.y;
      y2 = d.y + d.h;
    }
    return {
      path: `M ${x1} ${y1} L ${x2} ${y2}`,
      labelX: (x1 + x2) / 2,
      labelY: (y1 + y2) / 2,
    };
  }

  // Diagonal -> smooth curve through middle channel (y = 290)
  const channelY = 290;
  y1 = s.y > d.y ? s.y : s.y + s.h;
  y2 = s.y > d.y ? d.y + d.h : d.y;
  if (dst.pos.col === 1 && src.pos.col === 0) x2 = d.x + d.w * 0.24;
  if (dst.pos.col === 1 && src.pos.col === 2) x2 = d.x + d.w * 0.76;
  if (src.pos.col === 1 && dst.pos.col === 2) x1 = s.x + s.w * 0.76;
  if (src.pos.col === 1 && dst.pos.col === 0) x1 = s.x + s.w * 0.24;

  const path = `M ${x1} ${y1} C ${x1} ${channelY}, ${x2} ${channelY}, ${x2} ${y2}`;
  return {
    path,
    labelX: (x1 + x2) / 2,
    labelY: channelY,
  };
}

export function SystemsView({
  systems,
  integrations,
  search,
  onSelectSystem,
  onSelectIntegration,
}: SystemsViewProps) {
  const [subview, setSubview] = React.useState<
    "erd" | "systems" | "integrations"
  >("erd");
  const [hoveredEdgeId, setHoveredEdgeId] = React.useState<string | null>(null);

  const systemById = Object.fromEntries(systems.map((s) => [s.id, s]));
  const unownedCount = integrations.filter((i) => !i.owner).length;

  const filteredSystems = systems.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.owner || "").toLowerCase().includes(q)
    );
  });

  const filteredIntegrations = integrations.filter((i) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const src = systemById[i.sourceId]?.name || "";
    const dst = systemById[i.targetId]?.name || "";
    return (
      i.label.toLowerCase().includes(q) ||
      src.toLowerCase().includes(q) ||
      dst.toLowerCase().includes(q) ||
      (i.owner || "unowned").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={subview}
          onValueChange={(v) =>
            setSubview(v as "erd" | "systems" | "integrations")
          }
        >
          <TabsList>
            <TabsTrigger value="erd">ERD & Data Model</TabsTrigger>
            <TabsTrigger value="systems">Systems ({systems.length})</TabsTrigger>
            <TabsTrigger value="integrations">
              Integrations ({integrations.length})
              {unownedCount > 0 && (
                <span className="ml-1.5 inline-flex size-4 items-center justify-center rounded-full bg-amber-100 font-mono text-[10px] text-amber-700">
                  {unownedCount}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {subview === "erd" && (
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            {(
              ["Trusted", "Untrusted", "Unused", "Deprecated"] as FieldStatus[]
            ).map((st) => (
              <span key={st} className="inline-flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${fieldDotColor(st)}`} />
                {st}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
              <AlertTriangle className="size-3" />
              Unowned integration ({unownedCount})
            </span>
          </div>
        )}
      </div>

      {subview === "erd" && (
        <Card className="overflow-hidden">
          <div
            className="relative overflow-x-auto bg-zinc-50/70 p-4"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div
              className="relative mx-auto"
              style={{ width: CANVAS_W, height: CANVAS_H }}
            >
              {/* SVG Integration Edges */}
              <svg
                width={CANVAS_W}
                height={CANVAS_H}
                className="pointer-events-none absolute inset-0"
              >
                <defs>
                  <marker
                    id="arrow-ok"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#a1a1aa" />
                  </marker>
                  <marker
                    id="arrow-warn"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#d97706" />
                  </marker>
                  <marker
                    id="arrow-danger"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#dc2626" />
                  </marker>
                </defs>
                {integrations.map((edge) => {
                  const geom = getConnectorGeometry(
                    systemById[edge.sourceId],
                    systemById[edge.targetId]
                  );
                  if (!geom) return null;
                  const unowned = !edge.owner;
                  const degraded = edge.status === "Degraded";
                  const hovered = hoveredEdgeId === edge.id;
                  return (
                    <path
                      key={edge.id}
                      d={geom.path}
                      fill="none"
                      stroke={
                        degraded
                          ? "#dc2626"
                          : unowned
                            ? "#d97706"
                            : hovered
                              ? "#18181b"
                              : "#a1a1aa"
                      }
                      strokeWidth={
                        hovered ? 2.2 : degraded || unowned ? 1.8 : 1.4
                      }
                      strokeDasharray={unowned || degraded ? "5 4" : undefined}
                      markerEnd={
                        degraded
                          ? "url(#arrow-danger)"
                          : unowned
                            ? "url(#arrow-warn)"
                            : "url(#arrow-ok)"
                      }
                    />
                  );
                })}
              </svg>

              {/* Clickable Integration Pills on Edges */}
              {integrations.map((edge) => {
                const geom = getConnectorGeometry(
                  systemById[edge.sourceId],
                  systemById[edge.targetId]
                );
                if (!geom) return null;
                const unowned = !edge.owner;
                const degraded = edge.status === "Degraded";
                return (
                  <button
                    key={edge.id}
                    type="button"
                    onMouseEnter={() => setHoveredEdgeId(edge.id)}
                    onMouseLeave={() => setHoveredEdgeId(null)}
                    onClick={() => onSelectIntegration(edge)}
                    style={{
                      left: geom.labelX,
                      top: geom.labelY,
                      transform: "translate(-50%, -50%)",
                    }}
                    className={`absolute z-10 flex flex-col items-center rounded-md border px-2 py-0.5 text-[10px] leading-tight font-medium shadow-xs transition-all cursor-pointer whitespace-nowrap ${
                      degraded
                        ? "border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
                        : unowned
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-border bg-background text-foreground hover:border-foreground"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {degraded ? (
                        <AlertTriangle className="size-2.5 text-red-600" />
                      ) : unowned ? (
                        <AlertTriangle className="size-2.5 text-amber-600" />
                      ) : (
                        <Link2 className="size-2.5 text-muted-foreground" />
                      )}
                      <span>{edge.mechanism}</span>
                    </span>
                    {unowned && (
                      <span className="font-mono text-[8.5px] uppercase tracking-wide text-amber-700">
                        Unowned
                      </span>
                    )}
                  </button>
                );
              })}

              {/* System ERD Cards (Only nodes positioned on the 3x2 ERD canvas) */}
              {systems
                .filter((sys) => Boolean(sys.pos))
                .map((sys) => {
                  const box = boxForSystem(sys);
                  if (!box) return null;
                  const primaryEntity = sys.entities[0];
                  const previewFields =
                    sys.previewFieldsOverride?.slice(0, 5) ||
                    primaryEntity?.fields.slice(0, 5) ||
                    [];
                  const signals = sys.observedSignals || [];
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => onSelectSystem(sys)}
                      style={{
                        left: box.x,
                        top: box.y,
                        width: box.w,
                        height: box.h,
                      }}
                      className={`absolute flex flex-col overflow-hidden rounded-lg border bg-background text-left shadow-xs transition-all hover:border-foreground/50 hover:shadow-md cursor-pointer ${
                        sys.verdict === "Excessive" ||
                        sys.verdict === "Degraded"
                          ? "border-red-300"
                          : sys.verdict === "Unconnected" ||
                              sys.verdict === "Overlap"
                            ? "border-amber-300"
                            : "border-border"
                      }`}
                    >
                      {/* ERD Entity Header */}
                      <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Database className="size-3.5 shrink-0 text-muted-foreground" />
                          <div className="truncate">
                            <span className="text-xs font-semibold">
                              {sys.name}
                            </span>
                            <span className="ml-1.5 text-[10px] text-muted-foreground">
                              {sys.category}
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant={verdictBadgeVariant(sys.verdict)}
                          className="px-1.5 py-0 text-[10px]"
                        >
                          {sys.verdict}
                        </Badge>
                      </div>

                      {/* Owner + Field Count / Seat Strip */}
                      <div className="flex items-center justify-between gap-2 border-b px-3 py-1.5 text-[10px] text-muted-foreground">
                        <span className="inline-flex min-w-0 items-center gap-1">
                          <User className="size-2.5 shrink-0" />
                          <span className="truncate">
                            {sys.owner || "Unowned"}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono tabular whitespace-nowrap">
                          {sys.totalFields !== null
                            ? `${sys.totalFields} fields${sys.avgPopulationPct !== null ? ` · ${sys.avgPopulationPct}%` : ""}`
                            : sys.seatsConnected !== null &&
                                sys.seatsConnected !== undefined
                              ? `${sys.seatsConnected}/${sys.totalSeats || 10} seats`
                              : "No schema"}
                        </span>
                      </div>

                      {/* Live Schema Fields OR Observed Signals */}
                      <div className="flex-1 divide-y divide-border/60 overflow-hidden px-3 py-1">
                        {previewFields.length > 0 ? (
                          previewFields.map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between py-1 text-[11px]"
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className={`size-1.5 shrink-0 rounded-full ${fieldDotColor(f.status)}`}
                                />
                                <span
                                  className={`font-mono truncate ${
                                    f.status === "Deprecated"
                                      ? "line-through text-muted-foreground"
                                      : f.status === "Unused"
                                        ? "text-muted-foreground"
                                        : "text-foreground"
                                  }`}
                                >
                                  {f.name}
                                </span>
                              </span>
                              <span className="ml-2 shrink-0 font-mono text-[10px] text-muted-foreground tabular">
                                {f.populationPct !== null
                                  ? `${f.populationPct}%`
                                  : f.type}
                              </span>
                            </div>
                          ))
                        ) : (
                          signals.slice(0, 4).map((sig) => (
                            <div
                              key={sig.label}
                              className="flex items-center justify-between gap-2 py-1.5 text-[11px]"
                            >
                              <span className="truncate text-muted-foreground">
                                {sig.label}
                              </span>
                              <span className="shrink-0 font-mono text-[10px] text-foreground tabular">
                                {sig.meta}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </Card>
      )}

      {subview === "systems" && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">System</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="text-right">Fields</TableHead>
                  <TableHead className="text-right">Avg Filled</TableHead>
                  <TableHead>Schema Health</TableHead>
                  <TableHead className="pr-4">Assessment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSystems.map((sys) => (
                  <TableRow
                    key={sys.id}
                    onClick={() => onSelectSystem(sys)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4 font-medium">
                      {sys.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {sys.category}
                    </TableCell>
                    <TableCell>
                      {sys.owner || <Badge variant="warning">Unowned</Badge>}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular">
                      {sys.totalFields !== null ? sys.totalFields : "n/a"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular">
                      {sys.avgPopulationPct !== null
                        ? `${sys.avgPopulationPct}%`
                        : sys.seatsConnected !== null &&
                            sys.seatsConnected !== undefined
                          ? `${sys.seatsConnected}/${sys.totalSeats || 10} seats`
                          : "n/a"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={verdictBadgeVariant(sys.verdict)}>
                        {sys.verdict}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-4 text-xs text-muted-foreground">
                      {sys.verdictSummary}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {subview === "integrations" && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Connection</TableHead>
                  <TableHead>Data Flow</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Mechanism</TableHead>
                  <TableHead>Cadence</TableHead>
                  <TableHead className="text-right pr-4">Mappings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredIntegrations.map((edge) => (
                  <TableRow
                    key={edge.id}
                    onClick={() => onSelectIntegration(edge)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        {systemById[edge.sourceId]?.name || edge.sourceId}
                        <ArrowRight className="size-3 text-muted-foreground" />
                        {systemById[edge.targetId]?.name || edge.targetId}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {edge.label}
                    </TableCell>
                    <TableCell>
                      {edge.owner ? (
                        <span>{edge.owner}</span>
                      ) : (
                        <Badge variant="warning">
                          <AlertTriangle className="size-3" />
                          No owner
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal">
                        {edge.mechanism} · {edge.direction}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {edge.cadence}
                    </TableCell>
                    <TableCell className="pr-4 text-right font-mono text-xs tabular">
                      {edge.mappings.length} fields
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
