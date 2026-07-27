import type { TableName, Tables } from "./types";

/**
 * Typed Backenly client.
 *
 * Backenly serves every table through PostgREST, so queries here target the
 * native `/api/v2/{projectId}/{table}` grammar rather than the `/api/v1` list
 * wrapper — v2 supports `or=(…)` and embedded resources, which the app's
 * discover and connections queries need.
 *
 * Requests carry two credentials: the project API key in `x-api-key`, and the
 * signed-in end user's JWT in `X-User-Token`. Row-level security keys off the
 * latter, so every query runs as that user. Note `Authorization: Bearer` is
 * reserved for end-user JWTs — sending the API key there returns INVALID_TOKEN.
 */

const PROJECT_ID = import.meta.env.VITE_BACKENLY_PROJECT_ID ?? process.env.BACKENLY_PROJECT_ID;
const API_KEY = import.meta.env.VITE_BACKENLY_API_KEY ?? process.env.BACKENLY_API_KEY;
const API_URL = (
  import.meta.env.VITE_BACKENLY_URL ??
  process.env.BACKENLY_URL ??
  "https://backenly.com"
).replace(/\/$/, "");

const TOKEN_STORAGE_KEY = "backenly.user_token";

export class BackenlyError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "BackenlyError";
  }
}

function requireProjectId(): string {
  if (!PROJECT_ID) {
    throw new BackenlyError(
      "Missing VITE_BACKENLY_PROJECT_ID. Copy .env.example to .env and fill in your Backenly project id.",
    );
  }
  return PROJECT_ID;
}

/* ------------------------------- token store ------------------------------ */

let memoryToken: string | null = null;

function readToken(): string | null {
  if (typeof window === "undefined") return memoryToken;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return memoryToken; // Private browsing / storage disabled.
  }
}

function writeToken(token: string | null): void {
  memoryToken = token;
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Memory-only fallback; the session simply won't survive a reload.
  }
}

/* ------------------------------- api key ---------------------------------- */

/**
 * The project API key. Required — there is no anonymous fallback: the
 * `/bootstrap` endpoint is itself authenticated, so it cannot be used to
 * obtain a first credential.
 *
 * Shipping this in the browser bundle is intentional and safe: it authorises
 * nothing on its own. Verified against the live API — with the key alone,
 * reads return only rows the SELECT policy makes public and every write is
 * refused with FORBIDDEN. Writes require an end-user JWT, and row-level
 * security keys off that, not off this.
 */
function getApiKey(): string {
  if (!API_KEY) {
    throw new BackenlyError(
      "Missing VITE_BACKENLY_API_KEY. Copy .env.example to .env and add your Backenly project API key.",
    );
  }
  return API_KEY;
}

function authHeaders(includeUser = true): Record<string, string> {
  // The project key travels in x-api-key. `Authorization: Bearer <apiKey>` is
  // rejected as INVALID_TOKEN — that header is reserved for end-user JWTs.
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-api-key": getApiKey(),
  };
  const token = includeUser ? readToken() : null;
  if (token) headers["X-User-Token"] = token;
  return headers;
}

async function parseError(response: Response): Promise<never> {
  const body = (await response.json().catch(() => null)) as {
    message?: string;
    error?: string;
    code?: string;
    hint?: string;
  } | null;
  const message =
    body?.message ?? body?.error ?? body?.hint ?? `Request failed with status ${response.status}`;
  throw new BackenlyError(message, response.status, body?.code);
}

/* --------------------------------- auth ----------------------------------- */

export type BackenlyUser = {
  id: string;
  email: string;
  name?: string | null;
  role?: string;
};

export type AuthChangeEvent = "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED" | "TOKEN_REFRESHED";
type AuthListener = (event: AuthChangeEvent, user: BackenlyUser | null) => void;

const listeners = new Set<AuthListener>();

function emit(event: AuthChangeEvent, user: BackenlyUser | null): void {
  for (const listener of listeners) listener(event, user);
}

async function authPost<T>(path: string, body: unknown, includeUser = false): Promise<T> {
  const response = await fetch(`${API_URL}/api/v1/${requireProjectId()}/auth/${path}`, {
    method: "POST",
    headers: authHeaders(includeUser),
    body: JSON.stringify(body ?? {}),
  });
  if (!response.ok) await parseError(response);
  const payload = await response.json();
  return (payload?.data ?? payload) as T;
}

type AuthPayload = { token?: string; access_token?: string; user?: BackenlyUser };

function tokenOf(payload: AuthPayload): string | null {
  return payload.token ?? payload.access_token ?? null;
}

