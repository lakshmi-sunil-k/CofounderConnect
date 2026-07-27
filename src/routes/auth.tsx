import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { auth, from } from "@/integrations/backenly/client";
import { Wordmark } from "@/components/logo";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Cofounder Connect" },
      { name: "description", content: "Sign in or create your Cofounder Connect account." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);

  // Already signed in? Don't show the form at all.
  useEffect(() => {
    void auth.getUser().then((user) => {
      if (user) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  /** New accounts go to onboarding; returning ones to the dashboard. */
  async function routeAfterSignIn(userId: string) {
    const profile = await from("profiles")
      .select("onboarding_completed")
      .eq("user_id", userId)
      .maybeSingle();
    navigate({
      to: profile?.onboarding_completed ? "/dashboard" : "/onboarding",
      replace: true,
    });
  }

  async function handleEmail(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { user, session } = await auth.signUp({
          email,
          password,
          name: fullName.trim() || undefined,
        });
        // With email verification enabled there's no session yet.
        if (session && user) {
          toast.success("Welcome aboard — let's build your profile.");
          navigate({ to: "/onboarding", replace: true });
        } else {
          toast.success("Check your email to confirm your account.");
        }
      } else {
        const { user } = await auth.signIn({ email, password });
        toast.success("Welcome back!");
        if (user) await routeAfterSignIn(user.id);
        else navigate({ to: "/dashboard", replace: true });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleGoogle() {
    setLoading(true);
    // Redirects away; Backenly returns to /auth/callback with a token.
    auth.signInWithOAuth("google", `${window.location.origin}/auth/callback`);
  }

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 py-12">
        <Link to="/" className="mb-8" aria-label="Cofounder Connect home">
          <Wordmark />
        </Link>

        <div className="w-full rounded-lg border border-border bg-card p-7 shadow-raised">
          <h1 className="font-display text-xl">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {mode === "signup"
              ? "Find your co-founder in three steps."
              : "Sign in to your founder profile."}
          </p>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
          >
            <GoogleIcon /> Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleEmail} className="space-y-3">
            {mode === "signup" && (
              <Field
                label="Full name"
                value={fullName}
                onChange={setFullName}
                type="text"
                required
              />
            )}
            <Field label="Email" value={email} onChange={setEmail} type="email" required />
            <Field
              label="Password"
              value={password}
              onChange={setPassword}
              type="password"
              required
              minLength={8}
            />

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90 disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signup" ? "Create account" : "Sign in"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("signin")}
                  className="font-medium text-accent hover:underline"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New here?{" "}
                <button
                  onClick={() => setMode("signup")}
                  className="font-medium text-accent hover:underline"
                >
                  Create an account
                </button>
              </>
            )}
          </div>
        </div>

        <Link to="/" className="mt-6 text-sm text-muted-foreground hover:text-foreground">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type,
  required,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        required={required}
        minLength={minLength}
        className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.65 4.1-5.5 4.1-3.3 0-6-2.75-6-6.15S8.7 5.9 12 5.9c1.9 0 3.15.8 3.87 1.5l2.65-2.55C16.9 3.35 14.7 2.4 12 2.4 6.75 2.4 2.5 6.65 2.5 12S6.75 21.6 12 21.6c6.95 0 9.5-4.85 9.5-9.3 0-.65-.05-1.15-.15-1.65H12z"
      />
    </svg>
  );
}
