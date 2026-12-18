"use client";

/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { useAuth } from "@/components/auth-provider";
import { ApiError, apiRequest } from "@/lib/api";
import { PASSWORD_HINT, PASSWORD_RE } from "@/lib/validation";

const MAX_MB = 3;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const SIZE = 256;
const PASSWORD_ENDPOINT = "/api/user/password";

const ROLE_TEXT: Record<string, string> = {
  customer: "Customer",
  vendor: "Vendor",
  runner: "Delivery runner",
  admin: "Admin",
};

type PwField = "current" | "next" | "confirm";
type PwErrors = Partial<Record<PwField, string>>;

type IconName =
  | "user"
  | "camera"
  | "mail"
  | "phone"
  | "lock"
  | "edit"
  | "shield"
  | "calendar"
  | "save";

function Icon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    camera: (
      <>
        <path d="M3 8h4l2-3h6l2 3h4v11H3z" />
        <circle cx="12" cy="13" r="3.5" />
      </>
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 18 18 0 0 1-7.8-2.8 18 18 0 0 1-5.5-5.5A18 18 0 0 1 3.7 5.8 2 2 0 0 1 5.7 3h3a2 2 0 0 1 2 1.7l.7 3a2 2 0 0 1-.6 2l-1.3 1.3a14 14 0 0 0 5.5 5.5l1.3-1.3a2 2 0 0 1 2-.6l3 .7a2 2 0 0 1 1.6z" />
    ),

    lock: (
      <>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </>
    ),

    edit: (
      <path d="m15 5 4 4M4 20l4-1L21 6l-4-4L4 15z" />
    ),

    shield: (
      <>
        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),

    save: (
      <>
        <path d="M5 3h11l3 3v15H5z" />
        <path d="M8 3v5h7V3" />
        <rect x="8" y="13" width="8" height="6" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

// Resize profile photos before saving.
function toSquareDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");

      canvas.width = SIZE;
      canvas.height = SIZE;

      const ctx = canvas.getContext("2d");

      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("canvas"));
        return;
      }

      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        SIZE,
        SIZE
      );

      URL.revokeObjectURL(url);

      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };

    img.src = url;
  });
}