export const auth = {
  async signUp(input: { email: string; password: string; name?: string }) {
    const payload = await authPost<AuthPayload>("signup", input);
    const token = tokenOf(payload);
    // With email verification on, signup returns no token — the user must
    // confirm before a session exists.
    if (token) {
      writeToken(token);
      emit("SIGNED_IN", payload.user ?? null);
    }
    return { user: payload.user ?? null, session: token ? { token } : null };
  },

  async signIn(input: { email: string; password: string }) {
    const payload = await authPost<AuthPayload>("signin", input);
    const token = tokenOf(payload);
    if (!token) throw new BackenlyError("Sign-in did not return a session token.");
    writeToken(token);
    emit("SIGNED_IN", payload.user ?? null);
    return { user: payload.user ?? null, session: { token } };
  },

  async signOut() {
    try {
      await authPost("logout", {}, true);
    } catch {
      // Even if the server call fails, drop the local session.
    }
    writeToken(null);
    emit("SIGNED_OUT", null);
  },

  async forgotPassword(email: string) {
    return authPost<{ sent?: boolean; token?: string }>("forgot-password", { email });
  },

  async refreshToken(): Promise<string | null> {
    const current = readToken();
    if (!current) return null;
    try {
      const payload = await authPost<AuthPayload>("refresh-token", { token: current }, true);
      const token = tokenOf(payload);
      if (token) {
        writeToken(token);
        emit("TOKEN_REFRESHED", payload.user ?? null);
      }
      return token;
    } catch {
      // A refusal means the session is genuinely gone.
      writeToken(null);
      emit("SIGNED_OUT", null);
      return null;
    }
  },

  /** Resolves the current user from the stored token, or null. */
  async getUser(): Promise<BackenlyUser | null> {
    if (!readToken()) return null;
    try {
      const response = await fetch(`${API_URL}/api/v1/${requireProjectId()}/auth/me`, {
        headers: authHeaders(),
      });
      if (response.status === 401) {
        // Try once to refresh before giving up on the session.
        const refreshed = await auth.refreshToken();
        if (!refreshed) return null;
        const retry = await fetch(`${API_URL}/api/v1/${requireProjectId()}/auth/me`, {
          headers: authHeaders(),
        });
        if (!retry.ok) return null;
        const retryPayload = await retry.json();
        return retryPayload?.data?.user ?? retryPayload?.data ?? retryPayload?.user ?? null;
      }
      if (!response.ok) return null;
      const payload = await response.json();
      return payload?.data?.user ?? payload?.data ?? payload?.user ?? null;
    } catch {
      return null;
    }
  },

  getToken(): string | null {
    return readToken();
  },

  /** Redirects the browser to the provider. Never returns on success. */
  signInWithOAuth(provider: "google" | "github" | "replit", redirectTo: string): void {
    const url = `${API_URL}/api/v1/${requireProjectId()}/auth/${provider}?redirect_to=${encodeURIComponent(redirectTo)}`;
    window.location.assign(url);
  },

  /** Adopts a token handed back by an OAuth redirect. */
  adoptToken(token: string, user: BackenlyUser | null = null): void {
    writeToken(token);
    emit("SIGNED_IN", user);
  },

  onAuthStateChange(listener: AuthListener): { unsubscribe: () => void } {
    listeners.add(listener);
    return { unsubscribe: () => listeners.delete(listener) };
  },
};

/* -------------------------------- queries --------------------------------- */

type Row<T extends TableName> = Tables[T];

/** Values PostgREST can accept in a filter. */
type Scalar = string | number | boolean | null;

function encode(value: Scalar): string {
  if (value === null) return "null";
  return String(value);
}

/**
 * Thin PostgREST query builder. Awaiting it performs the request, so it reads
 * like the Supabase client it replaces.
 */
class Query<T extends TableName, R = Row<T>[]> implements PromiseLike<R> {
  private params = new URLSearchParams();
  private method: "GET" | "POST" | "PATCH" | "DELETE" = "GET";
  private body: unknown;
  private singleMode: "strict" | "maybe" | null = null;
  private countMode = false;
  private preferReturn = true;
  private conflictColumns: string[] = [];

  constructor(private readonly table: T) {}

  select(columns = "*", opts?: { count?: "exact"; head?: boolean }): this {
    this.params.set("select", columns);
    if (opts?.count) this.countMode = true;
    if (opts?.head) this.preferReturn = false;
    return this;
  }

  eq(column: keyof Row<T> & string, value: Scalar): this {
    this.params.append(column, `eq.${encode(value)}`);
    return this;
  }

  neq(column: keyof Row<T> & string, value: Scalar): this {
    this.params.append(column, `neq.${encode(value)}`);
    return this;
  }

  in(column: keyof Row<T> & string, values: readonly Scalar[]): this {
    this.params.append(column, `in.(${values.map(encode).join(",")})`);
    return this;
  }

