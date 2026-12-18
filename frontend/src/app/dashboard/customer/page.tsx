"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";
import { isOngoingOrder } from "@/lib/orders-data";

import { Navbar } from "@/components/navbar";
import { RoleGuard } from "@/components/role-guard";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

type IconName =
  | "bag"
  | "check"
  | "clock"
  | "food"
  | "user"
  | "arrow"
  | "store"
  | "orders"
  | "location"
  | "bolt";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {name === "bag" && (
        <>
          <path d="M4 7h16l1 14H3L4 7Z" />
          <path d="M8 9V6a4 4 0 0 1 8 0v3" />
        </>
      )}

      {name === "check" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 3 3 5-6" />
        </>
      )}

      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      )}

      {name === "food" && (
        <>
          <path d="M3 2v7a4 4 0 0 0 8 0V2" />
          <path d="M7 2v20" />
          <path d="M21 2c-4 0-6 4-6 8v3h6" />
          <path d="M21 2v20" />
        </>
      )}

      {name === "user" && (
        <>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </>
      )}

      {name === "arrow" && (
        <>
          <path d="M4 12h16" />
          <path d="m14 6 6 6-6 6" />
        </>
      )}

      {name === "store" && (
        <>
          <path d="M3 9l2-6h14l2 6" />
          <path d="M3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9Z" />
          <path d="M5 14v7h14v-7" />
          <path d="M9 21v-6h6v6" />
        </>
      )}

      {name === "orders" && (
        <>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V2h6v2" />
          <path d="M9 10h6M9 14h6M9 18h4" />
        </>
      )}

      {name === "location" && (
        <>
          <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </>
      )}

      {name === "bolt" && (
        <path d="m13 2-9 12h7l-1 8 10-12h-8l1-8Z" />
      )}
    </svg>
  );
}

/* DECORATIVE FOOD ILLUSTRATION */

function FoodIllustration() {
  return (
    <svg
      viewBox="0 0 360 240"
      className="h-full w-full"
      aria-hidden="true"
    >
      <circle
        cx="190"
        cy="125"
        r="110"
        fill="#ffffff"
        opacity=".05"
      />

      <circle
        cx="190"
        cy="125"
        r="87"
        fill="#ffffff"
        opacity=".04"
      />

      {/* Paper food bag */}
      <g transform="rotate(-8 130 130)">
        <path
          d="M66 72h133l13 151H53Z"
          fill="#f6d7a8"
        />

        <path
          d="M177 72h22l13 151h-26Z"
          fill="#d6a76b"
        />

        <path
          d="M100 77V54a31 31 0 0 1 62 0v23"
          fill="none"
          stroke="#e9bd83"
          strokeWidth="9"
          strokeLinecap="round"
        />

        <circle
          cx="130"
          cy="144"
          r="35"
          fill="#7a1414"
        />

        <g
          stroke="#f9a825"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M112 122v15q0 10 8 10t8-10v-15" />
          <path d="M120 122v44" />
          <path d="M147 122q-12 8-12 23h12v21" />
          <path d="M147 122v23" />
        </g>
      </g>

      {/* Drink */}
      <g transform="rotate(10 270 150)">
        <path
          d="M236 109h67l-9 108h-49Z"
          fill="#f9a825"
        />

        <path
          d="M266 109l8-43 27-12"
          stroke="#fdf0e0"
          strokeWidth="7"
          strokeLinecap="round"
          fill="none"
        />

        <rect
          x="230"
          y="103"
          width="79"
          height="12"
          rx="5"
          fill="#fff4e5"
        />

        <path
          d="M242 145h55l-3 35h-49Z"
          fill="#7a1414"
        />

        <circle
          cx="270"
          cy="162"
          r="8"
          fill="#f9a825"
        />
      </g>

      {/* Decorative sparkles */}
      <g
        stroke="#f9a825"
        strokeWidth="3"
        strokeLinecap="round"
      >
        <path d="M30 65v20M20 75h20" />
        <path d="M320 28v18M311 37h18" />
        <path d="M225 20v12M219 26h12" />
      </g>

      <circle cx="35" cy="175" r="4" fill="#f9a825" />
      <circle cx="330" cy="170" r="5" fill="#f9a825" />
    </svg>
  );
}

