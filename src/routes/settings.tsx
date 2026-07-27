import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button, Fieldset } from "@/components/form-fields";
import { ScoreBar } from "@/components/founder";
import {
  BasicsSection,
  ExpertiseSection,
  LinksSection,
  VisionSection,
  WorkingStyleSection,
  draftFromProfile,
  draftToUpdate,
  type ProfileDraft,
} from "@/components/profile-form";
import { useMyProfile, useUpdateProfile } from "@/hooks/use-profile";
import { profileCompleteness } from "@/lib/profile";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [{ title: "Settings — Cofounder Connect" }, { name: "robots", content: "noindex" }],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <AppShell>
      <Settings />
    </AppShell>
  );
}

function Settings() {
  const { data: profile, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(null));
  const [hydrated, setHydrated] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!hydrated && !isLoading) {
      setDraft(draftFromProfile(profile));
      setHydrated(true);
    }
  }, [hydrated, isLoading, profile]);

  const set: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void = (
    key,
    value,
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  async function save() {
    try {
      await updateProfile.mutateAsync(draftToUpdate(draft));
      setDirty(false);
      toast.success("Profile saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save your profile.");
    }
  }

  async function toggleVisibility() {
    const next = !(profile?.is_public ?? true);
    try {
      await updateProfile.mutateAsync({ is_public: next });
      toast.success(next ? "Your profile is public again." : "Your profile is now private.");
    } catch {
      toast.error("Couldn't change your visibility.");
    }
  }

  if (isLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const completeness = profileCompleteness(profile);
  const isPublic = profile?.is_public ?? true;

  return (
    <>
      <PageHeader
        title="Settings"
        description="Your profile is what the matching engine reads. Keep it current."
        action={
          profile && (
            <Link
              to="/profile/$id"
              params={{ id: profile.id }}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium shadow-xs transition-colors hover:bg-muted"
            >
              View public profile
            </Link>
          )
        }
      />

      <div className="mb-6 rounded-lg border border-border bg-card p-5 shadow-card-soft">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-medium">Profile strength</span>
          <span className="tabular text-sm text-muted-foreground">{completeness}%</span>
        </div>
        <div className="mt-3">
          <ScoreBar score={completeness} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Unanswered fields score a neutral 50 in every match, so completing them sharpens your
          results in both directions.
        </p>
      </div>

      <div className="space-y-4">
        <Fieldset legend="Basics" description="Name, location, and the hours you keep.">
          <BasicsSection draft={draft} set={set} />
        </Fieldset>

        <Fieldset legend="Expertise" description="What you bring to a founding team.">
          <ExpertiseSection draft={draft} set={set} />
        </Fieldset>

        <Fieldset legend="Working style" description="How you like to build, and with whom.">
          <WorkingStyleSection draft={draft} set={set} />
        </Fieldset>

        <Fieldset legend="Vision" description="The part people actually read.">
          <VisionSection draft={draft} set={set} />
        </Fieldset>

        <Fieldset legend="Links" description="Where people can verify your work.">
          <LinksSection draft={draft} set={set} />
        </Fieldset>

        <section className="rounded-lg border border-border bg-card p-5 shadow-card-soft sm:p-6">
          <h2 className="font-display text-base">Visibility</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {isPublic
              ? "Your profile appears in discover and search results."
              : "Your profile is hidden from discover. Existing connections can still reach you."}
          </p>
          <Button
            variant="secondary"
            className="mt-5"
            onClick={toggleVisibility}
            disabled={updateProfile.isPending}
          >
            {isPublic ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {isPublic ? "Make profile private" : "Make profile public"}
          </Button>
        </section>
      </div>

      <div className="sticky bottom-4 mt-6 flex items-center justify-end gap-3 rounded-lg border border-border bg-background/95 p-2.5 pl-4 shadow-overlay backdrop-blur">
        <span className="mr-auto text-sm text-muted-foreground">
          {dirty ? "You have unsaved changes." : "All changes saved."}
        </span>
        <Button onClick={save} disabled={!dirty || updateProfile.isPending}>
          {updateProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Save changes
        </Button>
      </div>
    </>
  );
}
