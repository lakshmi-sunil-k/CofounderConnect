import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Loader2, SendHorizontal, Video } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Avatar, EmptyState } from "@/components/founder";
import { useSession } from "@/components/session-provider";
import {
  useConversations,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
  type Message,
} from "@/hooks/use-messaging";
import { displayName } from "@/lib/profile";
import { dayLabel, timeOfDay } from "@/lib/format";

export const Route = createFileRoute("/messages/$conversationId")({
  head: () => ({
    meta: [{ title: "Conversation — Cofounder Connect" }, { name: "robots", content: "noindex" }],
  }),
  component: ConversationPage,
});

function ConversationPage() {
  return (
    <AppShell>
      <Thread />
    </AppShell>
  );
}

function Thread() {
  const { conversationId } = Route.useParams();
  const { user } = useSession();
  const { data: conversations, isLoading: conversationsLoading } = useConversations();
  const { data: messages, isLoading: messagesLoading } = useMessages(conversationId);
  const sendMessage = useSendMessage(conversationId);
  const markRead = useMarkConversationRead(conversationId);

  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const conversation = conversations?.find((row) => row.id === conversationId);

  // Stick to the newest message as the thread grows.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages?.length]);

  const unread = conversation?.unread ?? 0;
  useEffect(() => {
    if (unread > 0) markRead.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread, conversationId]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    try {
      await sendMessage.mutateAsync(body);
    } catch (error) {
      setDraft(body); // Put the text back so nothing is lost.
      toast.error(error instanceof Error ? error.message : "Message failed to send.");
    }
  }

  if (conversationsLoading || messagesLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!conversation) {
    return (
      <EmptyState
        title="Conversation not found"
        description="It may have been removed, or you're not a participant."
        action={
          <Link
            to="/messages"
            className="inline-flex items-center gap-2 h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Back to messages
          </Link>
        }
      />
    );
  }

  const other = conversation.other;
  const name = displayName(other);
  // A stable per-conversation room, so both sides land in the same call.
  const meetingUrl = `https://meet.jit.si/cofounder-connect-${conversationId}`;

  return (
    <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-3xl flex-col">
      <header className="flex items-center gap-3 border-b border-border pb-4">
        <Link
          to="/messages"
          className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-surface hover:text-foreground"
          aria-label="Back to messages"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Link
          to="/profile/$id"
          params={{ id: other.id }}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <Avatar profile={other} size={40} />
          <div className="min-w-0">
            <div className="truncate font-medium">{name}</div>
            {other.headline && (
              <div className="truncate text-xs text-muted-foreground">{other.headline}</div>
            )}
          </div>
        </Link>
        <a
          href={meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-border px-3.5 py-2 text-sm text-muted-foreground transition hover:border-accent/40 hover:text-foreground"
        >
          <Video className="h-4 w-4" />
          <span className="hidden sm:inline">Video call</span>
        </a>
      </header>

      <div className="flex-1 space-y-1 overflow-y-auto py-6">
        {messages && messages.length > 0 ? (
          messages.map((message, index) => (
            <MessageBubble
              key={message.id}
              message={message}
              mine={message.sender_id === user?.id}
              showDay={
                index === 0 ||
                dayLabel(messages[index - 1].createdAt) !== dayLabel(message.createdAt)
              }
            />
          ))
        ) : (
          <div className="grid h-full place-items-center text-center">
            <div>
              <Avatar profile={other} size={56} />
              <p className="mt-4 font-display text-base">Say hello to {name.split(" ")[0]}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                You're connected — this is the start of your conversation.
              </p>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-border pt-4">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends; Shift+Enter makes a new line.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit(event);
            }
          }}
          placeholder={`Message ${name.split(" ")[0]}…`}
          rows={1}
          maxLength={4000}
          className="max-h-40 min-h-10 flex-1 resize-y rounded-md border border-input bg-background px-3.5 py-2.5 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-ring"
        />
        <button
          type="submit"
          disabled={!draft.trim() || sendMessage.isPending}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground shadow-xs transition-colors hover:opacity-90 disabled:opacity-40"
          aria-label="Send message"
        >
          {sendMessage.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizontal className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  mine,
  showDay,
}: {
  message: Message;
  mine: boolean;
  showDay: boolean;
}) {
  return (
    <>
      {showDay && (
        <div className="py-4 text-center text-xs text-muted-foreground">
          {dayLabel(message.createdAt)}
        </div>
      )}
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div
          className={`max-w-[78%] rounded-lg px-4 py-2.5 text-sm leading-relaxed ${
            mine
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "rounded-bl-md border border-border bg-surface"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
          <div
            className={`mt-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}
          >
            {timeOfDay(message.createdAt)}
            {mine && message.read_at && " · Read"}
          </div>
        </div>
      </div>
    </>
  );
}
