
"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/api";

const MAX_MB = 5;

const TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

type Props = {
  label: string;
  value?: string;
  onChange: (url: string | undefined) => void;
};

type UploadResponse = {
  success: boolean;
  message?: string;
  data?: {
    url: string;
    object_key: string;
    provider: string;
  };
};

export function ImageUpload({
  label,
  value,
  onChange,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const { token } = useAuth();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    setError("");

    if (!token) {
      const message = "Please sign in before uploading.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!TYPES.includes(file.type)) {
      const message = "Use a JPG, PNG or WebP image.";
      setError(message);
      toast.error(message);
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      const message = `Image must be ${MAX_MB} MB or smaller.`;
      setError(message);
      toast.error(message);
      return;
    }

    setBusy(true);

    try {
      const formData = new FormData();

      formData.append("file", file);

      const folder = label.toLowerCase().includes("logo")
        ? "canteen-logos"
        : "menu-items";

      formData.append("folder", folder);

      const result = await apiRequest<UploadResponse>("/api/uploads", {
        method: "POST", token, body: formData,
      });

      if (!result.success || !result.data?.url) {
        throw new Error(
          result.message ?? "Image upload failed. Please try again."
        );
      }

      // Save the permanent storage URL in the parent form.
      onChange(result.data.url);

      toast.success("Photo uploaded successfully.");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to upload photo.";

      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function removeImage() {
    onChange(undefined);
    setError("");
    toast.success("Photo removed from the form.");
  }

  return (
    <div className="space-y-3">
      <p className="t-nav text-sm">{label}</p>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-[#fff8ef] p-4">

        {/* IMAGE PREVIEW */}

        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted sm:h-32 sm:w-32">
          {value ? (
            <img
              src={value}
              alt={`${label} preview`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="t-desc text-xs text-muted-foreground">
              No photo
            </span>
          )}
        </div>

        {/* IMAGE CONTROLS */}

        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="t-nav text-sm text-primary">
              {label}
            </p>

            <p className="t-desc mt-1 text-xs leading-relaxed text-muted-foreground">
              JPG, PNG or WebP.
              Maximum file size: 5 MB.
              Photos are uploaded to Object Storage.
            </p>
          </div>

          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={pick}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              {busy
                ? "Uploading..."
                : value
                  ? "Change photo"
                  : "Choose photo"}
            </Button>

            {value && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={busy}
                className="text-red-600 hover:text-red-700"
                onClick={removeImage}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
