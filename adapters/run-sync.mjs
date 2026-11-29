#!/usr/bin/env node
/**
 * Unified read-only snapshot sync CLI.
 *
 * Usage:
 *   npm run sync                         # Pulls every adapter configured in .env
 *   npm run sync -- --only attio,polytomic
 *   npm run sync -- --list               # Shows configuration status of all adapters
 */

import fs from "node:fs";
import path from "node:path";
import { ADAPTERS } from "./registry.mjs";
import { REPO_ROOT, SNAPSHOTS_DIR, loadEnv } from "./env.mjs";

function parseArgs(argv) {
  const listOnly = argv.includes("--list");
  let only = null;
  const onlyIdx = argv.indexOf("--only");
  if (onlyIdx !== -1 && argv[onlyIdx + 1]) {
    only = argv[onlyIdx + 1]
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  return { listOnly, only };
}

async function main() {
  const { listOnly, only } = parseArgs(process.argv.slice(2));
  const env = loadEnv(REPO_ROOT);

  if (listOnly) {
    console.log("Registered GTM Brain adapters:\n");
    for (const adapter of ADAPTERS) {
      const ready = adapter.isConfigured(env, REPO_ROOT);
      const snapPath = path.join(SNAPSHOTS_DIR, adapter.snapshotFile);
      const hasSnap = fs.existsSync(snapPath);
      console.log(
        `  - ${adapter.id.padEnd(12)} [${adapter.layer.padEnd(9)}] configured=${ready ? "yes" : "no "}  snapshot=${hasSnap ? "present" : "none"}`
      );
    }
    return;
  }

  const targets = only
    ? ADAPTERS.filter((a) => only.includes(a.id))
    : ADAPTERS.filter((a) => a.isConfigured(env, REPO_ROOT));

  if (targets.length === 0) {
    console.log("No configured adapters to sync.");
    console.log(
      "Copy .env.example to .env and configure at least one source (Grok, Attio, or Polytomic)."
    );
    console.log("Run `npm run sync -- --list` to inspect adapter status.");
    process.exit(0);
  }

  fs.mkdirSync(SNAPSHOTS_DIR, { recursive: true });

  let failures = 0;
  for (const adapter of targets) {
    console.log(`\n[${adapter.id}] Pulling read-only snapshot (${adapter.name})...`);
    try {
      const snapshot = await adapter.pull({
        env,
        repoRoot: REPO_ROOT,
        snapshotsDir: SNAPSHOTS_DIR,
        log: (msg) => console.log(`  [${adapter.id}] ${msg}`),
      });
      const outPath = path.join(SNAPSHOTS_DIR, adapter.snapshotFile);
      fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), "utf8");
      console.log(`[${adapter.id}] Saved -> ${path.relative(REPO_ROOT, outPath)}`);
    } catch (err) {
      failures++;
      console.error(`[${adapter.id}] Failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (failures > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
