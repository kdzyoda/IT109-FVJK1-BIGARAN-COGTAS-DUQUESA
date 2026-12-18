
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageUpload } from "@/components/image-upload";
import type { MenuItemInput } from "@/components/menu-provider";
import type { MenuItem } from "@/lib/menu-data";

const PRICE_RE = /^\d+(\.\d{1,2})?$/;

type Errors = {
  name?: string;
  desc?: string;
  price?: string;
};

type Props = {
  canteenId: number;
  item?: MenuItem;
  onSave: (value: MenuItemInput) => Promise<void>;
  onCancel: () => void;
};

export function MenuItemForm({
  canteenId,
  item,
  onSave,
  onCancel,
}: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [desc, setDesc] = useState(item?.desc ?? "");
  const [price, setPrice] = useState(
    item ? String(item.price) : ""
  );
  const [available, setAvailable] = useState(
    item?.available ?? true
  );
  const [image, setImage] = useState<string | undefined>(
    item?.image
  );

  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    const next: Errors = {};

    const cleanName = name.trim();
    const cleanDesc = desc.trim();
    const cleanPrice = price.trim();

    if (!cleanName || cleanName.length > 150) {
      next.name =
        "Name must contain 1–150 characters.";
    }

    if (cleanDesc.length > 2000) {
      next.desc =
        "Description must contain up to 2,000 characters.";
    }

    const numericPrice = Number(cleanPrice);

    if (
      !PRICE_RE.test(cleanPrice) ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0.01 ||
      numericPrice > 99999999.99
    ) {
      next.price =
        "Price must be between ₱0.01 and ₱99,999,999.99 with up to 2 decimals.";
    }

    setErrors(next);

    if (Object.keys(next).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSaving(true);

    try {
      await onSave({
        id: item?.id,
        canteenId,
        name: cleanName,
        desc: cleanDesc,
        price: numericPrice,
        available,
        image,
      });
    } catch {
      // The parent handles API error notifications.
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={submit} className="space-y-4">

          <h3 className="t-section text-xl">
            {item ? "Edit menu item" : "Add menu item"}
          </h3>

          {/* ITEM NAME */}

          <div className="space-y-2">
            <Label htmlFor="item-name">
              Food name
            </Label>

            <Input
              id="item-name"
              value={name}
              maxLength={150}
              disabled={saving}
              placeholder="e.g. Chicken Adobo"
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
            <Label htmlFor="item-desc">
              Description
            </Label>

            <Input
              id="item-desc"
              value={desc}
              maxLength={2000}
              disabled={saving}
              placeholder="Describe your food item"
              onChange={(e) => setDesc(e.target.value)}
            />

            {errors.desc && (
              <p className="text-sm text-destructive">
                {errors.desc}
              </p>
            )}
          </div>

          {/* PRICE */}

          <div className="space-y-2">
            <Label htmlFor="item-price">
              Price (₱)
            </Label>

            <Input
              id="item-price"
              inputMode="decimal"
              value={price}
              maxLength={11}
              disabled={saving}
              placeholder="e.g. 85.00"
              onChange={(e) => setPrice(e.target.value)}
            />

            {errors.price && (
              <p className="text-sm text-destructive">
                {errors.price}
              </p>
            )}
          </div>

          {/* IMAGE */}

          <div className={saving ? "pointer-events-none opacity-60" : ""}>
            <ImageUpload
              label="Food photo"
              value={image}
              onChange={setImage}
            />
          </div>

          {/* AVAILABILITY */}

          <label className="t-nav flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={available}
              disabled={saving}
              onChange={(e) =>
                setAvailable(e.target.checked)
              }
              className="h-4 w-4 accent-primary"
            />

            Available for ordering
          </label>

          {/* ACTIONS */}

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button
              type="submit"
              variant="secondary"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : item
                  ? "Save changes"
                  : "Add item"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              disabled={saving}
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
