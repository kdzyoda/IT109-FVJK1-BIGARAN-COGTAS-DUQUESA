"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { VendorMenu } from "@/components/vendor-menu";
import { useAuth } from "@/components/auth-provider";
import { useMenu } from "@/components/menu-provider";
import { Card, CardContent } from "@/components/ui/card";

function VendorMenuContent() {
  const { user } = useAuth();
  const { items, canteens } = useMenu();

  // TEMPORARY FALLBACK FOR FRONTEND DEVELOPMENT
  const canteenId = user?.canteenId ?? 1;

  const canteen = canteens.find(
    (c) => c.id === canteenId
  );

  const myItems = items.filter(
    (item) => item.canteenId === canteenId
  );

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
    <div className="space-y-6">

      {/* CANTEEN INFORMATION */}

      <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">

        <CardContent className="p-5 sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="t-nav text-xs uppercase tracking-wider text-muted-foreground">
                Your canteen
              </p>

              <h2 className="t-section mt-2 text-2xl text-primary">
                {canteen?.name ?? "Your canteen"}
              </h2>

              <p className="t-desc mt-2 text-sm text-muted-foreground">
                Add food items, update prices, edit food
                information and manage availability.
              </p>

            </div>

            {canteen && (
              <span
                className={`t-nav rounded-full px-4 py-1.5 text-xs ${
                  canteen.active
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {canteen.active ? "Active" : "Inactive"}
              </span>
            )}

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

      {/* MENU MANAGEMENT COMPONENT */}

      <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">

        <VendorMenu canteenId={canteenId} />

      </section>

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