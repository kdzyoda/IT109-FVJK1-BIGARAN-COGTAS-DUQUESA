"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { StatusBadge } from "@/components/status-badge";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";
import {
  ORDER_STATUSES,
  isOngoingOrder,
  type OrderStatus,
} from "@/lib/orders-data";

type Filter = "All" | OrderStatus;

function OrdersContent() {
  const { orders } = useOrders();
  const { canteens } = useMenu();

  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");
  const [canteenFilter, setCanteenFilter] = useState("all");

  const filters: Filter[] = ["All", ...ORDER_STATUSES];

  function canteenName(id: number) {
    return canteens.find((c) => c.id === id)?.name ?? "Canteen";
  }

  const shown = orders.filter((order) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      order.id,
      order.customer,
      order.items,
      order.runner ?? "",
      canteenName(order.canteenId),
    ].some((value) => value.toLowerCase().includes(query));

    return (
      matchesSearch &&
      (filter === "All" || order.status === filter) &&
      (
        canteenFilter === "all" ||
        String(order.canteenId) === canteenFilter
      )
    );
  });

  return (
    <div className="min-w-0 space-y-6">

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Total orders",
            value: orders.length,
          },
          {
            label: "Pending",
            value: orders.filter(
              (o) => o.status === "Pending"
            ).length,
          },
          {
            label: "In progress",
            value: orders.filter(
              (o) =>
                o.status !== "Pending" &&
                isOngoingOrder(o.status)
            ).length,
          },
          {
            label: "Delivered",
            value: orders.filter(
              (o) => o.status === "Delivered"
            ).length,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-border bg-white p-5 shadow-sm"
          >
            <p className="t-desc text-sm text-muted-foreground">
              {stat.label}
            </p>

            <p className="t-price mt-2 text-4xl text-primary">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <div>
        <h2 className="t-section text-2xl text-primary">
          All campus orders
        </h2>

        <p className="t-desc mt-1 text-sm text-muted-foreground">
          Monitor order preparation and delivery progress.
        </p>
      </div>

      <section className="min-w-0 space-y-4 rounded-2xl border border-border bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-[1fr_240px]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer or runner..."
            aria-label="Search orders"
            className="h-11 min-w-0 rounded-xl border border-border bg-background px-4 text-sm outline-none focus:ring-1 focus:ring-primary"
          />

          <select
            value={canteenFilter}
            onChange={(e) => setCanteenFilter(e.target.value)}
            aria-label="Filter by canteen"
            className="h-11 min-w-0 rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="all">All canteens</option>

            {canteens.map((canteen) => (
              <option
                key={canteen.id}
                value={canteen.id}
              >
                {canteen.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-nowrap gap-2 overflow-x-auto">
          {filters.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className={`t-nav flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-3 text-sm ${
                filter === item
                  ? "bg-primary text-white"
                  : "bg-background hover:bg-muted"
              }`}
            >
              {item === "All" ? "All orders" : item}

              <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
                {item === "All"
                  ? orders.length
                  : orders.filter(
                      (o) => o.status === item
                    ).length}
              </span>
            </button>
          ))}
        </div>
      </section>

      <p className="t-desc text-sm text-muted-foreground">
        Showing {shown.length} of {orders.length} orders
      </p>

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-[#fff8ef] text-primary">
              <tr className="t-nav">
                <th className="px-5 py-4">Order ID</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Canteen / Items</th>
                <th className="px-5 py-4">Runner</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Total</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {shown.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-[#fffaf5]"
                >
                  <td className="t-nav px-5 py-5 text-primary">
                    {order.id}
                  </td>

                  <td className="px-5 py-5">
                    <p className="t-nav">
                      {order.customer}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {order.dropOff}
                    </p>
                  </td>

                  <td className="px-5 py-5">
                    <p className="t-nav">
                      {canteenName(order.canteenId)}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {order.items}
                    </p>
                  </td>

                  <td className="px-5 py-5">
                    {order.runner ?? "Unassigned"}
                  </td>

                  <td className="px-5 py-5">
                    <StatusBadge status={order.status} />
                  </td>

                  <td className="t-price px-5 py-5 text-primary">
                    ₱{(order.subtotal + order.runnerFee).toFixed(2)}
                  </td>
                </tr>
              ))}

              {shown.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-muted-foreground"
                  >
                    No matching orders found.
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

export default function AdminOrdersPage() {
  return (
    <DashboardShell
      role="admin"
      title="Orders management"
      subtitle="Monitor all campus orders and deliveries"
    >
      <OrdersContent />
    </DashboardShell>
  );
}