"use client";

import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

function RunnerContent() {
  const { user } = useAuth();
  const { orders, setStatus } = useOrders();
  const { canteens } = useMenu();

  const name = user?.name ?? "";

  const available = orders.filter(
    (o) => o.status === "Ready for Pickup" && !o.runner
  );

  const active = orders.filter(
    (o) =>
      o.runner === name &&
      o.status === "Out for Delivery"
  );

  const completed = orders.filter(
    (o) =>
      o.runner === name &&
      o.status === "Delivered"
  );

  const earnings = completed.reduce(
    (total, order) => total + order.runnerFee,
    0
  );

  function getCanteenName(id: number) {
    return (
      canteens.find((c) => c.id === id)?.name ??
      "Campus canteen"
    );
  }

  function money(value: number) {
    return `₱${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  const stats = [
    {
      label: "Available pickups",
      value: available.length,
      description: "Ready for collection",
    },
    {
      label: "Active deliveries",
      value: active.length,
      description: "Currently assigned to you",
    },
    {
      label: "Completed deliveries",
      value: completed.length,
      description: "Successfully delivered",
    },
    {
      label: "Total earnings",
      value: money(earnings),
      description: "From completed deliveries",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* WELCOME BANNER */}

      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#601010] via-[#7A1414] to-[#A64C19] px-6 py-9 sm:px-10 sm:py-12">

        <svg
          aria-hidden="true"
          viewBox="0 0 1200 250"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        >
          <path
            d="M0 250 Q250 240 500 150 T900 160 T1200 100 V250 Z"
            fill="white"
            opacity="0.045"
          />
        </svg>

        <p className="t-nav mb-3 text-xs tracking-wider text-secondary sm:text-sm">
          RUNNER DASHBOARD
        </p>

        <h1 className="t-hero text-2xl leading-tight text-white sm:text-4xl">
          Welcome back, {name || "Runner"}!
        </h1>

        <p className="t-desc mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
          Manage your pickups and deliver orders across
          the campus.
        </p>

      </section>

      {/* STATISTICS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">

        {stats.map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6"
          >

            <p className="t-nav text-xs text-foreground sm:text-sm">
              {stat.label}
            </p>

            <p className="t-price mt-3 break-words text-2xl text-primary sm:text-4xl">
              {stat.value}
            </p>

            <p className="t-desc mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {stat.description}
            </p>

          </div>
        ))}

      </section>

      {/* MAIN DASHBOARD CONTENT */}

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[1.2fr_1fr]">

        {/* AVAILABLE PICKUPS */}

        <section className="min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">

          <div className="mb-5 flex items-center justify-between gap-3">

            <h2 className="t-section text-lg text-primary sm:text-2xl">
              Available pickups
            </h2>

            <Link
              href="/dashboard/runner/pickups"
              className="t-nav shrink-0 text-sm text-primary hover:underline"
            >
              View all
            </Link>

          </div>

          {available.length === 0 ? (

            <div className="rounded-xl bg-[#fff8ef] px-5 py-12 text-center">

              <h3 className="t-section text-base text-primary">
                No available pickups
              </h3>

              <p className="t-desc mt-2 text-sm text-muted-foreground">
                Orders will appear here when vendors
                finish preparing them.
              </p>

            </div>

          ) : (

            <div className="space-y-3">

              {available.slice(0, 3).map((order) => (

                <div
                  key={order.id}
                  className="rounded-xl border border-border/70 bg-[#fffaf5] p-4"
                >

                  <div className="flex flex-wrap items-center justify-between gap-2">

                    <span className="t-nav rounded-lg bg-[#F6E3CC] px-3 py-1.5 text-xs text-primary">
                      {order.id}
                    </span>

                    <StatusBadge status={order.status} />

                  </div>

                  <div className="mt-4 space-y-1">

                    <p className="t-desc text-xs text-muted-foreground">
                      Pickup location
                    </p>

                    <h3 className="t-food text-base">
                      {getCanteenName(order.canteenId)}
                    </h3>

                    <p className="t-desc pt-2 text-xs text-muted-foreground">
                      Drop-off location
                    </p>

                    <p className="t-nav text-sm">
                      {order.dropOff}
                    </p>

                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">

                    <div>

                      <p className="t-desc text-xs text-muted-foreground">
                        Delivery fee
                      </p>

                      <p className="t-price mt-1 text-xl text-primary">
                        {money(order.runnerFee)}
                      </p>

                    </div>

                    <Button
                      variant="secondary"
                      className="rounded-lg px-5"
                      disabled={!name}
                      onClick={() =>
                        setStatus(
                          order.id,
                          "Out for Delivery",
                          name
                        )
                      }
                    >
                      Claim order
                    </Button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

        {/* ACTIVE DELIVERIES */}

        <section className="min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">

          <div className="mb-5 flex items-center justify-between gap-3">

            <h2 className="t-section text-lg text-primary sm:text-2xl">
              My active deliveries
            </h2>

            <Link
              href="/dashboard/runner/deliveries"
              className="t-nav shrink-0 text-sm text-primary hover:underline"
            >
              View all
            </Link>

          </div>

          {active.length === 0 ? (

            <div className="rounded-xl bg-[#fff8ef] px-5 py-12 text-center">

              <h3 className="t-section text-base text-primary">
                No active deliveries
              </h3>

              <p className="t-desc mt-2 text-sm text-muted-foreground">
                Claim an available order to start
                your delivery.
              </p>

            </div>

          ) : (

            <div className="space-y-4">

              {active.map((order) => (

                <div
                  key={order.id}
                  className="overflow-hidden rounded-xl border border-border/70 bg-[#fffaf5]"
                >

                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 p-4">

                    <span className="t-nav rounded-lg bg-[#F6E3CC] px-3 py-1.5 text-xs text-primary">
                      {order.id}
                    </span>

                    <StatusBadge status={order.status} />

                  </div>

                  <div className="grid gap-4 p-4 sm:grid-cols-2">

                    <div>

                      <p className="t-desc text-xs text-muted-foreground">
                        Pickup location
                      </p>

                      <p className="t-food mt-1 text-sm">
                        {getCanteenName(order.canteenId)}
                      </p>

                    </div>

                    <div>

                      <p className="t-desc text-xs text-muted-foreground">
                        Drop-off location
                      </p>

                      <p className="t-food mt-1 text-sm">
                        {order.dropOff}
                      </p>

                    </div>

                  </div>

                  <div className="space-y-2 border-t border-border/60 px-4 py-3">

                    <p className="t-desc text-xs text-muted-foreground">
                      Customer
                    </p>

                    <p className="t-nav text-sm">
                      {order.customer}
                    </p>

                    <p className="t-desc pt-1 text-xs text-muted-foreground">
                      Order items
                    </p>

                    <p className="t-desc text-sm">
                      {order.items}
                    </p>

                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 p-4">

                    <div>

                      <p className="t-desc text-xs text-muted-foreground">
                        Delivery fee
                      </p>

                      <p className="t-price mt-1 text-xl text-primary">
                        {money(order.runnerFee)}
                      </p>

                    </div>

                    <Button
                      className="rounded-lg px-5"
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

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

      </div>

    </div>
  );
}

export default function RunnerDashboard() {
  return (
    <DashboardShell
      role="runner"
      title="Runner dashboard"
      subtitle="Manage your pickups and deliveries"
    >
      <RunnerContent />
    </DashboardShell>
  );
}