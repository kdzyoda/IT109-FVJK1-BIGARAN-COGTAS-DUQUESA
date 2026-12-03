"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { googleRedirectUrl } from "@/lib/google-auth";

export function GoogleButton() {
  const [loading, setLoading] = useState(false);

  function start() {
    setLoading(true);
    toast.info("Redirecting you to Google...");

    window.location.assign(googleRedirectUrl());
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      disabled={loading}
      onClick={start}
    >
      {loading ? "Redirecting..." : "Continue with Google"}
    </Button>
  );
}