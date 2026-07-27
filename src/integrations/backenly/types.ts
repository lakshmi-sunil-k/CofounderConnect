/**
 * Row types for the Backenly workspace schema.
 *
 * Two things differ from a hand-written Postgres schema and are deliberate:
 *
 * 1. Backenly provisions `id`, `createdAt`, `updatedAt` and a soft-delete
 *    `deleted_at` on every table. Timestamps are camelCase.
 * 2. `profiles.id` is a surrogate row key; the app identifies a founder by
 *    `user_id` (FK to `users`). The domain `Profile` below therefore exposes
 *    `id` AS the user id, so routes and links stay keyed to the person rather
 *    than to a row that could be recreated.
 *
 * `skills` / `languages` are jsonb (Backenly rejects `text[]`), and PostgREST
 * returns jsonb already parsed, so they arrive as real arrays.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ConnectionStatus = "pending" | "accepted" | "declined";
export type ReportStatus = "open" | "reviewing" | "resolved" | "dismissed";
export type UserRole = "user" | "moderator" | "admin";

/** Backenly's built-in end-user table. */
export type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  is_blocked: boolean;
  last_login: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProfileRow = {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  country: string | null;
  city: string | null;
  age: number | null;
  startup_stage: string | null;
  skills: string[] | null;
  technical_level: string | null;
  industry: string | null;
  years_experience: number | null;
  languages: string[] | null;
  funding_status: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  availability: string | null;
  work_style: string | null;
  vision_statement: string | null;
  startup_idea: string | null;
  risk_tolerance: string | null;
  communication_style: string | null;
  timezone: string | null;
  goals: string | null;
  is_public: boolean;
  is_flagged: boolean;
  onboarding_completed: boolean;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type ConnectionRow = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: ConnectionStatus;
  message: string | null;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type ConversationRow = {
  id: string;
  user_a: string;
  user_b: string;
  last_message_at: string;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type ProfileViewRow = {
  id: string;
  profile_user_id: string;
  viewer_id: string;
  viewed_at: string;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type ReportRow = {
  id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
  deleted_at: string | null;
};

export type Tables = {
  users: UserRow;
  profiles: ProfileRow;
  connections: ConnectionRow;
  conversations: ConversationRow;
  messages: MessageRow;
  profile_views: ProfileViewRow;
  reports: ReportRow;
};

export type TableName = keyof Tables;

/**
 * The app's founder profile. `id` is the **user id** — see the note above.
 * Array fields are non-null here so components never need `?? []`.
 */
export type Profile = Omit<ProfileRow, "id" | "user_id" | "skills" | "languages" | "deleted_at"> & {
  id: string;
  skills: string[];
  languages: string[];
};

export function toProfile(row: ProfileRow): Profile {
  const { id: _rowId, user_id, skills, languages, deleted_at: _deleted, ...rest } = row;
  return { ...rest, id: user_id, skills: skills ?? [], languages: languages ?? [] };
}

/** Fields a user may write to their own profile. */
export type ProfileUpdate = Partial<
  Omit<ProfileRow, "id" | "user_id" | "createdAt" | "updatedAt" | "deleted_at">
>;
