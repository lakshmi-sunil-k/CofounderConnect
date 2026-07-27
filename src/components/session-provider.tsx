import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { auth, type BackenlyUser } from "@/integrations/backenly/client";

type SessionState = {
  user: BackenlyUser | null;
  /** True until the initial session lookup resolves. */
  loading: boolean;
};

const SessionContext = createContext<SessionState>({ user: null, loading: true });

/**
 * Owns the app's single auth subscription. Everything else reads session state
 * from context, so we never resolve the same token in five places at once.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BackenlyUser | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    let active = true;

    // Register before the first read so a sign-in that lands mid-flight isn't lost.
    const subscription = auth.onAuthStateChange((event, nextUser) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        setUser(null);
        queryClient.clear(); // Cached rows belong to the previous user.
        router.invalidate();
        return;
      }

      // Sign-in and refresh may not carry the user object; resolve it if absent.
      if (nextUser) setUser(nextUser);
      else void auth.getUser().then((resolved) => active && setUser(resolved));

      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        queryClient.invalidateQueries();
        router.invalidate();
      }
    });

    auth
      .getUser()
      .then((resolved) => {
        if (active) setUser(resolved);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [queryClient, router]);

  const value = useMemo<SessionState>(() => ({ user, loading }), [user, loading]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
