import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BackenlyError, from, subscribeTable } from "@/integrations/backenly/client";
import { toProfile, type ConversationRow, type MessageRow } from "@/integrations/backenly/types";
import { useSession } from "@/components/session-provider";
import type { Profile } from "@/lib/profile";

export type Message = MessageRow;
export type Conversation = ConversationRow;

export type ConversationSummary = Conversation & {
  other: Profile;
  lastMessage: Message | null;
  unread: number;
};

export const messagingKeys = {
  all: ["messaging"] as const,
  conversations: (userId: string | undefined) =>
    [...messagingKeys.all, "conversations", userId] as const,
  messages: (conversationId: string) => [...messagingKeys.all, "messages", conversationId] as const,
  unread: (userId: string | undefined) => [...messagingKeys.all, "unread", userId] as const,
};

/** conversations.user_a holds the smaller uuid — see the CHECK constraint. */
function orderedPair(a: string, b: string): { user_a: string; user_b: string } {
  return a < b ? { user_a: a, user_b: b } : { user_a: b, user_b: a };
}

export function useConversations() {
  const { user } = useSession();

  return useQuery({
    queryKey: messagingKeys.conversations(user?.id),
    enabled: Boolean(user),
    queryFn: async (): Promise<ConversationSummary[]> => {
      const conversations = await from("conversations")
        .select("*")
        .or(`user_a.eq.${user!.id},user_b.eq.${user!.id}`)
        .order("last_message_at", { ascending: false });
      if (conversations.length === 0) return [];

      const otherIds = conversations.map((row) =>
        row.user_a === user!.id ? row.user_b : row.user_a,
      );
      const conversationIds = conversations.map((row) => row.id);

      const [profiles, messages] = await Promise.all([
        from("profiles").select("*").in("user_id", otherIds),
        from("messages")
          .select("*")
          .in("conversation_id", conversationIds)
          .order("createdAt", { ascending: false }),
      ]);

      const byUserId = new Map(profiles.map((row) => [row.user_id, toProfile(row)]));

      // Newest-first, so the first hit per conversation is the latest message.
      const latest = new Map<string, Message>();
      const unread = new Map<string, number>();
      for (const message of messages) {
        if (!latest.has(message.conversation_id)) latest.set(message.conversation_id, message);
        if (message.sender_id !== user!.id && message.read_at === null) {
          unread.set(message.conversation_id, (unread.get(message.conversation_id) ?? 0) + 1);
        }
      }

      return conversations
        .map((row) => {
          const otherId = row.user_a === user!.id ? row.user_b : row.user_a;
          const other = byUserId.get(otherId);
          if (!other) return null;
          return {
            ...row,
            other,
            lastMessage: latest.get(row.id) ?? null,
            unread: unread.get(row.id) ?? 0,
          };
        })
        .filter((row): row is ConversationSummary => row !== null);
    },
  });
}

/** Total unread across every conversation, for the nav badge. */
export function useUnreadCount(): number {
  const { user } = useSession();

  const { data } = useQuery({
    queryKey: messagingKeys.unread(user?.id),
    enabled: Boolean(user),
    refetchInterval: 60_000,
    queryFn: async () => {
      // RLS limits this to conversations the user participates in.
      const rows = await from("messages")
        .select("id")
        .is("read_at", null)
        .neq("sender_id", user!.id);
      return rows.length;
    },
  });

  return data ?? 0;
}

export function useMessages(conversationId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: messagingKeys.messages(conversationId ?? ""),
    enabled: Boolean(conversationId),
    queryFn: async (): Promise<Message[]> =>
      from("messages")
        .select("*")
        .eq("conversation_id", conversationId!)
        .order("createdAt", { ascending: true }),
  });

  // Live updates over SSE. Backenly streams per table, so filter by conversation here.
  useEffect(() => {
    if (!conversationId) return;

    return subscribeTable("messages", (event) => {
      if (event.data?.conversation_id !== conversationId) return;
      queryClient.invalidateQueries({ queryKey: messagingKeys.messages(conversationId) });
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    });
  }, [conversationId, queryClient]);

  return query;
}

export function useSendMessage(conversationId: string | undefined) {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (body: string) => {
      if (!user) throw new Error("You must be signed in.");
      if (!conversationId) throw new Error("No conversation selected.");
      const trimmed = body.trim();
      if (!trimmed) throw new Error("Message can't be empty.");

      const message = await from("messages")
        .insert({ conversation_id: conversationId, sender_id: user.id, body: trimmed })
        .select("*")
        .single();

      // No DB trigger maintains this on Backenly, so bump the sort key ourselves.
      await from("conversations")
        .update({ last_message_at: message.createdAt })
        .eq("id", conversationId);

      return message;
    },
    onSuccess: () => {
      if (conversationId) {
        queryClient.invalidateQueries({ queryKey: messagingKeys.messages(conversationId) });
      }
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
  });
}

/** Stamps read_at on the other person's unread messages in a conversation. */
export function useMarkConversationRead(conversationId: string | undefined) {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user || !conversationId) return;
      await from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .neq("sender_id", user.id)
        .is("read_at", null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
  });
}

/**
 * Returns the conversation with another founder, creating it on first message.
 * Only works once the two are connected — RLS enforces that server-side.
 */
export function useOpenConversation() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (otherUserId: string): Promise<string> => {
      if (!user) throw new Error("You must be signed in.");
      const pair = orderedPair(user.id, otherUserId);

      const existing = await from("conversations")
        .select("id")
        .eq("user_a", pair.user_a)
        .eq("user_b", pair.user_b)
        .maybeSingle();
      if (existing) return existing.id;

      try {
        const created = await from("conversations").insert(pair).select("id").single();
        return created.id;
      } catch (error) {
        // Lost a race with the other participant — re-read their row.
        if (error instanceof BackenlyError && (error.status === 409 || error.code === "23505")) {
          const raced = await from("conversations")
            .select("id")
            .eq("user_a", pair.user_a)
            .eq("user_b", pair.user_b)
            .maybeSingle();
          if (raced) return raced.id;
        }
        throw new Error("You need to be connected with this founder before messaging them.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagingKeys.all });
    },
  });
}
