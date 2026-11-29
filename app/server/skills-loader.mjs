import fs from "node:fs";
import path from "node:path";

const SERVER_DIR = path.dirname(new URL(import.meta.url).pathname);
const DEFAULT_REPO_ROOT = path.resolve(SERVER_DIR, "../..");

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
    }
    meta[key] = val;
  }

  return { meta, body: match[2].trim() };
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

function extractTitle(markdown = "", fallback = "") {
  const m = markdown.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : fallback;
}

/**
 * Loads shared team skills (`skills/<slug>/SKILL.md`) and shared commercial
 * context (`context/<slug>.md`) from the repo root.
 */
export function loadSkillsAndContext(repoRoot = DEFAULT_REPO_ROOT) {
  const skills = [];
  const skillsDir = path.join(repoRoot, "skills");
  if (fs.existsSync(skillsDir)) {
    const entries = fs
      .readdirSync(skillsDir, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const skillFile = path.join(skillsDir, ent.name, "SKILL.md");
      if (!fs.existsSync(skillFile)) continue;
      const raw = fs.readFileSync(skillFile, "utf8");
      const { meta, body } = parseFrontmatter(raw);
      skills.push({
        slug: ent.name,
        name: String(meta.name || ent.name),
        title: extractTitle(body, String(meta.name || ent.name)),
        description: String(meta.description || ""),
        owner: meta.owner ? String(meta.owner) : null,
        systems: splitList(meta.systems),
        filePath: path.relative(repoRoot, skillFile),
        raw,
        body,
      });
    }
  }

  const contextDocs = [];
  const contextDir = path.join(repoRoot, "context");
  if (fs.existsSync(contextDir)) {
    for (const file of fs.readdirSync(contextDir).sort()) {
      if (!file.endsWith(".md")) continue;
      const fullPath = path.join(contextDir, file);
      const raw = fs.readFileSync(fullPath, "utf8");
      const { body } = parseFrontmatter(raw);
      const slug = file.replace(/\.md$/, "");
      contextDocs.push({
        slug,
        title: extractTitle(body, slug),
        filePath: path.relative(repoRoot, fullPath),
        raw,
        body,
      });
    }
  }

  return { skills, contextDocs };
}
