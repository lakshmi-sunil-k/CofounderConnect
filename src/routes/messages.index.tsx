import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Avatar, EmptyState } from "@/components/founder";
import { useConversations } from "@/hooks/use-messaging";
import { displayName } from "@/lib/profile";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/messages/")({
  head: () => ({
    meta: [{ title: "Messages — Cofounder Connect" }, { name: "robots", content: "noindex" }],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  return (
    <AppShell>
      <Inbox />
    </AppShell>
  );
}

function Inbox() {
  const { data: conversations, isLoading } = useConversations();

  if (isLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Messages" description="Conversations with founders you've connected to." />

      {conversations && conversations.length > 0 ? (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link
                to="/messages/$conversationId"
                params={{ conversationId: conversation.id }}
                className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface"
              >
                <Avatar profile={conversation.other} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">{displayName(conversation.other)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {relativeTime(conversation.last_message_at)}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 truncate text-sm ${
                      conversation.unread > 0 ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {conversation.lastMessage?.body ?? "No messages yet — say hello."}
                  </p>
                </div>
                {conversation.unread > 0 && (
                  <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-medium text-primary-foreground">
                    {conversation.unread}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No conversations yet"
          description="Connect with a founder first — once they accept, you can start talking."
          action={
            <Link
              to="/discover"
              className="inline-flex items-center gap-2 h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
            >
              Find co-founders
            </Link>
          }
        />
      )}
    </>
  );
}
