/**
 * Builds the CofounderConnect schema + RLS on a Backenly project, then issues a
 * publishable API key for the frontend.
 *
 * Drives the Backenly MCP server over stdio (see lib-mcp.mjs). Schema mirrors
 * src/integrations/backenly/types.ts. `id`, timestamps and `deleted_at` are
 * provisioned by the platform, so they are not declared here.
 *
 *   node scripts/provision-backend.mjs <projectId> <mcpKey>
 */

import { connect } from "./lib-mcp.mjs";

const [, , PROJECT_ID, MCP_KEY] = process.argv;
if (!PROJECT_ID || !MCP_KEY) {
  console.error("usage: node scripts/provision-backend.mjs <projectId> <mcp_live_key>");
  process.exit(1);
}

const me = "backenly_jwt_claim('sub')::uuid";
const signedIn = "backenly_jwt_claim('sub') IS NOT NULL";

const MIGRATION = `
CREATE TABLE profiles (
  user_id uuid NOT NULL REFERENCES users(id),
  full_name text,
  avatar_url text,
  headline text,
  country text,
  city text,
  age integer,
  startup_stage text,
  skills jsonb,
  technical_level text,
  industry text,
  years_experience integer,
  languages jsonb,
  funding_status text,
  linkedin_url text,
  portfolio_url text,
  availability text,
  work_style text,
  vision_statement text,
  startup_idea text,
  risk_tolerance text,
  communication_style text,
  timezone text,
  goals text,
  is_public boolean NOT NULL DEFAULT true,
  is_flagged boolean NOT NULL DEFAULT false,
  onboarding_completed boolean NOT NULL DEFAULT false
);
ALTER TABLE profiles ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);

CREATE TABLE connections (
  requester_id uuid NOT NULL REFERENCES users(id),
  addressee_id uuid NOT NULL REFERENCES users(id),
  status text NOT NULL DEFAULT 'pending',
  message text
);
CREATE INDEX ON connections (requester_id);
CREATE INDEX ON connections (addressee_id);

CREATE TABLE conversations (
  user_a uuid NOT NULL REFERENCES users(id),
  user_b uuid NOT NULL REFERENCES users(id),
  last_message_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON conversations (user_a);
CREATE INDEX ON conversations (user_b);

CREATE TABLE messages (
  conversation_id uuid NOT NULL REFERENCES conversations(id),
  sender_id uuid NOT NULL REFERENCES users(id),
  body text NOT NULL,
  read_at timestamptz
);
CREATE INDEX ON messages (conversation_id);

CREATE TABLE profile_views (
  profile_user_id uuid NOT NULL REFERENCES users(id),
  viewer_id uuid NOT NULL REFERENCES users(id),
  viewed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profile_views ADD CONSTRAINT profile_views_pair_key UNIQUE (profile_user_id, viewer_id);

CREATE TABLE reports (
  reporter_id uuid NOT NULL REFERENCES users(id),
  reported_id uuid NOT NULL REFERENCES users(id),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open'
);
`.trim();

/** A conversation may only exist between an accepted connection. */
const acceptedPair = `EXISTS (
  SELECT 1 FROM connections c
  WHERE c.status = 'accepted'
    AND ((c.requester_id = conversations.user_a AND c.addressee_id = conversations.user_b)
      OR (c.requester_id = conversations.user_b AND c.addressee_id = conversations.user_a))
)`.replace(/\s+/g, " ");

/** Messages are readable only by the two participants of their conversation. */
const inConversation = `EXISTS (
  SELECT 1 FROM conversations c
  WHERE c.id = messages.conversation_id
    AND (c.user_a = ${me} OR c.user_b = ${me})
)`.replace(/\s+/g, " ");

const POLICIES = [
  {
    tableName: "profiles",
    select: {
      using: `user_id = ${me} OR (is_public = true AND is_flagged = false AND ${signedIn})`,
    },
    insert: { check: `user_id = ${me}` },
    update: { using: `user_id = ${me}`, check: `user_id = ${me}` },
    delete: { using: `user_id = ${me}` },
  },
  {
    tableName: "connections",
    select: { using: `requester_id = ${me} OR addressee_id = ${me}` },
    insert: { check: `requester_id = ${me} AND addressee_id <> ${me}` },
    update: {
      using: `requester_id = ${me} OR addressee_id = ${me}`,
      check: `requester_id = ${me} OR addressee_id = ${me}`,
    },
    delete: { using: `requester_id = ${me} OR addressee_id = ${me}` },
  },
  {
    tableName: "conversations",
    select: { using: `user_a = ${me} OR user_b = ${me}` },
    insert: { check: `(user_a = ${me} OR user_b = ${me}) AND ${acceptedPair}` },
    update: {
      using: `user_a = ${me} OR user_b = ${me}`,
      check: `user_a = ${me} OR user_b = ${me}`,
    },
    delete: { using: "false" },
  },
  {
    tableName: "messages",
    select: { using: inConversation },
    insert: { check: `sender_id = ${me} AND ${inConversation}` },
    // Only the recipient stamps read_at; senders cannot edit delivered messages.
    update: {
      using: `sender_id <> ${me} AND ${inConversation}`,
      check: `sender_id <> ${me} AND ${inConversation}`,
    },
    delete: { using: "false" },
  },
  {
    tableName: "profile_views",
    select: { using: `profile_user_id = ${me} OR viewer_id = ${me}` },
    insert: { check: `viewer_id = ${me} AND profile_user_id <> ${me}` },
    update: { using: `viewer_id = ${me}`, check: `viewer_id = ${me}` },
    delete: { using: "false" },
  },
  {
    tableName: "reports",
    select: { using: `reporter_id = ${me}` },
    insert: { check: `reporter_id = ${me} AND reported_id <> ${me}` },
    update: { using: "false" },
    delete: { using: "false" },
  },
];

const mcp = connect({ projectId: PROJECT_ID, key: MCP_KEY });

function show(label, result) {
  const flag = result.isError ? "FAIL" : "ok  ";
  console.log(`  ${flag} ${label}`);
  if (result.isError) console.log(result.text.split("\n").slice(0, 6).join("\n"));
}

try {
  const info = await mcp.init();
  console.log(`connected: ${info?.serverInfo?.name} ${info?.serverInfo?.version}\n`);

  console.log("state before:");
  const before = await mcp.call("read_backend_state");
  console.log(before.text.slice(0, 400), "\n");

  console.log("migration:");
  const migration = await mcp.call("apply_migration", { sql: MIGRATION });
  show("6 tables + constraints + indexes", migration);
  if (migration.isError) {
    console.log(migration.text.slice(0, 1500));
    mcp.close();
    process.exit(1);
  }

  console.log("\nrow-level security:");
  for (const policy of POLICIES) {
    show(policy.tableName, await mcp.call("set_rls", policy));
  }

  console.log("\napi key:");
  const key = await mcp.call("create_api_key", {
    description: "CofounderConnect web frontend",
    permissions: ["read:*", "write:*"],
  });
  console.log(key.text);

  console.log("\nstate after:");
  const after = await mcp.call("read_backend_state");
  console.log(after.text.slice(0, 900));
} finally {
  mcp.close();
}
process.exit(0);
