"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CaptchaValue,
  MathCaptcha,
} from "@/components/math-captcha";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { useOrders } from "@/components/orders-provider";
import { DELIVERY_FEE } from "@/lib/menu-data";

const DROP_OFF_RE = /^[A-Za-z0-9 .,#'-]{3,60}$/;

const newOrderId = () =>
  `PG-${Date.now().toString().slice(-6)}`;

function CartIcon({
  className = "h-6 w-6",
}: {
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
      <circle cx="9" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2 3h3l3 12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2l1-8H6" />
    </svg>
  );
}

function EmptyCart() {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center px-4 py-8 text-center">
      <div className="relative mb-5">
        <CartIcon className="h-16 w-16 text-primary" />

        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="absolute -right-6 -top-3 h-9 w-9 text-secondary"
          aria-hidden="true"
        >
          <path
            d="M8 13L12 3M17 19L27 12M21 28H33"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <h3 className="t-section text-lg text-foreground">
        Your cart is empty.
      </h3>

      <p className="t-desc mt-2 text-sm text-muted-foreground">
        Add something tasty!
      </p>
    </div>
  );
}

export function CartPanel() {
  const router = useRouter();

  const { user } = useAuth();

  const {
    lines,
    count,
    subtotal,
    increase,
    decrease,
    clear,
  } = useCart();

  const { addOrder } = useOrders();

  const [dropOff, setDropOff] = useState("");
  const [dropOffError, setDropOffError] = useState("");

  const [captcha, setCaptcha] = useState<CaptchaValue>({
    token: "",
    answer: "",
    ok: false,
  });

  const [resetKey, setResetKey] = useState(0);
  const [placing, setPlacing] = useState(false);

  const total =
    subtotal + (count > 0 ? DELIVERY_FEE : 0);

  function placeOrder() {
    if (
      !user ||
      user.role !== "customer" ||
      !lines.length ||
      placing
    ) {
      return;
    }

    if (!DROP_OFF_RE.test(dropOff.trim())) {
      setDropOffError(
        "Enter your building and room (3-60 letters, numbers or . , # ' -)."
      );
      return;
    }

    setDropOffError("");

    if (!captcha.ok) {
      toast.error("Please answer the CAPTCHA correctly.");
      return;
    }

    setPlacing(true);

    const id = newOrderId();

    // New orders wait for vendor acceptance.
    addOrder({
      id,
      customer: user.name,
      canteenId: lines[0].canteenId,
      items: lines
        .map((l) => `${l.qty}× ${l.name}`)
        .join(", "),
      subtotal,
      runnerFee: DELIVERY_FEE,
      dropOff: dropOff.trim(),
      status: "Pending",
    });

    clear();
    setDropOff("");
    setResetKey((k) => k + 1);
    setPlacing(false);

    toast.success(
      `Order ${id} placed! Waiting for vendor acceptance.`
    );

    router.push("/dashboard/customer");
  }

  return (
    <aside className="h-fit overflow-hidden rounded-2xl bg-primary p-1 shadow-md">

      {/* MAROON CART HEADER */}

      <div className="flex items-center gap-3 px-5 py-4 text-white">
        <CartIcon className="h-7 w-7" />

        <h2 className="t-section text-xl">
          Your order ({count})
        </h2>
      </div>

      {/* WHITE CART CONTENT */}

      <div className="rounded-xl bg-white text-foreground">
        {lines.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="p-4 sm:p-5">

            {/* CART ITEMS */}

            <ul className="divide-y divide-border/60">
              {lines.map((l) => (
                <li
                  key={l.id}
                  className="flex items-center justify-between gap-3 py-4 first:pt-0"
                >
                  <div className="min-w-0">
                    <p className="t-food text-sm">
                      {l.name}
                    </p>

                    <p className="t-desc mt-1 text-xs text-muted-foreground">
                      ₱{l.price} each
                    </p>

                    <p className="t-price mt-1 text-sm text-primary">
                      ₱{l.price * l.qty}
                    </p>
                  </div>

                  {/* QUANTITY CONTROLS */}

                  <div className="flex shrink-0 items-center gap-1 rounded-lg bg-background p-1">
                    <Button
                      size="icon-sm"
                      variant="outline"
                      aria-label={`Decrease ${l.name} quantity`}
                      className="border-border bg-white text-primary"
                      onClick={() => decrease(l.id)}
                    >
                      −
                    </Button>

                    <span className="t-nav w-5 text-center text-sm">
                      {l.qty}
                    </span>

                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={`Increase ${l.name} quantity`}
                      onClick={() => increase(l.id)}
                    >
                      +
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {/* ORDER SUMMARY */}

            <div className="mt-3 space-y-3 rounded-xl bg-background p-4 text-sm">
              <div className="flex justify-between">
                <span className="t-desc text-muted-foreground">
                  Food subtotal
                </span>

                <span className="t-nav">
                  ₱{subtotal}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="t-desc text-muted-foreground">
                  Runner fee
                </span>

                <span className="t-nav">
                  ₱{DELIVERY_FEE}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="t-section">
                  Total
                </span>

                <span className="t-price text-2xl text-primary">
                  ₱{total}
                </span>
              </div>
            </div>

            {/* CHECKOUT */}

            {!user ? (
              <Link
                href="/login"
                className={
                  buttonVariants({
                    variant: "secondary",
                  }) + " mt-5 w-full rounded-xl"
                }
              >
                Sign in to order
              </Link>
            ) : user.role !== "customer" ? (
              <p className="t-desc mt-5 text-sm text-primary">
                Only customers can place orders.
              </p>
            ) : (
              <>

                {/* MANUAL CAMPUS DELIVERY ADDRESS */}

                <div className="mt-5 space-y-2">
                  <Label
                    htmlFor="dropoff"
                    className="t-nav text-primary"
                  >
                    Drop-off (building / room)
                  </Label>

                  <Input
                    id="dropoff"
                    value={dropOff}
                    onChange={(e) => {
                      setDropOff(e.target.value);

                      if (dropOffError) {
                        setDropOffError("");
                      }
                    }}
                    placeholder="e.g. CCIS Building, Room 204"
                    className="h-11 rounded-lg border-border bg-background text-foreground"
                    maxLength={60}
                    aria-invalid={!!dropOffError}
                  />

                  {dropOffError && (
                    <p className="text-xs text-destructive">
                      {dropOffError}
                    </p>
                  )}
                </div>

                {/* CAPTCHA */}

                <div className="mt-4 rounded-xl border border-border bg-background p-3">
                  <MathCaptcha
                    resetKey={resetKey}
                    onChange={setCaptcha}
                  />
                </div>

                {/* PLACE ORDER */}

                <Button
                  className="mt-5 h-11 w-full rounded-xl"
                  variant="secondary"
                  disabled={placing}
                  onClick={placeOrder}
                >
                  {placing
                    ? "Placing order..."
                    : "Place order"}
                </Button>
              </>
            )}

            {/* CLEAR CART */}

            <Button
              className="mt-2 w-full rounded-xl text-primary hover:bg-background hover:text-primary"
              variant="ghost"
              onClick={() => {
                clear();
                toast.info("Cart cleared");
              }}
            >
              Clear cart
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}