  is(column: keyof Row<T> & string, value: null | boolean): this {
    this.params.append(column, `is.${value === null ? "null" : String(value)}`);
    return this;
  }

  ilike(column: keyof Row<T> & string, pattern: string): this {
    this.params.append(column, `ilike.${pattern}`);
    return this;
  }

  /** Raw PostgREST or-group, e.g. `or("a.eq.1,b.eq.2")`. */
  or(filters: string): this {
    this.params.append("or", `(${filters})`);
    return this;
  }

  order(column: keyof Row<T> & string, opts?: { ascending?: boolean }): this {
    this.params.append("order", `${column}.${opts?.ascending === false ? "desc" : "asc"}`);
    return this;
  }

  limit(count: number): this {
    this.params.set("limit", String(count));
    return this;
  }

  insert(values: Partial<Row<T>> | Array<Partial<Row<T>>>): this {
    this.method = "POST";
    this.body = values;
    return this;
  }

  /**
   * Upsert on the given unique column(s).
   *
   * Implemented as update-then-insert rather than PostgREST's
   * `Prefer: resolution=merge-duplicates`, because Backenly's CORS allow-list
   * omits `Prefer` and the browser blocks any request carrying it.
   */
  upsert(values: Partial<Row<T>>, opts?: { onConflict?: string }): this {
    this.method = "POST";
    this.body = values;
    this.conflictColumns = (opts?.onConflict ?? "")
      .split(",")
      .map((column) => column.trim())
      .filter(Boolean);
    return this;
  }

  update(values: Partial<Row<T>>): this {
    this.method = "PATCH";
    this.body = values;
    return this;
  }

  delete(): this {
    this.method = "DELETE";
    return this;
  }

  maybeSingle(): Query<T, Row<T> | null> {
    this.singleMode = "maybe";
    return this as unknown as Query<T, Row<T> | null>;
  }

  single(): Query<T, Row<T>> {
    this.singleMode = "strict";
    return this as unknown as Query<T, Row<T>>;
  }

  private url(params: URLSearchParams): string {
    const query = params.toString();
    return `${API_URL}/api/v2/${requireProjectId()}/${this.table}${query ? `?${query}` : ""}`;
  }

  /**
   * Re-reads the rows a write just touched.
   *
   * Backenly's CORS allow-list omits `Prefer`, so a browser cannot ask
   * PostgREST to return the affected rows (`return=representation`) — the
   * preflight passes but the real request is blocked as `Failed to fetch`.
   * Writes therefore go out header-free and we fetch the result separately.
   *
   * For UPDATE/DELETE the original filters still identify the rows. For INSERT
   * there are no filters, so we derive them from the payload's own scalar
   * values, which is exactly enough to find the row we just created.
   */
  private async readBack(): Promise<unknown> {
    const params = new URLSearchParams();
    params.set("select", (this.params.get("select") as string) ?? "*");

    if (this.method === "POST") {
      const values = this.body as Record<string, unknown> | undefined;
      if (!values || Array.isArray(values)) return null;
      for (const [column, value] of Object.entries(values)) {
        // Arrays/objects (jsonb) are not usable as equality filters.
        if (value === null || typeof value === "object") continue;
        params.append(column, `eq.${String(value)}`);
      }
    } else {
      for (const [key, value] of this.params.entries()) {
        if (key !== "select" && key !== "on_conflict") params.append(key, value);
      }
    }

    const response = await fetch(this.url(params), { method: "GET", headers: authHeaders() });
    if (!response.ok) return null;
    return response.json().catch(() => null);
  }

  /** Update the conflicting row if it exists; returns true when one was hit. */
  private async tryUpdateExisting(): Promise<boolean> {
    const values = this.body as Record<string, unknown>;
    const probe = new URLSearchParams({ select: this.conflictColumns[0] });
    for (const column of this.conflictColumns) {
      probe.append(column, `eq.${String(values[column])}`);
    }

    const existing = await fetch(this.url(probe), { method: "GET", headers: authHeaders() });
    if (!existing.ok) return false;
    const rows = (await existing.json().catch(() => null)) as unknown[] | null;
    if (!Array.isArray(rows) || rows.length === 0) return false;

    const patch = new URLSearchParams();
    for (const column of this.conflictColumns) {
      patch.append(column, `eq.${String(values[column])}`);
    }
    const response = await fetch(this.url(patch), {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify(values),
    });
    if (!response.ok) await parseError(response);

    // Re-point the query at the row we just updated so readBack finds it.
    this.method = "PATCH";
    this.params = patch;
    return true;
  }

