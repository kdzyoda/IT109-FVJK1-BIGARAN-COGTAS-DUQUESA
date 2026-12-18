"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth-provider";
import { AddressFields } from "@/components/address-fields";
import { ApiError, apiRequest } from "@/lib/api";
import {
  type Address,
  type Place,
  emptyAddress,
} from "@/lib/psgc";

const ROLE_TEXT: Record<string, string> = {
  customer: "Customer",
  vendor: "Vendor",
  runner: "Delivery runner",
  deliveryperson: "Delivery runner",
  admin: "Admin",
};

type Profile = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: string;
  is_active: boolean;

  psgc_region_code: string | null;
  psgc_region_name: string | null;

  psgc_province_code: string | null;
  psgc_province_name: string | null;

  psgc_city_code: string | null;
  psgc_city_name: string | null;

  psgc_barangay_code: string | null;
  psgc_barangay_name: string | null;
};

type ProfileResponse = {
  success: boolean;
  message?: string;
  data: Profile;
};

type IconName =
  | "user"
  | "mail"
  | "edit"
  | "shield"
  | "save"
  | "location"
  | "warning";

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

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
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

    save: (
      <>
        <path d="M5 3h11l3 3v15H5z" />
        <path d="M8 3v5h7V3" />
        <rect x="8" y="13" width="8" height="6" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    warning: (
      <>
        <path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
        <path d="M12 9v4M12 17h.01" />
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

// Convert backend PSGC fields into AddressFields values.
function toPlace(
  code: string | null,
  name: string | null
): Place | null {
  return code && name ? { code, name } : null;
}

function toAddress(profile: Profile): Address {
  return {
    region: toPlace(
      profile.psgc_region_code,
      profile.psgc_region_name
    ),

    province: toPlace(
      profile.psgc_province_code,
      profile.psgc_province_name
    ),

    city: toPlace(
      profile.psgc_city_code,
      profile.psgc_city_name
    ),

    barangay: toPlace(
      profile.psgc_barangay_code,
      profile.psgc_barangay_name
    ),
  };
}

// Convert AddressFields values into Laravel request fields.
function addressPayload(address: Address) {
  return {
    psgc_region_code: address.region?.code ?? null,
    psgc_region_name: address.region?.name ?? null,

    psgc_province_code: address.province?.code ?? null,
    psgc_province_name: address.province?.name ?? null,

    psgc_city_code: address.city?.code ?? null,
    psgc_city_name: address.city?.name ?? null,

    psgc_barangay_code: address.barangay?.code ?? null,
    psgc_barangay_name: address.barangay?.name ?? null,
  };
}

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
  const router = useRouter();

  const { user, token, ready, signOut, refreshUser } =
    useAuth();

  const [profile, setProfile] = useState<Profile | null>(
    null
  );

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [draftName, setDraftName] = useState("");
  const [draftAddress, setDraftAddress] =
    useState<Address>(emptyAddress);

  const [nameError, setNameError] = useState("");
  const [addressError, setAddressError] = useState("");

  const [confirmDeactivate, setConfirmDeactivate] =
    useState(false);

  const [deactivating, setDeactivating] = useState(false);

  // Load the actual profile from Laravel.
  useEffect(() => {
    if (!ready || !token) return;

    let alive = true;

    async function loadProfile() {
      try {
        const response = await apiRequest<ProfileResponse>(
          "/api/profile",
          { token }
        );

        if (!alive) return;

        setProfile(response.data);
        setLoadError("");
      } catch (err) {
        if (!alive) return;

        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Could not load your profile."
        );
      } finally {
        if (alive) setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      alive = false;
    };
  }, [ready, token, reloadKey]);

  function retry() {
    setLoading(true);
    setLoadError("");
    setReloadKey((value) => value + 1);
  }

  // Start editing using saved backend values.
  function startEdit() {
    if (!profile) return;

    setDraftName(profile.name);
    setDraftAddress(toAddress(profile));

    setNameError("");
    setAddressError("");
    setConfirmDeactivate(false);
    setEditing(true);
  }

  // Discard unsaved changes.
  function cancel() {
    if (!profile) return;

    setDraftName(profile.name);
    setDraftAddress(toAddress(profile));

    setNameError("");
    setAddressError("");
    setEditing(false);
  }

  // Save supported profile fields to Laravel.
  async function save() {
    if (!profile || !token || saving) return;

    const name = draftName.trim();

    setNameError("");
    setAddressError("");

    if (!name) {
      setNameError("Full name is required.");
      return;
    }

    if (name.length > 255) {
      setNameError("Full name must not exceed 255 characters.");
      return;
    }

    setSaving(true);

    try {
      const response = await apiRequest<ProfileResponse>(
        "/api/profile",
        {
          method: "PATCH",
          token,
          body: {
            name,
            ...addressPayload(draftAddress),
          },
        }
      );

      setProfile(response.data);
      setEditing(false);

      // Synchronize the name shown in the navbar and dashboard.
      try {
        await refreshUser();
      } catch {
        toast.warning(
          "Profile saved. Refresh the page to update your account display."
        );
        return;
      }

      toast.success(
        response.message ?? "Profile updated successfully."
      );
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = err.fieldErrors;

        if (fields.name) {
          setNameError(fields.name[0]);
        }

        const addressMessages = Object.entries(fields)
          .filter(([key]) => key.startsWith("psgc_"))
          .flatMap(([, messages]) => messages);

        if (addressMessages.length > 0) {
          setAddressError(addressMessages[0]);
        }

        toast.error(err.message);
      } else {
        toast.error("Could not save your profile.");
      }
    } finally {
      setSaving(false);
    }
  }

  // Deactivate the actual account and end the session.
  async function deactivate() {
    if (!token || deactivating) return;

    setDeactivating(true);

    try {
      const response = await apiRequest<{
        success: boolean;
        message: string;
      }>("/api/profile/deactivate", {
        method: "PATCH",
        token,
      });

      await signOut();

      toast.success(
        response.message ?? "Account deactivated successfully."
      );

      router.replace("/login");
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not deactivate your account."
      );
    } finally {
      setDeactivating(false);
    }
  }

  // Authentication loading state.
  if (!ready) {
    return (
      <div className="rounded-2xl border bg-white p-6 text-center">
        <p className="t-desc text-muted-foreground">
          Loading your profile...
        </p>
      </div>
    );
  }

  // Guest state.
  if (!user || !token) {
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

  // Profile loading state.
  if (loading) {
    return (
      <div className="rounded-2xl border bg-white p-6 text-center">
        <p className="t-desc text-muted-foreground">
          Loading your profile...
        </p>
      </div>
    );
  }

  // API error state.
  if (loadError || !profile) {
    return (
      <div className="space-y-4 rounded-2xl border bg-white p-6 text-center">
        <p className="text-sm text-destructive">
          {loadError || "Profile could not be loaded."}
        </p>

        <Button variant="secondary" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  const initial =
    profile.name.trim().charAt(0).toUpperCase() || "?";

  const role = ROLE_TEXT[profile.role] ?? profile.role;

  const savedAddress = toAddress(profile);

  const addressText = [
    savedAddress.barangay?.name,
    savedAddress.city?.name,
    savedAddress.province?.name,
    savedAddress.region?.name,
  ]
    .filter(Boolean)
    .join(", ");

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

            {/* INITIAL-BASED AVATAR */}
            <div className="relative mx-auto -mt-10 w-fit">
              <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-secondary text-3xl font-bold text-primary shadow-sm">
                {initial}
              </div>
            </div>

            {/* NAME AND ROLE */}
            <div className="mt-3 text-center">
              <h2 className="t-section break-words text-xl text-primary">
                {profile.name}
              </h2>

              <span className="t-nav mt-1.5 inline-flex rounded-full bg-[#f6e3cc] px-3 py-1 text-xs text-primary">
                {role}
              </span>

              <p className="mt-2 text-xs text-muted-foreground">
                @{profile.username}
              </p>
            </div>

            {/* PROFILE ACTIONS */}
            <div className="mt-4 space-y-2 border-t border-border/70 pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={editing || saving || deactivating}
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
              {editing ? (
                <div className="space-y-1.5">
                  <Input
                    id="profile-name"
                    aria-label="Full name"
                    aria-invalid={!!nameError}
                    autoComplete="name"
                    value={draftName}
                    maxLength={255}
                    disabled={saving}
                    onChange={(e) => {
                      setDraftName(e.target.value);
                      setNameError("");
                    }}
                    className="mt-1 h-9 rounded-lg bg-[#fffaf5]"
                  />

                  {nameError && (
                    <p className="text-xs font-normal text-destructive">
                      {nameError}
                    </p>
                  )}
                </div>
              ) : (
                profile.name
              )}
            </InfoRow>

            <InfoRow icon="user" label="Username">
              {profile.username}
            </InfoRow>

            <InfoRow icon="mail" label="Email address">
              {profile.email}
            </InfoRow>

            <InfoRow icon="shield" label="Account type">
              {role}
            </InfoRow>
          </div>

          {/* ADDRESS SECTION */}
          <section className="mt-4 border-t border-border/70 pt-5">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f8e9d8] text-primary">
                <Icon
                  name="location"
                  className="h-4 w-4"
                />
              </div>

              <div>
                <h3 className="t-section text-lg text-primary">
                  Personal address
                </h3>

                <p className="t-desc mt-0.5 text-xs text-muted-foreground">
                  Manage your Philippine address information.
                </p>
              </div>
            </div>

            <div className="mt-4">
              {editing ? (
                <fieldset disabled={saving}>
                  <AddressFields
                    value={draftAddress}
                    onChange={(address) => {
                      setDraftAddress(address);
                      setAddressError("");
                    }}
                    error={addressError}
                  />
                </fieldset>
              ) : (
                <div className="rounded-xl border border-border/70 bg-[#fffaf4] p-4">
                  <p className="text-sm">
                    {addressText || "No address provided."}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* SAVE AND CANCEL */}
          {editing && (
            <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border/70 pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={cancel}
                className={`h-9 rounded-lg px-5 ${outlineBtn}`}
              >
                Cancel
              </Button>

              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => void save()}
                className="h-9 gap-2 rounded-lg px-5"
              >
                <Icon
                  name="save"
                  className="h-4 w-4"
                />

                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          )}

          {/* ACCOUNT DEACTIVATION */}
          {!editing && (
            <section className="mt-6 border-t border-border/70 pt-5">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-destructive/10 text-destructive">
                  <Icon
                    name="warning"
                    className="h-4 w-4"
                  />
                </div>

                <div>
                  <h3 className="t-section text-lg text-primary">
                    Account management
                  </h3>

                  <p className="t-desc mt-0.5 text-xs text-muted-foreground">
                    Manage your account status.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-destructive/20 p-4">
                <h4 className="text-sm font-semibold text-destructive">
                  Deactivate account
                </h4>

                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Deactivating your account will end your
                  current session and revoke your access tokens.
                </p>

                {confirmDeactivate ? (
                  <div className="mt-4 space-y-3">
                    <p className="text-sm font-medium text-destructive">
                      Are you sure you want to deactivate your account?
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={deactivating}
                        onClick={() =>
                          setConfirmDeactivate(false)
                        }
                      >
                        Cancel
                      </Button>

                      <Button
                        type="button"
                        variant="destructive"
                        disabled={deactivating}
                        onClick={() => void deactivate()}
                      >
                        {deactivating
                          ? "Deactivating..."
                          : "Confirm deactivation"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setConfirmDeactivate(true)
                    }
                    className="mt-3 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    Deactivate account
                  </Button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}