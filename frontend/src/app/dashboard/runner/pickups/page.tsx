"use client";

import { useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

function PickupsContent() {
  const {
    availableJobs,
    loading,
    error,
    busy,
    refreshOrders,
    claimJob,
  } = useOrders();

  const { canteens } = useMenu();

  const [claimingId, setClaimingId] =
    useState<number | null>(null);

  const [claimedOrder, setClaimedOrder] =
    useState<string | null>(null);

  const available = availableJobs.filter(
    (order) =>
      order.deliveryJobStatus === "available"
  );

  function getCanteenName(id: number) {
    return (
      canteens.find(
        (canteen) => canteen.id === id
      )?.name ?? "Campus canteen"
    );
  }

  async function handleClaim(
    jobId: number,
    orderNumber: string
  ) {
    if (busy || claimingId !== null) return;

    setClaimingId(jobId);
    setClaimedOrder(null);

    try {
      const success = await claimJob(jobId);

      if (success) {
        setClaimedOrder(orderNumber);
      }
    } finally {
      setClaimingId(null);
    }
  }

  return (
    <div className="min-w-0 space-y-6">

      {/* SECTION HEADING */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>
          <h2 className="t-section text-2xl text-primary">
            Ready for collection
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Choose an available order to deliver.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <span className="t-nav rounded-full border border-border bg-white px-4 py-2 text-sm text-primary">
            {loading
              ? "Loading..."
              : `${available.length} available`}
          </span>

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

      </div>

      {/* CLAIM SUCCESS MESSAGE */}

      {claimedOrder && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-200 bg-green-50 p-5"
        >

          <div>
            <h3 className="t-nav text-sm text-green-800">
              Order successfully claimed
            </h3>

            <p className="t-desc mt-1 text-sm text-green-700">
              {claimedOrder} is now assigned to you.
              Go to My deliveries to confirm the pickup.
            </p>
          </div>

          <Link
            href="/dashboard/runner/deliveries"
            className="t-nav inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm text-white transition hover:opacity-90"
          >
            My deliveries
          </Link>

        </div>
      )}

      {/* API ERROR */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-5"
        >

          <div>
            <h3 className="t-nav text-sm text-red-800">
              Unable to load pickups
            </h3>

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

      {/* LOADING STATE */}

      {loading && available.length === 0 ? (

        <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">

          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />

          <p className="t-desc mt-4 text-sm text-muted-foreground">
            Retrieving available pickups...
          </p>

        </div>

      ) : available.length === 0 ? (

        !error && (
          <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">

            <h3 className="t-section text-xl text-primary">
              No available pickups
            </h3>

            <p className="t-desc mt-2 text-sm text-muted-foreground">
              New orders will appear here once vendors
              finish preparing them.
            </p>

            <Button
              variant="outline"
              className="mt-5"
              disabled={loading || busy}
              onClick={() => void refreshOrders()}
            >
              Refresh pickups
            </Button>

          </div>
        )

      ) : (

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {available.map((order) => (
            <article
              key={order.deliveryJobId}
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm"
            >

              {/* ORDER HEADER */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#fff8ef] px-5 py-4">

                <h3 className="t-section break-all text-lg text-primary">
                  {order.id}
                </h3>

                <StatusBadge status={order.status} />

              </div>

              {/* ORDER DETAILS */}

              <div className="flex-1 space-y-5 p-5">

                <div>
                  <p className="t-desc text-xs text-muted-foreground">
                    Pickup location
                  </p>

                  <p className="t-food mt-1 text-lg">
                    {order.canteenName ??
                      getCanteenName(order.canteenId)}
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
                    Order items
                  </p>

                  <p className="t-desc mt-1 break-words text-sm">
                    {order.items}
                  </p>
                </div>

              </div>

              {/* DELIVERY FEE AND CLAIM BUTTON */}

              <div className="space-y-4 border-t border-border p-5">

                <div className="flex items-center justify-between gap-3">

                  <p className="t-desc text-sm text-muted-foreground">
                    Delivery fee
                  </p>

                  <p className="t-price text-2xl text-primary">
                    ₱{order.runnerFee.toFixed(2)}
                  </p>

                </div>

                <Button
                  type="button"
                  variant="secondary"
                  disabled={
                    busy ||
                    loading ||
                    claimingId !== null
                  }
                  className="h-11 w-full rounded-xl"
                  onClick={() =>
                    void handleClaim(
                      order.deliveryJobId,
                      order.id
                    )
                  }
                >
                  {claimingId === order.deliveryJobId
                    ? "Claiming order..."
                    : "Claim order"}
                </Button>

              </div>

            </article>
          ))}

        </div>

      )}

    </div>
  );
}

export default function AvailablePickupsPage() {
  return (
    <DashboardShell
      role="runner"
      title="Available pickups"
      subtitle="Find orders ready for collection and delivery"
    >
      <PickupsContent />
    </DashboardShell>
  );
}