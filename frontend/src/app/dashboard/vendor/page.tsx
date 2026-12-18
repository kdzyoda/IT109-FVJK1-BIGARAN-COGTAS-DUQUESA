"use client";

import { useState } from "react";
import Link from "next/link";
import { PayoutRecords } from "@/components/payout-records";
import { DashboardShell } from "@/components/dashboard-shell";
import { MenuItemForm } from "@/components/menu-item-form";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

const money = (amount: number) =>
  `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function VendorContent() {
  const { user } = useAuth();

  const {
    orders,
    loading: ordersLoading,
    error: ordersError,
    busy,
    refreshOrders,
    updateOrderStatus,
  } = useOrders();

  const {
    items,
    canteens,
    loading: menuLoading,
    error: menuError,
    refreshMenu,
    saveItem,
  } = useMenu();

  const [addingItem, setAddingItem] = useState(false);
  const [processingOrder, setProcessingOrder] =
    useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const canteen = canteens.find((c) => c.id === selectedId) ?? canteens[0];
  const canteenId = canteen?.id;

  const myOrders = canteenId
    ? orders.filter((order) => order.canteenId === canteenId)
    : [];

  const myItems = canteenId
    ? items.filter((item) => item.canteenId === canteenId)
    : [];

  const pending = myOrders.filter(
    (o) => o.status === "Pending" || o.status === "Paid"
  ).length;

  const accepted = myOrders.filter(
    (o) => o.status === "Accepted"
  ).length;

  const preparing = myOrders.filter(
    (o) => o.status === "Preparing"
  ).length;

  const ready = myOrders.filter(
    (o) => o.status === "Ready for Pickup"
  ).length;

  const outForDelivery = myOrders.filter(
    (o) => o.status === "Out for Delivery"
  ).length;

  const delivered = myOrders.filter(
    (o) => o.status === "Delivered"
  ).length;

  const totalOrders = myOrders.length;

  const available = myItems.filter(
    (item) => item.available
  ).length;

  const soldOut = myItems.length - available;

  const completedSales = myOrders
    .filter((o) => o.status === "Delivered")
    .reduce((total, o) => total + o.subtotal, 0);

  const averageOrder =
    delivered > 0 ? completedSales / delivered : 0;

  const stats = [
    {
      label: "New orders",
      value: pending,
      description: "Awaiting acceptance",
      color: "#F9A825",
    },
    {
      label: "Preparing",
      value: preparing,
      description: "Currently being prepared",
      color: "#3B82F6",
    },
    {
      label: "Ready for pickup",
      value: ready,
      description: "Waiting for a runner",
      color: "#8B5CF6",
    },
    {
      label: "Delivered",
      value: delivered,
      description: "Completed orders",
      color: "#22C55E",
    },
  ];

  const chartData = [
    { label: "Pending / Paid", value: pending, color: "#F9A825" },
    { label: "Accepted", value: accepted, color: "#64748B" },
    { label: "Preparing", value: preparing, color: "#3B82F6" },
    { label: "Ready for pickup", value: ready, color: "#8B5CF6" },
    { label: "Out for delivery", value: outForDelivery, color: "#EA580C" },
    { label: "Delivered", value: delivered, color: "#22C55E" },
  ];

  let currentAngle = 0;

  const chartSegments = chartData
    .filter((item) => item.value > 0)
    .map((item) => {
      const start = currentAngle;
      currentAngle += (item.value / totalOrders) * 360;
      return `${item.color} ${start}deg ${currentAngle}deg`;
    });

  const chartBackground =
    totalOrders > 0
      ? `conic-gradient(${chartSegments.join(", ")})`
      : "#F6E3CC";

  const priority: Record<string, number> = {
    Pending: 0,
    Paid: 1,
    Accepted: 2,
    Preparing: 3,
    "Ready for Pickup": 4,
    "Out for Delivery": 5,
    Delivered: 6,
  };

  const recentOrders = [...myOrders]
    .sort(
      (a, b) =>
        priority[a.status] - priority[b.status]
    )
    .slice(0, 5);

  async function handleStatus(
    id: string,
    status: "Accepted" | "Preparing" | "Ready for Pickup"
  ) {
    if (busy || processingOrder) return;

    setProcessingOrder(id);

    try {
      await updateOrderStatus(id, status);
    } finally {
      setProcessingOrder(null);
    }
  }

  const loading = ordersLoading || menuLoading;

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

      {/* WELCOME BANNER */}

      <section className="relative isolate overflow-hidden rounded-2xl bg-primary text-white shadow-sm">

        <div className="absolute inset-0 bg-gradient-to-r from-[#7A1414] via-[#7A1414] to-[#7A1414]/20" />

        <div className="relative max-w-2xl px-6 py-9 sm:px-9 sm:py-12">

          <p className="t-nav mb-3 text-xs uppercase tracking-[0.2em] text-secondary">
            Vendor dashboard
          </p>

          <h1 className="t-hero text-3xl sm:text-4xl">
            Welcome back, {user?.name ?? "Vendor"}!
          </h1>

          <p className="t-desc mt-3 max-w-md text-sm leading-relaxed text-white/80 sm:text-base">
            Manage your canteen, track customer orders
            and keep your food menu up to date.
          </p>

          <div className="mt-6 inline-flex rounded-lg border border-white/20 bg-white/10 px-4 py-2">
            <span className="t-nav text-sm text-secondary">
              {canteen?.name ?? "Canteen unavailable"}
            </span>
          </div>

        </div>
      </section>

      {/* ERRORS */}

      {(ordersError || menuError) && (
        <div className="space-y-3">

          {ordersError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="t-nav text-sm text-red-800">
                Orders: {ordersError}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => void refreshOrders()}
              >
                Retry orders
              </Button>
            </div>
          )}

          {menuError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="t-nav text-sm text-red-800">
                Menu: {menuError}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => void refreshMenu()}
              >
                Retry menu
              </Button>
            </div>
          )}

        </div>
      )}

      {/* STATISTICS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">

        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="gap-0 overflow-hidden rounded-xl bg-white py-0 shadow-sm"
          >
            <CardContent className="p-5 sm:p-6">

              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: stat.color }}
                />

                <p className="t-nav text-xs text-muted-foreground sm:text-sm">
                  {stat.label}
                </p>
              </div>

              <p className="t-price mt-3 text-3xl text-primary sm:text-4xl">
                {loading ? "—" : stat.value}
              </p>

              <p className="t-desc mt-2 text-xs text-muted-foreground">
                {stat.description}
              </p>

            </CardContent>
          </Card>
        ))}

      </section>

      {/* REFRESH */}

      <div className="flex justify-end">
        <Button
          variant="outline"
          disabled={loading || busy}
          onClick={() => {
            void refreshOrders();
            void refreshMenu();
          }}
        >
          Refresh dashboard
        </Button>
      </div>

      <PayoutRecords />

      {/* DASHBOARD CONTENT */}

      {!loading && !canteen && (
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
      )}

      {canteen && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

          {/* LEFT COLUMN */}

          <div className="min-w-0 space-y-6">

            {/* RECENT ORDERS */}

            <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">
              <CardContent className="p-0">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">

                  <div>
                    <h2 className="t-section text-xl text-primary">
                      Recent orders
                    </h2>
                    <p className="t-desc mt-1 text-xs text-muted-foreground sm:text-sm">
                      Monitor and manage your canteen orders.
                    </p>
                  </div>

                  <Link
                    href="/dashboard/vendor/orders"
                    className="t-nav text-sm text-primary hover:underline"
                  >
                    View all orders
                  </Link>

                </div>

                {recentOrders.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <h3 className="t-section text-lg text-primary">
                      No orders yet
                    </h3>
                    <p className="t-desc mt-2 text-sm text-muted-foreground">
                      Customer orders will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">

                    <table className="w-full min-w-[650px] text-left">

                      <thead className="bg-[#fff8ef]">
                        <tr className="t-nav text-xs text-muted-foreground">
                          <th className="px-5 py-4">Order ID</th>
                          <th className="px-3 py-4">Customer / Items</th>
                          <th className="px-3 py-4">Amount</th>
                          <th className="px-3 py-4">Status</th>
                          <th className="px-5 py-4">Action</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-border">

                        {recentOrders.map((order) => (
                          <tr key={order.id} className="transition hover:bg-[#fffaf4]">

                            <td className="t-nav whitespace-nowrap px-5 py-5 text-sm text-primary">
                              {order.id}
                            </td>

                            <td className="px-3 py-5">
                              <p className="t-nav text-sm">
                                {order.customer}
                              </p>
                              <p className="t-desc mt-1 max-w-[180px] text-xs leading-relaxed text-muted-foreground">
                                {order.items}
                              </p>
                            </td>

                            <td className="t-price whitespace-nowrap px-3 py-5 text-sm text-primary">
                              {money(order.subtotal)}
                            </td>

                            <td className="px-3 py-5">
                              <StatusBadge status={order.status} />
                            </td>

                            <td className="whitespace-nowrap px-5 py-5">

                              {(order.status === "Pending" ||
                                order.status === "Paid") && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={busy || processingOrder !== null}
                                  onClick={() =>
                                    void handleStatus(order.id, "Accepted")
                                  }
                                >
                                  {processingOrder === order.id
                                    ? "Updating..."
                                    : "Accept"}
                                </Button>
                              )}

                              {order.status === "Accepted" && (
                                <Button
                                  size="sm"
                                  disabled={busy || processingOrder !== null}
                                  onClick={() =>
                                    void handleStatus(order.id, "Preparing")
                                  }
                                >
                                  {processingOrder === order.id
                                    ? "Updating..."
                                    : "Start preparing"}
                                </Button>
                              )}

                              {order.status === "Preparing" && (
                                <Button
                                  size="sm"
                                  disabled={busy || processingOrder !== null}
                                  onClick={() =>
                                    void handleStatus(order.id, "Ready for Pickup")
                                  }
                                >
                                  {processingOrder === order.id
                                    ? "Updating..."
                                    : "Mark ready"}
                                </Button>
                              )}

                              {order.status !== "Pending" &&
                                order.status !== "Paid" &&
                                order.status !== "Accepted" &&
                                order.status !== "Preparing" && (
                                  <span className="t-desc text-xs text-muted-foreground">
                                    —
                                  </span>
                                )}

                            </td>

                          </tr>
                        ))}

                      </tbody>
                    </table>

                  </div>
                )}

                <div className="border-t border-border px-6 py-4">
                  <p className="t-desc text-xs text-muted-foreground">
                    Showing {recentOrders.length} of {totalOrders} orders
                  </p>
                </div>

              </CardContent>
            </Card>

            {/* SALES SUMMARY */}

            <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">
              <CardContent className="p-5 sm:p-6">

                <h2 className="t-section text-xl text-primary">
                  Sales summary
                </h2>

                <p className="t-desc mt-1 text-sm text-muted-foreground">
                  Food sales from completed orders.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">

                  <div className="rounded-xl bg-[#fff8ef] p-4">
                    <p className="t-desc text-xs text-muted-foreground">
                      Completed sales
                    </p>
                    <p className="t-price mt-2 text-2xl text-primary">
                      {money(completedSales)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#fff8ef] p-4">
                    <p className="t-desc text-xs text-muted-foreground">
                      Completed orders
                    </p>
                    <p className="t-price mt-2 text-2xl text-primary">
                      {delivered}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#fff8ef] p-4">
                    <p className="t-desc text-xs text-muted-foreground">
                      Average order value
                    </p>
                    <p className="t-price mt-2 text-2xl text-primary">
                      {money(averageOrder)}
                    </p>
                  </div>

                </div>

                <p className="t-desc mt-4 text-xs text-muted-foreground">
                  All recorded orders. Delivery fees are excluded.
                </p>

              </CardContent>
            </Card>

          </div>

          {/* RIGHT COLUMN */}

          <div className="min-w-0 space-y-6">

            {/* ORDER OVERVIEW */}

            <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">
              <CardContent className="p-5 sm:p-6">

                <h2 className="t-section text-xl text-primary">
                  Order overview
                </h2>

                <p className="t-desc mt-1 text-sm text-muted-foreground">
                  Distribution of order statuses
                </p>

                <div className="flex justify-center py-7">
                  <div
                    role="img"
                    aria-label={chartData
                      .map((item) => `${item.label}: ${item.value}`)
                      .join(", ")}
                    className="relative grid h-44 w-44 place-items-center rounded-full sm:h-48 sm:w-48"
                    style={{ background: chartBackground }}
                  >
                    <div className="flex h-[74%] w-[74%] flex-col items-center justify-center rounded-full bg-white">
                      <p className="t-price text-4xl text-primary">
                        {loading ? "—" : totalOrders}
                      </p>
                      <p className="t-desc mt-1 text-xs text-muted-foreground">
                        Total orders
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {chartData.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="t-desc text-sm text-muted-foreground">
                          {item.label}
                        </span>
                      </div>
                      <span className="t-nav text-sm">
                        {loading ? "—" : item.value}
                      </span>
                    </div>
                  ))}
                </div>

              </CardContent>
            </Card>

            {/* MENU SUMMARY */}

            <Card className="gap-0 rounded-xl bg-white py-0 shadow-sm">
              <CardContent className="p-5 sm:p-6">

                <div className="flex items-center justify-between gap-2">
                  <h2 className="t-section text-xl text-primary">
                    Menu summary
                  </h2>

                  <Link
                    href="/dashboard/vendor/menu"
                    className="t-nav whitespace-nowrap text-xs text-primary hover:underline"
                  >
                    View menu
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-3 divide-x divide-border text-center">

                  <div className="px-1">
                    <p className="t-price text-2xl text-primary">
                      {loading ? "—" : myItems.length}
                    </p>
                    <p className="t-desc mt-1 text-xs text-muted-foreground">
                      Total items
                    </p>
                  </div>

                  <div className="px-1">
                    <p className="t-price text-2xl text-green-700">
                      {loading ? "—" : available}
                    </p>
                    <p className="t-desc mt-1 text-xs text-muted-foreground">
                      Available
                    </p>
                  </div>

                  <div className="px-1">
                    <p className="t-price text-2xl text-red-700">
                      {loading ? "—" : soldOut}
                    </p>
                    <p className="t-desc mt-1 text-xs text-muted-foreground">
                      Unavailable
                    </p>
                  </div>

                </div>

                <div className="mt-6 h-2 overflow-hidden rounded-full bg-[#F6E3CC]">
                  <div
                    className="h-full rounded-full bg-green-600 transition-all"
                    style={{
                      width: `${
                        myItems.length > 0
                          ? (available / myItems.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <div className="mt-6 border-t border-border pt-5">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full"
                    disabled={loading || !canteenId}
                    onClick={() => setAddingItem(true)}
                  >
                    + Add menu item
                  </Button>
                </div>

              </CardContent>
            </Card>

          </div>
        </div>
      )}

      {/* ADD MENU ITEM MODAL */}

      {addingItem && canteenId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setAddingItem(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-menu-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-6 py-5">
              <div>
                <h2
                  id="add-menu-title"
                  className="t-section text-xl text-primary"
                >
                  Add menu item
                </h2>
                <p className="t-desc mt-1 text-sm text-muted-foreground">
                  Add a new food item to your canteen.
                </p>
              </div>

              <button
                type="button"
                aria-label="Close form"
                onClick={() => setAddingItem(false)}
                className="grid h-9 w-9 place-items-center rounded-lg text-2xl text-muted-foreground hover:bg-muted"
              >
                ×
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <MenuItemForm
                canteenId={canteenId}
                onSave={async (value) => {
                  if (await saveItem(value)) setAddingItem(false);
                }}
                onCancel={() => setAddingItem(false)}
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function VendorDashboard() {
  return (
    <DashboardShell
      role="vendor"
      title="Vendor dashboard"
      subtitle="Manage your canteen"
    >
      <VendorContent />
    </DashboardShell>
  );
}