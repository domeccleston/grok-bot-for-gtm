export type AdapterLayer = "agents" | "crm" | "core-data" | "comms" | "calls";

export interface PullContext {
  env: Record<string, string | undefined>;
  repoRoot: string;
  snapshotsDir: string;
  log: (msg: string) => void;
}

export interface AdapterContribution {
  teamName?: string;
  attioWorkspace?: string;
  dealsCount?: number;
  crmSeatsAssigned?: number;
  totalBots?: number;
  members?: Array<{
    id: string;
    name: string;
    email?: string;
    grokRole?: string;
    events30d?: number;
    inCrmWorkspace?: boolean;
  }>;
  repOutcomes?: Record<
    string,
    {
      openDeals: number;
      openPipelineUsd: number;
      wonDeals: number;
      closedWonUsd: number;
      lostDeals: number;
      missingNextStep: number;
      missingCloseDate: number;
      staleDeals?: number;
    }
  >;
  agents?: Array<Record<string, unknown>>;
  processes?: Array<Record<string, unknown>>;
  systems?: Array<Record<string, unknown>>;
  integrations?: Array<Record<string, unknown>>;
  pluginSeatsById?: Record<
    string,
    { seats: number; title: string; category: string }
  >;
}

export interface GtmAdapter {
  id: string;
  name: string;
  layer: AdapterLayer;
  snapshotFile: string;
  isConfigured(env: Record<string, string | undefined>, repoRoot?: string): boolean;
  pull(ctx: PullContext): Promise<Record<string, unknown>>;
  normalize(
    snapshot: Record<string, unknown>,
    brain: Record<string, unknown>,
    overlay: Record<string, unknown>
  ): AdapterContribution;
}
