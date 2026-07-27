import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Eye, Info, Loader2, MessageSquare, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Avatar, EmptyState, FounderCard, ScoreBar } from "@/components/founder";
import { Button } from "@/components/form-fields";
import { useMyProfile, useProfileViewers } from "@/hooks/use-profile";
import {
  useConnections,
  useRespondToConnection,
  type ConnectionWithProfile,
} from "@/hooks/use-connections";
import { useConversations } from "@/hooks/use-messaging";
import { useTopMatches } from "@/hooks/use-discover";
import { displayName, profileCompleteness } from "@/lib/profile";
import { relativeTime } from "@/lib/format";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — Cofounder Connect" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}

function Dashboard() {
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const { data: connections } = useConnections();
  const { data: conversations } = useConversations();
  const { data: viewers } = useProfileViewers();
  const { data: topMatches, isLoading: matchesLoading } = useTopMatches(3);

  if (profileLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const completeness = profileCompleteness(profile);
  const pendingIncoming = (connections ?? []).filter(
    (connection) => connection.incoming && connection.status === "pending",
  );
  const accepted = (connections ?? []).filter((connection) => connection.status === "accepted");
  const unread = (conversations ?? []).reduce((total, row) => total + row.unread, 0);

  return (
    <>
      <PageHeader
        title={`Welcome back${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}.`}
        description="Your matches, requests, and conversations at a glance."
        action={
          <Link
            to="/discover"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Find co-founders
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      {!profile?.onboarding_completed && <CompleteProfileBanner completeness={completeness} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Profile strength" value={`${completeness}%`} to="/settings">
          <ScoreBar score={completeness} />
        </StatCard>
        <StatCard label="Connections" value={accepted.length} icon={UserPlus} to="/dashboard" />
        <StatCard
          label="Unread messages"
          value={unread}
          icon={MessageSquare}
          to="/messages"
          highlight={unread > 0}
        />
        <StatCard label="Profile views" value={viewers?.length ?? 0} icon={Eye} to="/dashboard" />
      </div>

      {pendingIncoming.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display flex items-center gap-2 text-lg">
            Connection requests
            <span className="tabular rounded-md bg-accent/12 px-1.5 py-0.5 text-xs font-medium text-accent">
              {pendingIncoming.length}
            </span>
          </h2>
          <div className="mt-4 space-y-2.5">
            {pendingIncoming.map((connection) => (
              <RequestRow key={connection.id} connection={connection} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg">Your top matches</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Scored across nine dimensions against your profile.
            </p>
          </div>
          <Link
            to="/discover"
            className="shrink-0 text-sm font-medium text-accent transition hover:underline"
          >
            See all
          </Link>
        </div>

        <div className="mt-4">
          {matchesLoading ? (
            <div className="grid place-items-center py-16">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : !profile?.onboarding_completed ? (
            <EmptyState
              title="Finish your profile to see matches"
              description="Compatibility is computed between two profiles, so we need yours first."
              action={
                <Link
                  to="/onboarding"
                  className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
                >
                  Complete profile
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          ) : topMatches && topMatches.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-3">
              {topMatches.map(({ profile: candidate, compatibility }) => (
                <FounderCard key={candidate.id} profile={candidate} compatibility={compatibility} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No founders to match with yet"
              description="You're early. As founders join, your ranked matches will appear here."
            />
          )}
        </div>
      </section>

      {viewers && viewers.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg">Recently viewed your profile</h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {viewers.map(({ profile: viewer, viewedAt }) => (
              <Link
                key={viewer.id}
                to="/profile/$id"
                params={{ id: viewer.id }}
                className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 transition-colors hover:bg-surface"
              >
                <Avatar profile={viewer} size={34} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{displayName(viewer)}</div>
                  <div className="text-xs text-muted-foreground">{relativeTime(viewedAt)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function CompleteProfileBanner({ completeness }: { completeness: number }) {
  return (
    <div className="mb-7 flex flex-wrap items-center gap-4 rounded-lg border border-accent/30 bg-accent/[0.06] p-4">
      <Info className="h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">
          Your profile is <span className="tabular">{completeness}%</span> complete
        </p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
          Incomplete fields score a neutral 50, which drags every match toward the middle.
        </p>
      </div>
      <Link
        to="/onboarding"
        className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
      >
        Finish setup
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  to,
  highlight,
  children,
}: {
  label: string;
  value: string | number;
  icon?: typeof Eye;
  to: "/dashboard" | "/discover" | "/messages" | "/settings";
  highlight?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`rounded-lg border bg-card p-4 shadow-card-soft transition-colors hover:bg-surface ${
        highlight ? "border-accent/40" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground" />}
      </div>
      <div className="tabular mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em]">
        {value}
      </div>
      {children && <div className="mt-3">{children}</div>}
    </Link>
  );
}

function RequestRow({ connection }: { connection: ConnectionWithProfile }) {
  const respond = useRespondToConnection();

  async function handle(status: "accepted" | "declined") {
    try {
      await respond.mutateAsync({ connectionId: connection.id, status });
      toast.success(status === "accepted" ? "Connected — say hello." : "Request declined.");
    } catch {
      toast.error("Couldn't update that request.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-card-soft">
      <Avatar profile={connection.other} size={40} />
      <div className="min-w-0 flex-1">
        <Link
          to="/profile/$id"
          params={{ id: connection.other.id }}
          className="font-medium hover:underline"
        >
          {displayName(connection.other)}
        </Link>
        {connection.other.headline && (
          <p className="truncate text-sm text-muted-foreground">{connection.other.headline}</p>
        )}
        {connection.message && (
          <p className="mt-2 border-l-2 border-border pl-3 text-sm leading-relaxed text-muted-foreground">
            {connection.message}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={() => handle("declined")} disabled={respond.isPending}>
          <X className="h-4 w-4" />
          Decline
        </Button>
        <Button onClick={() => handle("accepted")} disabled={respond.isPending}>
          <Check className="h-4 w-4" />
          Accept
        </Button>
      </div>
    </div>
  );
}
