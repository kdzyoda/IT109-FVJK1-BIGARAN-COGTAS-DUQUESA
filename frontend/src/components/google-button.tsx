"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { ApiError } from "@/lib/api";

type GoogleCredentialResponse = { credential: string };
type GoogleCredentialHandler = (response: GoogleCredentialResponse) => void;

let activeCredentialHandler: GoogleCredentialHandler | null = null;
let initializedClientId = "";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              shape: "rectangular";
              text: "continue_with";
              locale?: string;
              logo_alignment: "left";
              width: number;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_IDENTITY_SCRIPT = "https://accounts.google.com/gsi/client?hl=en";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

export function GoogleButton() {
  const router = useRouter();
  const { googleLogin } = useAuth();
  const buttonRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        setError("Google did not return a sign-in credential. Please try again.");
        return;
      }

      setError("");
      setLoading(true);

      try {
        const user = await googleLogin(response.credential);
        toast.success(`Welcome, ${user.name}!`);
        router.replace(`/dashboard/${user.role}`);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Google sign-in failed. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [googleLogin, router]
  );

  useEffect(() => {
    const credentialHandler: GoogleCredentialHandler = (response) => {
      void handleCredential(response);
    };
    activeCredentialHandler = credentialHandler;

    return () => {
      if (activeCredentialHandler === credentialHandler) {
        activeCredentialHandler = null;
      }
    };
  }, [handleCredential]);

  const renderGoogleButton = useCallback(() => {
    const google = window.google;
    const mount = buttonRef.current;

    if (!google || !mount || !GOOGLE_CLIENT_ID) {
      return;
    }

    try {
      mount.replaceChildren();
      if (initializedClientId !== GOOGLE_CLIENT_ID) {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            activeCredentialHandler?.(response);
          },
        });
        initializedClientId = GOOGLE_CLIENT_ID;
      }
      google.accounts.id.renderButton(mount, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        locale: "en",
        logo_alignment: "left",
        width: Math.max(200, Math.floor(mount.getBoundingClientRect().width)),
      });
    } catch {
      setError("Google sign-in could not be initialized. Check the client ID and authorized origin.");
    }
  }, [setError]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="rounded-lg border border-dashed border-border px-3 py-3 text-center text-sm text-muted-foreground">
        Google sign-in is unavailable until <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> is configured.
      </p>
    );
  }

  return (
    <div className="space-y-2" aria-busy={loading}>
      <Script
        src={GOOGLE_IDENTITY_SCRIPT}
        strategy="afterInteractive"
        onReady={renderGoogleButton}
        onError={() => setError("Google sign-in could not load. Check your connection and try again.")}
      />
      <div
        ref={buttonRef}
        className={`flex min-h-11 justify-center ${loading ? "pointer-events-none opacity-60" : ""}`}
      />
      {loading && (
        <p className="text-center text-sm text-muted-foreground" aria-live="polite">
          Signing in with Google...
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
