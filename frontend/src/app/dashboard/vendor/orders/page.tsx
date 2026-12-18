"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { OrderCard } from "@/components/order-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useOrders } from "@/components/orders-provider";
import {
  ORDER_STATUSES,
  type OrderStatus,
} from "@/lib/orders-data";

const FILTERS = [
  "All orders",
  ...ORDER_STATUSES,
] as const;

type Filter = (typeof FILTERS)[number];

function VendorOrdersContent() {
  const {
    orders,
    loading,
    error,
    busy,
    refreshOrders,
    updateOrderStatus,
  } = useOrders();

  const [filter, setFilter] =
    useState<Filter>("All orders");

  const [rejectingId, setRejectingId] =
    useState<string | null>(null);

  const [reason, setReason] = useState("");

  const [reasonError, setReasonError] =
    useState("");

  // Laravel already filters orders belonging
  // to the authenticated vendor.
  const myOrders = orders;

  const filteredOrders = myOrders.filter(
    (order) =>
      filter === "All orders" ||
      order.status === filter
  );

  function countStatus(status: OrderStatus) {
    return myOrders.filter(
      (order) => order.status === status
    ).length;
  }

  function openReject(id: string) {
    setRejectingId(id);
    setReason("");
    setReasonError("");
  }

  function closeReject() {
    setRejectingId(null);
    setReason("");
    setReasonError("");
  }

  async function confirmReject(id: string) {
    if (!reason.trim()) {
      setReasonError(
        "Please provide a reason for rejecting this order."
      );
      return;
    }

    const success = await updateOrderStatus(
      id,
      "Rejected",
      reason.trim()
    );

    if (success) {
      closeReject();
    }
  }

  const stats = [
    {
      label: "New orders",
      value:
        countStatus("Pending") +
        countStatus("Paid"),
      description: "Awaiting acceptance",
      color: "#F9A825",
    },
    {
      label: "Preparing",
      value:
        countStatus("Accepted") +
        countStatus("Preparing"),
      description: "Accepted and in preparation",
      color: "#3B82F6",
    },
    {
      label: "Ready for pickup",
      value: countStatus("Ready for Pickup"),
      description: "Waiting for a runner",
      color: "#8B5CF6",
    },
    {
      label: "Delivered",
      value: countStatus("Delivered"),
      description: "Completed orders",
      color: "#22C55E",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">

      {/* ORDER STATISTICS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">

        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="gap-0 rounded-xl bg-white py-0 shadow-sm"
          >
            <CardContent className="p-5 sm:p-6">

              <div className="flex items-center gap-2">

                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: stat.color,
                  }}
                />

                <p className="t-nav text-xs text-muted-foreground sm:text-sm">
                  {stat.label}
                </p>

              </div>

              <p className="t-price mt-3 text-3xl text-primary sm:text-4xl">
                {loading && orders.length === 0
                  ? "—"
                  : stat.value}
              </p>

              <p className="t-desc mt-2 text-xs text-muted-foreground">
                {stat.description}
              </p>

            </CardContent>
          </Card>
        ))}

      </section>

      {/* ORDER MANAGEMENT */}

      <section className="min-w-0 space-y-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="t-section text-2xl text-primary">
              Manage orders
            </h2>

            <p className="t-desc mt-1 text-sm text-muted-foreground">
              View and manage orders from your canteen.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={loading || busy}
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
              className={`h-4 w-4 ${
                loading ? "animate-spin" : ""
              }`}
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
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
          >
            <div>
              <p className="t-nav text-sm text-red-800">
                Unable to load orders
              </p>

              <p className="t-desc mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>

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

        {/* HORIZONTAL ORDER FILTERS */}

        <div className="w-full min-w-0 overflow-hidden rounded-xl border border-border bg-white p-3 shadow-sm">

          <div
            role="group"
            aria-label="Filter orders by status"
            className="flex w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >

            {FILTERS.map((item) => {
              const total =
                item === "All orders"
                  ? myOrders.length
                  : countStatus(item);

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setFilter(item);
                    closeReject();
                  }}
                  disabled={busy}
                  aria-pressed={filter === item}
                  className={`t-nav flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition disabled:opacity-60 ${
                    filter === item
                      ? "bg-primary text-white"
                      : "bg-background text-foreground hover:bg-muted"
                  }`}
                >

                  {item}

                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                      filter === item
                        ? "bg-white/20 text-white"
                        : "bg-muted text-primary"
                    }`}
                  >
                    {total}
                  </span>

                </button>
              );
            })}

          </div>

        </div>

        {/* ORDER RESULTS */}

        <div className="flex items-center justify-between">

          <p className="t-desc text-sm text-muted-foreground">
            {loading
              ? "Loading orders..."
              : `Showing ${filteredOrders.length} of ${myOrders.length} orders`}
          </p>

        </div>

        {/* LOADING STATE */}

        {loading && orders.length === 0 ? (

          <Card className="rounded-xl bg-white">

            <CardContent className="flex flex-col items-center py-16 text-center">

              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

              <p className="t-desc mt-4 text-sm text-muted-foreground">
                Retrieving your orders...
              </p>

            </CardContent>

          </Card>

        ) : filteredOrders.length === 0 ? (

          !error && (
            <Card className="rounded-xl bg-white">

              <CardContent className="py-16 text-center">

                <h3 className="t-section text-lg text-primary">
                  No orders found
                </h3>

                <p className="t-desc mt-2 text-sm text-muted-foreground">
                  {filter === "All orders"
                    ? "New customer orders will appear here."
                    : "There are no orders under this category."}
                </p>

                {filter !== "All orders" && (
                  <Button
                    variant="outline"
                    className="mt-5"
                    onClick={() =>
                      setFilter("All orders")
                    }
                  >
                    View all orders
                  </Button>
                )}

              </CardContent>

            </Card>
          )

        ) : (

          <div className="grid items-start gap-5 md:grid-cols-2">

            {filteredOrders.map((order) => (

              <div
                key={order.id}
                className="min-w-0 space-y-3"
              >

                <OrderCard
                  order={order}
                  showCustomer
                >

                  {/* ACCEPT OR REJECT ORDER */}

                  {(order.status === "Pending" ||
                    order.status === "Paid") && (
                    <>

                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy || loading}
                        onClick={() =>
                          void updateOrderStatus(
                            order.id,
                            "Accepted"
                          )
                        }
                      >
                        Accept order
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy || loading}
                        className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                        onClick={() =>
                          openReject(order.id)
                        }
                      >
                        Reject
                      </Button>

                    </>
                  )}

                  {/* START PREPARATION */}

                  {order.status === "Accepted" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy || loading}
                      onClick={() =>
                        void updateOrderStatus(
                          order.id,
                          "Preparing"
                        )
                      }
                    >
                      Start preparing
                    </Button>
                  )}

                  {/* READY FOR PICKUP */}

                  {order.status === "Preparing" && (
                    <Button
                      size="sm"
                      disabled={busy || loading}
                      onClick={() =>
                        void updateOrderStatus(
                          order.id,
                          "Ready for Pickup"
                        )
                      }
                    >
                      Mark ready for pickup
                    </Button>
                  )}

                  {/* WAITING FOR RUNNER */}

                  {order.status === "Ready for Pickup" && (
                    <span className="t-desc text-xs text-purple-700">
                      Waiting for runner
                    </span>
                  )}

                  {/* DELIVERY IN PROGRESS */}

                  {order.status === "Out for Delivery" && (
                    <span className="t-desc text-xs text-orange-700">
                      Delivery in progress
                    </span>
                  )}

                  {/* COMPLETED */}

                  {order.status === "Delivered" && (
                    <span className="t-desc text-xs text-green-700">
                      Order completed
                    </span>
                  )}

                  {/* CANCELLED */}

                  {order.status === "Cancelled" && (
                    <span className="t-desc text-xs text-muted-foreground">
                      Order cancelled
                    </span>
                  )}

                  {/* REJECTED */}

                  {order.status === "Rejected" && (
                    <span className="t-desc text-xs text-red-700">
                      Order rejected
                    </span>
                  )}

                </OrderCard>

                {/* REJECTION CONFIRMATION */}

                {rejectingId === order.id &&
                  (order.status === "Pending" ||
                    order.status === "Paid") && (

                    <div className="space-y-4 rounded-xl border border-red-200 bg-white p-5 shadow-sm">

                      <div>
                        <h3 className="t-section text-base text-primary">
                          Reject order
                        </h3>

                        <p className="t-desc mt-1 text-sm text-muted-foreground">
                          Provide a reason for rejecting{" "}
                          {order.id}.
                        </p>
                      </div>

                      <div className="space-y-2">

                        <label
                          htmlFor={`reason-${order.id}`}
                          className="t-nav text-sm"
                        >
                          Rejection reason
                        </label>

                        <textarea
                          id={`reason-${order.id}`}
                          value={reason}
                          disabled={busy}
                          maxLength={255}
                          rows={3}
                          placeholder="Enter the reason..."
                          aria-invalid={!!reasonError}
                          onChange={(e) => {
                            setReason(e.target.value);
                            setReasonError("");
                          }}
                          className="t-desc w-full resize-y rounded-lg border border-border bg-background p-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />

                        {reasonError && (
                          <p className="text-xs text-destructive">
                            {reasonError}
                          </p>
                        )}

                        <p className="text-right text-xs text-muted-foreground">
                          {reason.length}/255
                        </p>

                      </div>

                      <div className="flex flex-wrap gap-2">

                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busy || loading}
                          onClick={() =>
                            void confirmReject(order.id)
                          }
                        >
                          {busy
                            ? "Processing..."
                            : "Confirm rejection"}
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={closeReject}
                        >
                          Cancel
                        </Button>

                      </div>

                    </div>

                  )}

              </div>

            ))}

          </div>

        )}

      </section>

    </div>
  );
}

export default function VendorOrdersPage() {
  return (
    <DashboardShell
      role="vendor"
      title="Orders"
      subtitle="Manage incoming orders and food preparation"
    >
      <VendorOrdersContent />
    </DashboardShell>
  );
}