import fs from "node:fs";
import path from "node:path";

const ADAPTERS_DIR = path.dirname(new URL(import.meta.url).pathname);
export const REPO_ROOT = path.resolve(ADAPTERS_DIR, "..");
export const SNAPSHOTS_DIR = path.join(REPO_ROOT, ".local", "snapshots");

/**
 * Loads `.env` from repo root without mutating already-set process.env keys.
 */
export function loadEnv(repoRoot = REPO_ROOT) {
  const env = { ...process.env };
  const envPath = path.join(repoRoot, ".env");
  if (!fs.existsSync(envPath)) return env;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!env[key] && val) env[key] = val;
  }
  return env;
}

export function slugify(input = "") {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function titleCase(input = "") {
  return String(input)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
