import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  Flag,
  Globe,
  Loader2,
  MapPin,
  MessageSquare,
  Send,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Avatar, Chip, EmptyState, ScoreBar, ScoreRing } from "@/components/founder";
import { Button, TextArea } from "@/components/form-fields";
import { useMyProfile, useProfile, useRecordProfileView } from "@/hooks/use-profile";
import {
  useConnectionWith,
  useReportProfile,
  useSendConnectionRequest,
} from "@/hooks/use-connections";
import { useOpenConversation } from "@/hooks/use-messaging";
import { useSession } from "@/components/session-provider";
import { computeCompatibility } from "@/lib/compatibility";
import { displayName, locationOf } from "@/lib/profile";
import { externalUrl } from "@/lib/format";

export const Route = createFileRoute("/profile/$id")({
  head: () => ({
    meta: [
      { title: "Founder profile — Cofounder Connect" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <AppShell>
      <ProfileDetail />
    </AppShell>
  );
}

function ProfileDetail() {
  const { id } = Route.useParams();
  const { user } = useSession();
  const { data: profile, isLoading, isError } = useProfile(id);
  const { data: myProfile } = useMyProfile();
  const recordView = useRecordProfileView();

  const isSelf = user?.id === id;

  // Fire once per profile visit; failures here must never block the page.
  useEffect(() => {
    if (!isSelf && profile) recordView.mutate(profile.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, isSelf]);

  const compatibility = useMemo(
    () => (myProfile && profile && !isSelf ? computeCompatibility(myProfile, profile) : null),
    [myProfile, profile, isSelf],
  );

  if (isLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <EmptyState
        title="Profile not found"
        description="This founder either doesn't exist or has made their profile private."
        action={
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Back to discover
          </Link>
        }
      />
    );
  }

  const name = displayName(profile);
  const location = locationOf(profile);
  const linkedin = externalUrl(profile.linkedin_url);
  const portfolio = externalUrl(profile.portfolio_url);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <div>
        <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-start gap-5">
            <Avatar profile={profile} size={80} />
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl sm:text-[28px]">{name}</h1>
              {profile.headline && (
                <p className="mt-1.5 text-muted-foreground">{profile.headline}</p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                {location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {location}
                  </span>
                )}
                {profile.timezone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {profile.timezone}
                  </span>
                )}
                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 transition hover:text-foreground"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                )}
                {portfolio && (
                  <a
                    href={portfolio}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 transition hover:text-foreground"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>

          {(profile.skills?.length ?? 0) > 0 && (
            <div className="mt-7 flex flex-wrap gap-2">
              {profile.skills!.map((skill) => (
                <Chip key={skill}>{skill}</Chip>
              ))}
            </div>
          )}

          <dl className="mt-7 grid gap-x-6 gap-y-4 border-t border-border pt-6 sm:grid-cols-2">
            <Detail label="Stage" value={profile.startup_stage} />
            <Detail label="Industry" value={profile.industry} />
            <Detail label="Technical level" value={profile.technical_level} />
            <Detail label="Availability" value={profile.availability} />
            <Detail label="Work style" value={profile.work_style} />
            <Detail label="Risk appetite" value={profile.risk_tolerance} />
            <Detail label="Communication" value={profile.communication_style} />
            <Detail label="Funding" value={profile.funding_status} />
            <Detail
              label="Experience"
              value={profile.years_experience ? `${profile.years_experience} years` : null}
            />
            <Detail label="Languages" value={profile.languages?.join(", ") || null} />
          </dl>
        </div>

        {(profile.vision_statement || profile.startup_idea || profile.goals) && (
          <div className="mt-6 space-y-6 rounded-lg border border-border bg-card p-6 sm:p-8">
            <Prose title="Vision" body={profile.vision_statement} />
            <Prose title="The idea" body={profile.startup_idea} />
            <Prose title="Looking for" body={profile.goals} />
          </div>
        )}
      </div>

      <div className="space-y-6 lg:sticky lg:top-24">
        {isSelf ? (
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">This is how others see your profile.</p>
            <Link
              to="/settings"
              className="mt-4 inline-flex items-center gap-2 h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
            >
              Edit profile
            </Link>
          </div>
        ) : (
          <>
            <ConnectPanel profileId={profile.id} name={name} />
            {compatibility && <CompatibilityPanel compatibility={compatibility} />}
            <ReportPanel profileId={profile.id} />
          </>
        )}
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value}</dd>
    </div>
  );
}

function Prose({ title, body }: { title: string; body: string | null }) {
  if (!body?.trim()) return null;
  return (
    <div>
      <h2 className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{title}</h2>
      <p className="mt-2 whitespace-pre-wrap leading-relaxed text-foreground/90">{body}</p>
    </div>
  );
}

function ConnectPanel({ profileId, name }: { profileId: string; name: string }) {
  const navigate = useNavigate();
  const { connection, isLoading } = useConnectionWith(profileId);
  const sendRequest = useSendConnectionRequest();
  const openConversation = useOpenConversation();
  const [composing, setComposing] = useState(false);
  const [note, setNote] = useState("");

  async function send() {
    try {
      await sendRequest.mutateAsync({ addresseeId: profileId, message: note });
      toast.success(`Request sent to ${name}.`);
      setComposing(false);
      setNote("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't send that request.");
    }
  }

  async function message() {
    try {
      const conversationId = await openConversation.mutateAsync(profileId);
      navigate({ to: "/messages/$conversationId", params: { conversationId } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't open that conversation.");
    }
  }

  if (isLoading) {
    return (
      <div className="grid h-32 place-items-center rounded-lg border border-border bg-card">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (connection?.status === "accepted") {
    return (
      <div className="rounded-lg border border-accent/30 bg-accent/5 p-6 text-center">
        <UserCheck className="mx-auto h-6 w-6 text-accent" />
        <p className="mt-3 font-medium">You're connected</p>
        <Button className="mt-4 w-full" onClick={message} disabled={openConversation.isPending}>
          {openConversation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MessageSquare className="h-4 w-4" />
          )}
          Message {name.split(" ")[0]}
        </Button>
      </div>
    );
  }

  if (connection?.status === "pending") {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <p className="text-sm text-muted-foreground">
          {connection.incoming
            ? `${name} wants to connect — respond from your dashboard.`
            : "Request sent. You'll be notified when they respond."}
        </p>
        {connection.incoming && (
          <Link
            to="/dashboard"
            className="mt-4 inline-flex items-center gap-2 h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Go to dashboard
          </Link>
        )}
      </div>
    );
  }

  if (connection?.status === "declined") {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        This connection was declined.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      {composing ? (
        <>
          <TextArea
            label="Add a note"
            value={note}
            onChange={setNote}
            rows={4}
            maxLength={500}
            placeholder={`Why do you want to build with ${name.split(" ")[0]}?`}
          />
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={() => setComposing(false)} className="flex-1">
              Cancel
            </Button>
            <Button onClick={send} disabled={sendRequest.isPending} className="flex-1">
              {sendRequest.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Send a connection request. Once they accept, you can message each other.
          </p>
          <Button className="mt-4 w-full" onClick={() => setComposing(true)}>
            <UserPlus className="h-4 w-4" />
            Connect
          </Button>
        </>
      )}
    </div>
  );
}

function CompatibilityPanel({
  compatibility,
}: {
  compatibility: ReturnType<typeof computeCompatibility>;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="flex items-center gap-4">
        <ScoreRing score={compatibility.score} size={76} />
        <div>
          <h2 className="font-medium">Compatibility</h2>
          <p className="text-sm text-muted-foreground">
            Weighted across {compatibility.dimensions.length} dimensions.
          </p>
        </div>
      </div>

      <ul className="mt-6 space-y-4">
        {compatibility.dimensions.map((dimension) => (
          <li key={dimension.key}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{dimension.label}</span>
              <span className="tabular-nums text-muted-foreground">{dimension.score}</span>
            </div>
            <div className="mt-1.5">
              <ScoreBar score={dimension.score} />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{dimension.note}</p>
          </li>
        ))}
      </ul>

      {compatibility.conversationStarters.length > 0 && (
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="text-xs uppercase tracking-[0.16em] text-muted-foreground">How to open</h3>
          <ul className="mt-3 space-y-2 text-sm text-foreground/90">
            {compatibility.conversationStarters.map((starter) => (
              <li key={starter} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                {starter}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ReportPanel({ profileId }: { profileId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const report = useReportProfile();

  async function submit() {
    if (reason.trim().length < 10) {
      toast.error("Please describe the problem in a bit more detail.");
      return;
    }
    try {
      await report.mutateAsync({ reportedId: profileId, reason });
      toast.success("Report submitted. Our team will review it.");
      setOpen(false);
      setReason("");
    } catch {
      toast.error("Couldn't submit that report.");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-destructive"
      >
        <Flag className="h-3 w-3" />
        Report this profile
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6">
      <TextArea
        label="What's wrong with this profile?"
        value={reason}
        onChange={setReason}
        rows={4}
        maxLength={2000}
        placeholder="Spam, impersonation, harassment…"
      />
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" onClick={() => setOpen(false)} className="flex-1">
          Cancel
        </Button>
        <Button variant="danger" onClick={submit} disabled={report.isPending} className="flex-1">
          {report.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit report
        </Button>
      </div>
    </div>
  );
}
