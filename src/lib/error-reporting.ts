/**
 * Vendor-neutral client error reporting.
 *
 * By default errors are logged to the console. Set `VITE_ERROR_REPORT_URL` to
 * forward them to your own collector (or a Sentry/Highlight-compatible ingest
 * endpoint) as JSON. Failures to report are swallowed — reporting must never
 * take down the page it is reporting about.
 */

export type ErrorContext = Record<string, unknown>;

type ErrorPayload = {
  message: string;
  stack?: string;
  url: string;
  userAgent: string;
  timestamp: string;
  context: ErrorContext;
};

function describe(error: unknown): { message: string; stack?: string } {
  // Loaders and server fns commonly throw a raw Response; String(it) yields the
  // opaque "[object Response]", so pull out the status and URL instead.
  if (error instanceof Response) {
    return { message: `Response ${error.status}${error.url ? ` at ${error.url}` : ""}` };
  }
  if (error instanceof Error) {
    return { message: error.message, stack: error.stack };
  }
  return { message: String(error) };
}

export function reportError(error: unknown, context: ErrorContext = {}): void {
  const { message, stack } = describe(error);

  if (typeof window === "undefined") {
    console.error("[error]", message, { stack, ...context });
    return;
  }

  const payload: ErrorPayload = {
    message,
    stack,
    url: window.location.href,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
    context,
  };

  console.error("[error]", message, payload);

  const endpoint = import.meta.env.VITE_ERROR_REPORT_URL;
  if (!endpoint) return;

  try {
    const body = JSON.stringify(payload);
    // sendBeacon survives the page unloading mid-report; fetch is the fallback.
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
      return;
    }
    void fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Reporting is best-effort.
  }
}
