
"use client";

import { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import {
  useOrders,
  type DeliveryOrder,
} from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

const FILTERS = [
  "All deliveries",
  "Awaiting pickup",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
] as const;

type Filter = (typeof FILTERS)[number];

function DeliveriesContent() {
  const {
    myJobs,
    loading,
    error,
    busy,
    refreshOrders,
    pickupJob,
    deliverJob,
  } = useOrders();

  const { canteens } = useMenu();

  const [filter, setFilter] = useState<Filter>("All deliveries");

  const [processingId, setProcessingId] = useState<number | null>(null);

  const [confirmation, setConfirmation] = useState<{
    order: DeliveryOrder;
    action: "pickup" | "deliver";
  } | null>(null);

  const awaitingPickup = myJobs.filter(
    (order) => order.deliveryJobStatus === "claimed"
  );

  const activeDeliveries = myJobs.filter(
    (order) => order.deliveryJobStatus === "picked_up"
  );

  const completedDeliveries = myJobs.filter(
    (order) => order.deliveryJobStatus === "delivered"
  );

  const cancelledDeliveries = myJobs.filter(
    (order) => order.deliveryJobStatus === "cancelled"
  );

  const completedFees = completedDeliveries.reduce(
    (total, order) => total + order.runnerFee,
    0
  );

  function money(value: number) {
    return `₱${value.toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function getCanteenName(order: DeliveryOrder) {
    return (
      order.canteenName ??
      canteens.find(
        (canteen) => canteen.id === order.canteenId
      )?.name ??
      "Campus canteen"
    );
  }

  function getFilteredOrders(value: Filter) {
    switch (value) {
      case "Awaiting pickup":
        return awaitingPickup;
      case "Out for Delivery":
        return activeDeliveries;
      case "Delivered":
        return completedDeliveries;
      case "Cancelled":
        return cancelledDeliveries;
      default:
        return myJobs;
    }
  }

  const filteredOrders = getFilteredOrders(filter);

  async function confirmAction() {
    if (!confirmation || busy || processingId !== null) return;

    const { order, action } = confirmation;

    setProcessingId(order.deliveryJobId);

    try {
      const success =
        action === "pickup"
          ? await pickupJob(order.deliveryJobId)
          : await deliverJob(order.deliveryJobId);

      if (success) {
        setConfirmation(null);
      }
    } finally {
      setProcessingId(null);
    }
  }

  const stats = [
    {
      label: "Awaiting pickup",
      value: awaitingPickup.length,
      description: "Claimed orders",
    },
    {
      label: "Active deliveries",
      value: activeDeliveries.length,
      description: "Currently out for delivery",
    },
    {
      label: "Completed deliveries",
      value: completedDeliveries.length,
      description: "Successfully delivered",
    },
    {
      label: "Completed delivery fees",
      value: money(completedFees),
      description: "Fees from delivered orders",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* DELIVERY STATISTICS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6"
          >
            <p className="t-nav text-xs text-muted-foreground sm:text-sm">
              {stat.label}
            </p>

            <p className="t-price mt-3 break-words text-2xl text-primary sm:text-4xl">
              {loading && myJobs.length === 0 ? "—" : stat.value}
            </p>

            <p className="t-desc mt-2 text-xs leading-relaxed text-muted-foreground">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      {/* SECTION HEADING */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="t-section text-2xl text-primary">
            My deliveries
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Manage your assigned pickups and deliveries.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={loading || busy || processingId !== null}
          onClick={() => void refreshOrders()}
          className="gap-2"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          >
            <path d="M20 11a8 8 0 1 0-2.3 5.7" />
            <path d="M20 4v7h-7" />
          </svg>

          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {/* API ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <div>
            <h3 className="t-nav text-sm text-red-800">
              Unable to load deliveries
            </h3>

            <p className="t-desc mt-1 text-sm text-red-700">
              {error}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || busy}
            onClick={() => void refreshOrders()}
          >
            Try again
          </Button>
        </div>
      )}

      {/* DELIVERY FILTERS */}

      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-white p-3 shadow-sm">
        <div
          role="group"
          aria-label="Filter deliveries"
          className="flex flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              disabled={busy || processingId !== null}
              aria-pressed={filter === item}
              onClick={() => {
                setFilter(item);
                setConfirmation(null);
              }}
              className={`t-nav flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition disabled:opacity-60 ${
                filter === item
                  ? "bg-primary text-white"
                  : "bg-background text-foreground hover:bg-muted"
              }`}
            >
              {item}

              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  filter === item
                    ? "bg-white/20 text-white"
                    : "bg-muted text-primary"
                }`}
              >
                {getFilteredOrders(item).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* RESULTS COUNT */}

      <p className="t-desc text-sm text-muted-foreground">
        {loading
          ? "Loading deliveries..."
          : `Showing ${filteredOrders.length} of ${myJobs.length} deliveries`}
      </p>

      {/* LOADING STATE */}

      {loading && myJobs.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

          <p className="t-desc mt-4 text-sm text-muted-foreground">
            Retrieving your deliveries...
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        !error && (
          <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">
            <h3 className="t-section text-xl text-primary">
              No deliveries found
            </h3>

            <p className="t-desc mt-2 text-sm text-muted-foreground">
              {filter === "All deliveries"
                ? "Claim an available pickup to start delivering orders."
                : "There are no deliveries under this category."}
            </p>

            {filter === "All deliveries" ? (
              <Link
                href="/dashboard/runner/pickups"
                className="t-nav mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-secondary px-5 text-sm text-secondary-foreground transition hover:opacity-90"
              >
                View available pickups
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="mt-5"
                onClick={() => setFilter("All deliveries")}
              >
                View all deliveries
              </Button>
            )}
          </div>
        )
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredOrders.map((order) => {
            const isClaimed = order.deliveryJobStatus === "claimed";
            const isPickedUp = order.deliveryJobStatus === "picked_up";
            const isDelivered = order.deliveryJobStatus === "delivered";
            const isCancelled = order.deliveryJobStatus === "cancelled";

            const isConfirming =
              confirmation?.order.deliveryJobId === order.deliveryJobId;

            const isProcessing =
              processingId === order.deliveryJobId;

            return (
              <article
                key={order.deliveryJobId}
                className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
              >

                {/* ORDER HEADER */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#fff8ef] px-5 py-4">
                  <h3 className="t-section break-all text-lg text-primary">
                    {order.id}
                  </h3>

                  {isClaimed ? (
                    <span className="t-nav rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-800">
                      Awaiting pickup
                    </span>
                  ) : isCancelled ? (
                    <span className="t-nav rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
                      Cancelled
                    </span>
                  ) : (
                    <StatusBadge status={order.status} />
                  )}
                </div>

                {/* DELIVERY PROGRESS */}

                {!isCancelled && (
                  <div className="border-b border-border px-5 py-4">
                    <div className="flex items-center">
                      {[
                        {
                          label: "Claimed",
                          complete: true,
                        },
                        {
                          label: "Picked up",
                          complete: isPickedUp || isDelivered,
                        },
                        {
                          label: "Delivered",
                          complete: isDelivered,
                        },
                      ].map((step, index) => (
                        <div
                          key={step.label}
                          className="flex flex-1 items-center last:flex-none"
                        >
                          <div className="flex flex-col items-center gap-1.5">
                            <div
                              className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${
                                step.complete
                                  ? "bg-primary text-white"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {step.complete ? (
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                >
                                  <path d="m5 12 4 4L19 6" />
                                </svg>
                              ) : (
                                index + 1
                              )}
                            </div>

                            <span className="t-nav whitespace-nowrap text-[10px] text-muted-foreground">
                              {step.label}
                            </span>
                          </div>

                          {index < 2 && (
                            <div
                              className={`mx-2 mb-5 h-0.5 flex-1 ${
                                index === 0
                                  ? isPickedUp || isDelivered
                                    ? "bg-primary"
                                    : "bg-border"
                                  : isDelivered
                                    ? "bg-primary"
                                    : "bg-border"
                              }`}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* DELIVERY DETAILS */}

                <div className="flex-1 space-y-5 p-5">
                  <div>
                    <p className="t-desc text-xs text-muted-foreground">
                      Pickup location
                    </p>

                    <p className="t-food mt-1 text-lg">
                      {getCanteenName(order)}
                    </p>
                    <p className="text-sm">{order.pickupAddress}</p>
                  </div>

                  <div className="border-l-2 border-secondary pl-4">
                    <p className="t-desc text-xs text-muted-foreground">
                      Drop-off location
                    </p>

                    <p className="t-nav mt-1 break-words text-sm">
                      {order.dropOff}
                    </p>
                  </div>

                  <div>
                    <p className="t-desc text-xs text-muted-foreground">
                      Customer
                    </p>

                    <p className="t-nav mt-1 text-sm">
                      {order.customer}
                    </p>
                    {!isDelivered && <>
                      <p className="text-sm">{order.contact}</p>
                      <p className="text-sm break-words">{order.instructions}</p>
                    </>}
                  </div>

                  <div>
                    <p className="t-desc text-xs text-muted-foreground">
                      Order items
                    </p>

                    <p className="t-desc mt-1 break-words text-sm">
                      {order.items}
                    </p>
                  </div>
                </div>

                {/* DELIVERY FEE AND ACTIONS */}

                <div className="space-y-4 border-t border-border p-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="t-desc text-sm text-muted-foreground">
                      Delivery fee
                    </p>

                    <p className="t-price text-2xl text-primary">
                      {money(order.runnerFee)}
                    </p>
                  </div>

                  {isClaimed && !isConfirming && (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={busy || loading || processingId !== null}
                      className="h-11 w-full rounded-xl"
                      onClick={() =>
                        setConfirmation({
                          order,
                          action: "pickup",
                        })
                      }
                    >
                      Confirm pickup
                    </Button>
                  )}

                  {isPickedUp && !isConfirming && (
                    <Button
                      type="button"
                      disabled={busy || loading || processingId !== null}
                      className="h-11 w-full rounded-xl"
                      onClick={() =>
                        setConfirmation({
                          order,
                          action: "deliver",
                        })
                      }
                    >
                      Mark delivered
                    </Button>
                  )}

                  {/* ACTION CONFIRMATION */}

                  {isConfirming && (isClaimed || isPickedUp) && (
                    <div className="space-y-3 rounded-xl border border-border bg-[#fff8ef] p-4">
                      <h4 className="t-nav text-sm text-primary">
                        {confirmation.action === "pickup"
                          ? "Confirm order pickup?"
                          : "Confirm order delivery?"}
                      </h4>

                      <p className="t-desc text-xs leading-relaxed text-muted-foreground">
                        {confirmation.action === "pickup"
                          ? "Confirm that you have collected the order from the canteen."
                          : "Confirm that the customer has received their order."}
                      </p>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          disabled={busy || loading || processingId !== null}
                          className="flex-1"
                          onClick={() => void confirmAction()}
                        >
                          {isProcessing ? "Processing..." : "Confirm"}
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy || processingId !== null}
                          className="flex-1"
                          onClick={() => setConfirmation(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* COMPLETED DELIVERY */}

                  {isDelivered && (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-green-700">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8 12 3 3 5-6" />
                      </svg>

                      <span className="t-nav text-sm">
                        Delivery completed
                      </span>
                    </div>
                  )}

                  {/* CANCELLED DELIVERY */}

                  {isCancelled && (
                    <div className="rounded-xl bg-gray-100 px-4 py-3 text-center">
                      <span className="t-nav text-sm text-gray-600">
                        Delivery cancelled
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function RunnerDeliveriesPage() {
  return (
    <DashboardShell
      role="runner"
      title="My deliveries"
      subtitle="Manage your assigned orders and delivery progress"
    >
      <DeliveriesContent />
    </DashboardShell>
  );
}
