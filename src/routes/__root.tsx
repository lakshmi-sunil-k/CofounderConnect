import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportError } from "@/lib/error-reporting";
import { SessionProvider } from "@/components/session-provider";
import { THEME_INIT_SCRIPT, type Theme } from "@/lib/theme";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="tabular text-sm font-medium text-muted-foreground">404</p>
        <h1 className="mt-3 text-2xl text-foreground">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          That page doesn't exist. Let's get you back on track.
        </p>
        <div className="mt-7">
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportError(error, { boundary: "root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Something went wrong on our end. Try again or head home.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:opacity-90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Cofounder Connect — Find your co-founder with data" },
      {
        name: "description",
        content:
          "Co-founder matching scored across nine dimensions — skills, commitment, vision, and working style — with the reasoning behind every score. Connect, chat, and build together.",
      },
      { name: "author", content: "Cofounder Connect" },
      { property: "og:title", content: "Cofounder Connect — Find your co-founder with data" },
      {
        property: "og:description",
        content:
          "Co-founder matching scored across nine dimensions, with the reasoning behind every score.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Cofounder Connect" },
      { name: "twitter:card", content: "summary_large_image" },
      // Light is the default for everyone, so the browser chrome matches it
      // regardless of the OS preference.
      { name: "theme-color", content: "#ffffff" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // No SVG icon on purpose: the mark is a 3D render, so the .ico carries
      // per-size variants that a single vector could not. See
      // scripts/generate-logo.mjs.
      { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: THEME_INIT_SCRIPT adds `class="dark"` before
    // React hydrates, so the client <html> deliberately differs from the SSR
    // output. Without this, React logs a mismatch for a difference we caused on
    // purpose — the alternative is rendering light first and flashing.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Must run before paint, hence inline and ahead of HeadContent. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Scroll reveals start hidden and are shown by an observer. Without
            scripting there is no observer, so the content is shown outright. */}
        <noscript>
          <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * Sonner paints its own surfaces, so it needs the resolved theme rather than
 * the CSS variables. Watching the class on <html> keeps it in sync with the
 * toggle without threading a context through the tree.
 */
function useResolvedTheme(): Theme {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return theme;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const theme = useResolvedTheme();

  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <Outlet />
        <Toaster theme={theme} position="top-center" richColors />
      </SessionProvider>
    </QueryClientProvider>
  );
}
