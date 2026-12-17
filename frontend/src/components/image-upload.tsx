"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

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

function processImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("Unable to read image."));
    };

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error("Invalid image file."));
      };

      img.onload = () => {
        try {
          const MAX_SIZE = 1200;

          const scale = Math.min(
            MAX_SIZE / img.width,
            MAX_SIZE / img.height,
            1
          );

          const canvas = document.createElement("canvas");

          canvas.width = Math.max(
            1,
            Math.round(img.width * scale)
          );

          canvas.height = Math.max(
            1,
            Math.round(img.height * scale)
          );

          const ctx = canvas.getContext("2d");

          if (!ctx) {
            throw new Error("Unable to process image.");
          }

          ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
          );

          resolve(canvas.toDataURL("image/webp", 0.85));
        } catch (error) {
          reject(error);
        }
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

export function ImageUpload({
  label,
  value,
  onChange,
}: Props) {
  const input = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    setError("");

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
      const image = await processImage(file);

      onChange(image);

      toast.success("Photo added successfully.");
    } catch {
      const message =
        "Unable to process this photo. Please try another image.";

      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function removeImage() {
    onChange(undefined);
    setError("");

    toast.success("Photo removed.");
  }

  return (
    <div className="space-y-3">

      <p className="t-nav text-sm">
        {label}
      </p>

      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-[#fff8ef] p-4">

        {/* IMAGE PREVIEW */}

        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted sm:h-32 sm:w-32">

          {value ? (
            <img
              src={value}
              alt="Food photo preview"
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
              Food photo
            </p>

            <p className="t-desc mt-1 text-xs leading-relaxed text-muted-foreground">
              JPG, PNG or WebP.
              Maximum file size: 5 MB.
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
                ? "Processing..."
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