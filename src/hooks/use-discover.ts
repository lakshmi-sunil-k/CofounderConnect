import { useQuery } from "@tanstack/react-query";
import { from } from "@/integrations/backenly/client";
import { toProfile } from "@/integrations/backenly/types";
import { useSession } from "@/components/session-provider";
import { useMyProfile } from "@/hooks/use-profile";
import { computeCompatibility, type Compatibility } from "@/lib/compatibility";
import type { Profile } from "@/lib/profile";

export type DiscoverFilters = {
  query: string;
  country: string | null;
  industry: string | null;
  stage: string | null;
  technicalLevel: string | null;
  availability: string | null;
  skills: string[];
  minScore: number;
};

export const emptyFilters: DiscoverFilters = {
  query: "",
  country: null,
  industry: null,
  stage: null,
  technicalLevel: null,
  availability: null,
  skills: [],
  minScore: 0,
};

export type DiscoverResult = {
  profile: Profile;
  compatibility: Compatibility;
};

/** How many candidates we pull before scoring locally. */
const CANDIDATE_LIMIT = 200;

const EMPTY_COMPATIBILITY: Compatibility = {
  score: 0,
  dimensions: [],
  sharedSkills: [],
  complementarySkills: [],
  strengths: [],
  watchouts: [],
  conversationStarters: [],
};

/**
 * Candidate founders ranked by compatibility with the signed-in user.
 *
 * Column filters run in Postgres. Skill filtering runs locally because `skills`
 * is jsonb on Backenly (it rejects `text[]`), so there is no array-overlap
 * operator to push down — and we already hold the shortlist to score it.
 */
export function useDiscover(filters: DiscoverFilters) {
  const { user } = useSession();
  const { data: myProfile, isLoading: profileLoading } = useMyProfile();

  const query = useQuery({
    queryKey: ["discover", user?.id, filters],
    enabled: Boolean(user) && !profileLoading,
    queryFn: async (): Promise<DiscoverResult[]> => {
      let request = from("profiles")
        .select("*")
        .eq("is_public", true)
        .eq("is_flagged", false)
        .eq("onboarding_completed", true)
        .neq("user_id", user!.id)
        .limit(CANDIDATE_LIMIT);

      if (filters.country) request = request.eq("country", filters.country);
      if (filters.industry) request = request.eq("industry", filters.industry);
      if (filters.stage) request = request.eq("startup_stage", filters.stage);
      if (filters.technicalLevel) request = request.eq("technical_level", filters.technicalLevel);
      if (filters.availability) request = request.eq("availability", filters.availability);

      const term = filters.query.trim();
      if (term) {
        // PostgREST's `or` takes a comma-separated filter list, so commas and
        // parens inside the term would break the grammar.
        const safe = term.replace(/[(),*]/g, " ").trim();
        if (safe) {
          request = request.or(
            `full_name.ilike.*${safe}*,headline.ilike.*${safe}*,startup_idea.ilike.*${safe}*,vision_statement.ilike.*${safe}*`,
          );
        }
      }

      const rows = await request;
      let candidates = rows.map(toProfile);

      if (filters.skills.length > 0) {
        const wanted = new Set(filters.skills);
        candidates = candidates.filter((profile) => profile.skills.some((s) => wanted.has(s)));
      }

      // Without our own profile there is nothing to score against, so show the
      // candidates unranked rather than an empty page.
      const results: DiscoverResult[] = candidates.map((profile) => ({
        profile,
        compatibility: myProfile ? computeCompatibility(myProfile, profile) : EMPTY_COMPATIBILITY,
      }));

      return results
        .filter((result) => !myProfile || result.compatibility.score >= filters.minScore)
        .sort((a, b) => b.compatibility.score - a.compatibility.score);
    },
  });

  return { ...query, myProfile, hasProfile: Boolean(myProfile?.onboarding_completed) };
}

/** Top matches for the dashboard — same engine, no filters. */
export function useTopMatches(limit = 3) {
  const result = useDiscover(emptyFilters);
  return { ...result, data: result.data?.slice(0, limit) };
}
