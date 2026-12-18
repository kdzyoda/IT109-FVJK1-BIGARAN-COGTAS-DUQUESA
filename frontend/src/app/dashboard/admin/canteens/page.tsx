"use client";
/* eslint-disable @next/next/no-img-element */

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/dashboard-shell";
import { CanteenForm } from "@/components/canteen-form";
import { Button } from "@/components/ui/button";
import { useMenu } from "@/components/menu-provider";
import type { Canteen } from "@/lib/menu-data";

function CanteensContent() {
  const params = useSearchParams();

  const {
    canteens,
    items,
    saveCanteen,
    setCanteenActive,
  } = useMenu();

  const [editing, setEditing] = useState<Canteen | "new" | null>(
    params.get("add") === "1" ? "new" : null
  );

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<
    "All" | "Active" | "Pending" | "Inactive"
  >("All");

  const active = canteens.filter((c) => c.active);
  const inactive = canteens.filter((c) => !c.active);

  const shown = canteens.filter((c) => {
    const matchesSearch = c.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesFilter =
      filter === "All" ||
      (filter === "Active" && c.active) ||
      filter.toLowerCase() === c.status;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-w-0 space-y-6">

      <section className="grid grid-cols-3 gap-3 sm:gap-5">
        {[
          { label: "Total canteens", value: canteens.length },
          { label: "Active", value: active.length },
          { label: "Inactive", value: inactive.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6"
          >
            <p className="t-desc text-xs text-muted-foreground sm:text-sm">
              {stat.label}
            </p>

            <p className="t-price mt-2 text-3xl text-primary">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="t-section text-2xl text-primary">
            Manage canteens
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Manage participating campus food establishments.
          </p>
        </div>

        <Button
          variant="secondary"
          className="rounded-xl"
          onClick={() => setEditing("new")}
        >
          + Onboard canteen
        </Button>
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Canteen form"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-6 py-5">
              <h2 className="t-section text-xl text-primary">
                {editing === "new"
                  ? "Onboard canteen"
                  : "Edit canteen"}
              </h2>

              <button
                type="button"
                aria-label="Close form"
                onClick={() => setEditing(null)}
                className="text-2xl text-muted-foreground"
              >
                ×
              </button>
            </div>

            <div className="p-5">
              <CanteenForm
                key={editing === "new" ? "new" : editing.id}
                canteen={editing === "new" ? undefined : editing}
                onSave={async (value) => {
                  if (await saveCanteen(value)) setEditing(null);
                }}
                onCancel={() => setEditing(null)}
              />
            </div>
          </div>
        </div>
      )}

      <section className="space-y-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search canteens..."
          aria-label="Search canteens"
          className="t-desc h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:ring-1 focus:ring-primary"
        />

        <div className="flex flex-nowrap gap-2 overflow-x-auto">
          {(["All", "Active", "Pending", "Inactive"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={`t-nav shrink-0 rounded-xl px-5 py-3 text-sm ${
                filter === item
                  ? "bg-primary text-white"
                  : "bg-background hover:bg-muted"
              }`}
            >
              {item === "All" ? "All canteens" : item}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {shown.map((canteen) => (
          <article
            key={canteen.id}
            className="rounded-2xl border border-border bg-white p-5 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background">
                {canteen.logo ? (
                  <img
                    src={canteen.logo}
                    alt={canteen.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="t-section text-2xl text-primary">
                    {canteen.name.charAt(0)}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="t-food text-lg">
                  {canteen.name}
                </h3>

                <p className="t-desc mt-1 text-sm text-muted-foreground">
                  {canteen.note}
                </p>

                <span
                  className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs ${
                    canteen.active
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {canteen.active ? "Active" : canteen.status === "pending" ? "Pending" : "Inactive"}
                </span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <p className="t-desc text-sm text-muted-foreground">
                {
                  items.filter(
                    (m) => m.canteenId === canteen.id
                  ).length
                } menu items
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(canteen)}
              >
                Edit canteen
              </Button>

              <Button
                variant={canteen.active ? "ghost" : "secondary"}
                size="sm"
                onClick={() => {
                  if (
                    window.confirm(
                      `${canteen.active ? "Deactivate" : canteen.status === "pending" ? "Approve" : "Reactivate"} ${canteen.name}?`
                    )
                  ) {
                    setCanteenActive(
                      canteen.id,
                      !canteen.active
                    );
                  }
                }}
              >
                {canteen.active ? "Deactivate" : canteen.status === "pending" ? "Approve" : "Reactivate"}
              </Button>
            </div>
          </article>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="rounded-2xl border border-border bg-white py-14 text-center">
          <h3 className="t-section text-lg text-primary">
            No canteens found
          </h3>

          <p className="t-desc mt-2 text-sm text-muted-foreground">
            Try another search or filter.
          </p>
        </div>
      )}
    </div>
  );
}

export default function AdminCanteensPage() {
  return (
    <DashboardShell
      role="admin"
      title="Canteen management"
      subtitle="Onboard and manage campus canteens"
    >
      <Suspense fallback={<p>Loading canteens...</p>}>
        <CanteensContent />
      </Suspense>
    </DashboardShell>
  );
}