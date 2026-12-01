import { Suspense } from "react";
import { AuthBackground } from "@/components/auth-background";
import { GoogleCallback } from "@/components/google-callback";

export default function GoogleCallbackPage() {
  return (
    <AuthBackground>
      <Suspense fallback={<p className="t-desc text-center text-white">Loading...</p>}>
        <GoogleCallback />
      </Suspense>
    </AuthBackground>
  );
}