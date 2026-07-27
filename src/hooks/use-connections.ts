import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BackenlyError, from } from "@/integrations/backenly/client";
import { toProfile, type ConnectionRow } from "@/integrations/backenly/types";
import { useSession } from "@/components/session-provider";
import type { Profile } from "@/lib/profile";

export type Connection = ConnectionRow;

export type ConnectionWithProfile = Connection & {
  /** The other person in the connection, relative to the signed-in user. */
  other: Profile;
  /** True when the signed-in user received the request. */
  incoming: boolean;
};

export const connectionKeys = {
  all: ["connections"] as const,
  list: (userId: string | undefined) => [...connectionKeys.all, "list", userId] as const,
};

/** Every connection the signed-in user is part of, with the other profile joined in. */
export function useConnections() {
  const { user } = useSession();

  return useQuery({
    queryKey: connectionKeys.list(user?.id),
    enabled: Boolean(user),
    queryFn: async (): Promise<ConnectionWithProfile[]> => {
      const rows = await from("connections")
        .select("*")
        .or(`requester_id.eq.${user!.id},addressee_id.eq.${user!.id}`)
        .order("updatedAt", { ascending: false });
      if (rows.length === 0) return [];

      const otherIds = rows.map((row) =>
        row.requester_id === user!.id ? row.addressee_id : row.requester_id,
      );

      const profiles = await from("profiles").select("*").in("user_id", otherIds);
      const byUserId = new Map(profiles.map((row) => [row.user_id, toProfile(row)]));

      return rows
        .map((row) => {
          const otherId = row.requester_id === user!.id ? row.addressee_id : row.requester_id;
          const other = byUserId.get(otherId);
          return other ? { ...row, other, incoming: row.addressee_id === user!.id } : null;
        })
        .filter((row): row is ConnectionWithProfile => row !== null);
    },
  });
}

/** The connection between the signed-in user and one other person, if any. */
export function useConnectionWith(otherUserId: string | undefined) {
  const { data, isLoading } = useConnections();
  const connection = data?.find((row) => row.other.id === otherUserId);
  return { connection, isLoading };
}

export function useSendConnectionRequest() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ addresseeId, message }: { addresseeId: string; message?: string }) => {
      if (!user) throw new Error("You must be signed in.");
      if (user.id === addresseeId) throw new Error("You can't connect with yourself.");

      try {
        return await from("connections")
          .insert({
            requester_id: user.id,
            addressee_id: addresseeId,
            message: message?.trim() || null,
          })
          .select("*")
          .single();
      } catch (error) {
        // 409 / 23505 — the unique pair index already has a row in some direction.
        if (error instanceof BackenlyError && (error.status === 409 || error.code === "23505")) {
          throw new Error("You've already connected with this founder.");
        }
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: connectionKeys.all });
    },
  });
}

export function useRespondToConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      connectionId,
      status,
    }: {
      connectionId: string;
      status: "accepted" | "declined";
    }) => {
      return from("connections").update({ status }).eq("id", connectionId).select("*").single();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: connectionKeys.all });
    },
  });
}

export function useReportProfile() {
  const { user } = useSession();

  return useMutation({
    mutationFn: async ({ reportedId, reason }: { reportedId: string; reason: string }) => {
      if (!user) throw new Error("You must be signed in.");
      await from("reports").insert({
        reporter_id: user.id,
        reported_id: reportedId,
        reason: reason.trim(),
      });
    },
  });
}
