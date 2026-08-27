import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { loginWithGoogle, loginWithPassword, logoutRequest, refreshSession, registerAccount } from "@/src/api/auth";
import { setAuthHandlers } from "@/src/api/client";
import { clearSession, readSession, writeSession } from "@/src/api/session";
import type { AuthSession, MeUser } from "@/src/api/types";
import { setStudioOwner } from "@/src/studio/storage";

type AuthContextValue = {
  user: MeUser | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: { name: string; email: string; password: string; username?: string }) => Promise<void>;
  signInWithGoogleToken: (idToken: string) => Promise<void>;
  setUserProfile: (user: MeUser) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MeUser | null>(null);
  const [ready, setReady] = useState(false);
  const accessTokenRef = useRef<string | null>(null);
  const refreshTokenRef = useRef<string | null>(null);
  const refreshingRef = useRef<Promise<string | null> | null>(null);

  const persist = useCallback(async (session: AuthSession) => {
    accessTokenRef.current = session.accessToken;
    refreshTokenRef.current = session.refreshToken;
    setStudioOwner(session.user.id);
    setUser(session.user);
    await writeSession({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      user: session.user,
    });
  }, []);

  const signOut = useCallback(async () => {
    const refreshToken = refreshTokenRef.current;
    accessTokenRef.current = null;
    refreshTokenRef.current = null;
    setStudioOwner(null);
    setUser(null);
    await clearSession();
    if (refreshToken) {
      await logoutRequest(refreshToken);
    }
  }, []);

  const refreshAccessToken = useCallback(async () => {
    if (refreshingRef.current) return refreshingRef.current;
    const current = refreshTokenRef.current;
    if (!current) return null;

    const task = (async () => {
      try {
        const session = await refreshSession(current);
        await persist(session);
        return session.accessToken;
      } catch {
        await signOut();
        return null;
      } finally {
        refreshingRef.current = null;
      }
    })();

    refreshingRef.current = task;
    return task;
  }, [persist, signOut]);

  useEffect(() => {
    setAuthHandlers({
      getAccessToken: () => accessTokenRef.current,
      refreshAccessToken,
      onAuthLost: signOut,
    });
    return () => setAuthHandlers(null);
  }, [refreshAccessToken, signOut]);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setReady(true);
    }, 2000);
    (async () => {
      try {
        const stored = await readSession();
        if (cancelled) return;
        if (stored) {
          accessTokenRef.current = stored.accessToken;
          refreshTokenRef.current = stored.refreshToken;
          setStudioOwner(stored.user.id);
          setUser(stored.user);
        } else {
          setStudioOwner(null);
        }
      } catch {
        // Stay signed out if SecureStore is unavailable.
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      signIn: async (email, password) => {
        await persist(await loginWithPassword(email, password));
      },
      register: async (input) => {
        await persist(await registerAccount(input));
      },
      signInWithGoogleToken: async (idToken) => {
        await persist(await loginWithGoogle(idToken));
      },
      setUserProfile: async (next) => {
        setUser(next);
        if (accessTokenRef.current && refreshTokenRef.current) {
          await writeSession({
            accessToken: accessTokenRef.current,
            refreshToken: refreshTokenRef.current,
            user: next,
          });
        }
      },
      signOut,
    }),
    [persist, ready, signOut, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
