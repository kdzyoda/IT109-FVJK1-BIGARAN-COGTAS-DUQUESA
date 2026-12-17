"use client";
/* eslint-disable @next/next/no-img-element */

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { CartPanel } from "@/components/cart-panel";
import { useCart } from "@/components/cart-provider";
import { useMenu } from "@/components/menu-provider";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function MenuIcon({
  type,
  className = "h-6 w-6",
}: {
  type: "store" | "food" | "cart";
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
      {type === "store" && (
        <>
          <path d="M3 9l2-6h14l2 6" />
          <path d="M3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9Z" />
          <path d="M5 14v7h14v-7" />
          <path d="M9 21v-6h6v6" />
        </>
      )}

      {type === "food" && (
        <>
          <path d="M3 2v7a4 4 0 0 0 8 0V2" />
          <path d="M7 2v20" />
          <path d="M21 2c-4 0-6 4-6 8v3h6" />
          <path d="M21 2v20" />
        </>
      )}

      {type === "cart" && (
        <>
          <circle cx="9" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2 3h3l3 12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2l1-8H6" />
        </>
      )}
    </svg>
  );
}

function MenuContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { add } = useCart();
  const { canteens, items } = useMenu();

  const [picked, setPicked] = useState<number | null>(null);

  const query = (searchParams.get("q") ?? "").trim();
  const normalizedQuery = query.toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const active = canteens.filter((c) => c.active);

  const current =
    active.find((c) => c.id === picked)?.id ??
    active[0]?.id;

  const currentCanteen = active.find(
    (c) => c.id === current
  );

  const shown = items.filter((m) => {
    const canteen = active.find(
      (c) => c.id === m.canteenId
    );

    if (!canteen) return false;

    if (isSearching) {
      return (
        m.name.toLowerCase().includes(normalizedQuery) ||
        (m.desc ?? "").toLowerCase().includes(normalizedQuery) ||
        canteen.name.toLowerCase().includes(normalizedQuery)
      );
    }

    return m.canteenId === current;
  });

  function selectCanteen(id: number) {
    setPicked(id);

    if (isSearching) {
      router.replace("/menu", { scroll: false });
    }
  }

  function clearSearch() {
    router.replace("/menu", { scroll: false });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />

      <main className="relative isolate mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-8 lg:py-8">

        {/* CAMPUS CANTEENS */}

        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:px-6 sm:py-5">

          <div className="flex items-center gap-3">

            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f6e3cc] text-primary">
              <MenuIcon type="store" />
            </div>

            <div>
              <h1 className="t-section text-xl text-primary sm:text-2xl">
                Campus canteens
              </h1>

              <p className="t-desc mt-0.5 text-xs text-muted-foreground sm:text-sm">
                Choose your preferred campus canteen.
              </p>
            </div>

          </div>

          <div className="my-4 border-t border-border/70" />

          <div className="flex gap-3 overflow-x-auto pb-1 sm:flex-wrap">
            {active.map((c) => (
              <Button
                key={c.id}
                variant={
                  !isSearching && current === c.id
                    ? "default"
                    : "outline"
                }
                aria-pressed={
                  !isSearching && current === c.id
                }
                className={`t-nav h-10 shrink-0 rounded-full px-5 transition-colors ${
                  !isSearching && current === c.id
                    ? "border-primary bg-primary text-white hover:bg-[#5a0d0d]"
                    : "border-border bg-background text-foreground hover:bg-muted"
                }`}
                onClick={() => selectCanteen(c.id)}
              >
                {c.name}
              </Button>
            ))}
          </div>

          {!isSearching && currentCanteen && (
            <p className="t-desc mt-3 text-sm text-muted-foreground">
              {currentCanteen.note}
            </p>
          )}

          {active.length === 0 && (
            <p className="t-desc text-sm text-muted-foreground">
              No campus canteens are currently available.
            </p>
          )}

        </section>

        {/* SEARCH RESULTS */}

        {isSearching && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-4">
            <div>
              <h2 className="t-section text-lg text-primary">
                Search results for &quot;{query}&quot;
              </h2>

              <p className="t-desc mt-1 text-sm text-muted-foreground">
                {shown.length}{" "}
                {shown.length === 1 ? "item" : "items"} found
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={clearSearch}
            >
              Clear search
            </Button>
          </div>
        )}

        {/* FOOD MENU AND SHOPPING CART */}

        <section className="mt-7">

          <div className="mb-5 grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">
            <div className="flex items-center justify-between gap-3">

              <div className="flex items-center gap-3 text-primary">
                <MenuIcon
                  type="food"
                  className="h-7 w-7"
                />

                <h2 className="t-section text-2xl sm:text-[28px]">
                  {isSearching
                    ? "Matching food items"
                    : "Available menu"}
                </h2>
              </div>

              <span className="t-desc shrink-0 text-sm text-muted-foreground">
                {shown.length}{" "}
                {shown.length === 1 ? "item" : "items"}
              </span>

            </div>
          </div>

          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_350px]">

            <div className="min-w-0">

              {active.length === 0 && (
                <div className="rounded-2xl border border-border bg-white p-8 text-center">
                  <h3 className="t-section text-lg text-primary">
                    No canteens available
                  </h3>

                  <p className="t-desc mt-2 text-sm text-muted-foreground">
                    No canteens are open right now.
                    Please check again later.
                  </p>
                </div>
              )}

              {active.length > 0 && shown.length === 0 && (
                <div className="rounded-2xl border border-border bg-white p-8 text-center">
                  <h3 className="t-section text-lg text-primary">
                    {isSearching
                      ? "No matching food found"
                      : "No food items yet"}
                  </h3>

                  <p className="t-desc mt-2 text-sm text-muted-foreground">
                    {isSearching
                      ? "Try searching for another food or canteen."
                      : "This canteen has no items yet."}
                  </p>

                  {isSearching && (
                    <Button
                      variant="secondary"
                      className="mt-4"
                      onClick={clearSearch}
                    >
                      Browse menu
                    </Button>
                  )}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((m) => (
                  <Card
                    key={m.id}
                    className="group gap-0 overflow-hidden rounded-2xl border border-border/40 bg-white py-0 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <CardContent className="flex h-full flex-col p-0">

                      <div className="relative aspect-[16/11] overflow-hidden bg-muted">

                        <span className="absolute inset-0 grid place-items-center text-4xl">
                          🍽️
                        </span>

                        {m.image && (
                          <img
                            src={m.image}
                            alt={m.name}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className={`absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                              m.available ? "" : "opacity-50"
                            }`}
                          />
                        )}

                        {!m.available && (
                          <span className="t-nav absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
                            Sold out
                          </span>
                        )}

                      </div>

                      <div className="flex flex-1 flex-col p-4">

                        {isSearching && (
                          <p className="t-nav mb-1 text-xs text-primary">
                            {
                              active.find(
                                (c) => c.id === m.canteenId
                              )?.name
                            }
                          </p>
                        )}

                        <h3 className="t-food text-base leading-tight sm:text-lg">
                          {m.name}
                        </h3>

                        <p className="t-desc mt-2 min-h-10 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {m.desc}
                        </p>

                        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">

                          <span className="t-price text-xl text-primary">
                            ₱{m.price}
                          </span>

                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!m.available}
                            className="t-nav h-9 gap-1.5 rounded-lg px-3 text-xs"
                            onClick={() =>
                              add({
                                id: m.id,
                                canteenId: m.canteenId,
                                name: m.name,
                                price: m.price,
                              })
                            }
                          >
                            {m.available && (
                              <MenuIcon
                                type="cart"
                                className="h-4 w-4"
                              />
                            )}

                            {m.available
                              ? "Add to order"
                              : "Sold out"}
                          </Button>

                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div
              id="cart"
              className="min-w-0 scroll-mt-[210px] lg:sticky lg:top-[148px] lg:self-start"
            >
              <CartPanel />
            </div>

          </div>
        </section>
      </main>

      <footer className="bg-primary px-6 py-5 text-center text-sm text-primary-foreground/70">
        <span className="t-brand text-secondary">
          PaddlerGo
        </span>{" "}
        · Food ordering for the campus
      </footer>
    </div>
  );
}

// PREVENT MANAGEMENT ACCOUNTS FROM OPENING CUSTOMER MENU

function MenuAccess() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;

    if (user && user.role !== "customer") {
      router.replace(`/dashboard/${user.role}`);
    }
  }, [ready, user, router]);

  if (!ready || (user && user.role !== "customer")) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <p className="t-nav text-primary">
          Loading...
        </p>
      </div>
    );
  }

  return <MenuContent />;
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-background">
          <p className="t-nav text-primary">
            Loading menu...
          </p>
        </div>
      }
    >
      <MenuAccess />
    </Suspense>
  );
}