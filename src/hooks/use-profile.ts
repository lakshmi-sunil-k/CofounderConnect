import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { from } from "@/integrations/backenly/client";
import { toProfile, type ProfileUpdate } from "@/integrations/backenly/types";
import { useSession } from "@/components/session-provider";
import type { Profile } from "@/lib/profile";

export const profileKeys = {
  all: ["profiles"] as const,
  me: () => [...profileKeys.all, "me"] as const,
  byId: (userId: string) => [...profileKeys.all, "byId", userId] as const,
};

/** The signed-in user's own profile, or null if they haven't created one. */
export function useMyProfile() {
  const { user } = useSession();

  return useQuery({
    queryKey: profileKeys.me(),
    enabled: Boolean(user),
    queryFn: async (): Promise<Profile | null> => {
      const row = await from("profiles").select("*").eq("user_id", user!.id).maybeSingle();
      return row ? toProfile(row) : null;
    },
  });
}

/** Another founder's profile, addressed by user id. */
export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKeys.byId(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: async (): Promise<Profile | null> => {
      const row = await from("profiles").select("*").eq("user_id", userId!).maybeSingle();
      return row ? toProfile(row) : null;
    },
  });
}

export function useUpdateProfile() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: ProfileUpdate): Promise<Profile> => {
      if (!user) throw new Error("You must be signed in.");

      // Upsert on user_id: the row may not exist yet on first save, and the
      // unique constraint on profiles.user_id makes the merge unambiguous.
      const row = await from("profiles")
        .upsert({ ...patch, user_id: user.id }, { onConflict: "user_id" })
        .select("*")
        .single();
      return toProfile(row);
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me(), profile);
      queryClient.invalidateQueries({ queryKey: profileKeys.byId(profile.id) });
      queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
  });
}

/** Records that the signed-in user looked at someone's profile. Best-effort. */
export function useRecordProfileView() {
  const { user } = useSession();

  return useMutation({
    mutationFn: async (profileUserId: string) => {
      if (!user || user.id === profileUserId) return;
      await from("profile_views").upsert(
        {
          profile_user_id: profileUserId,
          viewer_id: user.id,
          viewed_at: new Date().toISOString(),
        },
        { onConflict: "profile_user_id,viewer_id" },
      );
    },
  });
}

export function useProfileViewers(limit = 6) {
  const { user } = useSession();

  return useQuery({
    queryKey: ["profile-views", user?.id, limit],
    enabled: Boolean(user),
    queryFn: async () => {
      const views = await from("profile_views")
        .select("viewer_id,viewed_at")
        .eq("profile_user_id", user!.id)
        .order("viewed_at", { ascending: false })
        .limit(limit);
      if (views.length === 0) return [];

      const rows = await from("profiles")
        .select("*")
        .in(
          "user_id",
          views.map((view) => view.viewer_id),
        );

      const byUserId = new Map(rows.map((row) => [row.user_id, toProfile(row)]));
      return views
        .map((view) => ({ viewedAt: view.viewed_at, profile: byUserId.get(view.viewer_id) }))
        .filter((entry): entry is { viewedAt: string; profile: Profile } => Boolean(entry.profile));
    },
  });
}
