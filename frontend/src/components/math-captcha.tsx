"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/api";

export type CaptchaValue = { captcha_token: string; captcha_answer: string } | { captcha_token?: never; captcha_answer?: never };
type Challenge = { required: boolean; question: string; captcha_token: string };

export function MathCaptcha({ onChange, forAuth = false }: {
  onChange: (value: CaptchaValue | null) => void;
  forAuth?: boolean;
}) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: Challenge }>("/api/captcha")
      .then(({ data }) => {
        if (!active) return;
        setChallenge(data);
        if (forAuth && data.required === false) onChange({});
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [revision, forAuth, onChange]);

  if (forAuth && challenge?.required === false) return null;

  function renew() {
    onChange(null);
    setChallenge(null);
    setError("");
    setRevision((n) => n + 1);
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="captcha" className="t-nav">
        {error || challenge?.question || "Loading question..."}
      </Label>
      <div className="flex gap-2">
        <Input
          key={revision}
          id="captcha"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          disabled={!challenge}
          onChange={(e) => {
            const answer = e.target.value.trim();
            onChange(challenge && /^\d{1,2}$/.test(answer)
              ? { captcha_token: challenge.captcha_token, captcha_answer: answer }
              : null);
          }}
          className="bg-card text-card-foreground"
          placeholder="Answer"
        />
        <Button type="button" variant="outline" onClick={renew} disabled={!error && !challenge}>
          {error ? "Retry" : "New"}
        </Button>
      </div>
    </div>
  );
}
