"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type CampusLocation = { id: number; name: string };

export type UserAddress = {
  id: number;
  label: string;
  recipient_name: string;
  contact_number: string;
  address_details: string;
  delivery_instructions?: string | null;
  is_default: boolean;
  campus_location?: CampusLocation;
};

export function DeliveryAddressForm({ onSave, onCancel }: {
  onSave: (address: UserAddress) => void;
  onCancel: () => void;
}) {
  const { user, token } = useAuth();
  const [locations, setLocations] = useState<CampusLocation[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<{ data: CampusLocation[] }>("/api/campus-locations", { token })
      .then(({ data }) => {
        if (active) setLocations(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [token]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || saving) return;
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      const { data } = await apiRequest<{ data: UserAddress }>("/api/addresses", {
        method: "POST",
        token,
        body: {
          ...Object.fromEntries(fields),
          campus_location_id: Number(fields.get("campus_location_id")),
          is_default: fields.has("is_default"),
        },
      });
      onSave(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save the delivery address.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border p-3 text-sm">
      <label className="block">Address label
        <Input required name="label" maxLength={100} placeholder="e.g. Classroom" />
      </label>
      <label className="block">Campus location
        <select required name="campus_location_id" defaultValue="" className="mt-1 w-full rounded-lg border p-2">
          <option value="" disabled>{locations ? "Choose a location" : "Loading locations…"}</option>
          {locations?.map((place) => <option key={place.id} value={place.id}>{place.name}</option>)}
        </select>
      </label>
      {locations?.length === 0 && <p>No active locations. Contact a campus administrator.</p>}
      <label className="block">Room or meeting point
        <Input required name="address_details" maxLength={2000} />
      </label>
      <label className="block">Recipient
        <Input required name="recipient_name" defaultValue={user?.name} maxLength={150} />
      </label>
      <label className="block">Mobile number
        <Input required type="tel" name="contact_number" placeholder="09XXXXXXXXX" maxLength={13} />
      </label>
      <label className="block">Instructions (optional)
        <Input name="delivery_instructions" maxLength={2000} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="is_default" /> Make default
      </label>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button disabled={!locations?.length || saving} type="submit">{saving ? "Saving…" : "Save address"}</Button>
        <Button disabled={saving} type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
