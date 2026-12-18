
"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MenuItemForm } from "@/components/menu-item-form";
import { useMenu } from "@/components/menu-provider";
import { MenuItem } from "@/lib/menu-data";

export function VendorMenu({
  canteenId,
}: {
  canteenId: number;
}) {
  const {
    items,
    loading,
    saveItem,
    deleteItem,
    toggleAvailable,
  } = useMenu();

  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const mine = items.filter(
    (item) => item.canteenId === canteenId
  );

  async function handleSave(
    value: Parameters<typeof saveItem>[0]
  ) {
    if (saving) return;

    setSaving(true);

    try {
      if (await saveItem(value)) setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: MenuItem) {
    if (processingId !== null) return;

    setProcessingId(item.id);

    try {
      await toggleAvailable(item.id);
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDelete(item: MenuItem) {
    if (processingId !== null) return;

    if (!window.confirm(`Deactivate ${item.name}?`)) return;

    setProcessingId(item.id);

    try {
      await deleteItem(item.id);
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <section className="space-y-5">

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="t-section text-2xl">
            My menu
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Manage your food items, prices and availability.
          </p>
        </div>

        {!editing && (
          <Button
            type="button"
            variant="secondary"
            disabled={loading || processingId !== null}
            onClick={() => setEditing("new")}
          >
            Add menu item
          </Button>
        )}
      </div>

      {/* ADD / EDIT FORM */}

      {editing && (
        <MenuItemForm
          key={editing === "new" ? "new" : editing.id}
          canteenId={canteenId}
          item={editing === "new" ? undefined : editing}
          onSave={handleSave}
          onCancel={() => {
            if (!saving) setEditing(null);
          }}
        />
      )}

      {/* LOADING */}

      {loading && mine.length === 0 && (
        <div className="rounded-xl border border-border p-8 text-center">
          <p className="t-desc text-sm text-muted-foreground">
            Loading menu items...
          </p>
        </div>
      )}

      {/* EMPTY STATE */}

      {!loading && mine.length === 0 && !editing && (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <h3 className="t-section text-lg">
            No menu items yet
          </h3>

          <p className="t-desc mt-2 text-sm text-muted-foreground">
            Add your first food item to start building your menu.
          </p>

          <Button
            type="button"
            variant="secondary"
            className="mt-5"
            onClick={() => setEditing("new")}
          >
            Add your first item
          </Button>
        </div>
      )}

      {/* MENU ITEMS */}

      {mine.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mine.map((item) => {
            const processing = processingId === item.id;

            return (
              <Card key={item.id}>
                <CardContent className="space-y-3 pt-6">

                  {/* IMAGE */}

                  <div className="grid h-36 place-items-center overflow-hidden rounded-lg bg-muted text-sm text-muted-foreground">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      "No photo"
                    )}
                  </div>

                  {/* DETAILS */}

                  <div>
                    <p className="t-food text-lg">
                      {item.name}
                    </p>

                    <p className="t-desc mt-1 text-sm text-muted-foreground">
                      {item.desc || "No description"}
                    </p>

                    <p className="t-price mt-2 text-xl text-primary">
                      ₱{item.price.toFixed(2)}
                    </p>
                  </div>

                  {/* AVAILABILITY */}

                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs ${
                      item.available
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.available ? "Available" : "Sold out"}
                  </span>

                  {/* ACTIONS */}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={processing || saving}
                      onClick={() => void handleToggle(item)}
                    >
                      {processing
                        ? "Updating..."
                        : item.available
                          ? "Mark sold out"
                          : "Mark available"}
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={processing || saving}
                      onClick={() => setEditing(item)}
                    >
                      Edit
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={processing || saving}
                      onClick={() => void handleDelete(item)}
                    >
                      {processing ? "Deactivating..." : "Deactivate"}
                    </Button>

                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
