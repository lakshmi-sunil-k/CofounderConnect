export type { Profile } from "@/integrations/backenly/types";
import type { Profile } from "@/integrations/backenly/types";

/**
 * The vocabulary the whole product agrees on. Filters, onboarding, the profile
 * editor and the compatibility engine all read from these lists, so adding an
 * option here makes it available everywhere at once.
 */

export const STARTUP_STAGES = [
  "Just an idea",
  "Validating",
  "Building MVP",
  "Launched",
  "Revenue generating",
  "Scaling",
] as const;

export const TECHNICAL_LEVELS = [
  "Non-technical",
  "Technical-curious",
  "Technical",
  "Deeply technical",
] as const;

export const INDUSTRIES = [
  "AI / ML",
  "SaaS",
  "Fintech",
  "Healthtech",
  "Edtech",
  "E-commerce",
  "Climate",
  "Consumer",
  "Developer tools",
  "Marketplace",
  "Hardware",
  "Biotech",
  "Gaming",
  "Other",
] as const;

export const SKILLS = [
  "Frontend",
  "Backend",
  "Mobile",
  "Machine learning",
  "Data engineering",
  "DevOps",
  "Product design",
  "UX research",
  "Product management",
  "Growth marketing",
  "Content",
  "Sales",
  "Business development",
  "Fundraising",
  "Operations",
  "Finance",
  "Legal",
  "Community",
  "Hardware",
  "Research",
] as const;

/** Skills that read as "builds the product" vs "takes it to market". */
const TECHNICAL_SKILLS = new Set<string>([
  "Frontend",
  "Backend",
  "Mobile",
  "Machine learning",
  "Data engineering",
  "DevOps",
  "Hardware",
  "Research",
]);

const BUSINESS_SKILLS = new Set<string>([
  "Growth marketing",
  "Content",
  "Sales",
  "Business development",
  "Fundraising",
  "Operations",
  "Finance",
  "Legal",
  "Community",
]);

export function skillKind(skill: string): "technical" | "business" | "product" {
  if (TECHNICAL_SKILLS.has(skill)) return "technical";
  if (BUSINESS_SKILLS.has(skill)) return "business";
  return "product";
}

export const FUNDING_STATUSES = [
  "Bootstrapped",
  "Friends & family",
  "Pre-seed",
  "Seed",
  "Series A+",
  "Not raising yet",
] as const;

export const AVAILABILITY = [
  "Nights & weekends",
  "Part-time (10-25h)",
  "Most of the week (25-40h)",
  "Full-time",
] as const;

export const WORK_STYLES = ["Remote-first", "Hybrid", "In-person", "Flexible"] as const;

export const RISK_TOLERANCES = ["Cautious", "Balanced", "Ambitious", "All-in"] as const;

export const COMMUNICATION_STYLES = [
  "Async & written",
  "Daily standups",
  "Frequent calls",
  "Flexible",
] as const;

export const LANGUAGES = [
  "English",
  "Spanish",
  "Mandarin",
  "Hindi",
  "Arabic",
  "French",
  "German",
  "Portuguese",
  "Japanese",
  "Russian",
  "Korean",
  "Italian",
] as const;

/** UTC offsets, stored as the string shown in the UI. */
export const TIMEZONES = [
  "UTC-11",
  "UTC-10",
  "UTC-9",
  "UTC-8",
  "UTC-7",
  "UTC-6",
  "UTC-5",
  "UTC-4",
  "UTC-3",
  "UTC-2",
  "UTC-1",
  "UTC+0",
  "UTC+1",
  "UTC+2",
  "UTC+3",
  "UTC+4",
  "UTC+5",
  "UTC+5:30",
  "UTC+6",
  "UTC+7",
  "UTC+8",
  "UTC+9",
  "UTC+10",
  "UTC+11",
  "UTC+12",
] as const;

export const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Netherlands",
  "Spain",
  "Italy",
  "Sweden",
  "Poland",
  "India",
  "Singapore",
  "Australia",
  "Japan",
  "South Korea",
  "Brazil",
  "Mexico",
  "Argentina",
  "Nigeria",
  "Kenya",
  "South Africa",
  "United Arab Emirates",
  "Israel",
  "Other",
] as const;

/** Parses "UTC+5:30" into hours as a number. Returns null when unset. */
export function timezoneOffset(tz: string | null | undefined): number | null {
  if (!tz) return null;
  const match = /^UTC([+-])(\d{1,2})(?::(\d{2}))?$/.exec(tz.trim());
  if (!match) return null;
  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = match[3] ? Number(match[3]) : 0;
  return sign * (hours + minutes / 60);
}

export function displayName(profile: Pick<Profile, "full_name"> | null | undefined): string {
  return profile?.full_name?.trim() || "Anonymous founder";
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function locationOf(profile: Pick<Profile, "city" | "country">): string | null {
  const parts = [profile.city, profile.country].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Fields we ask for during onboarding, used to show a completeness meter. */
const COMPLETENESS_FIELDS: Array<keyof Profile> = [
  "full_name",
  "headline",
  "country",
  "startup_stage",
  "skills",
  "technical_level",
  "industry",
  "availability",
  "work_style",
  "risk_tolerance",
  "communication_style",
  "timezone",
  "vision_statement",
  "goals",
  "languages",
];

export function profileCompleteness(profile: Profile | null | undefined): number {
  if (!profile) return 0;
  const filled = COMPLETENESS_FIELDS.filter((field) => {
    const value = profile[field];
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "string") return value.trim().length > 0;
    return value !== null && value !== undefined;
  }).length;
  return Math.round((filled / COMPLETENESS_FIELDS.length) * 100);
}
