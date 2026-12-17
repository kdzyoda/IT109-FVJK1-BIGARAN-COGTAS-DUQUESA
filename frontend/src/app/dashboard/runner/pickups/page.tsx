"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

function PickupsContent() {
  const { user } = useAuth();
  const { orders, setStatus } = useOrders();
  const { canteens } = useMenu();

  const available = orders.filter(
    (order) =>
      order.status === "Ready for Pickup" &&
      !order.runner
  );

  function getCanteenName(id: number) {
    return (
      canteens.find((canteen) => canteen.id === id)?.name ??
      "Campus canteen"
    );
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

        <span className="t-nav rounded-full border border-border bg-white px-4 py-2 text-sm text-primary">
          {available.length} available
        </span>

      </div>

      {/* EMPTY STATE */}

      {available.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-sm">

          <h3 className="t-section text-xl text-primary">
            No available pickups
          </h3>

          <p className="t-desc mt-2 text-sm text-muted-foreground">
            New orders will appear here once vendors
            finish preparing them.
          </p>

        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          {available.map((order) => (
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

              {/* ORDER DETAILS */}

              <div className="flex-1 space-y-5 p-5">

                <div>
                  <p className="t-desc text-xs text-muted-foreground">
                    Pickup location
                  </p>

                  <p className="t-food mt-1 text-lg">
                    {getCanteenName(order.canteenId)}
                  </p>
                </div>

                <div className="border-l-2 border-secondary pl-4">

                  <p className="t-desc text-xs text-muted-foreground">
                    Drop-off location
                  </p>

                  <p className="t-nav mt-1 text-sm">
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

              {/* DELIVERY FEE AND CLAIM BUTTON */}

              <div className="space-y-4 border-t border-border p-5">

                <div className="flex items-center justify-between">

                  <p className="t-desc text-sm text-muted-foreground">
                    Delivery fee
                  </p>

                  <p className="t-price text-2xl text-primary">
                    ₱{order.runnerFee.toFixed(2)}
                  </p>

                </div>

                <Button
                  variant="secondary"
                  disabled={!user?.name}
                  className="h-11 w-full rounded-xl"
                  onClick={() => {
                    if (!user?.name) return;

                    setStatus(
                      order.id,
                      "Out for Delivery",
                      user.name
                    );
                  }}
                >
                  Claim order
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