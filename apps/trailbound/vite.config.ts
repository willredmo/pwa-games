import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import pkg from "./package.json";

const buildTime = new Date().toISOString();

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(buildTime),
  },
  plugins: [
    react(),
    VitePWA({
      // "prompt": a new build waits until the player taps Update (UpdatePrompt),
      // so the page never reloads mid-game. The app registers the worker itself.
      registerType: "prompt",
      injectRegister: false,
      workbox: { cleanupOutdatedCaches: true },
      includeAssets: ["icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "Trailbound",
        short_name: "Trailbound",
        description: "Explore a wild valley, auto-battle creatures, level up and push into tougher lands.",
        theme_color: "#2f5d3a",
        background_color: "#2f5d3a",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
