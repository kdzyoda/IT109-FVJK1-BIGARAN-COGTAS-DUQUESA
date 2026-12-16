"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AddressFields } from "@/components/address-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/auth-provider";
import { Address, emptyAddress } from "@/lib/psgc";

const NAME_RE = /^[\p{L} .'-]{2,60}$/u;
const MOBILE_RE = /^(09|\+639)\d{9}$/;
const STREET_RE = /^[A-Za-z0-9 .,#'-]{3,80}$/;
const STORAGE_KEY = "paddlergo-profile";

type Errors = { name?: string; mobile?: string; street?: string; address?: string };
type Saved = { name: string; mobile: string; street: string; address: Address };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="t-desc text-sm text-muted-foreground">{label}</dt>
      <dd className="t-nav mt-0.5 text-base">{value || "Not set"}</dd>
    </div>
  );
}

export function ProfileForm() {
  const { user, ready } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [street, setStreet] = useState("");
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  function fill(s: Saved) {
    setName(s.name);
    setMobile(s.mobile);
    setStreet(s.street);
    setAddress(s.address);
  }

  useEffect(() => {
    if (!ready) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const s: Saved = {
          name: p.name ?? "",
          mobile: p.mobile ?? "",
          street: p.street ?? "",
          address: p.address ?? emptyAddress,
        };
        setSaved(s);
        fill(s);
        setEditing(false);
      } else {
        // Nothing saved yet: start in edit mode
        if (user) setName(user.name);
        setEditing(true);
      }
    } catch {
      setEditing(true);
    }
    setLoaded(true);
  }, [ready, user]);

  function cancel() {
    if (saved) fill(saved);
    setErrors({});
    setEditing(false);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    if (!NAME_RE.test(name.trim())) next.name = "Enter your full name (2-60 letters).";
    if (!MOBILE_RE.test(mobile.trim())) next.mobile = "Use 09XXXXXXXXX or +639XXXXXXXXX.";
    if (!STREET_RE.test(street.trim())) next.street = "Enter house no. and street (3-80 characters).";
    if (!address.region || !address.city || !address.barangay) {
      next.address = "Please complete the address: region, city / municipality and barangay.";
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    // TEMP MOCK: saved in this browser only. The Laravel profile endpoint replaces this later.
    // The PSGC codes are saved together with their place names.
    const s: Saved = { name: name.trim(), mobile: mobile.trim(), street: street.trim(), address };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      setSaved(s);
      fill(s);
      setEditing(false);
      toast.success("Profile saved");
    } catch {
      toast.error("Could not save your profile.");
    }
    setSaving(false);
  }

  if (!ready) return <p className="t-desc text-muted-foreground">Loading...</p>;

  if (!user) {
    return (
      <Card>
        <CardContent className="space-y-4 pt-6 text-center">
          <p className="t-desc">Please sign in to edit your profile.</p>
          <Link href="/login" className={buttonVariants({ variant: "secondary" })}>
            Sign in
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!loaded) return <p className="t-desc text-muted-foreground">Loading...</p>;

  // View mode: saved details with an Edit button
  if (!editing && saved) {
    const addressLine = [
      saved.street,
      saved.address.barangay?.name,
      saved.address.city?.name,
      saved.address.province?.name,
      saved.address.region?.name,
    ]
      .filter(Boolean)
      .join(", ");

    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="t-section text-xl">Your details</h2>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
          </div>
          <dl className="mt-6 space-y-5">
            <Row label="Full name" value={saved.name} />
            <Row label="Mobile number" value={saved.mobile} />
            <Row label="Delivery address" value={addressLine} />
          </dl>
        </CardContent>
      </Card>
    );
  }

  // Edit mode
  return (
    <Card>
      <CardContent className="pt-6">
        <h2 className="t-section mb-5 text-xl">{saved ? "Edit profile" : "Set up your profile"}</h2>
        <form onSubmit={save} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Full name</Label>
            <Input id="name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile number</Label>
            <Input id="mobile" value={mobile} maxLength={13} placeholder="09123456789" onChange={(e) => setMobile(e.target.value)} />
            {errors.mobile && <p className="text-sm text-destructive">{errors.mobile}</p>}
          </div>

          <AddressFields value={address} onChange={setAddress} error={errors.address} />

          <div className="space-y-2">
            <Label htmlFor="street">House no. and street</Label>
            <Input id="street" value={street} maxLength={80} onChange={(e) => setStreet(e.target.value)} />
            {errors.street && <p className="text-sm text-destructive">{errors.street}</p>}
          </div>

          <div className="flex gap-3">
            {saved && (
              <Button type="button" variant="outline" size="lg" className="flex-1" onClick={cancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" variant="secondary" size="lg" className="flex-1" disabled={saving}>
              {saving ? "Saving..." : "Save profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}