/* STATISTIC CARD */

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: {
  title: string;
  value: number;
  description: string;
  icon: IconName;
  color: "maroon" | "green" | "gold";
}) {
  const colors = {
    maroon: "bg-[#f8e5e1] text-[#7a1414]",
    green: "bg-[#e6f3e9] text-[#39734b]",
    gold: "bg-[#fff0d2] text-[#b97810]",
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="t-nav text-sm text-muted-foreground">
            {title}
          </p>

          <p className="t-price mt-2 text-3xl text-primary">
            {value}
          </p>
        </div>

        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${colors[color]}`}
        >
          <Icon name={icon} className="h-6 w-6" />
        </div>
      </div>

      <p className="t-desc mt-3 text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

/* CUSTOMER DASHBOARD CONTENT */

function CustomerContent() {
  const { user, token } = useAuth();
  const { orders, refreshOrders, loading, error, cancelOrder, busy } = useOrders();
  const { canteens } = useMenu();

  const [showAll, setShowAll] = useState(false);

  const name = user?.name ?? "Customer";

  const initial =
    name.trim().charAt(0).toUpperCase() || "?";

  useEffect(() => {
    if (!token) return;
    const url = new URL(window.location.href);
    const payment = url.searchParams.get("payment");
    const id = url.searchParams.get("order_id");
    if (!id || !/^\d+$/.test(id) || !["success", "cancelled"].includes(payment ?? "")) return;
    url.searchParams.delete("payment");
    url.searchParams.delete("order_id");
    window.history.replaceState(null, "", url);
    if (payment === "cancelled") {
      toast.info("Payment cancelled. Check the order status below.");
      return;
    }
    apiRequest<{ message: string }>("/api/orders/" + id + "/verify-payment", { method: "POST", token })
      .then(({ message }) => toast.success(message))
      .catch((err) => toast.error(err.message))
      .finally(refreshOrders);
  }, [token, refreshOrders]);

  function cancelButton(id: string) {
    return (
      <button className="mt-2 block text-xs text-destructive underline" disabled={busy || loading}
        onClick={() => {
          const reason = window.prompt("Why are you cancelling this order?");
          if (reason !== null) void cancelOrder(id, reason);
        }}>Cancel order</button>
    );
  }

  const mine = orders.filter((order) => order.customerId === user?.id);
  const totalOrders = mine.length;

  const completed = mine.filter(
    (order) => order.status === "Delivered"
  ).length;

  const ongoing = mine.filter(
    (order) => isOngoingOrder(order.status)
  ).length;

  const displayedOrders = showAll
    ? mine
    : mine.slice(0, 5);

  const activeCanteens = canteens.filter(
    (canteen) => canteen.active
  );

  function getCanteenName(id: number) {
    return (
      canteens.find((canteen) => canteen.id === id)
        ?.name ?? "Canteen"
    );
  }

  function viewOrders() {
    setShowAll(true);

    document
      .getElementById("recent-orders")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-8 lg:py-8">

      {/* ========================================= */}
      {/* WELCOME BANNER                            */}
      {/* ========================================= */}

      <section
        className="relative isolate overflow-hidden rounded-3xl px-6 py-8 text-white sm:px-9 sm:py-10"
        style={{
          background:
            "linear-gradient(110deg, #5a0d0d 0%, #7a1414 60%, #96391c 100%)",
        }}
      >
        {/* Background decoration */}

        <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-secondary/15 blur-3xl" />

        <svg
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 230 C350 260 500 80 850 150 C1100 210 1300 80 1440 120 L1440 260 H0Z"
            fill="#ffffff"
            opacity=".04"
          />

          <path
            d="M0 250 C400 180 650 280 1000 190 C1250 130 1400 170 1440 150 L1440 260 H0Z"
            fill="#ffffff"
            opacity=".04"
          />
        </svg>

        <div className="relative z-10 max-w-2xl md:max-w-[65%]">
          <p className="t-nav mb-3 text-xs uppercase tracking-[0.18em] text-secondary">
            Your campus food dashboard
          </p>

          <h1 className="t-hero text-3xl leading-tight sm:text-4xl lg:text-[40px]">
            Welcome back, {name}!
          </h1>

          <p className="t-desc mt-3 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
            Craving something delicious? Order your
            favorite campus meals and track your
            deliveries all in one place.
          </p>

          <Link
            href="/menu"
            className="t-nav mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-6 py-3 text-sm text-secondary-foreground transition hover:brightness-105"
          >
            <Icon name="food" />

            Order now

            <Icon
              name="arrow"
              className="ml-1 h-4 w-4"
            />
          </Link>
        </div>

        {/* Food illustration — desktop and tablet */}

        <div className="pointer-events-none absolute bottom-0 right-5 hidden h-full w-[32%] md:block">
          <FoodIllustration />
        </div>
      </section>

      {/* ========================================= */}
      {/* DASHBOARD CONTENT GRID                    */}
      {/* ========================================= */}

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px]">

        {/* ======================================= */}
        {/* LEFT COLUMN                             */}
        {/* ======================================= */}

        <div className="min-w-0 space-y-6">

          {/* ORDER STATISTICS */}

          <section
            aria-label="Order statistics"
            className="grid gap-4 sm:grid-cols-3"
          >
            <StatCard
              title="Total orders"
              value={totalOrders}
              description="All your food orders"
              icon="bag"
              color="maroon"
            />

            <StatCard
              title="Completed"
              value={completed}
              description="Successfully delivered"
              icon="check"
              color="green"
            />

            <StatCard
              title="Ongoing"
              value={ongoing}
              description="Orders in progress"
              icon="clock"
              color="gold"
            />
          </section>

          {/* ===================================== */}
          {/* RECENT ORDERS                         */}
          {/* ===================================== */}

          <section
            id="recent-orders"
            className="scroll-mt-[180px] overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-6">
              <div>
                <div className="flex items-center gap-2 text-primary">
                  <Icon
                    name="orders"
                    className="h-6 w-6"
                  />

                  <h2 className="t-section text-xl">
                    {showAll
                      ? "All orders"
                      : "Recent orders"}
                  </h2>
                </div>

                <p className="t-desc mt-1 text-sm text-muted-foreground">
                  View and track your campus food
                  orders.
                </p>
              </div>

              <button className="t-nav text-sm text-primary hover:underline" disabled={loading || busy}
                onClick={() => void refreshOrders()}>{loading ? "Refreshing…" : "Refresh orders"}</button>
              {mine.length > 5 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowAll((previous) => !previous)
                  }
                  className="t-nav flex items-center gap-2 text-sm text-primary hover:underline"
                >
                  {showAll
                    ? "Show recent"
                    : "View all"}

                  <Icon
                    name="arrow"
                    className="h-4 w-4"
                  />
                </button>
              )}
            </div>

            {/* EMPTY ORDER STATE */}

            {error ? <p className="p-5" role="alert">{error}</p> : loading && !mine.length ? <p className="p-5">Loading orders…</p> : mine.length === 0 ? (
              <div className="mx-5 mb-5 rounded-xl border border-dashed border-border bg-background/50 px-5 py-12 text-center">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-muted text-primary">
                  <Icon
                    name="bag"
                    className="h-8 w-8"
                  />
                </div>

                <h3 className="t-section mt-4 text-lg text-primary">
                  No orders yet
                </h3>

                <p className="t-desc mx-auto mt-2 max-w-xs text-sm text-muted-foreground">
                  Your food orders will appear here.
                  Start by exploring your campus
                  canteens.
                </p>

                <Link
                  href="/menu"
                  className="t-nav mt-5 inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-2.5 text-sm text-secondary-foreground hover:brightness-105"
                >
                  Browse menu

                  <Icon
                    name="arrow"
                    className="h-4 w-4"
                  />
                </Link>
              </div>
            ) : (
              <>
                {/* DESKTOP ORDER TABLE */}

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#f9ecdb] text-muted-foreground">
                      <tr>
                        <th className="t-nav px-6 py-3">
                          Order details
                        </th>

                        <th className="t-nav px-4 py-3">
                          Total
                        </th>

                        <th className="t-nav px-4 py-3">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border/50">
                      {displayedOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="transition hover:bg-background/40"
                        >
                          <td className="px-6 py-5">
                            <p className="t-food text-base text-primary">
                              {order.id}
                            </p>

                            <p className="t-nav mt-1 text-sm">
                              {order.canteenName ?? getCanteenName(
                                order.canteenId
                              )}
                            </p>

                            <p className="t-desc mt-1 text-sm text-muted-foreground">
                              {order.items}
                            </p>

                            <div className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
                              <Icon
                                name="location"
                                className="h-4 w-4 shrink-0 text-primary"
                              />

                              <span>
                                {order.dropOff}
                              </span>
                            </div>

                            {order.runner && (
                              <p className="t-desc mt-2 text-xs text-muted-foreground">
                                Runner: {order.runner}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-5 align-top">
                            <span className="t-price whitespace-nowrap text-lg text-primary">
                              ₱
                              {(order.totalAmount ?? order.subtotal + order.runnerFee).toFixed(2)}
                            </span>
                          </td>

                          <td className="px-4 py-5 align-top">
                            <div>
                              <StatusBadge status={order.status} />
                              {order.status === "Pending" && cancelButton(order.id)}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE ORDER CARDS */}

                <div className="space-y-3 px-4 pb-4 md:hidden">
                  {displayedOrders.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-xl border border-border/60 bg-background/30 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="t-food text-base text-primary">
                            {order.id}
                          </p>

                          <p className="t-nav mt-1 text-sm">
                            {order.canteenName ?? getCanteenName(
                              order.canteenId
                            )}
                          </p>
                        </div>

                        <div>
                          <StatusBadge status={order.status} />
                          {order.status === "Pending" && cancelButton(order.id)}
                        </div>
                      </div>

                      <p className="t-desc mt-3 text-sm text-muted-foreground">
                        {order.items}
                      </p>

                      <div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                        <Icon
                          name="location"
                          className="h-4 w-4 shrink-0 text-primary"
                        />

                        <span>{order.dropOff}</span>
                      </div>

                      {order.runner && (
                        <p className="t-desc mt-2 text-xs text-muted-foreground">
                          Runner: {order.runner}
                        </p>
                      )}

                      <div className="mt-4 border-t border-border/50 pt-3">
                        <p className="t-price text-lg text-primary">
                          ₱
                          {(order.totalAmount ?? order.subtotal + order.runnerFee).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border/50 px-6 py-4">
                  <p className="t-desc text-xs text-muted-foreground">
                    Showing {displayedOrders.length} of{" "}
                    {mine.length}{" "}
                    {mine.length === 1
                      ? "order"
                      : "orders"}
                  </p>
                </div>
              </>
            )}
          </section>
        </div>

        {/* ======================================= */}
        {/* RIGHT COLUMN                            */}
        {/* ======================================= */}

        <aside className="min-w-0 space-y-5">

          {/* ===================================== */}
          {/* CUSTOMER PROFILE CARD                 */}
          {/* ===================================== */}

          <section className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm">

            {/* Maroon profile cover */}

            <div
              className="relative h-24 overflow-hidden"
              style={{
                background:
                  "linear-gradient(115deg, #5a0d0d, #7a1414, #96391c)",
              }}
            >
              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 400 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 80 C130 20 220 120 400 40 L400 100 H0Z"
                  fill="#ffffff"
                  opacity=".07"
                />

                <path
                  d="M0 90 C150 70 230 110 400 70 L400 100 H0Z"
                  fill="#ffffff"
                  opacity=".05"
                />
              </svg>

              <span className="t-brand absolute left-5 top-4 text-lg text-secondary">
                PaddlerGo
              </span>
            </div>

            {/* Initial-based avatar and account information */}

            <div className="relative px-5 pb-5 text-center">
              <div className="relative mx-auto -mt-11 grid h-[88px] w-[88px] place-items-center overflow-hidden rounded-full border-4 border-white bg-secondary text-3xl font-bold text-primary shadow-sm">
                {initial}
              </div>

              <h2 className="t-section mt-3 break-words text-xl text-primary">
                {name}
              </h2>

              <p className="t-desc mt-1 text-sm text-muted-foreground">
                Customer Account
              </p>

              {user?.email && (
                <p className="t-desc mt-1 break-all text-xs text-muted-foreground">
                  {user.email}
                </p>
              )}

              <Link
                href="/profile"
                className="t-nav mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 px-4 py-2.5 text-sm text-primary transition hover:bg-background"
              >
                <Icon
                  name="user"
                  className="h-4 w-4"
                />

                View Profile

                <Icon
                  name="arrow"
                  className="ml-auto h-4 w-4"
                />
              </Link>
            </div>
          </section>

          {/* ===================================== */}
          {/* QUICK ACTIONS                         */}
          {/* ===================================== */}

          <section className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 text-primary">
              <Icon
                name="bolt"
                className="h-5 w-5"
              />

              <h2 className="t-section text-lg">
                Quick actions
              </h2>
            </div>

            <div className="mt-4 space-y-3">
              <Link
                href="/menu"
                className="t-nav flex items-center gap-3 rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground transition hover:brightness-105"
              >
                <Icon name="food" />

                Order food

                <Icon
                  name="arrow"
                  className="ml-auto h-4 w-4"
                />
              </Link>

              <button
                type="button"
                onClick={viewOrders}
                className="t-nav flex w-full items-center gap-3 rounded-xl border border-border bg-background/50 px-4 py-3 text-left text-sm text-primary transition hover:bg-muted"
              >
                <Icon name="orders" />

                View all orders

                <Icon
                  name="arrow"
                  className="ml-auto h-4 w-4"
                />
              </button>
            </div>
          </section>

          {/* ===================================== */}
          {/* CAMPUS CANTEENS                       */}
          {/* ===================================== */}

          <section className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 text-primary">
              <Icon
                name="store"
                className="h-5 w-5"
              />

              <h2 className="t-section text-lg">
                Campus canteens
              </h2>
            </div>

            <p className="t-desc mt-1 text-xs text-muted-foreground">
              Explore food around your campus.
            </p>

            <div className="mt-4 space-y-2">
              {activeCanteens.length === 0 && (
                <p className="t-desc py-3 text-sm text-muted-foreground">
                  No canteens are open right now.
                </p>
              )}

              {activeCanteens.map((canteen) => (
                <Link
                  key={canteen.id}
                  href={`/menu?q=${encodeURIComponent(
                    canteen.name
                  )}`}
                  className="group flex items-center gap-3 rounded-xl bg-background/60 p-3 transition hover:bg-muted"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f3dfc5] text-primary">
                    <Icon name="store" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="t-nav text-sm text-foreground">
                      {canteen.name}
                    </p>

                    <p className="t-desc mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {canteen.note}
                    </p>
                  </div>

                  <Icon
                    name="arrow"
                    className="h-4 w-4 shrink-0 text-primary transition group-hover:translate-x-0.5"
                  />
                </Link>
              ))}
            </div>

            <Link
              href="/menu"
              className="t-nav mt-4 flex items-center justify-center gap-2 text-sm text-primary hover:underline"
            >
              Browse all canteens

              <Icon
                name="arrow"
                className="h-4 w-4"
              />
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}

/* ============================================= */
/* MAIN CUSTOMER DASHBOARD PAGE                  */
/* ============================================= */

export default function CustomerDashboard() {
  return (
    <div className="flex min-h-screen flex-col bg-background">

      {/* EXISTING NAVIGATION */}

      <Navbar />

      {/* CUSTOMER ROLE PROTECTION */}

      <RoleGuard role="customer">
        <CustomerContent />
      </RoleGuard>

      {/* EXISTING FOOTER DESIGN */}

      <footer className="mt-4 bg-primary px-6 py-5 text-center text-sm text-primary-foreground/70">
        <span className="t-brand text-secondary">
          PaddlerGo
        </span>{" "}
        · Food ordering for the campus
      </footer>
    </div>
  );
}