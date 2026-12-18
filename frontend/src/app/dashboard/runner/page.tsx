
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/api";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

type RunnerPayout = {
  id: number;
  payout_type: string;
  amount: string | number;
  status: string;
  reference_number?: string | null;
  remarks?: string | null;
  paid_at?: string | null;
};

function RunnerContent() {
  const { user, token } = useAuth();
  const [payouts, setPayouts] = useState<RunnerPayout[]>([]);

  useEffect(() => {
    if (!token) return;
    apiRequest<{ data: { data: RunnerPayout[] } }>("/api/runner/payouts?page=1", { token })
      .then((res) => setPayouts(res.data?.data ?? []))
      .catch(() => setPayouts([]));
  }, [token]);

  const {
    availableJobs,
    myJobs,
    claimJob,
    pickupJob,
    deliverJob,
    loading,
    error,
    busy,
    refreshOrders,
  } = useOrders();

  const { canteens } = useMenu();

  const [processingId, setProcessingId] = useState<number | null>(null);

  const name = user?.name ?? "";

  const active = myJobs.filter(
    (job) =>
      job.deliveryJobStatus === "claimed" ||
      job.deliveryJobStatus === "picked_up"
  );

  const completed = myJobs.filter(
    (job) => job.deliveryJobStatus === "delivered"
  );

  const deliveryFees = completed.reduce(
    (total, job) => total + job.runnerFee,
    0
  );

  const paidPayroll = payouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  const earnings = deliveryFees + paidPayroll;

  function getCanteenName(order: (typeof myJobs)[number]) {
    return (
      order.canteenName ??
      canteens.find((canteen) => canteen.id === order.canteenId)?.name ??
      "Campus canteen"
    );
  }

  function money(value: number) {
    return `₱${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  async function handleAction(
    jobId: number,
    action: () => Promise<unknown>
  ) {
    if (busy || processingId !== null) return;

    setProcessingId(jobId);

    try {
      await action();
    } finally {
      setProcessingId(null);
    }
  }

  const stats = [
    {
      label: "Available pickups",
      value: availableJobs.length,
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
      description:
        paidPayroll > 0
          ? `Fees ${money(deliveryFees)} + Payroll ${money(paidPayroll)}`
          : "Delivery fees + Admin payroll payouts",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* WELCOME BANNER */}

      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#601010] via-[#7A1414] to-[#A64C19] px-6 py-9 sm:px-10 sm:py-12">
        <p className="t-nav mb-3 text-xs tracking-wider text-secondary sm:text-sm">
          RUNNER DASHBOARD
        </p>

        <h1 className="t-hero text-2xl leading-tight text-white sm:text-4xl">
          Welcome back, {name || "Runner"}!
        </h1>

        <p className="t-desc mt-3 max-w-2xl text-sm text-white/85 sm:text-base">
          Manage your pickups and deliver orders across the campus.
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

            <p className="t-desc mt-2 text-xs text-muted-foreground sm:text-sm">
              {stat.description}
            </p>
          </div>
        ))}
      </section>

      {/* REFRESH */}

      <div className="flex justify-end">
        <Button
          variant="outline"
          disabled={loading || busy || processingId !== null}
          onClick={() => void refreshOrders()}
        >
          {loading ? "Refreshing..." : "Refresh deliveries"}
        </Button>
      </div>

      {/* API ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="t-desc text-sm text-red-700">
            {error}
          </p>

          <Button
            variant="outline"
            size="sm"
            disabled={loading || busy}
            onClick={() => void refreshOrders()}
          >
            Try again
          </Button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border bg-white p-12 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <p className="t-desc mt-4 text-muted-foreground">
            Loading your deliveries...
          </p>
        </div>
      ) : (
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

            {availableJobs.length === 0 ? (
              <div className="rounded-xl bg-[#fff8ef] px-5 py-12 text-center">
                <h3 className="t-section text-base text-primary">
                  No available pickups
                </h3>

                <p className="t-desc mt-2 text-sm text-muted-foreground">
                  Orders will appear here when vendors finish preparing them.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {availableJobs.slice(0, 3).map((order) => (
                  <div
                    key={order.deliveryJobId}
                    className="rounded-xl border border-border/70 bg-[#fffaf5] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="t-nav rounded-lg bg-[#F6E3CC] px-3 py-1.5 text-xs text-primary">
                        {order.id}
                      </span>

                      <StatusBadge status={order.status} />
                    </div>

                    <div className="mt-4 space-y-2">
                      <p className="t-desc text-xs text-muted-foreground">
                        Pickup location
                      </p>

                      <h3 className="t-food text-base">
                        {getCanteenName(order)}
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
                        disabled={
                          busy ||
                          processingId !== null ||
                          !name
                        }
                        onClick={() =>
                          void handleAction(
                            order.deliveryJobId,
                            () => claimJob(order.deliveryJobId)
                          )
                        }
                      >
                        {processingId === order.deliveryJobId
                          ? "Claiming..."
                          : "Claim order"}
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
                  Claim an available order to start your delivery.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {active.slice(0, 3).map((order) => (
                  <div
                    key={order.deliveryJobId}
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
                          {getCanteenName(order)}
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

                      {order.deliveryJobStatus === "claimed" ? (
                        <Button
                          disabled={busy || processingId !== null}
                          onClick={() =>
                            void handleAction(
                              order.deliveryJobId,
                              () => pickupJob(order.deliveryJobId)
                            )
                          }
                        >
                          {processingId === order.deliveryJobId
                            ? "Confirming..."
                            : "Confirm pickup"}
                        </Button>
                      ) : (
                        <Button
                          disabled={busy || processingId !== null}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Confirm that order ${order.id} has been delivered?`
                              )
                            ) {
                              void handleAction(
                                order.deliveryJobId,
                                () => deliverJob(order.deliveryJobId)
                              );
                            }
                          }}
                        >
                          {processingId === order.deliveryJobId
                            ? "Completing..."
                            : "Mark delivered"}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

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
