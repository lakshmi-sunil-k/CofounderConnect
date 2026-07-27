import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { displayName, initialsOf, locationOf, type Profile } from "@/lib/profile";
import { scoreTone, type Compatibility } from "@/lib/compatibility";

export function Avatar({
  profile,
  size = 44,
}: {
  profile: Pick<Profile, "full_name" | "avatar_url">;
  size?: number;
}) {
  const name = displayName(profile);

  if (profile.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={name}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full border border-border bg-muted font-medium text-muted-foreground"
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34) }}
    >
      {initialsOf(name)}
    </span>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-muted-foreground">
      {children}
    </span>
  );
}

/** Circular compatibility gauge. */
export function ScoreRing({ score, size = 72 }: { score: number; size?: number }) {
  const stroke = Math.max(4, size * 0.09);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * circumference;
  const tone = scoreTone(score);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Compatibility score ${score} out of 100 — ${tone.label}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-border"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className={tone.className}
        />
      </svg>
      <span
        className="tabular absolute inset-0 grid place-items-center font-semibold tracking-[-0.02em]"
        style={{ fontSize: size * 0.3 }}
      >
        {score}
      </span>
    </div>
  );
}

export function ScoreBar({ score }: { score: number }) {
  const tone = scoreTone(score);
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        className={`h-full rounded-full bg-current transition-[width] duration-500 ${tone.className}`}
        style={{ width: `${Math.max(2, Math.min(100, score))}%` }}
      />
    </div>
  );
}

export function FounderCard({
  profile,
  compatibility,
}: {
  profile: Profile;
  compatibility?: Compatibility;
}) {
  const name = displayName(profile);
  const location = locationOf(profile);
  const skills = (profile.skills ?? []).slice(0, 4);
  const extra = (profile.skills?.length ?? 0) - skills.length;

  return (
    <Link
      to="/profile/$id"
      params={{ id: profile.id }}
      className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20 hover:bg-surface"
    >
      <div className="flex items-start gap-3.5">
        <Avatar profile={profile} size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium tracking-[-0.01em]">{name}</h3>
          {profile.headline && (
            <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {profile.headline}
            </p>
          )}
          {location && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" />
              {location}
            </p>
          )}
        </div>
        {compatibility && compatibility.score > 0 && (
          <ScoreRing score={compatibility.score} size={52} />
        )}
      </div>

      {skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <Chip key={skill}>{skill}</Chip>
          ))}
          {extra > 0 && <Chip>+{extra}</Chip>}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-border pt-3.5 text-xs text-muted-foreground">
        {profile.startup_stage && <span>{profile.startup_stage}</span>}
        {profile.industry && (
          <>
            <span aria-hidden>·</span>
            <span>{profile.industry}</span>
          </>
        )}
        {profile.availability && (
          <>
            <span aria-hidden>·</span>
            <span>{profile.availability}</span>
          </>
        )}
      </div>
    </Link>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-surface px-6 py-14 text-center">
      <h3 className="text-base font-medium">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
