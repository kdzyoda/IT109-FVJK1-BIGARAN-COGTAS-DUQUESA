"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { OrderCard } from "@/components/order-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";

const FILTERS = [
  "All orders",
  "Pending",
  "Preparing",
  "Ready for Pickup",
  "Out for Delivery",
  "Delivered",
] as const;

type Filter = (typeof FILTERS)[number];

function VendorOrdersContent() {
  const { user } = useAuth();
  const { orders, setStatus } = useOrders();

  const [filter, setFilter] =
    useState<Filter>("All orders");

  // TEMPORARY FALLBACK FOR FRONTEND DEVELOPMENT
  const canteenId = user?.canteenId ?? 1;

  const myOrders = orders.filter(
    (order) => order.canteenId === canteenId
  );

  const filteredOrders = myOrders.filter(
    (order) =>
      filter === "All orders" ||
      order.status === filter
  );

  const stats = [
    {
      label: "New orders",
      value: myOrders.filter(
        (o) => o.status === "Pending"
      ).length,
      description: "Awaiting acceptance",
      color: "#F9A825",
    },
    {
      label: "Preparing",
      value: myOrders.filter(
        (o) => o.status === "Preparing"
      ).length,
      description: "Currently being prepared",
      color: "#3B82F6",
    },
    {
      label: "Ready for pickup",
      value: myOrders.filter(
        (o) => o.status === "Ready for Pickup"
      ).length,
      description: "Waiting for a runner",
      color: "#8B5CF6",
    },
    {
      label: "Delivered",
      value: myOrders.filter(
        (o) => o.status === "Delivered"
      ).length,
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
                {stat.value}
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

        <div>
          <h2 className="t-section text-2xl text-primary">
            Manage orders
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            View and manage orders from your canteen.
          </p>
        </div>

        {/* HORIZONTALLY SCROLLABLE ORDER FILTERS */}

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
                  : myOrders.filter(
                      (o) => o.status === item
                    ).length;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  aria-pressed={filter === item}
                  className={`t-nav flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm transition ${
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
            Showing {filteredOrders.length} of{" "}
            {myOrders.length} orders
          </p>

        </div>

        {/* ORDER LIST */}

        {filteredOrders.length === 0 ? (

          <Card className="rounded-xl bg-white">

            <CardContent className="py-16 text-center">

              <h3 className="t-section text-lg text-primary">
                No orders found
              </h3>

              <p className="t-desc mt-2 text-sm text-muted-foreground">
                There are no orders under this category.
              </p>

              {filter !== "All orders" && (
                <Button
                  variant="outline"
                  className="mt-5"
                  onClick={() => setFilter("All orders")}
                >
                  View all orders
                </Button>
              )}

            </CardContent>

          </Card>

        ) : (

          <div className="grid gap-5 md:grid-cols-2">

            {filteredOrders.map((order) => (

              <OrderCard
                key={order.id}
                order={order}
                showCustomer
              >

                {/* ACCEPT ORDER */}

                {order.status === "Pending" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setStatus(
                        order.id,
                        "Preparing"
                      )
                    }
                  >
                    Accept order
                  </Button>
                )}

                {/* MARK READY FOR PICKUP */}

                {order.status === "Preparing" && (
                  <Button
                    size="sm"
                    onClick={() =>
                      setStatus(
                        order.id,
                        "Ready for Pickup"
                      )
                    }
                  >
                    Mark ready for pickup
                  </Button>
                )}

              </OrderCard>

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