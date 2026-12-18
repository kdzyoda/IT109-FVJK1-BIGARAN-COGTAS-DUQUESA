
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  CaptchaValue,
  MathCaptcha,
} from "@/components/math-captcha";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { apiRequest } from "@/lib/api";
import { useOrders } from "@/components/orders-provider";
import { DeliveryAddressForm, type UserAddress } from "@/components/delivery-address-form";

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type CheckoutResponse = {
  success: boolean;
  message: string;
  checkout_url: string | null;
  data: {
    id: number;
    order_number: string;
    status: string;
  };
};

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

  const { user, token, ready } = useAuth();

  const {
    lines,
    count,
    subtotal,
    deliveryFee,
    increase,
    decrease,
    clear,
    refresh,
    loading,
  } = useCart();

  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [addressLoading, setAddressLoading] = useState(true);

  const { refreshOrders } = useOrders();
  const [addingAddress, setAddingAddress] = useState(false);
  const [captcha, setCaptcha] = useState<CaptchaValue | null>(null);
  const [placing, setPlacing] = useState(false);

  const total =
    subtotal + (count > 0 ? deliveryFee : 0);

  useEffect(() => {
    if (!ready || !token || user?.role !== "customer") {
      return;
    }

    let active = true;

    async function loadAddresses() {
      try {
        const response = await apiRequest<
          ApiResponse<UserAddress[]>
        >("/api/addresses", { token });

        if (!active) return;

        setAddresses(response.data);

        const defaultAddress = response.data.find(
          (address) => address.is_default
        );

        setSelectedAddress(
          String(defaultAddress?.id ?? response.data[0]?.id ?? "")
        );
      } catch (error) {
        if (active) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load delivery addresses."
          );
        }
      } finally {
        if (active) setAddressLoading(false);
      }
    }

    void loadAddresses();

    return () => {
      active = false;
    };
  }, [ready, token, user?.role]);

  async function placeOrder() {
    if (
      !token ||
      !user ||
      user.role !== "customer" ||
      !lines.length ||
      placing ||
      loading
    ) {
      return;
    }

    if (!selectedAddress) {
      toast.error("Please select a delivery address.");
      return;
    }

    if (!captcha) {
      toast.error("Please answer the CAPTCHA correctly.");
      return;
    }

    setPlacing(true);

    try {
      const response = await apiRequest<CheckoutResponse>(
        "/api/orders/checkout",
        {
          method: "POST",
          token,
          body: {
            ...captcha,
            user_address_id: Number(selectedAddress),
          },
        }
      );

      // Laravel has already cleared the database cart.
      await Promise.all([refresh(), refreshOrders()]);
      setCaptcha(null);

      toast.success(
        `Order ${response.data.order_number} placed successfully!`
      );

      // Redirect to PayMongo when payment is configured.
      if (response.checkout_url) {
        window.location.assign(response.checkout_url);
        return;
      }

      router.push("/dashboard/customer");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to place your order."
      );
    } finally {
      setPlacing(false);
    }
  }

  return (
    <aside className="h-fit overflow-hidden rounded-2xl bg-primary p-1 shadow-md">

      {/* CART HEADER */}

      <div className="flex items-center gap-3 px-5 py-4 text-white">
        <CartIcon className="h-7 w-7" />

        <h2 className="t-section text-xl">
          Your order ({count})
        </h2>
      </div>

      {/* CART CONTENT */}

      <div className="rounded-xl bg-white text-foreground">

        {loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading your cart...
          </div>
        ) : lines.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="p-4 sm:p-5">

            {/* CART ITEMS */}

            <ul className="divide-y divide-border/60">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className="flex items-center justify-between gap-3 py-4 first:pt-0"
                >
                  <div className="min-w-0">
                    <p className="t-food text-sm">
                      {line.name}
                    </p>

                    <p className="t-desc mt-1 text-xs text-muted-foreground">
                      ₱{line.price.toFixed(2)} each
                    </p>

                    <p className="t-price mt-1 text-sm text-primary">
                      ₱{(line.price * line.qty).toFixed(2)}
                    </p>

                    {!line.available && (
                      <p className="mt-1 text-xs text-destructive">
                        Currently unavailable
                      </p>
                    )}
                  </div>

                  {/* QUANTITY CONTROLS */}

                  <div className="flex shrink-0 items-center gap-1 rounded-lg bg-background p-1">
                    <Button
                      size="icon-sm"
                      variant="outline"
                      aria-label={`Decrease ${line.name} quantity`}
                      className="border-border bg-white text-primary"
                      disabled={placing}
                      onClick={() => void decrease(line.id)}
                    >
                      −
                    </Button>

                    <span className="t-nav w-5 text-center text-sm">
                      {line.qty}
                    </span>

                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={`Increase ${line.name} quantity`}
                      disabled={placing || !line.available}
                      onClick={() => void increase(line.id)}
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
                  ₱{subtotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="t-desc text-muted-foreground">
                  Runner fee
                </span>

                <span className="t-nav">
                  ₱{deliveryFee.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="t-section">
                  Total
                </span>

                <span className="t-price text-2xl text-primary">
                  ₱{total.toFixed(2)}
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

                {/* SAVED DELIVERY ADDRESS */}

                <div className="mt-5 space-y-2">
                  <label
                    htmlFor="delivery-address"
                    className="t-nav text-sm text-primary"
                  >
                    Delivery address
                  </label>

                  {addressLoading ? (
                    <p className="text-sm text-muted-foreground">
                      Loading saved addresses...
                    </p>
                  ) : addresses.length > 0 ? (
                    <>
                      <select
                        id="delivery-address"
                        value={selectedAddress}
                        onChange={(event) =>
                          setSelectedAddress(event.target.value)
                        }
                        className="h-12 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"
                      >
                        {addresses.map((address) => (
                          <option
                            key={address.id}
                            value={address.id}
                          >
                            {address.label}
                            {address.is_default ? " (Default)" : ""}
                          </option>
                        ))}
                      </select>

                      {(() => {
                        const address = addresses.find(
                          (item) =>
                            String(item.id) === selectedAddress
                        );

                        if (!address) return null;

                        return (
                          <div className="rounded-lg border border-border bg-background p-3 text-xs">
                            <p className="font-semibold">
                              {address.recipient_name}
                            </p>

                            <p className="mt-1 text-muted-foreground">
                              {address.campus_location?.name ??
                                "Campus location"}
                              {" - "}
                              {address.address_details}
                            </p>

                            <p className="mt-1 text-muted-foreground">
                              {address.contact_number}
                            </p>

                            {address.delivery_instructions && (
                              <p className="mt-1 text-muted-foreground">
                                Instructions: {address.delivery_instructions}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    <div className="rounded-lg border border-dashed border-border bg-background p-4">
                      <p className="text-sm font-medium text-foreground">
                        No saved delivery addresses.
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Add a delivery address before placing your order.
                      </p>
                    </div>
                  )}
                </div>

                {addingAddress ? (
                  <DeliveryAddressForm
                    onCancel={() => setAddingAddress(false)}
                    onSave={(address) => {
                      setAddresses((previous) => [address, ...previous.map((item) =>
                        address.is_default ? { ...item, is_default: false } : item
                      )]);
                      setSelectedAddress(String(address.id));
                      setAddingAddress(false);
                      toast.success("Delivery address saved");
                    }}
                  />
                ) : (
                  <Button variant="outline" className="mt-2 w-full" disabled={placing || addressLoading}
                    onClick={() => setAddingAddress(true)}>Add delivery address</Button>
                )}

                {/* CAPTCHA */}

                <div className="mt-4 rounded-xl border border-border bg-background p-3">
                  <MathCaptcha
                    onChange={setCaptcha}
                  />
                </div>

                {/* PLACE ORDER */}

                <Button
                  className="mt-5 h-11 w-full rounded-xl"
                  variant="secondary"
                  disabled={
                    placing ||
                    loading ||
                    addressLoading ||
                    addingAddress ||
                    !captcha ||
                    !addresses.length ||
                    !selectedAddress ||
                    lines.some((line) => !line.available)
                  }
                  onClick={() => void placeOrder()}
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
              disabled={placing}
              onClick={() => void clear()}
            >
              Clear cart
            </Button>
          </div>
        )}
      </div>
    </aside>
  );
}
