import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/form-fields";
import {
  BasicsSection,
  ExpertiseSection,
  VisionSection,
  WorkingStyleSection,
  draftFromProfile,
  draftToUpdate,
  type ProfileDraft,
} from "@/components/profile-form";
import { useMyProfile, useUpdateProfile } from "@/hooks/use-profile";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Build your founder profile — Cofounder Connect" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OnboardingPage,
});

const STEPS = [
  {
    title: "The basics",
    description: "Who you are and where you work from.",
    Section: BasicsSection,
  },
  {
    title: "What you bring",
    description: "Skills and background drive a third of your compatibility score.",
    Section: ExpertiseSection,
  },
  {
    title: "How you work",
    description: "Commitment and working style are where most founding teams break.",
    Section: WorkingStyleSection,
  },
  {
    title: "Where you're headed",
    description: "Written in your own words — this is what people read first.",
    Section: VisionSection,
  },
] as const;

function OnboardingPage() {
  return (
    <AppShell>
      <Onboarding />
    </AppShell>
  );
}

function Onboarding() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useMyProfile();
  const updateProfile = useUpdateProfile();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromProfile(null));
  const [hydrated, setHydrated] = useState(false);

  // Seed the form once the existing row arrives, without clobbering edits.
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
  };

  const canAdvance = useMemo(() => {
    if (step === 0) return draft.full_name.trim().length > 1;
    if (step === 1) return draft.skills.length > 0;
    return true;
  }, [step, draft.full_name, draft.skills.length]);

  const isLastStep = step === STEPS.length - 1;

  async function saveAndContinue() {
    if (!isLastStep) {
      setStep((current) => current + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      await updateProfile.mutateAsync({
        ...draftToUpdate(draft),
        onboarding_completed: true,
      });
      toast.success("Profile complete. Let's find your co-founder.");
      navigate({ to: "/discover" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save your profile.");
    }
  }

  async function saveDraft() {
    try {
      await updateProfile.mutateAsync(draftToUpdate(draft));
      toast.success("Draft saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save your draft.");
    }
  }

  if (isLoading) {
    return (
      <div className="grid place-items-center py-32">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { title, description, Section } = STEPS[step];

  return (
    <div className="mx-auto max-w-2xl">
      <ol className="mb-10 flex items-center gap-2" aria-label="Progress">
        {STEPS.map((item, index) => (
          <li key={item.title} className="flex flex-1 items-center gap-2">
            <span
              className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-medium transition ${
                index < step
                  ? "bg-primary text-primary-foreground"
                  : index === step
                    ? "border border-accent/50 bg-accent/15 text-foreground"
                    : "border border-border text-muted-foreground"
              }`}
              aria-current={index === step ? "step" : undefined}
            >
              {index < step ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
            </span>
            {index < STEPS.length - 1 && (
              <span
                className={`h-px flex-1 transition ${index < step ? "bg-accent/50" : "bg-border/70"}`}
              />
            )}
          </li>
        ))}
      </ol>

      <h1 className="font-display text-2xl sm:text-[28px]">{title}</h1>
      <p className="mt-1.5 leading-relaxed text-muted-foreground">{description}</p>

      <div className="mt-7 rounded-lg border border-border bg-card p-5 shadow-card-soft sm:p-6">
        <Section draft={draft} set={set} />
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={() => setStep((current) => Math.max(0, current - 1))}
          disabled={step === 0}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={saveDraft} disabled={updateProfile.isPending}>
            Save draft
          </Button>
          <Button onClick={saveAndContinue} disabled={!canAdvance || updateProfile.isPending}>
            {updateProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isLastStep ? "Finish" : "Continue"}
            {!isLastStep && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {!canAdvance && (
        <p className="mt-3 text-right text-xs text-muted-foreground">
          {step === 0 ? "Add your name to continue." : "Pick at least one skill to continue."}
        </p>
      )}
    </div>
  );
}
