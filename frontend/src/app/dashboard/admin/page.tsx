"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { useMenu } from "@/components/menu-provider";
import { useOrders } from "@/components/orders-provider";
import { ORDER_STATUSES } from "@/lib/orders-data";

const statusColors = {
  Pending: "bg-amber-500",
  Paid: "bg-emerald-500",
  Accepted: "bg-cyan-500",
  Preparing: "bg-blue-500",
  "Ready for Pickup": "bg-purple-500",
  "Out for Delivery": "bg-orange-500",
  Delivered: "bg-green-500",
  Cancelled: "bg-gray-500",
  Rejected: "bg-red-500",
};

function AdminContent() {
  const { user } = useAuth();
  const { orders } = useOrders();
  const { canteens } = useMenu();

  const delivered = orders.filter(
    (o) => o.status === "Delivered"
  );

  const activeCanteens = canteens.filter(
    (c) => c.active
  );

  const payouts = delivered.reduce(
    (sum, o) => sum + o.subtotal,
    0
  );

  const claimed = orders.filter((o) => o.runner);

  const completionRate = claimed.length
    ? Math.round(
        (claimed.filter(
          (o) => o.status === "Delivered"
        ).length / claimed.length) * 100
      )
    : 0;

  const stats = [
    {
      label: "Total orders",
      value: orders.length,
      description: "Across all canteens",
    },
    {
      label: "Delivered orders",
      value: delivered.length,
      description: "Successfully completed",
    },
    {
      label: "Active canteens",
      value: activeCanteens.length,
      description: `${canteens.length} registered canteens`,
    },
    {
      label: "Vendor payouts",
      value: `₱${payouts.toLocaleString("en-PH")}`,
      description: "From delivered orders",
    },
  ];

  return (
    <div className="min-w-0 space-y-7">

      {/* WELCOME */}

      <div>
        <h2 className="t-section text-2xl text-primary">
          Welcome back, {user?.name ?? "Admin"}
        </h2>

        <p className="t-desc mt-1 text-sm text-muted-foreground">
          Here is an overview of your campus food ordering operations.
        </p>
      </div>

      {/* STATISTICS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="min-w-0 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-5"
          >
            <p className="t-nav text-xs text-muted-foreground sm:text-sm">
              {stat.label}
            </p>

            <p className="t-price mt-3 break-words text-3xl text-primary sm:text-4xl">
              {stat.value}
            </p>

            <p className="t-desc mt-2 text-xs text-muted-foreground">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      {/* OVERVIEW GRID */}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">

        {/* ORDER OVERVIEW */}

        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="t-section text-xl text-primary">
                Order overview
              </h2>

              <p className="t-desc mt-1 text-xs text-muted-foreground">
                Distribution of all recorded orders
              </p>
            </div>

            <Link
              href="/dashboard/admin/orders"
              className="t-nav text-sm text-primary hover:underline"
            >
              View orders
            </Link>
          </div>

          <div className="mt-7 space-y-5">
            {ORDER_STATUSES.map((status) => {
              const count = orders.filter(
                (o) => o.status === status
              ).length;

              const percentage = orders.length
                ? (count / orders.length) * 100
                : 0;

              return (
                <div key={status}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="t-nav text-sm">
                      {status}
                    </p>

                    <p className="t-price text-sm text-primary">
                      {count}
                    </p>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-background">
                    <div
                      className={`h-full rounded-full transition-all ${statusColors[status]}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-border pt-5">
            <div className="rounded-xl bg-[#fff8ef] p-4">
              <p className="t-desc text-xs text-muted-foreground">
                Orders in progress
              </p>

              <p className="t-price mt-1 text-2xl text-primary">
                {orders.length - delivered.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#fff8ef] p-4">
              <p className="t-desc text-xs text-muted-foreground">
                Runner completion
              </p>

              <p className="t-price mt-1 text-2xl text-primary">
                {completionRate}%
              </p>
            </div>
          </div>
        </section>

        {/* CANTEEN OVERVIEW */}

        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="t-section text-xl text-primary">
              Canteen overview
            </h2>

            <Link
              href="/dashboard/admin/canteens"
              className="t-nav text-sm text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="mt-4 divide-y divide-border">
            {canteens.length === 0 && (
              <p className="py-5 text-sm text-muted-foreground">
                No canteens registered.
              </p>
            )}

            {canteens.map((canteen) => (
              <div
                key={canteen.id}
                className="flex items-center gap-3 py-4"
              >
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-background">
                  {canteen.logo ? (
                    <img
                      src={canteen.logo}
                      alt={canteen.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="t-section text-primary">
                      {canteen.name.charAt(0)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="t-food text-sm">
                    {canteen.name}
                  </p>

                  <p className="t-desc mt-1 text-xs text-muted-foreground">
                    {
                      orders.filter(
                        (o) => o.canteenId === canteen.id
                      ).length
                    } orders
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                    canteen.active
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {canteen.active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>

          <Link
            href="/dashboard/admin/canteens?add=1"
            className="t-nav mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-secondary text-sm text-secondary-foreground transition hover:opacity-90"
          >
            + Onboard canteen
          </Link>
        </section>
      </div>

      {/* RECENT ORDERS */}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
          <div>
            <h2 className="t-section text-xl text-primary">
              Recent orders
            </h2>

            <p className="t-desc mt-1 text-sm text-muted-foreground">
              Latest recorded campus orders
            </p>
          </div>

          <Link
            href="/dashboard/admin/orders"
            className="t-nav text-sm text-primary hover:underline"
          >
            View all orders
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#fff8ef] text-primary">
              <tr className="t-nav">
                <th className="px-5 py-4">Order ID</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Canteen</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Total</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {orders.slice(0, 5).map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-[#fffaf5]"
                >
                  <td className="t-nav px-5 py-4 text-primary">
                    {order.id}
                  </td>

                  <td className="px-5 py-4">
                    {order.customer}
                  </td>

                  <td className="px-5 py-4">
                    {canteens.find(
                      (c) => c.id === order.canteenId
                    )?.name ?? "Canteen"}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={order.status} />
                  </td>

                  <td className="t-price px-5 py-4 text-primary">
                    ₱{(order.subtotal + order.runnerFee).toFixed(2)}
                  </td>
                </tr>
              ))}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <DashboardShell
      role="admin"
      title="Admin dashboard"
      subtitle="Monitor and manage your campus operations"
    >
      <AdminContent />
    </DashboardShell>
  );
}