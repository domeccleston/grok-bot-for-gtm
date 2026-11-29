import fs from "node:fs";
import path from "node:path";

const SERVER_DIR = path.dirname(new URL(import.meta.url).pathname);
const DEFAULT_REPO_ROOT = path.resolve(SERVER_DIR, "..");

function readJsonSafe(filePath, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

/**
 * Minimal zero-dependency YAML frontmatter parser for `brain/` markdown docs.
 * Supports flat key: value pairs (strings, numbers, booleans, comma lists).
 */
export function parseFrontmatter(raw = "") {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw.trim() };

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    let val = trimmed.slice(colon + 1).trim();

    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    } else if (val === "true") {
      val = true;
    } else if (val === "false") {
      val = false;
    } else if (/^-?\d+(\.\d+)?$/.test(val)) {
      val = Number(val);
    }
    meta[key] = val;
  }

  return { meta, body: match[2].trim() };
}

function firstParagraph(markdown = "") {
  const lines = markdown.split(/\r?\n/);
  const buf = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      if (buf.length > 0) break;
      continue;
    }
    if (t.startsWith("#") || t.startsWith("|") || t.startsWith("```")) continue;
    buf.push(t.replace(/\*\*/g, ""));
  }
  return buf.join(" ").slice(0, 240) || null;
}

function splitList(val) {
  if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
  if (typeof val === "string" && val.trim()) {
    return val
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
}

function readBotDocs(baseDir, repoRoot, filename) {
  if (!fs.existsSync(baseDir)) return [];
  const entries = fs.readdirSync(baseDir, { withFileTypes: true });
  const docs = [];
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const docPath = path.join(baseDir, ent.name, filename);
    if (!fs.existsSync(docPath)) continue;
    const raw = fs.readFileSync(docPath, "utf8");
    const { meta, body } = parseFrontmatter(raw);
    docs.push({
      slug: String(meta.slug || ent.name),
      name: String(meta.name || ent.name),
      layer: meta.layer === "core" ? "core" : "edge",
      track: meta.track === "direct-central" ? "direct-central" : "flywheel",
      shared: Boolean(meta.shared),
      stage: meta.stage || null,
      owner: meta.owner || null,
      standard: meta.standard || null,
      systems: splitList(meta.systems),
      process: meta.process || null,
      cadence: meta.cadence || null,
      summary: firstParagraph(body),
      filePath: path.relative(repoRoot, docPath),
    });
  }
  return docs;
}

/**
 * Loads the Git-native GTM Brain from `brain/`:
 *   - standards/<slug>.md & standards/core-vs-edge.json
 *   - bots/rep-recipes/<slug>/recipe.md
 *   - bots/team-bots/<slug>/bot.md
 *   - org/team.json & org/processes.json
 *   - context/<slug>.md
 */
export function loadBrain(repoRoot = DEFAULT_REPO_ROOT) {
  const brainDir = path.join(repoRoot, "brain");

  // 1. Standards
  const standards = [];
  const standardsBySlug = {};
  const stdDir = path.join(brainDir, "standards");
  if (fs.existsSync(stdDir)) {
    for (const file of fs.readdirSync(stdDir).sort()) {
      if (!file.endsWith(".md")) continue;
      const fullPath = path.join(stdDir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      const { meta, body } = parseFrontmatter(raw);
      const slug = String(meta.slug || file.replace(/\.md$/, ""));
      const item = {
        slug,
        title: String(meta.title || slug),
        owner: String(meta.owner || "Leadership"),
        layer: meta.layer === "core" ? "core" : "edge",
        meta,
        summary: firstParagraph(body),
        filePath: path.relative(repoRoot, fullPath),
      };
      standards.push(item);
      standardsBySlug[slug] = item;
    }
  }

  const coreVsEdge = readJsonSafe(
    path.join(stdDir, "core-vs-edge.json"),
    null
  );

  // 2. Bots (rep recipes + shared team bots)
  const repRecipes = readBotDocs(
    path.join(brainDir, "bots", "rep-recipes"),
    repoRoot,
    "recipe.md"
  );
  const teamBots = readBotDocs(
    path.join(brainDir, "bots", "team-bots"),
    repoRoot,
    "bot.md"
  );

  // 3. Org & processes
  const team = readJsonSafe(path.join(brainDir, "org", "team.json"), {}) || {};
  const processes =
    readJsonSafe(path.join(brainDir, "org", "processes.json"), []) || [];

  // 4. Context docs
  const contextDocs = [];
  const ctxDir = path.join(brainDir, "context");
  if (fs.existsSync(ctxDir)) {
    for (const file of fs.readdirSync(ctxDir).sort()) {
      if (!file.endsWith(".md")) continue;
      const fullPath = path.join(ctxDir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      contextDocs.push({
        slug: file.replace(/\.md$/, ""),
        filePath: path.relative(repoRoot, fullPath),
        summary: firstParagraph(raw),
      });
    }
  }

  return {
    standards,
    standardsBySlug,
    coreVsEdge,
    repRecipes,
    teamBots,
    team,
    processes,
    contextDocs,
  };
}
