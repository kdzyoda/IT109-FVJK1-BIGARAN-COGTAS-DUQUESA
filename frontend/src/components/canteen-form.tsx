
"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ImageUpload } from "@/components/image-upload";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAuth } from "@/components/auth-provider";
import { useMenu } from "@/components/menu-provider";

import type { Canteen } from "@/lib/menu-data";
import type { CanteenInput } from "@/components/menu-provider";


type Errors = {
  name?: string;
  note?: string;
  vendor?: string;
  campusLocation?: string;
  physicalAddress?: string;
};

type Props = {
  canteen?: Canteen;
  onSave: (value: CanteenInput) => Promise<void>;
  onCancel: () => void;
};

export function CanteenForm({
  canteen,
  onSave,
  onCancel,
}: Props) {
  const { user } = useAuth();

  const {
    vendors,
    campusLocations,
    loading,
  } = useMenu();

  const [name, setName] = useState(canteen?.name ?? "");
  const [note, setNote] = useState(canteen?.note ?? "");

  const [logo, setLogo] = useState<string | undefined>(
    canteen?.logo
  );

  const [vendorId, setVendorId] = useState("");
  const [campusLocationId, setCampusLocationId] = useState("");
  const [physicalAddress, setPhysicalAddress] = useState(canteen?.physicalAddress ?? "");

  const [errors, setErrors] = useState<Errors>({});

  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    const next: Errors = {};

    if (!name.trim() || name.trim().length > 120) {
      next.name =
        "Name must be 1–120 characters.";
    }

    if (note.trim().length > 2000) {
      next.note =
        "Description must not exceed 2,000 characters.";
    }

    if (!canteen && user?.role === "admin" && !vendorId) {
      next.vendor = "Please select a vendor.";
    }

    if (
      !canteen &&
      user?.role === "admin" &&
      !campusLocationId
    ) {
      next.campusLocation =
        "Please select a campus location.";
    }

    if (physicalAddress.trim().length > 255) {
      next.physicalAddress =
        "Physical address must not exceed 255 characters.";
    }

    setErrors(next);

    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    if (!canteen && user?.role !== "admin") {
      toast.error("Only administrators can register canteens.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: canteen?.id,
        name: name.trim(),
        note: note.trim(),
        logo,
        vendorId: vendorId ? Number(vendorId) : undefined,
        campusLocationId: campusLocationId ? Number(campusLocationId) : undefined,
        physicalAddress: physicalAddress.trim(),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={submit} className="space-y-5">

          {/* HEADER */}

          <div>
            <h3 className="t-section text-xl">
              {canteen
                ? "Edit canteen"
                : "Onboard a canteen"}
            </h3>

            <p className="t-desc mt-1 text-sm text-muted-foreground">
              Register a participating campus food establishment
              and connect it with its vendor.
            </p>
          </div>

          {/* CANTEEN NAME */}

          <div className="space-y-2">
            <Label htmlFor="canteen-name">
              Canteen name
            </Label>

            <Input
              id="canteen-name"
              value={name}
              maxLength={120}
              placeholder="Enter canteen name"
              onChange={(e) => setName(e.target.value)}
            />

            {errors.name && (
              <p className="text-sm text-destructive">
                {errors.name}
              </p>
            )}
          </div>

          {/* DESCRIPTION */}

          <div className="space-y-2">
            <Label htmlFor="canteen-note">
              Short description
            </Label>

            <Input
              id="canteen-note"
              value={note}
              maxLength={2000}
              placeholder="Rice meals, snacks, beverages..."
              onChange={(e) => setNote(e.target.value)}
            />

            {errors.note && (
              <p className="text-sm text-destructive">
                {errors.note}
              </p>
            )}
          </div>

          {/* VENDOR ASSIGNMENT */}

          {!canteen && user?.role === "admin" && (
            <div className="space-y-2">
              <Label htmlFor="vendor">
                Assign vendor
              </Label>

              <select
                id="vendor"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                disabled={loading}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="">
                  {loading
                    ? "Loading vendors..."
                    : "Select a vendor"}
                </option>

                {vendors.map((vendor) => (
                  <option
                    key={vendor.id}
                    value={vendor.id}
                  >
                    {vendor.name} (@{vendor.username})
                  </option>
                ))}
              </select>

              {vendors.length === 0 && !loading && (
                <p className="text-xs text-muted-foreground">
                  No active vendor accounts were found.
                </p>
              )}

              {errors.vendor && (
                <p className="text-sm text-destructive">
                  {errors.vendor}
                </p>
              )}
            </div>
          )}

          {/* CAMPUS LOCATION */}

          {!canteen && user?.role === "admin" && (
            <div className="space-y-2">
              <Label htmlFor="campus-location">
                Campus location
              </Label>

              <select
                id="campus-location"
                value={campusLocationId}
                onChange={(e) =>
                  setCampusLocationId(e.target.value)
                }
                disabled={loading}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
              >
                <option value="">
                  {loading
                    ? "Loading campus locations..."
                    : "Select campus location"}
                </option>

                {campusLocations.map((location) => (
                  <option
                    key={location.id}
                    value={location.id}
                  >
                    {location.name} ({location.location_type})
                  </option>
                ))}
              </select>

              {campusLocations.length === 0 && !loading && (
                <p className="text-xs text-muted-foreground">
                  No campus locations found. Add a campus
                  location through the administrator system.
                </p>
              )}

              {errors.campusLocation && (
                <p className="text-sm text-destructive">
                  {errors.campusLocation}
                </p>
              )}
            </div>
          )}

          {/* PHYSICAL ADDRESS */}

          <div className="space-y-2">
            <Label htmlFor="physical-address">
              Physical address
            </Label>

            <Input
              id="physical-address"
              value={physicalAddress}
              maxLength={255}
              placeholder="Enter the canteen's actual location"
              onChange={(e) =>
                setPhysicalAddress(e.target.value)
              }
            />

            {errors.physicalAddress && (
              <p className="text-sm text-destructive">
                {errors.physicalAddress}
              </p>
            )}
          </div>

          {/* CANTEEN LOGO */}

          <ImageUpload
            label="Canteen logo"
            value={logo}
            onChange={setLogo}
          />

          {/* BUTTONS */}

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button
              type="submit"
              variant="secondary"
              disabled={loading || saving}
            >
              {canteen
                ? "Save changes"
                : "Onboard canteen"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
            >
              Cancel
            </Button>
          </div>

        </form>
      </CardContent>
    </Card>
  );
}
