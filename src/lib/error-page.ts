/**
 * Standalone HTML for catastrophic SSR failures. It must not import anything
 * from the app — by the time this renders, the app is what failed — so the
 * brand colours are inlined rather than read from the design tokens.
 */
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load — Cofounder Connect</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <style>
      :root { color-scheme: dark; }
      body { font: 15px/1.6 ui-sans-serif, system-ui, -apple-system, sans-serif; background: oklch(0.15 0.012 265); color: oklch(0.97 0.008 90); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      .mark { width: 2rem; height: 2rem; border-radius: 0.5rem; margin: 0 auto 1.5rem; background: linear-gradient(135deg, oklch(0.84 0.16 65), oklch(0.68 0.19 30)); }
      h1 { font-size: 1.35rem; font-weight: 500; letter-spacing: -0.02em; margin: 0 0 0.5rem; }
      p { color: oklch(0.7 0.02 265); margin: 0 0 1.75rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.6rem 1.25rem; border-radius: 999px; font: inherit; font-size: 0.9rem; cursor: pointer; text-decoration: none; border: 1px solid transparent; transition: opacity 0.2s; }
      a:hover, button:hover { opacity: 0.9; }
      .primary { background: linear-gradient(135deg, oklch(0.84 0.16 65), oklch(0.68 0.19 30)); color: oklch(0.16 0.03 55); font-weight: 500; }
      .secondary { background: transparent; color: oklch(0.97 0.008 90); border-color: oklch(1 0 0 / 15%); }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="mark"></div>
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. Try again, or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
