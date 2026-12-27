"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "firebase/auth";
import { isFirebaseConfigured } from "@/lib/firebase";
import { logoutUser, subscribeToAuthChanges } from "@/lib/auth";
import { ensureUserProfile } from "@/lib/firestore";
import type { UserProfile } from "@/types";

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  registering: boolean;
  setRegistering: (value: boolean) => void;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

function profileFallback(user: User) {
  return {
    firstName: user.displayName?.split(" ")[0] || "Lattice",
    lastName: user.displayName?.split(" ").slice(1).join(" ") || "User",
    email: user.email || "",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [registering, setRegistering] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }

    const nextProfile = await ensureUserProfile(user.uid, profileFallback(user));
    setProfile(nextProfile);
  }, [user]);

  useEffect(() => {
    if (!configured) {
      return;
    }

    const unsubscribe = subscribeToAuthChanges(async (nextUser) => {
      setUser(nextUser);

      if (!nextUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const nextProfile = await ensureUserProfile(nextUser.uid, profileFallback(nextUser));
        setProfile(nextProfile);
      } catch {
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [configured]);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading: configured ? !authReady : false,
      configured,
      registering,
      setRegistering,
      refreshProfile,
      logout,
    }),
    [user, profile, authReady, configured, registering, refreshProfile, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
