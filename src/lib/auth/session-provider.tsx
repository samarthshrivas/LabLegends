"use client";

/**
 * Browser-side session state shared by demo and Supabase-backed modes.
 *
 * The two modes are deliberately separate components: the demo branch only
 * reads `useDemoStore` and never calls `createClient`, so demo mode cannot
 * accidentally initialise a Supabase client. Domain-shaped helpers stay pure
 * and live outside the components.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { getAuthMode, type AuthMode } from "@/lib/auth/mode";
import { hydrateProfile, type ProfileView } from "@/lib/auth/profile";
import { useDemoStore } from "@/lib/demo-store";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/types/domain";

/** Display-only identity view; never used for authorisation. */
export interface SessionUser {
  id: string;
  email: string | null;
  displayName: string;
  role: Role;
}

export interface SessionContextValue {
  mode: AuthMode;
  user: SessionUser | null;
  profile: ProfileView | null;
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  /** Resolves true only when the session was actually cleared. */
  signOut: () => Promise<boolean>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

const DEMO_USER_ID = "demo";
const SESSION_ERROR = "We couldn't restore your session. Please sign in again.";
const SIGN_OUT_ERROR = "We couldn't sign you out. Please try again.";

/** Map an untrusted Supabase session to a safe, display-ready identity. */
function toSessionUser(session: Session | null): SessionUser | null {
  const authUser = session?.user;
  if (!authUser) return null;

  const view = hydrateProfile({
    metadata: authUser.user_metadata,
    appMetadata: authUser.app_metadata,
    email: authUser.email,
  });

  return {
    id: authUser.id,
    email: authUser.email ?? null,
    displayName: view.displayName,
    role: view.role,
  };
}

function subscribeToOnlineStatus(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeToOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
}

interface SessionBranchProps {
  children: ReactNode;
  isOffline: boolean;
}

/** Demo branch: all identity state comes from the existing demo store. */
function DemoSessionProvider({ children, isOffline }: SessionBranchProps) {
  const { state, signOut: demoSignOut } = useDemoStore();

  const user = useMemo<SessionUser | null>(() => {
    if (!state.role) return null;
    return {
      id: DEMO_USER_ID,
      email: null,
      displayName: state.student.displayName,
      role: state.role,
    };
  }, [state.role, state.student.displayName]);

  const profile = useMemo<ProfileView | null>(() => {
    if (!state.role) return null;
    return { displayName: state.student.displayName, role: state.role };
  }, [state.role, state.student.displayName]);

  const signOut = useCallback(async () => {
    demoSignOut();
    return true;
  }, [demoSignOut]);

  const value = useMemo<SessionContextValue>(
    () => ({
      mode: "demo",
      user,
      profile,
      loading: false,
      error: null,
      isOffline,
      signOut,
    }),
    [user, profile, isOffline, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Supabase branch: the only place a browser client is created. */
function SupabaseSessionProvider({ children, isOffline }: SessionBranchProps) {
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    async function connect() {
      // Defer client creation so a configuration error updates state after the
      // effect body, not synchronously during the commit.
      await Promise.resolve();

      try {
        const client = createClient();
        if (!active) return;
        clientRef.current = client;

        // Subscribe before reading the session so a sign-in/out during startup
        // cannot be missed.
        const { data: authListener } = client.auth.onAuthStateChange(
          (_event, session) => {
            if (!active) return;
            setUser(toSessionUser(session));
            setLoading(false);
          },
        );
        subscription = authListener.subscription;

        const { data, error: sessionError } = await client.auth.getSession();
        if (!active) return;
        if (sessionError) {
          setError(SESSION_ERROR);
        } else {
          setUser(toSessionUser(data.session));
        }
      } catch {
        if (active) setError(SESSION_ERROR);
      } finally {
        if (active) setLoading(false);
      }
    }

    void connect();

    return () => {
      active = false;
      subscription?.unsubscribe();
      clientRef.current = null;
    };
  }, []);

  const signOut = useCallback(async () => {
    const client = clientRef.current;
    if (!client) {
      setError(SIGN_OUT_ERROR);
      return false;
    }

    setError(null);
    try {
      const { error: signOutError } = await client.auth.signOut();
      if (signOutError) {
        setError(SIGN_OUT_ERROR);
        return false;
      }
      return true;
    } catch {
      setError(SIGN_OUT_ERROR);
      return false;
    }
  }, []);

  const profile = useMemo<ProfileView | null>(
    () => (user ? { displayName: user.displayName, role: user.role } : null),
    [user],
  );

  const value = useMemo<SessionContextValue>(
    () => ({
      mode: "supabase",
      user,
      profile,
      loading,
      error,
      isOffline,
      signOut,
    }),
    [user, profile, loading, error, isOffline, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Wraps the app with the correct session branch without altering rendered output. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const mode = useMemo(() => getAuthMode(), []);
  const isOffline = useOnlineStatus();

  return mode === "demo" ? (
    <DemoSessionProvider isOffline={isOffline}>{children}</DemoSessionProvider>
  ) : (
    <SupabaseSessionProvider isOffline={isOffline}>{children}</SupabaseSessionProvider>
  );
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession must be used inside <SessionProvider>.");
  }
  return value;
}
