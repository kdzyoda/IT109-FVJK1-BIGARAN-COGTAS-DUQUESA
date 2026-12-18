"use client";

import { Fragment, createContext, useCallback, useContext, useEffect, useState } from "react";
import { ApiError, apiRequest } from "@/lib/api";
import type { CaptchaValue } from "@/components/math-captcha";

export type Role = "customer" | "vendor" | "runner" | "admin";
export type User = {
  id?: number;
  name: string;
  username: string;
  email?: string;
  role: Role;
  canteenId?: number;
};

// Laravel calls the runner role "deliveryperson". The app says "runner".
type ApiUser = {
  id?: number;
  name?: string;
  username: string;
  email?: string;
  role: Role | "deliveryperson";
  canteen_id?: number;
};
type LoginResponse = { message?: string; user: ApiUser; token: string };
type GoogleLoginResponse = { message?: string; user: ApiUser; token: string };
type RegisterInput = CaptchaValue & {
  name: string;
  username: string;
  email: string;
  password: string;
  password_confirmation: string;
};
type Session = { user: User; token: string | null };

type AuthContextValue = {
  user: User | null;
  token: string | null;
  ready: boolean;
  login: (username: string, password: string, captcha: CaptchaValue) => Promise<User>;
  googleLogin: (idToken: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "paddlergo-auth";

function toUser(u: ApiUser): User {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    name: u.name ?? u.username,
    role: u.role === "deliveryperson" ? "runner" : u.role,
    canteenId: u.canteen_id,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore blocked storage
    }
  }, []);

  const saveSession = useCallback((u: User, t: string | null) => {
    setUser(u);
    setToken(t);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: u, token: t }));
    } catch {
      // ignore blocked storage
    }
  }, []);

  // Restore the session after a page refresh. The real API confirms the token is still valid.
  useEffect(() => {
    let alive = true;
    async function restore() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return;
        const s = JSON.parse(saved) as Session;
        if (s.token) {
          const data = await apiRequest<{ user: ApiUser }>("/api/user", {
            token: s.token,
          });
          if (alive) {
            setUser(toUser(data.user));
            setToken(s.token);
          }
        }
      } catch {
        if (alive) clearSession();
      } finally {
        if (alive) setReady(true);
      }
    }
    restore();
    return () => {
      alive = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async (username: string, password: string, captcha: CaptchaValue) => {
      const data = await apiRequest<LoginResponse>("/api/login", {
        method: "POST",
        body: { login: username, password, ...captcha },
      });
      if (!data.token) throw new ApiError("Missing access token.", 500);
      const u = toUser(data.user);
      saveSession(u, data.token);
      return u;
    },
    [saveSession]
  );

  const googleLogin = useCallback(
    async (idToken: string) => {
      const data = await apiRequest<GoogleLoginResponse>("/api/auth/google", {
        method: "POST",
        body: { id_token: idToken },
      });
      if (!data.token) {
        throw new ApiError("Google sign-in did not return an access token.", 500);
      }
      const signedInUser = toUser(data.user);
      saveSession(signedInUser, data.token);
      return signedInUser;
    },
    [saveSession]
  );

  const register = useCallback(async (input: RegisterInput) => {
    await apiRequest("/api/register", { method: "POST", body: input });
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const response = await apiRequest<{ user: ApiUser }>("/api/user", { token });
    saveSession(toUser(response.user), token);
  }, [token, saveSession]);

  const signOut = useCallback(async () => {
    const t = token;
    clearSession();
    if (t) {
      try {
        await apiRequest("/api/logout", { method: "POST", token: t });
      } catch {
        // already signed out locally
      }
    }
  }, [token, clearSession]);

  return (
    <AuthContext.Provider value={{ user, token, ready, login, googleLogin, register, signOut, refreshUser }}>
      <Fragment key={user?.id ?? "guest"}>{children}</Fragment>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}