import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { EmptyState, FounderCard } from "@/components/founder";
import { Button, MultiSelect, SelectField } from "@/components/form-fields";
import { emptyFilters, useDiscover, type DiscoverFilters } from "@/hooks/use-discover";
import {
  AVAILABILITY,
  COUNTRIES,
  INDUSTRIES,
  SKILLS,
  STARTUP_STAGES,
  TECHNICAL_LEVELS,
} from "@/lib/profile";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover co-founders — Cofounder Connect" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DiscoverPage,
});

function DiscoverPage() {
  return (
    <AppShell>
      <Discover />
    </AppShell>
  );
}

function Discover() {
  const [filters, setFilters] = useState<DiscoverFilters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);
  const { data, isLoading, isError, error, hasProfile } = useDiscover(filters);

  function set<K extends keyof DiscoverFilters>(key: K, value: DiscoverFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const activeFilterCount = [
    filters.country,
    filters.industry,
    filters.stage,
    filters.technicalLevel,
    filters.availability,
    filters.skills.length > 0 ? "skills" : null,
    filters.minScore > 0 ? "score" : null,
  ].filter(Boolean).length;

  return (
    <>
      <PageHeader
        title="Discover"
        description="Every founder, ranked by how well they complement you."
      />

      {!hasProfile && (
        <div className="mb-7 flex flex-wrap items-center gap-4 rounded-lg border border-accent/30 bg-accent/[0.06] p-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Complete your profile to get ranked matches</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Until then you'll see founders in no particular order.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Complete profile
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filters.query}
            onChange={(event) => set("query", event.target.value)}
            placeholder="Search names, headlines, ideas…"
            className="h-9 w-full rounded-md border border-input bg-background pl-10 pr-4 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-ring"
          />
        </div>
        <Button variant="secondary" onClick={() => setShowFilters((open) => !open)}>
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <span className="tabular grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-medium text-accent-foreground">
              {activeFilterCount}
            </span>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            onClick={() => setFilters({ ...emptyFilters, query: filters.query })}
          >
            <X className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {showFilters && (
        <div className="mt-4 space-y-5 rounded-lg border border-border bg-card p-5 shadow-card-soft">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              label="Country"
              value={filters.country}
              onChange={(value) => set("country", value)}
              options={COUNTRIES}
              placeholder="Anywhere"
            />
            <SelectField
              label="Industry"
              value={filters.industry}
              onChange={(value) => set("industry", value)}
              options={INDUSTRIES}
              placeholder="Any industry"
            />
            <SelectField
              label="Startup stage"
              value={filters.stage}
              onChange={(value) => set("stage", value)}
              options={STARTUP_STAGES}
              placeholder="Any stage"
            />
            <SelectField
              label="Technical level"
              value={filters.technicalLevel}
              onChange={(value) => set("technicalLevel", value)}
              options={TECHNICAL_LEVELS}
              placeholder="Any level"
            />
            <SelectField
              label="Availability"
              value={filters.availability}
              onChange={(value) => set("availability", value)}
              options={AVAILABILITY}
              placeholder="Any availability"
            />
            <label className="block">
              <span className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium">Minimum score</span>
                <span className="text-[11px] text-muted-foreground">{filters.minScore}</span>
              </span>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={filters.minScore}
                onChange={(event) => set("minScore", Number(event.target.value))}
                className="mt-3 w-full accent-primary"
                disabled={!hasProfile}
              />
            </label>
          </div>
          <MultiSelect
            label="Skills they should have"
            values={filters.skills}
            onChange={(values) => set("skills", values)}
            options={SKILLS}
          />
        </div>
      )}

      <div className="mt-8">
        {isLoading ? (
          <div className="grid place-items-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Couldn't load founders"
            description={
              error instanceof Error
                ? error.message
                : "Something went wrong talking to the database."
            }
          />
        ) : data && data.length > 0 ? (
          <>
            <p className="mb-5 text-sm text-muted-foreground">
              {data.length} founder{data.length === 1 ? "" : "s"}
              {hasProfile ? ", best match first" : ""}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.map(({ profile, compatibility }) => (
                <FounderCard key={profile.id} profile={profile} compatibility={compatibility} />
              ))}
            </div>
          </>
        ) : (
          <EmptyState
            title="No founders match those filters"
            description="Try widening your search — or clear the filters to see everyone."
            action={
              activeFilterCount > 0 ? (
                <Button variant="secondary" onClick={() => setFilters(emptyFilters)}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        )}
      </div>
    </>
  );
}