// Personal information field.
function InfoRow({
  icon,
  label,
  children,
}: {
  icon: IconName;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 py-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f8e9d8] text-primary">
        <Icon name={icon} className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="t-nav text-xs text-muted-foreground">
          {label}
        </p>

        <div className="mt-1 break-words text-sm font-semibold text-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}

const outlineBtn =
  "border-primary/30 bg-white text-primary hover:bg-[#fdf0e0]";

export function ProfileForm() {
  const { user, token, ready } = useAuth();

  const picker = useRef<HTMLInputElement>(null);

  const [loaded, setLoaded] = useState(false);
  const [photo, setPhoto] = useState("");
  const [draft, setDraft] = useState("");

  const [contact, setContact] = useState("");
  const [draftContact, setDraftContact] = useState("");
  const [contactError, setContactError] = useState("");

  const [editing, setEditing] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [showPw, setShowPw] = useState(false);

  const [pw, setPw] = useState({
    current: "",
    next: "",
    confirm: "",
  });

  const [pwErrors, setPwErrors] = useState<PwErrors>({});
  const [pwBusy, setPwBusy] = useState(false);

  const photoKey = user
    ? `paddlergo-photo-${user.username}`
    : "";

  const contactKey = user
    ? `paddlergo-contact-${user.username}`
    : "";

  // Load saved profile photo and contact number.
  useEffect(() => {
    if (!ready) return;

    try {
      setPhoto(
        photoKey ? localStorage.getItem(photoKey) ?? "" : ""
      );

      setContact(
        contactKey
          ? localStorage.getItem(contactKey) ?? ""
          : ""
      );
    } catch {
      setPhoto("");
      setContact("");
    }

    setEditing(false);
    setShowPw(false);

    setPw({
      current: "",
      next: "",
      confirm: "",
    });

    setPwErrors({});
    setContactError("");
    setLoaded(true);
  }, [ready, photoKey, contactKey]);

  // Close and reset password form.
  function resetPassword() {
    setShowPw(false);

    setPw({
      current: "",
      next: "",
      confirm: "",
    });

    setPwErrors({});
  }

  // Start editing profile.
  function startEdit() {
    resetPassword();
    setDraft(photo);
    setDraftContact(contact);
    setContactError("");
    setEditing(true);
  }

  // Cancel profile editing.
  function cancel() {
    setDraft(photo);
    setDraftContact(contact);
    setContactError("");
    setEditing(false);
  }

  // Select profile photo.
  async function pick(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    if (!TYPES.includes(file.type)) {
      toast.error("Use a JPG, PNG or WEBP image.");
      return;
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(
        `Image must be ${MAX_MB} MB or smaller.`
      );
      return;
    }

    setPhotoBusy(true);

    try {
      const resized = await toSquareDataUrl(file);
      setDraft(resized);
    } catch {
      toast.error("Could not read that image.");
    } finally {
      setPhotoBusy(false);
    }
  }

  // Save profile photo and contact number.
  function save() {
    if (!user || photoBusy) return;

    const number = draftContact
      .trim()
      .replace(/[\s-]/g, "");

    const contactPattern = /^(09\d{9}|\+639\d{9})$/;

    if (number && !contactPattern.test(number)) {
      setContactError(
        "Enter a valid mobile number, such as 09123456789."
      );
      return;
    }

    setContactError("");

    try {
      if (draft) {
        localStorage.setItem(photoKey, draft);
      } else {
        localStorage.removeItem(photoKey);
      }

      if (number) {
        localStorage.setItem(contactKey, number);
      } else {
        localStorage.removeItem(contactKey);
      }

      setPhoto(draft);
      setContact(number);
      setEditing(false);

      toast.success("Profile saved");
    } catch {
      toast.error("Could not save your profile.");
    }
  }

  // Change account password.
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();

    const found: PwErrors = {};

    if (!pw.current) {
      found.current = "Enter your current password.";
    }

    if (!PASSWORD_RE.test(pw.next)) {
      found.next = PASSWORD_HINT;
    } else if (pw.next === pw.current) {
      found.next =
        "Choose a password different from the current one.";
    }

    if (pw.next !== pw.confirm) {
      found.confirm = "Passwords do not match.";
    }

    setPwErrors(found);

    if (Object.keys(found).length > 0) return;

    setPwBusy(true);

    try {
      await apiRequest(PASSWORD_ENDPOINT, {
        method: "PUT",
        token,
        body: {
          current_password: pw.current,
          password: pw.next,
          password_confirmation: pw.confirm,
        },
      });

      toast.success("Password updated");
      resetPassword();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404 || err.status === 405) {
          toast.error(
            "Changing the password isn't available on the server yet."
          );
        } else {
          const server: PwErrors = {};

          if (err.fieldErrors?.current_password) {
            server.current =
              err.fieldErrors.current_password[0];
          }

          if (err.fieldErrors?.password) {
            server.next =
              err.fieldErrors.password[0];
          }

          if (err.fieldErrors?.password_confirmation) {
            server.confirm =
              err.fieldErrors.password_confirmation[0];
          }

          setPwErrors(server);

          if (Object.keys(server).length === 0) {
            toast.error(err.message);
          }
        }
      } else {
        toast.error("Could not update your password.");
      }
    } finally {
      setPwBusy(false);
    }
  }

  // Loading state.
  if (!ready || !loaded) {
    return (
      <div className="rounded-2xl border bg-white p-6 text-center">
        <p className="t-desc text-muted-foreground">
          Loading your profile...
        </p>
      </div>
    );
  }

  // Guest state.
  if (!user) {
    return (
      <div className="rounded-2xl border bg-white p-6 text-center">
        <p className="t-desc mb-4">
          Please sign in to see your profile.
        </p>

        <Link
          href="/login"
          className={buttonVariants({
            variant: "secondary",
          })}
        >
          Sign in
        </Link>
      </div>
    );
  }

  const initial = (user.name || "?")
    .trim()
    .charAt(0)
    .toUpperCase();

  const shown = editing ? draft : photo;
  const role = ROLE_TEXT[user.role] ?? user.role;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">

      {/* UNIFIED PROFILE CARD */}
      <div className="grid md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)]">

        {/* LEFT SECTION */}
        <aside className="border-b border-border/70 bg-[#fffaf4] md:border-b-0 md:border-r">

          {/* DECORATIVE COVER */}
          <div className="relative h-20 overflow-hidden bg-primary">
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 280 80"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M0 60 C90 15 180 100 280 35 L280 80 L0 80 Z"
                fill="#f9a825"
                fillOpacity="0.16"
              />

              <path
                d="M0 72 C100 45 200 90 280 55 L280 80 L0 80 Z"
                fill="white"
                fillOpacity="0.06"
              />
            </svg>
          </div>

          <div className="relative px-5 pb-5">

            {/* PROFILE PHOTO */}
            <div className="relative mx-auto -mt-10 w-fit">
              <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full border-4 border-white bg-secondary text-3xl font-bold text-primary shadow-sm">
                {shown ? (
                  <img
                    src={shown}
                    alt="Profile photo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initial
                )}
              </div>

              <button
                type="button"
                aria-label="Change profile photo"
                disabled={photoBusy || pwBusy}
                onClick={() => {
                  if (!editing) startEdit();
                  picker.current?.click();
                }}
                className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-primary text-white hover:bg-[#5a0d0d]"
              >
                <Icon
                  name="camera"
                  className="h-3.5 w-3.5"
                />
              </button>

              <input
                ref={picker}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={pick}
              />
            </div>

            {/* NAME AND ROLE */}
            <div className="mt-3 text-center">
              <h2 className="t-section break-words text-xl text-primary">
                {user.name}
              </h2>

              <span className="t-nav mt-1.5 inline-flex rounded-full bg-[#f6e3cc] px-3 py-1 text-xs text-primary">
                {role}
              </span>
            </div>

            {/* PHOTO EDITING */}
            {editing && (
              <div className="mt-3 space-y-2 text-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  className={outlineBtn}
                  onClick={() => picker.current?.click()}
                >
                  <Icon
                    name="camera"
                    className="h-3.5 w-3.5"
                  />

                  {photoBusy
                    ? "Processing..."
                    : shown
                      ? "Change photo"
                      : "Add photo"}
                </Button>

                {draft && (
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => setDraft("")}
                    className="block w-full text-xs text-primary hover:underline"
                  >
                    Remove photo
                  </button>
                )}

                <p className="text-xs text-muted-foreground">
                  JPG, PNG or WEBP. Max 3 MB.
                </p>
              </div>
            )}

            {/* PROFILE ACTIONS */}
            <div className="mt-4 space-y-2 border-t border-border/70 pt-4">

              {/* EDIT PROFILE BUTTON */}
              <Button
                type="button"
                variant="secondary"
                disabled={editing || pwBusy}
                onClick={startEdit}
                className="h-9 w-full gap-2 rounded-lg text-sm"
              >
                <Icon
                  name="edit"
                  className="h-3.5 w-3.5"
                />

                {editing
                  ? "Editing profile"
                  : "Edit profile"}
              </Button>

              {/* CHANGE PASSWORD BUTTON */}
              <Button
                type="button"
                variant="outline"
                disabled={editing || pwBusy}
                aria-expanded={showPw}
                aria-controls="password-form"
                onClick={() => {
                  if (showPw) {
                    resetPassword();
                  } else {
                    setShowPw(true);
                  }
                }}
                className={`h-9 w-full gap-2 rounded-lg text-sm ${outlineBtn}`}
              >
                <Icon
                  name="lock"
                  className="h-3.5 w-3.5"
                />

                {showPw
                  ? "Close password form"
                  : "Change password"}
              </Button>
            </div>
          </div>
        </aside>

        {/* RIGHT SECTION */}
        <div className="min-w-0 p-5 sm:p-6">

          {/* PERSONAL INFORMATION HEADING */}
          <div className="flex items-center gap-3 border-b border-border/70 pb-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f8e9d8] text-primary">
              <Icon
                name="user"
                className="h-5 w-5"
              />
            </div>

            <div>
              <h2 className="t-section text-lg text-primary sm:text-xl">
                Personal information
              </h2>

              <p className="t-desc mt-0.5 text-xs text-muted-foreground sm:text-sm">
                View and manage your account details.
              </p>
            </div>
          </div>

          {/* PERSONAL INFORMATION */}
          <div className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">

            <InfoRow icon="user" label="Full name">
              {user.name}
            </InfoRow>

            <InfoRow icon="user" label="Username">
              {user.username}
            </InfoRow>

            <InfoRow icon="mail" label="Email address">
              {user.email || "No email on file"}
            </InfoRow>

            <InfoRow icon="phone" label="Contact number">
              {editing ? (
                <div className="space-y-1.5">
                  <Input
                    id="contact-number"
                    aria-label="Contact number"
                    aria-invalid={!!contactError}
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    value={draftContact}
                    onChange={(e) => {
                      setDraftContact(e.target.value);
                      setContactError("");
                    }}
                    placeholder="09123456789"
                    maxLength={20}
                    className="mt-1 h-9 rounded-lg bg-[#fffaf5]"
                  />

                  {contactError && (
                    <p className="text-xs font-normal text-destructive">
                      {contactError}
                    </p>
                  )}

                  <p className="text-xs font-normal text-muted-foreground">
                    Philippine mobile number
                  </p>
                </div>
              ) : (
                contact || (
                  <span className="font-normal text-muted-foreground">
                    Not provided
                  </span>
                )
              )}
            </InfoRow>

            <InfoRow icon="shield" label="Account type">
              {role}
            </InfoRow>

            <InfoRow icon="calendar" label="Member since">
              <span className="font-normal text-muted-foreground">
                Not available
              </span>
            </InfoRow>
          </div>

          {/* SAVE AND CANCEL PROFILE EDITING */}
          {editing && (
            <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-border/70 pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={photoBusy}
                onClick={cancel}
                className={`h-9 rounded-lg px-5 ${outlineBtn}`}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={photoBusy}
                onClick={save}
                className="h-9 gap-2 rounded-lg px-5"
              >
                <Icon
                  name="save"
                  className="h-4 w-4"
                />

                Save changes
              </Button>
            </div>
          )}

          {/* PASSWORD SECTION */}
          {/* Only visible when Change password is clicked */}
          {showPw && (
            <section
              id="password-form"
              className="mt-4 border-t border-border/70 pt-5"
            >
              {/* PASSWORD FORM HEADING */}
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f8e9d8] text-primary">
                  <Icon
                    name="lock"
                    className="h-4 w-4"
                  />
                </div>

                <div>
                  <h3 className="t-section text-lg text-primary">
                    Change password
                  </h3>

                  <p className="t-desc mt-0.5 text-xs text-muted-foreground">
                    Update your password to keep your account secure.
                  </p>
                </div>
              </div>

              {/* PASSWORD FORM */}
              <form
                onSubmit={changePassword}
                className="mt-5 space-y-4"
                noValidate
              >
                {/* CURRENT PASSWORD */}
                <div className="space-y-1.5">
                  <Label htmlFor="pw-current">
                    Current password
                  </Label>

                  <PasswordInput
                    id="pw-current"
                    value={pw.current}
                    maxLength={64}
                    autoComplete="current-password"
                    onChange={(v) =>
                      setPw({ ...pw, current: v })
                    }
                  />

                  {pwErrors.current && (
                    <p className="text-xs text-destructive">
                      {pwErrors.current}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">

                  {/* NEW PASSWORD */}
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-next">
                      New password
                    </Label>

                    <PasswordInput
                      id="pw-next"
                      value={pw.next}
                      maxLength={64}
                      autoComplete="new-password"
                      onChange={(v) =>
                        setPw({ ...pw, next: v })
                      }
                    />

                    {pwErrors.next && (
                      <p className="text-xs text-destructive">
                        {pwErrors.next}
                      </p>
                    )}
                  </div>

                  {/* CONFIRM NEW PASSWORD */}
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-confirm">
                      Confirm new password
                    </Label>

                    <PasswordInput
                      id="pw-confirm"
                      value={pw.confirm}
                      maxLength={64}
                      autoComplete="new-password"
                      onChange={(v) =>
                        setPw({ ...pw, confirm: v })
                      }
                    />

                    {pwErrors.confirm && (
                      <p className="text-xs text-destructive">
                        {pwErrors.confirm}
                      </p>
                    )}
                  </div>
                </div>

                {/* PASSWORD FORM ACTIONS */}
                <div className="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pwBusy}
                    className={`rounded-lg px-5 ${outlineBtn}`}
                    onClick={resetPassword}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={pwBusy}
                    className="rounded-lg px-5"
                  >
                    {pwBusy
                      ? "Updating..."
                      : "Update password"}
                  </Button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}