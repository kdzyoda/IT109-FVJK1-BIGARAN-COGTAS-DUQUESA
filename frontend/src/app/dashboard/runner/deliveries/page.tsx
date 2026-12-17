"use client";

import { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

type Filter = "All" | "Active" | "Completed";

function DeliveriesContent() {
  const { user } = useAuth();
  const { orders, setStatus } = useOrders();
  const { canteens } = useMenu();

  const [filter, setFilter] = useState<Filter>("All");

  const myOrders = orders.filter(
    (order) =>
      !!user?.name &&
      order.runner === user.name &&
      (
        order.status === "Out for Delivery" ||
        order.status === "Delivered"
      )
  );

  const active = myOrders.filter(
    (order) => order.status === "Out for Delivery"
  );

  const completed = myOrders.filter(
    (order) => order.status === "Delivered"
  );

  const earnings = completed.reduce(
    (total, order) => total + order.runnerFee,
    0
  );

  const shown =
    filter === "Active"
      ? active
      : filter === "Completed"
        ? completed
        : myOrders;

  const filters: {
    label: Filter;
    count: number;
  }[] = [
    {
      label: "All",
      count: myOrders.length,
    },
    {
      label: "Active",
      count: active.length,
    },
    {
      label: "Completed",
      count: completed.length,
    },
  ];

  const stats = [
    {
      label: "Active deliveries",
      value: active.length,
      description: "Currently in progress",
    },
    {
      label: "Completed deliveries",
      value: completed.length,
      description: "Successfully delivered",
    },
    {
      label: "Total earnings",
      value: `₱${earnings.toFixed(2)}`,
      description: "From completed deliveries",
    },
  ];

  function getCanteenName(id: number) {
    return (
      canteens.find((canteen) => canteen.id === id)?.name ??
      "Campus canteen"
    );
  }

  return (
    <div className="min-w-0 space-y-6">

      {/* DELIVERY STATISTICS */}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">

        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6 ${
              index === 2 ? "col-span-2 sm:col-span-1" : ""
            }`}
          >

            <p className="t-nav text-sm text-foreground">
              {stat.label}
            </p>

            <p className="t-price mt-3 break-words text-3xl text-primary sm:text-4xl">
              {stat.value}
            </p>

            <p className="t-desc mt-2 text-xs text-muted-foreground sm:text-sm">
              {stat.description}
            </p>

          </div>
        ))}

      </section>

      {/* DELIVERY HEADING */}

      <div>
        <h2 className="t-section text-2xl text-primary">
          Delivery records
        </h2>

        <p className="t-desc mt-1 text-sm text-muted-foreground">
          Manage your active deliveries and view your
          completed orders.
        </p>
      </div>

      {/* HORIZONTAL FILTERS */}

      <section className="min-w-0 rounded-2xl border border-border bg-white p-3 shadow-sm">

        <div className="flex flex-nowrap gap-2 overflow-x-auto">

          {filters.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={filter === item.label}
              onClick={() => setFilter(item.label)}
              className={`t-nav flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm transition ${
                filter === item.label
                  ? "bg-primary text-white"
                  : "bg-background text-foreground hover:bg-muted"
              }`}
            >

              {item.label === "All"
                ? "All deliveries"
                : item.label}

              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  filter === item.label
                    ? "bg-white/20 text-white"
                    : "bg-[#F6E3CC] text-primary"
                }`}
              >
                {item.count}
              </span>

            </button>
          ))}

        </div>

      </section>

      <p className="t-desc text-sm text-muted-foreground">
        Showing {shown.length} of {myOrders.length} deliveries
      </p>

      {/* DELIVERY LIST */}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">

          <h3 className="t-section text-xl text-primary">
            {filter === "Active"
              ? "No active deliveries"
              : filter === "Completed"
                ? "No completed deliveries"
                : "No deliveries yet"}
          </h3>

          <p className="t-desc mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {filter === "Completed"
              ? "Your completed orders will appear here."
              : "Claim an available pickup to start a delivery."}
          </p>

          {filter !== "Completed" && (
            <Link
              href="/dashboard/runner/pickups"
              className="t-nav mt-5 inline-flex rounded-xl bg-secondary px-5 py-3 text-sm text-secondary-foreground transition hover:opacity-90"
            >
              View available pickups
            </Link>
          )}

        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">

          {shown.map((order) => (
            <article
              key={order.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
            >

              {/* ORDER HEADER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#fff8ef] px-5 py-4">

                <h3 className="t-section text-lg text-primary">
                  {order.id}
                </h3>

                <StatusBadge status={order.status} />

              </div>

              {/* ORDER INFORMATION */}

              <div className="flex-1 space-y-5 p-5">

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <p className="t-desc text-xs text-muted-foreground">
                      Pickup location
                    </p>

                    <p className="t-food mt-1 text-base">
                      {getCanteenName(order.canteenId)}
                    </p>
                  </div>

                  <div>
                    <p className="t-desc text-xs text-muted-foreground">
                      Drop-off location
                    </p>

                    <p className="t-nav mt-1 text-sm">
                      {order.dropOff}
                    </p>
                  </div>

                </div>

                <div className="border-t border-border/70 pt-4">

                  <p className="t-desc text-xs text-muted-foreground">
                    Customer
                  </p>

                  <p className="t-nav mt-1 text-sm">
                    {order.customer}
                  </p>

                </div>

                <div>
                  <p className="t-desc text-xs text-muted-foreground">
                    Order items
                  </p>

                  <p className="t-desc mt-1 text-sm">
                    {order.items}
                  </p>
                </div>

              </div>

              {/* DELIVERY FEE AND ACTION */}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border p-5">

                <div>
                  <p className="t-desc text-xs text-muted-foreground">
                    Delivery fee
                  </p>

                  <p className="t-price mt-1 text-2xl text-primary">
                    ₱{order.runnerFee.toFixed(2)}
                  </p>
                </div>

                {order.status === "Out for Delivery" ? (
                  <Button
                    className="rounded-xl px-5"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Confirm that order ${order.id} has been delivered?`
                        )
                      ) {
                        setStatus(
                          order.id,
                          "Delivered"
                        );
                      }
                    }}
                  >
                    Mark delivered
                  </Button>
                ) : (
                  <span className="t-nav text-sm text-green-700">
                    Delivery completed
                  </span>
                )}

              </div>

            </article>
          ))}

        </div>
      )}

    </div>
  );
}

export default function MyDeliveriesPage() {
  return (
    <DashboardShell
      role="runner"
      title="My deliveries"
      subtitle="Track your active and completed campus deliveries"
    >
      <DeliveriesContent />
    </DashboardShell>
  );
}