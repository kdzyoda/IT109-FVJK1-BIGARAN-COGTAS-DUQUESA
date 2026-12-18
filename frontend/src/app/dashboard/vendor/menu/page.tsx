
"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { VendorMenu } from "@/components/vendor-menu";
import { useMenu } from "@/components/menu-provider";
import { Card, CardContent } from "@/components/ui/card";

function VendorMenuContent() {
  const {
    items,
    canteens,
    loading,
    error,
    refreshMenu,
  } = useMenu();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const canteen = canteens.find((c) => c.id === selectedId) ?? canteens[0];
  const canteenId = canteen?.id;

  const myItems = canteenId
    ? items.filter((item) => item.canteenId === canteenId)
    : [];

  const totalItems = myItems.length;

  const availableItems = myItems.filter(
    (item) => item.available
  ).length;

  const soldOutItems = totalItems - availableItems;

  const stats = [
    {
      label: "Total menu items",
      value: totalItems,
      description: "All food items in your menu",
      color: "text-primary",
    },
    {
      label: "Available items",
      value: availableItems,
      description: "Currently available to customers",
      color: "text-green-700",
    },
    {
      label: "Sold-out items",
      value: soldOutItems,
      description: "Currently unavailable",
      color: "text-red-700",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      {canteens.length > 1 && (
        <label className="t-nav block">Manage canteen
          <select className="ml-3 rounded-lg border bg-white p-2" value={canteenId}
            onChange={(event) => setSelectedId(Number(event.target.value))}>
            {canteens.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}

      {/* LOADING STATE */}

      {loading && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="t-desc text-sm text-muted-foreground">
              Loading your canteen and menu...
            </p>
          </CardContent>
        </Card>
      )}

      {/* API ERROR */}

      {error && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="t-desc text-sm text-destructive">
              {error}
            </p>

            <button
              type="button"
              onClick={() => void refreshMenu()}
              disabled={loading}
              className="t-nav rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              Try again
            </button>
          </CardContent>
        </Card>
      )}

      {/* CANTEEN INFORMATION */}

      {!loading && !error && (
        <>
          {!canteen ? (
            <Card>
              <CardContent className="p-8 text-center">
                <h2 className="t-section text-xl text-primary">
                  No assigned canteen
                </h2>

                <p className="t-desc mt-2 text-sm text-muted-foreground">
                  Contact an administrator to assign a canteen to your account.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="t-nav text-xs uppercase tracking-wider text-muted-foreground">
                        Your canteen
                      </p>

                      <h2 className="t-section mt-2 text-2xl text-primary">
                        {canteen.name}
                      </h2>

                      <p className="t-desc mt-2 text-sm text-muted-foreground">
                        Add food items, update prices, edit food
                        information and manage availability.
                      </p>
                    </div>

                    <span
                      className={`t-nav rounded-full px-4 py-1.5 text-xs ${
                        canteen.active
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {canteen.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* MENU STATISTICS */}

              <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {stats.map((stat) => (
                  <Card
                    key={stat.label}
                    className="gap-0 rounded-xl bg-white py-0 shadow-sm"
                  >
                    <CardContent className="p-5 sm:p-6">
                      <p className="t-nav text-sm text-muted-foreground">
                        {stat.label}
                      </p>

                      <p className={`t-price mt-3 text-4xl ${stat.color}`}>
                        {stat.value}
                      </p>

                      <p className="t-desc mt-2 text-xs text-muted-foreground">
                        {stat.description}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </section>

              {/* MENU MANAGEMENT */}

              <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                <VendorMenu key={canteen.id} canteenId={canteen.id} />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function VendorMenuPage() {
  return (
    <DashboardShell
      role="vendor"
      title="Menu Management"
      subtitle="Manage your canteen's food items and availability"
    >
      <VendorMenuContent />
    </DashboardShell>
  );
}
