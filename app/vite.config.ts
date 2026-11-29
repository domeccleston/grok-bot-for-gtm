import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadSkillsAndContext } from "./server/skills-loader.mjs";
import {
  buildOperatingModel,
  loadOverlay,
  saveOverlay,
} from "./server/operating-model.mjs";

const VIRTUAL_SKILLS_ID = "virtual:gtm-skills";
const RESOLVED_VIRTUAL_SKILLS_ID = "\0" + VIRTUAL_SKILLS_ID;
const REPO_ROOT = path.resolve(__dirname, "..");

/**
 * Bundles `../skills/<slug>/SKILL.md` and `../context/<slug>.md` statically at
 * build time (and live-reloads during dev), so `app/dist` can be deployed as a
 * zero-backend read-only portal for the GTM team.
 */
function gtmSkillsPlugin() {
  return {
    name: "gtm-skills-bundle",
    resolveId(id) {
      if (id === VIRTUAL_SKILLS_ID) return RESOLVED_VIRTUAL_SKILLS_ID;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_SKILLS_ID) {
        const data = loadSkillsAndContext(REPO_ROOT);
        return `export default ${JSON.stringify(data)};`;
      }
    },
    configureServer(server) {
      const watchDirs = [
        path.join(REPO_ROOT, "skills"),
        path.join(REPO_ROOT, "context"),
      ];
      server.watcher.add(watchDirs);
      const reload = (file) => {
        if (watchDirs.some((d) => file.startsWith(d))) {
          const mod = server.moduleGraph.getModuleById(
            RESOLVED_VIRTUAL_SKILLS_ID
          );
          if (mod) server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      };
      server.watcher.on("change", reload);
      server.watcher.on("add", reload);
      server.watcher.on("unlink", reload);
    },
  };
}

function operatingModelApiPlugin() {
  return {
    name: "operating-model-local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith("/api/")) return next();

        const sendJson = (status, data) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify(data));
        };

        try {
          if (req.method === "GET" && req.url === "/api/operating-model") {
            const liveModel = buildOperatingModel();
            if (liveModel) return sendJson(200, liveModel);
            return sendJson(200, { mode: "demo" });
          }

          if (req.method === "POST" && req.url === "/api/overlay") {
            const chunks = [];
            for await (const c of req) chunks.push(c);
            const body = JSON.parse(
              Buffer.concat(chunks).toString("utf8") || "{}"
            );
            const overlay = loadOverlay();

            if (body.kind === "person" && body.id) {
              overlay.people = overlay.people || {};
              overlay.people[body.id] = {
                ...(overlay.people[body.id] || {}),
                ...body.patch,
              };
            } else if (body.kind === "agent" && body.id) {
              overlay.agents = overlay.agents || {};
              overlay.agents[body.id] = {
                ...(overlay.agents[body.id] || {}),
                ...body.patch,
              };
            } else if (body.kind === "process" && body.id) {
              overlay.processes = overlay.processes || {};
              overlay.processes[body.id] = {
                ...(overlay.processes[body.id] || {}),
                ...body.patch,
              };
            } else if (body.kind === "system" && body.id) {
              overlay.systems = overlay.systems || {};
              overlay.systems[body.id] = {
                ...(overlay.systems[body.id] || {}),
                ...body.patch,
              };
            } else if (body.kind === "field" && body.id) {
              overlay.fields = overlay.fields || {};
              overlay.fields[body.id] = body.status;
            } else if (body.kind === "integration" && body.id) {
              overlay.integrations = overlay.integrations || {};
              overlay.integrations[body.id] = {
                ...(overlay.integrations[body.id] || {}),
                ...body.patch,
              };
            }

            saveOverlay(overlay);
            return sendJson(200, buildOperatingModel() || { mode: "demo" });
          }

          return sendJson(404, { error: "Unknown API route" });
        } catch (err) {
          return sendJson(500, {
            error: err instanceof Error ? err.message : String(err),
          });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), gtmSkillsPlugin(), operatingModelApiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3100,
    host: "127.0.0.1",
  },
});
