# Cofounder Connect

A co-founder matching platform. Founders build a structured profile, get scored
against every other founder across nine weighted dimensions, connect, and talk —
with the reasoning behind every score shown in plain English.

## Stack

| Layer      | Choice                                                  |
| ---------- | ------------------------------------------------------- |
| Framework  | TanStack Start (React 19, SSR, file-based routing)      |
| Build      | Vite 8 + Nitro (deployable Node server in `.output/`)   |
| Styling    | Tailwind CSS v4, design tokens in `src/styles.css`      |
| Data       | Supabase (Postgres, Auth, Realtime, Storage)            |
| Server state | TanStack Query                                        |
| Language   | TypeScript, strict                                      |

No proprietary platform SDKs — the app builds and runs anywhere Node does.

## Getting started

```bash
npm install
cp .env.example .env    # then fill in your Supabase credentials
npm run dev             # http://localhost:3000
```

### Scripts

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `npm run dev`       | Dev server with HMR                               |
| `npm run build`     | Production build to `.output/`                    |
| `npm start`         | Run the built server (`node .output/server/index.mjs`) |
| `npm run typecheck` | `tsc --noEmit`                                    |
| `npm run lint`      | ESLint                                            |
| `npm run format`    | Prettier                                          |

## Database

Migrations live in `supabase/migrations/` and are applied in filename order.

```bash
supabase link --project-ref YOUR-PROJECT
supabase db push
```

Or paste each file into the Supabase SQL editor in order. After changing the
schema, regenerate types:

```bash
supabase gen types typescript --linked > src/integrations/supabase/types.ts
```

### Schema overview

| Table            | Purpose                                                    |
| ---------------- | ---------------------------------------------------------- |
| `profiles`       | Founder profile — the input to matching                     |
| `user_roles`     | `admin` / `moderator` / `user`, checked via `has_role()`    |
| `connections`    | Connection requests, unique per pair in either direction    |
| `conversations`  | One thread per connected pair                               |
| `messages`       | Chat messages, broadcast over Supabase Realtime             |
| `matches`        | Cache for computed scores (written server-side only)        |
| `profile_views`  | Drives "who viewed your profile"                            |
| `reports`        | Trust & safety reports, readable by moderators              |

Every table has row-level security enabled with explicit policies, so access
control is enforced by Postgres rather than by application code. Two rules worth
knowing:

- You can only open a conversation with someone you're **connected** to — the
  `conversations` insert policy calls `are_connected()`.
- Messages are readable only by participants, via `is_conversation_participant()`.

### Auth setup

Email/password works out of the box. For Google sign-in, enable the Google
provider in Supabase → Authentication → Providers, and add
`https://YOUR-DOMAIN/auth/callback` to the allowed redirect URLs.

If you leave email confirmation on, new users land on `/auth/callback` after
confirming; with it off they go straight to `/onboarding`.

## How matching works

`src/lib/compatibility.ts` is a pure function of two profiles. It scores nine
dimensions, each weighted:

| Dimension              | Weight |
| ---------------------- | -----: |
| Skills complementarity |    18% |
| Role split             |    14% |
| Industry alignment     |    12% |
| Commitment level       |    12% |
| Stage alignment        |    10% |
| Timezone overlap       |    10% |
| Risk appetite          |     8% |
| Communication style    |     8% |
| Vision & goals         |     8% |

Being a pure function makes results deterministic, cacheable, and testable, and
it means matching costs nothing to run and never depends on a third-party API
being up. Unanswered fields score a neutral 50 rather than guessing, which is
why profile completeness is surfaced throughout the UI.

Skills scoring peaks at roughly 25% overlap — a great founding pair shares
enough vocabulary to communicate but mostly covers different ground.

If you later want an LLM to write the narrative summaries, call it from a
`createServerFn` and persist the result into `matches.breakdown`; the table and
the score cache already exist for that.

## Project layout

```
src/
  components/     Shared UI — app shell, session provider, forms, founder cards
  hooks/          TanStack Query data hooks (profile, connections, messaging)
  integrations/
    supabase/     Client, admin client, auth middleware, generated types
  lib/            Domain logic — compatibility engine, profile vocabulary, format
  routes/         File-based routes; routeTree.gen.ts is generated, don't edit
  styles.css      Design tokens and utilities
supabase/
  migrations/     SQL migrations, applied in filename order
```

## Deployment

`npm run build` produces a self-contained Node server at
`.output/server/index.mjs`. Set the same environment variables from `.env` on
your host and run `npm start`.

To target a different platform, change the Nitro preset in `vite.config.ts` (or
set `NITRO_PRESET`) — e.g. `cloudflare_module`, `vercel`, `netlify`.

## Security notes

- `.env` is gitignored. If credentials were ever committed, rotate them in the
  Supabase dashboard.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS. Only ever read it from `*.server.ts`
  modules, which are excluded from the client bundle.
- Never prefix a secret with `VITE_` — those values are inlined into JavaScript
  served to the browser.
