import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

/** Public, indexable pages. Everything behind auth is deliberately excluded. */
const ENTRIES = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Prefer an explicit canonical host; fall back to the request's own
        // origin so the sitemap is right in every environment.
        const origin = (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, "");

        const urls = ENTRIES.map(
          (entry) =>
            `  <url>\n    <loc>${origin}${entry.path}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
        );
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