  async run(): Promise<{ data: R; count: number | null }> {
    if (!this.params.has("select") && this.method === "GET") this.params.set("select", "*");

    if (this.method === "POST" && this.conflictColumns.length > 0) {
      if (await this.tryUpdateExisting()) {
        const merged = await this.readBack();
        const row = Array.isArray(merged) ? (merged[0] ?? null) : merged;
        if (this.singleMode) return { data: row as R, count: null };
        return { data: (Array.isArray(merged) ? merged : []) as R, count: null };
      }
    }

    const headers = authHeaders();
    // `Accept: …pgrst.object+json` is only meaningful when the response carries
    // rows, which for writes it no longer does.
    if (this.singleMode && this.method === "GET") {
      headers.Accept = "application/vnd.pgrst.object+json";
    }

    const response = await fetch(this.url(this.params), {
      method: this.method,
      headers,
      body: this.body === undefined ? undefined : JSON.stringify(this.body),
    });

    // A strict single() on an empty result is PostgREST's 406; maybeSingle
    // should read that as "no row" rather than an error.
    if (this.singleMode === "maybe" && (response.status === 406 || response.status === 404)) {
      return { data: null as R, count: null };
    }
    if (!response.ok) await parseError(response);

    const range = response.headers.get("content-range");
    const count = range?.includes("/") ? Number(range.split("/")[1]) : null;

    const payload =
      this.method === "GET"
        ? ((await response.json().catch(() => null)) as unknown)
        : this.preferReturn
          ? await this.readBack()
          : null;

    if (this.singleMode) {
      const row = Array.isArray(payload) ? (payload[0] ?? null) : payload;
      if (this.singleMode === "strict" && row == null) {
        throw new BackenlyError("Expected exactly one row, got none.", 406);
      }
      return { data: row as R, count };
    }
    return { data: (Array.isArray(payload) ? payload : []) as R, count };
  }

  then<TResult1 = R, TResult2 = never>(
    onfulfilled?: ((value: R) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.run()
      .then((result) => result.data)
      .then(onfulfilled, onrejected);
  }
}

export function from<T extends TableName>(table: T): Query<T> {
  return new Query<T>(table);
}

/** `select(..., { count: 'exact', head: true })` needs the count, not the rows. */
export async function countRows<T extends TableName>(
  build: (query: Query<T>) => Query<T>,
  table: T,
): Promise<number> {
  const { count } = await build(
    new Query<T>(table).select("id", { count: "exact", head: true }),
  ).run();
  return count ?? 0;
}

/* ------------------------------- realtime --------------------------------- */

export type RealtimeEvent<T extends TableName> = {
  type: "insert" | "update" | "delete";
  table: T;
  data: Row<T>;
};

/**
 * Subscribes to row changes over Server-Sent Events. Backenly streams
 * LISTEN/NOTIFY through SSE, so there is no WebSocket to manage — but
 * EventSource cannot send headers, so the credentials go in the query string.
 */
export function subscribeTable<T extends TableName>(
  table: T,
  onEvent: (event: RealtimeEvent<T>) => void,
): () => void {
  if (typeof window === "undefined" || typeof EventSource === "undefined") {
    return () => {};
  }

  // EventSource cannot set headers, so the credentials ride the query string.
  const params = new URLSearchParams({ table, apiKey: getApiKey() });
  const token = readToken();
  if (token) params.set("userToken", token);

  const source = new EventSource(
    `${API_URL}/api/v1/${requireProjectId()}/realtime?${params.toString()}`,
  );
  source.onmessage = (message) => {
    try {
      const parsed = JSON.parse(message.data) as RealtimeEvent<T>;
      if (!parsed?.type) return;
      onEvent(parsed);
    } catch {
      // Ignore keep-alive frames and anything unparseable.
    }
  };
  // EventSource retries on its own; we only need to avoid leaking the handle.

  return () => source.close();
}

/* -------------------------------- storage --------------------------------- */

export const storage = {
  /** Uploads to a bucket and returns the public URL. */
  async upload(file: File, path: string, bucket = "avatars"): Promise<string> {
    const form = new FormData();
    form.append("file", file);
    form.append("path", path);
    form.append("bucket", bucket);

    const headers: Record<string, string> = { "x-api-key": getApiKey() };
    const token = readToken();
    if (token) headers["X-User-Token"] = token;

    const response = await fetch(`${API_URL}/api/v1/${requireProjectId()}/storage/upload`, {
      method: "POST",
      headers, // Content-Type is set by the browser for FormData.
      body: form,
    });
    if (!response.ok) await parseError(response);
    const payload = await response.json();
    const url = payload?.data?.url ?? payload?.url;
    if (!url) throw new BackenlyError("Upload succeeded but returned no URL.");
    return url as string;
  },
};

export const backenly = { auth, from, storage, subscribeTable, countRows };
