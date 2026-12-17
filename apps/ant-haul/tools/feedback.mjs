// `pnpm feedback`     list player reports (same options as Duel Deck's: --open, --fix=<id> …)
// `pnpm feedback:ui`  the same as a web page, on http://localhost:5184
// The scripts are Duel Deck's, pointed at this game's reports.
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

process.env.FEEDBACK_GAME = "ant-haul";
process.env.FEEDBACK_TITLE = "Ant Haul";
process.env.FEEDBACK_PORT ??= "5184";
const repo = fileURLToPath(new URL("../../..", import.meta.url));
const ui = process.argv[2] === "--ui";
const server = await createServer({ root: repo, configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
await server.ssrLoadModule(`/apps/duel-deck/scripts/${ui ? "feedback-ui" : "feedback"}.ts`);
if (!ui) {
  await server.close();
  process.exit(0);
}
