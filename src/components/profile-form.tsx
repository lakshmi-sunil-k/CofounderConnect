import {
  MultiSelect,
  NumberField,
  SelectField,
  TextArea,
  TextField,
} from "@/components/form-fields";
import {
  AVAILABILITY,
  COMMUNICATION_STYLES,
  COUNTRIES,
  FUNDING_STATUSES,
  INDUSTRIES,
  LANGUAGES,
  RISK_TOLERANCES,
  SKILLS,
  STARTUP_STAGES,
  TECHNICAL_LEVELS,
  TIMEZONES,
  WORK_STYLES,
  type Profile,
} from "@/lib/profile";
import type { ProfileUpdate } from "@/integrations/backenly/types";

/**
 * One editable shape for a founder profile, shared by onboarding (as steps)
 * and settings (as one long form) so the two can never drift apart.
 */
export type ProfileDraft = {
  full_name: string;
  headline: string;
  country: string | null;
  city: string;
  age: number | null;
  timezone: string | null;
  languages: string[];
  startup_stage: string | null;
  industry: string | null;
  skills: string[];
  technical_level: string | null;
  years_experience: number | null;
  funding_status: string | null;
  availability: string | null;
  work_style: string | null;
  risk_tolerance: string | null;
  communication_style: string | null;
  vision_statement: string;
  startup_idea: string;
  goals: string;
  linkedin_url: string;
  portfolio_url: string;
  avatar_url: string;
};

export function draftFromProfile(profile: Profile | null | undefined): ProfileDraft {
  return {
    full_name: profile?.full_name ?? "",
    headline: profile?.headline ?? "",
    country: profile?.country ?? null,
    city: profile?.city ?? "",
    age: profile?.age ?? null,
    timezone: profile?.timezone ?? null,
    languages: profile?.languages ?? [],
    startup_stage: profile?.startup_stage ?? null,
    industry: profile?.industry ?? null,
    skills: profile?.skills ?? [],
    technical_level: profile?.technical_level ?? null,
    years_experience: profile?.years_experience ?? null,
    funding_status: profile?.funding_status ?? null,
    availability: profile?.availability ?? null,
    work_style: profile?.work_style ?? null,
    risk_tolerance: profile?.risk_tolerance ?? null,
    communication_style: profile?.communication_style ?? null,
    vision_statement: profile?.vision_statement ?? "",
    startup_idea: profile?.startup_idea ?? "",
    goals: profile?.goals ?? "",
    linkedin_url: profile?.linkedin_url ?? "",
    portfolio_url: profile?.portfolio_url ?? "",
    avatar_url: profile?.avatar_url ?? "",
  };
}

/** Empty strings become NULL so "unanswered" is one value, not two. */
function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function draftToUpdate(draft: ProfileDraft): ProfileUpdate {
  return {
    full_name: orNull(draft.full_name),
    headline: orNull(draft.headline),
    country: draft.country,
    city: orNull(draft.city),
    age: draft.age,
    timezone: draft.timezone,
    languages: draft.languages,
    startup_stage: draft.startup_stage,
    industry: draft.industry,
    skills: draft.skills,
    technical_level: draft.technical_level,
    years_experience: draft.years_experience,
    funding_status: draft.funding_status,
    availability: draft.availability,
    work_style: draft.work_style,
    risk_tolerance: draft.risk_tolerance,
    communication_style: draft.communication_style,
    vision_statement: orNull(draft.vision_statement),
    startup_idea: orNull(draft.startup_idea),
    goals: orNull(draft.goals),
    linkedin_url: orNull(draft.linkedin_url),
    portfolio_url: orNull(draft.portfolio_url),
    avatar_url: orNull(draft.avatar_url),
  };
}

export type DraftSetter = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;

type SectionProps = { draft: ProfileDraft; set: DraftSetter };

