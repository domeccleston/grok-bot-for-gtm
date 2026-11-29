import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadBrain } from "./server/brain-loader.mjs";
import {
  buildOperatingModel,
  loadOverlay,
  saveOverlay,
} from "./server/operating-model.mjs";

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
            if (liveModel) {
              return sendJson(200, liveModel);
            }
            // No live snapshots yet — return the parsed Git-native `brain/` so Demo Mode
            // reflects real edits to `brain/standards/*`, `brain/bots/*`, and `brain/org/*`
            // with zero 404 console noise.
            const brain = loadBrain();
            return sendJson(200, {
              mode: "demo",
              brain: {
                standards: brain.standards,
                coreVsEdge: brain.coreVsEdge,
                repRecipes: brain.repRecipes,
                teamBots: brain.teamBots,
                contextDocs: brain.contextDocs,
              },
            });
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
  plugins: [react(), tailwindcss(), operatingModelApiPlugin()],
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
