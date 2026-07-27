import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { auth, from } from "@/integrations/backenly/client";

export const Route = createFileRoute("/auth_/callback")({
  head: () => ({
    meta: [{ title: "Signing you in…" }, { name: "robots", content: "noindex" }],
  }),
  component: AuthCallback,
});

/**
 * Landing spot for OAuth redirects. Backenly returns the end-user JWT on the
 * query string (or hash); we adopt it, then route onward — to onboarding if the
 * user has no profile yet.
 */
function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function resolve() {
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const read = (key: string) => search.get(key) ?? hash.get(key);

      const failure = read("error_description") ?? read("error");
      if (failure) {
        if (active) setError(failure);
        return;
      }

      const token = read("token") ?? read("access_token");
      if (token) auth.adoptToken(token);

      const user = await auth.getUser();
      if (!active) return;

      if (!user) {
        setError("We couldn't complete your sign-in. Please try again.");
        return;
      }

      // Strip the token from the URL so it isn't kept in history.
      window.history.replaceState({}, "", "/auth/callback");

      const profile = await from("profiles")
        .select("onboarding_completed")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;

      navigate({
        to: profile?.onboarding_completed ? "/dashboard" : "/onboarding",
        replace: true,
      });
    }

    void resolve();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <div className="grid min-h-screen place-items-center bg-surface px-4 text-center">
      {error ? (
        <div className="max-w-sm">
          <h1 className="font-display text-xl">Sign-in failed</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <a
            href="/auth"
            className="mt-6 inline-flex items-center h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:opacity-90"
          >
            Try again
          </a>
        </div>
      ) : (
        <div>
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
          <p className="mt-4 text-sm text-muted-foreground">Signing you in…</p>
        </div>
      )}
    </div>
  );
}
