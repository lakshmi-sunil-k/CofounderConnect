import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    tanstackStart({
      // Route the bundled server entry through src/server.ts, our SSR error wrapper.
      server: { entry: "server" },
    }),
    viteReact(),
    // Builds a self-contained Node server at .output/server/index.mjs (`npm start`).
    // On Vercel (which sets VERCEL=1 during the build) emit .vercel/output instead,
    // otherwise a deploy silently ships a standalone Node server that never serves.
    // NITRO_PRESET still wins, for other hosts e.g. "cloudflare_module".
    nitro({
      preset: process.env.NITRO_PRESET || (process.env.VERCEL ? "vercel" : "node_server"),
    }),
  ],
  resolve: {
    // React and TanStack must resolve to a single copy or hooks/context break under SSR.
    dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-store"],
  },
});