export function BasicsSection({ draft, set }: SectionProps) {
  return (
    <div className="space-y-5">
      <TextField
        label="Full name"
        value={draft.full_name}
        onChange={(value) => set("full_name", value)}
        placeholder="Ada Lovelace"
        maxLength={80}
        required
      />
      <TextField
        label="Headline"
        hint="One line people see first"
        value={draft.headline}
        onChange={(value) => set("headline", value)}
        placeholder="Ex-Stripe engineer looking for a commercial co-founder"
        maxLength={120}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Country"
          value={draft.country}
          onChange={(value) => set("country", value)}
          options={COUNTRIES}
        />
        <TextField
          label="City"
          value={draft.city}
          onChange={(value) => set("city", value)}
          placeholder="Berlin"
          maxLength={80}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Timezone"
          hint="Used for overlap scoring"
          value={draft.timezone}
          onChange={(value) => set("timezone", value)}
          options={TIMEZONES}
        />
        <NumberField
          label="Age"
          hint="Optional"
          value={draft.age}
          onChange={(value) => set("age", value)}
          min={16}
          max={100}
        />
      </div>
      <MultiSelect
        label="Languages"
        values={draft.languages}
        onChange={(values) => set("languages", values)}
        options={LANGUAGES}
        max={6}
      />
    </div>
  );
}

export function ExpertiseSection({ draft, set }: SectionProps) {
  return (
    <div className="space-y-5">
      <MultiSelect
        label="Skills"
        hint="Pick up to 8 — complementarity is 18% of your match score"
        values={draft.skills}
        onChange={(values) => set("skills", values)}
        options={SKILLS}
        max={8}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Technical level"
          value={draft.technical_level}
          onChange={(value) => set("technical_level", value)}
          options={TECHNICAL_LEVELS}
        />
        <NumberField
          label="Years of experience"
          value={draft.years_experience}
          onChange={(value) => set("years_experience", value)}
          min={0}
          max={60}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Industry"
          value={draft.industry}
          onChange={(value) => set("industry", value)}
          options={INDUSTRIES}
        />
        <SelectField
          label="Startup stage"
          value={draft.startup_stage}
          onChange={(value) => set("startup_stage", value)}
          options={STARTUP_STAGES}
        />
      </div>
      <SelectField
        label="Funding status"
        value={draft.funding_status}
        onChange={(value) => set("funding_status", value)}
        options={FUNDING_STATUSES}
      />
    </div>
  );
}

export function WorkingStyleSection({ draft, set }: SectionProps) {
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Availability"
          hint="12% of your score"
          value={draft.availability}
          onChange={(value) => set("availability", value)}
          options={AVAILABILITY}
        />
        <SelectField
          label="Work style"
          value={draft.work_style}
          onChange={(value) => set("work_style", value)}
          options={WORK_STYLES}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Risk appetite"
          value={draft.risk_tolerance}
          onChange={(value) => set("risk_tolerance", value)}
          options={RISK_TOLERANCES}
        />
        <SelectField
          label="Communication style"
          value={draft.communication_style}
          onChange={(value) => set("communication_style", value)}
          options={COMMUNICATION_STYLES}
        />
      </div>
    </div>
  );
}

export function VisionSection({ draft, set }: SectionProps) {
  return (
    <div className="space-y-5">
      <TextArea
        label="Your vision"
        value={draft.vision_statement}
        onChange={(value) => set("vision_statement", value)}
        placeholder="What do you want to be true in five years, and why you?"
        rows={4}
        maxLength={800}
      />
      <TextArea
        label="Your idea (if you have one)"
        value={draft.startup_idea}
        onChange={(value) => set("startup_idea", value)}
        placeholder="What are you building, who is it for, and what have you validated?"
        rows={4}
        maxLength={800}
      />
      <TextArea
        label="What you're looking for"
        value={draft.goals}
        onChange={(value) => set("goals", value)}
        placeholder="The co-founder you need, and what the first six months look like."
        rows={3}
        maxLength={600}
      />
    </div>
  );
}

export function LinksSection({ draft, set }: SectionProps) {
  return (
    <div className="space-y-5">
      <TextField
        label="LinkedIn"
        value={draft.linkedin_url}
        onChange={(value) => set("linkedin_url", value)}
        placeholder="https://linkedin.com/in/…"
        type="url"
        maxLength={300}
      />
      <TextField
        label="Portfolio or website"
        value={draft.portfolio_url}
        onChange={(value) => set("portfolio_url", value)}
        placeholder="https://…"
        type="url"
        maxLength={300}
      />
      <TextField
        label="Avatar image URL"
        hint="Optional"
        value={draft.avatar_url}
        onChange={(value) => set("avatar_url", value)}
        placeholder="https://…"
        type="url"
        maxLength={500}
      />
    </div>
  );
}
