"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiRequest } from "@/lib/api";
import { GOOGLE_TOKEN_PARAM } from "@/lib/google-auth";

// Must match STORAGE_KEY in auth-provider.tsx
const STORAGE_KEY = "paddlergo-auth";

type ApiUser = {
  id?: number;
  name?: string;
  username?: string;
  email?: string;
  role: string;
  canteen_id?: number;
};

const normalizeRole = (role: string) => (role === "deliveryperson" ? "runner" : role);

export function GoogleCallback() {
  const params = useSearchParams();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = params.get(GOOGLE_TOKEN_PARAM);
    const backendError = params.get("error");

    // Remove the token from the address bar and history right away.
    window.history.replaceState(null, "", "/auth/callback");

    if (backendError) {
      setError(backendError);
      return;
    }
    if (!token) {
      setError("No sign-in token was received from the server.");
      return;
    }

    async function finish(t: string) {
      try {
        const data = await apiRequest<{ user?: ApiUser } & Partial<ApiUser>>("/api/user", {
          token: t,
        });
        const u = (data.user ?? data) as ApiUser;
        const name = u.name ?? u.username ?? u.email ?? "User";
        const user = {
          id: u.id,
          username: u.username ?? u.email ?? name,
          name,
          role: normalizeRole(u.role),
          canteenId: u.canteen_id,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token: t }));
        // Full page load so AuthProvider restores the saved session.
        window.location.replace(`/dashboard/${user.role}`);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Google sign-in failed. Please try again.");
      }
    }

    finish(token);
  }, [params]);

  if (error) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6 text-center">
          <h1 className="t-hero text-2xl">Google sign-in failed</h1>
          <p role="alert" className="t-desc text-destructive">
            {error}
          </p>
          <Link href="/login" className={buttonVariants({ variant: "secondary" })}>
            Back to sign in
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6 text-center">
        <p className="t-desc text-muted-foreground">Signing you in with Google...</p>
      </CardContent>
    </Card>
  );
}