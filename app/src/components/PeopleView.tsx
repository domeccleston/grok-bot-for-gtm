import * as React from "react";
import { GitFork, Table as TableIcon } from "lucide-react";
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
import {
  formatUsd,
  type AiAdoptionTier,
  type GtmPerson,
  type PersonOnboarding,
} from "@/data/demo-data";

interface PeopleViewProps {
  people: GtmPerson[];
  search: string;
  onSelectPerson: (p: GtmPerson) => void;
}

export function personOnboardingVariant(status: PersonOnboarding | null) {
  if (status === "Onboarded") return "success";
  if (status === "Ramping") return "info";
  if (status === "New Hire") return "warning";
  return "secondary";
}

export function aiTierVariant(tier: AiAdoptionTier) {
  if (tier === "High") return "success";
  if (tier === "Medium") return "info";
  return "warning";
}

function OrgPersonCard({
  person,
  onClick,
  isRoot = false,
  isExternal = false,
}: {
  person: GtmPerson;
  onClick: () => void;
  isRoot?: boolean;
  isExternal?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-[236px] shrink-0 rounded-lg border bg-background p-3 text-left shadow-xs transition-all hover:border-foreground/50 hover:shadow-sm cursor-pointer ${
        isExternal
          ? "border-dashed border-zinc-300 bg-zinc-50/70"
          : isRoot
            ? "border-foreground/30 ring-1 ring-foreground/5"
            : "border-border"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[10px] font-semibold">
          {person.initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold leading-tight">
            {person.name}
          </div>
          <div className="truncate text-[10.5px] text-muted-foreground">
            {person.role || person.grokRole || "Role not set"}
          </div>
        </div>
      </div>

      {/* Live Metrics Row */}
      <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t pt-2 text-[11px]">
        <div className="min-w-0 truncate font-mono tabular">
          {person.openPipelineUsd > 0 || person.closedWonUsd > 0 ? (
            <>
              <span className="font-medium text-foreground">
                {formatUsd(person.openPipelineUsd)}
              </span>
              <span className="text-muted-foreground">
                {" "}
                · {formatUsd(person.closedWonUsd)} won
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">
              {person.dealContext || "No CRM deals"}
            </span>
          )}
        </div>
        {person.dealContext &&
          (person.openPipelineUsd > 0 || person.closedWonUsd > 0) && (
            <span className="shrink-0 font-mono text-[9px] text-muted-foreground">
              {person.dealContext}
            </span>
          )}
      </div>

      {/* Live AI Usage + Onboarding Status / Tenure */}
      <div className="mt-1.5 flex items-center justify-between gap-1.5">
        <Badge
          variant={aiTierVariant(person.aiTier)}
          className="px-1.5 py-0 text-[10px]"
        >
          {person.aiTier} · {person.aiActionsPerWeek.toLocaleString()}/wk
        </Badge>
        <div className="flex items-center gap-1.5">
          {person.tenureDays !== null && (
            <span className="font-mono text-[10px] text-muted-foreground tabular">
              {person.tenureDays}d
            </span>
          )}
          {isExternal ? (
            <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
              External
            </Badge>
          ) : (
            person.onboardingStatus && (
              <Badge
                variant={personOnboardingVariant(person.onboardingStatus)}
                className="px-1.5 py-0 text-[9px]"
              >
                {person.onboardingStatus}
              </Badge>
            )
          )}
        </div>
      </div>

      {person.ownedAgents.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 border-t pt-1.5">
          {person.ownedAgents.map((a) => (
            <Badge
              key={a}
              variant="outline"
              className="px-1.5 py-0 text-[9px] font-normal"
            >
              Bot: {a}
            </Badge>
          ))}
        </div>
      )}
    </button>
  );
}

export function PeopleView({
  people,
  search,
  onSelectPerson,
}: PeopleViewProps) {
  const [view, setView] = React.useState<"org" | "table">("org");

  const filtered = people.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.role || "").toLowerCase().includes(q) ||
      p.processes.some((pr) => pr.toLowerCase().includes(q))
    );
  });

  // Separate internal org tree from External Advisors and Unassigned workspace members
  const externalPeople = filtered.filter((p) => p.group === "External");
  const unassignedPeople = filtered.filter(
    (p) => p.group === "Unassigned" && !p.reportsTo
  );
  const internalPeople = filtered.filter(
    (p) =>
      p.group !== "External" && !(p.group === "Unassigned" && !p.reportsTo)
  );

  const internalNames = new Set(internalPeople.map((p) => p.name));
  const roots = internalPeople.filter(
    (p) =>
      !p.reportsTo || !internalNames.has(p.reportsTo) || p.reportsTo === p.name
  );

  const childrenOf = (managerName: string) =>
    internalPeople.filter(
      (p) => p.reportsTo === managerName && p.name !== managerName
    );

  const primaryRoots = roots.filter((r) => childrenOf(r.name).length > 0);
  const peerRoots =
    primaryRoots.length > 0
      ? roots.filter((r) => childrenOf(r.name).length === 0)
      : [];
  const renderedRoots = primaryRoots.length > 0 ? primaryRoots : roots;

  const renderOrgNode = (
    person: GtmPerson,
    depth = 0,
    peers: GtmPerson[] = []
  ): React.ReactNode => {
    const reports = childrenOf(person.name);
    const sortedReports = [...reports].sort(
      (a, b) => childrenOf(b.name).length - childrenOf(a.name).length
    );

    return (
      <div key={person.id} className="flex flex-col items-center">
        {depth === 0 && peers.length > 0 ? (
          <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center">
            <div />
            <OrgPersonCard
              person={person}
              onClick={() => onSelectPerson(person)}
              isRoot
            />
            <div className="flex items-center">
              <div className="h-px w-7 border-t border-dashed border-border" />
              <div className="flex items-center gap-3">
                {peers.map((peer) => (
                  <OrgPersonCard
                    key={peer.id}
                    person={peer}
                    onClick={() => onSelectPerson(peer)}
                    isRoot
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <OrgPersonCard
            person={person}
            onClick={() => onSelectPerson(person)}
            isRoot={depth === 0}
          />
        )}

        {sortedReports.length > 0 && (
          <>
            <div className="h-5 w-px bg-border" />
            <div className="flex flex-nowrap items-start justify-center">
              {sortedReports.map((child, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === sortedReports.length - 1;
                const isOnly = sortedReports.length === 1;
                return (
                  <div
                    key={child.id}
                    className="relative flex flex-col items-center px-2 pt-5"
                  >
                    {!isOnly && (
                      <div
                        className={`pointer-events-none absolute top-0 h-px bg-border ${
                          isFirst
                            ? "left-1/2 right-0"
                            : isLast
                              ? "left-0 right-1/2"
                              : "left-0 right-0"
                        }`}
                      />
                    )}
                    <div className="pointer-events-none absolute top-0 left-1/2 h-5 w-px -translate-x-1/2 bg-border" />
                    {renderOrgNode(child, depth + 1)}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={view}
          onValueChange={(v) => setView(v as "org" | "table")}
        >
          <TabsList>
            <TabsTrigger value="org" className="gap-1.5">
              <GitFork className="size-3" />
              Org Chart
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-1.5">
              <TableIcon className="size-3" />
              Table ({filtered.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <span className="font-mono text-[11px] text-muted-foreground">
          Click any person to edit role, manager, tenure, or onboarding
        </span>
      </div>

      {view === "org" && (
        <Card className="overflow-hidden">
          <div
            className="overflow-x-auto bg-zinc-50/70 p-6"
            style={{
              backgroundImage: "radial-gradient(#e4e4e7 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <div className="space-y-8">
              <div className="flex flex-col items-center gap-8">
                {renderedRoots.map((root, idx) =>
                  renderOrgNode(root, 0, idx === 0 ? peerRoots : [])
                )}
              </div>

              {(externalPeople.length > 0 || unassignedPeople.length > 0) && (
                <div className="flex flex-wrap justify-center gap-8 border-t border-dashed pt-6">
                  {externalPeople.length > 0 && (
                    <div className="flex flex-col items-center">
                      <div className="mb-3 rounded-full border bg-background px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        External Advisors ({externalPeople.length})
                      </div>
                      <div className="flex flex-wrap justify-center gap-3">
                        {externalPeople.map((p) => (
                          <OrgPersonCard
                            key={p.id}
                            person={p}
                            onClick={() => onSelectPerson(p)}
                            isExternal
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {unassignedPeople.length > 0 && (
                    <div className="flex flex-col items-center">
                      <div className="mb-3 rounded-full border bg-background px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Other Workspace Members · Role TBC (
                        {unassignedPeople.length})
                      </div>
                      <div className="flex flex-wrap justify-center gap-3">
                        {unassignedPeople.map((p) => (
                          <OrgPersonCard
                            key={p.id}
                            person={p}
                            onClick={() => onSelectPerson(p)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {view === "table" && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Person</TableHead>
                  <TableHead>Reports To</TableHead>
                  <TableHead className="text-right">Tenure</TableHead>
                  <TableHead>Onboarding</TableHead>
                  <TableHead className="text-right">CRM Outcomes</TableHead>
                  <TableHead>Grok AI Usage</TableHead>
                  <TableHead className="pr-4">Processes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => onSelectPerson(p)}
                    className="cursor-pointer"
                  >
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-6 items-center justify-center rounded-full bg-secondary font-mono text-[10px] font-medium">
                          {p.initials}
                        </span>
                        <div>
                          <div className="font-medium leading-tight">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {p.role || p.grokRole || "Not set"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {p.reportsTo || "Top level"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular text-muted-foreground">
                      {p.tenureDays !== null ? `${p.tenureDays}d` : "Not set"}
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
                          Not set
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular">
                      {p.openPipelineUsd > 0 || p.closedWonUsd > 0 ? (
                        <div>
                          <span className="font-medium text-foreground">
                            {formatUsd(p.openPipelineUsd)} open
                          </span>
                          <div className="text-[10px] text-muted-foreground">
                            {formatUsd(p.closedWonUsd)} won
                            {p.winRatePct !== null
                              ? ` · ${p.winRatePct}% win`
                              : ""}
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">0 deals</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={aiTierVariant(p.aiTier)}>
                          {p.aiTier}
                        </Badge>
                        <span className="font-mono text-[11px] text-muted-foreground tabular">
                          {p.aiActionsPerWeek.toLocaleString()}/wk
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="pr-4">
                      <div className="flex flex-wrap gap-1">
                        {p.processes.length > 0 ? (
                          <>
                            {p.processes.slice(0, 2).map((pr) => (
                              <Badge
                                key={pr}
                                variant="outline"
                                className="font-normal text-[10px] px-1.5 py-0"
                              >
                                {pr}
                              </Badge>
                            ))}
                            {p.processes.length > 2 && (
                              <Badge
                                variant="secondary"
                                className="font-mono text-[10px] px-1.5 py-0"
                              >
                                +{p.processes.length - 2}
                              </Badge>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            None logged
                          </span>
                        )}
                      </div>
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
