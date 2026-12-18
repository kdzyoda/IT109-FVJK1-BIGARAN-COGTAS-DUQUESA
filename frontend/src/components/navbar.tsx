"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/components/cart-provider";
import { useAuth } from "@/components/auth-provider";
import type { Role } from "@/components/auth-provider";

const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  vendor: "Vendor",
  runner: "Runner",
  admin: "Admin",
};

type IconName =
  | "dashboard"
  | "menu"
  | "orders"
  | "user"
  | "users"
  | "store"
  | "wallet"
  | "pickup"
  | "delivery"
  | "cart"
  | "search"
  | "chevron"
  | "logout"
  | "hamburger"
  | "close";

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
};

function BrandLogo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="PaddlerGo home"
      className="inline-flex shrink-0 items-center"
    >
      <Image
        src="/paddlergo-logon.png"
        alt="PaddlerGo"
        width={240}
        height={80}
        priority
        className={
          compact
            ? "h-12 w-auto max-w-[200px] object-contain"
            : "h-12 w-auto object-contain sm:h-14"
        }
      />
    </Link>
  );
}

function NavIcon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),

    menu: (
      <>
        <path d="M3 2v7a4 4 0 0 0 8 0V2" />
        <path d="M7 2v20" />
        <path d="M21 2c-4 0-6 4-6 8v3h6" />
        <path d="M21 2v20" />
      </>
    ),

    orders: (
      <>
        <rect x="5" y="4" width="14" height="18" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="M9 11h6M9 15h6M9 19h4" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 22v-2a8 8 0 0 1 16 0v2Z" />
      </>
    ),

    users: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-3a7 7 0 0 1 14 0v3" />
        <path d="M17 3a4 4 0 0 1 0 8M19 14a6 6 0 0 1 3 5v2" />
      </>
    ),

    store: (
      <>
        <path d="M3 9l2-6h14l2 6" />
        <path d="M3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9Z" />
        <path d="M5 14v7h14v-7M9 21v-6h6v6" />
      </>
    ),

    wallet: (
      <>
        <rect x="3" y="5" width="18" height="15" rx="2" />
        <path d="M21 10h-6a3 3 0 0 0 0 6h6" />
        <path d="M16 13h.01" />
      </>
    ),

    pickup: (
      <>
        <path d="M4 7h16l1 14H3L4 7Z" />
        <path d="M8 7V5a4 4 0 0 1 8 0v2" />
      </>
    ),

    delivery: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    cart: (
      <>
        <circle cx="9" cy="21" r="1" />
        <circle cx="19" cy="21" r="1" />
        <path d="M2 3h3l3 12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2l1-8H6" />
      </>
    ),

    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),

    chevron: <path d="m6 9 6 6 6-6" />,

    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      </>
    ),

    hamburger: <path d="M4 6h16M4 12h16M4 18h16" />,

    close: <path d="m6 6 12 12M18 6 6 18" />,
  };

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
      {paths[name]}
    </svg>
  );
}

const customerItems: NavItem[] = [
  { href: "/menu", label: "Menu", icon: "menu" },
  {
    href: "/dashboard/customer",
    label: "Dashboard",
    icon: "dashboard",
  },
  { href: "/profile", label: "Profile", icon: "user" },
];

const vendorItems: NavItem[] = [
  {
    href: "/dashboard/vendor",
    label: "Dashboard",
    icon: "dashboard",
  },
  {
    href: "/dashboard/vendor/orders",
    label: "Orders",
    icon: "orders",
  },
  {
    href: "/dashboard/vendor/menu",
    label: "Menu Management",
    icon: "menu",
  },
  { href: "/profile", label: "Profile", icon: "user" },
];

const runnerItems: NavItem[] = [
  {
    href: "/dashboard/runner",
    label: "Dashboard",
    icon: "dashboard",
  },
  {
    href: "/dashboard/runner/pickups",
    label: "Available Pickups",
    icon: "pickup",
  },
  {
    href: "/dashboard/runner/deliveries",
    label: "My Deliveries",
    icon: "delivery",
  },
  { href: "/profile", label: "Profile", icon: "user" },
];

const adminItems: NavItem[] = [
  {
    href: "/dashboard/admin",
    label: "Dashboard",
    icon: "dashboard",
  },
  {
    href: "/dashboard/admin/canteens",
    label: "Canteens",
    icon: "store",
  },
  {
    href: "/dashboard/admin/users",
    label: "Users",
    icon: "users",
  },
  {
    href: "/dashboard/admin/orders",
    label: "Orders",
    icon: "orders",
  },
  {
    href: "/dashboard/admin/payouts",
    label: "Payouts",
    icon: "wallet",
  },
];

function SearchForm({
  initialQuery = "",
}: {
  initialQuery?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialQuery);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();

    const query = search.trim();

    router.push(
      query
        ? `/menu?q=${encodeURIComponent(query)}`
        : "/menu"
    );
  }

  return (
    <form
      onSubmit={handleSearch}
      className="relative my-3 w-full md:my-0 md:max-w-[440px]"
    >
      <button
        type="submit"
        aria-label="Search"
        className="absolute left-4 top-1/2 -translate-y-1/2 text-primary"
      >
        <NavIcon name="search" />
      </button>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search food and canteens"
        aria-label="Search food and canteens"
        className="t-desc h-11 w-full rounded-full bg-[#f6e3cc] pl-12 pr-4 text-sm outline-none focus:ring-1 focus:ring-primary"
      />
    </form>
  );
}

function CustomerSearch() {
  const params = useSearchParams();
  const query = params.get("q") ?? "";

  return <SearchForm key={query} initialQuery={query} />;
}

export function Navbar() {
  const { count } = useCart();
  const { user, ready, signOut } = useAuth();

  const router = useRouter();
  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const isCustomer = ready && user?.role === "customer";
  const isVendor = ready && user?.role === "vendor";
  const isRunner = ready && user?.role === "runner";
  const isAdmin = ready && user?.role === "admin";

  const navigationItems = isVendor
    ? vendorItems
    : isRunner
      ? runnerItems
      : isAdmin
        ? adminItems
        : customerItems;

  const homeHref =
    user && user.role !== "customer"
      ? `/dashboard/${user.role}`
      : "/menu";

  const accountLink = isVendor
    ? "/dashboard/vendor/orders"
    : isRunner
      ? "/dashboard/runner/deliveries"
      : "/dashboard/customer";

  const accountLabel = isVendor
    ? "Manage orders"
    : isRunner
      ? "My deliveries"
      : "My orders";

  function isActive(href: string) {
    if (/^\/dashboard\/[^/]+$/.test(href)) {
      return pathname === href;
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  async function leave() {
    setOpen(false);
    setAccountOpen(false);
    await signOut();
    router.push("/");
  }

  // ADMIN NAVIGATION

  if (isAdmin && user) {
    return (
      <>
        <aside
          className="app-sidebar fixed bottom-3 left-3 top-3 z-40 w-60 flex-col overflow-y-auto rounded-2xl text-white shadow-xl"
          style={{
            background:
              "linear-gradient(180deg, #7A1414 0%, #5A0D0D 100%)",
          }}
        >
          <div className="px-5 pb-6 pt-7">
            <BrandLogo href="/dashboard/admin" compact />
          </div>

          <div className="mx-5 mb-6 border-b border-white/15 pb-5">
            <p className="t-nav truncate text-base">
              {user.name}
            </p>

            <p className="t-nav mt-2 text-xs uppercase tracking-widest text-secondary">
              Administrator
            </p>
          </div>

          <p className="mb-3 px-6 text-[11px] font-semibold uppercase tracking-widest text-white/50">
            Management
          </p>

          <nav
            aria-label="Admin navigation"
            className="flex flex-1 flex-col gap-2 px-4"
          >
            {adminItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={
                  isActive(item.href) ? "page" : undefined
                }
                className={`t-nav relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                  isActive(item.href)
                    ? "bg-white/15 text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {isActive(item.href) && (
                  <span className="absolute bottom-2 left-0 top-2 w-1 rounded-full bg-secondary" />
                )}

                <NavIcon name={item.icon} />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="p-4">
            <button
              type="button"
              onClick={leave}
              className="t-nav flex w-full items-center justify-center gap-2 rounded-xl border border-secondary/60 px-4 py-3 text-secondary transition hover:bg-secondary hover:text-secondary-foreground"
            >
              <NavIcon name="logout" />
              Sign out
            </button>
          </div>
        </aside>

        {/* ADMIN MOBILE HEADER */}

        <header className="app-topbar sticky top-0 z-50 bg-primary text-white shadow-sm">
          <div className="flex items-center justify-between px-4 py-3 sm:px-8">
            <BrandLogo href="/dashboard/admin" />

            <button
              type="button"
              aria-label="Toggle navigation"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
              className="grid h-10 w-10 place-items-center rounded-lg bg-white/10"
            >
              <NavIcon name={open ? "close" : "hamburger"} />
            </button>
          </div>

          {open && (
            <nav className="space-y-1 border-t border-white/10 px-4 py-4">
              {adminItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`t-nav flex items-center gap-3 rounded-xl px-4 py-3 ${
                    isActive(item.href)
                      ? "bg-white/15 text-secondary"
                      : "text-white"
                  }`}
                >
                  <NavIcon name={item.icon} />
                  {item.label}
                </Link>
              ))}

              <button
                type="button"
                onClick={leave}
                className="t-nav flex w-full items-center gap-3 rounded-xl px-4 py-3 text-secondary"
              >
                <NavIcon name="logout" />
                Sign out
              </button>
            </nav>
          )}
        </header>
      </>
    );
  }

  // CUSTOMER, VENDOR AND RUNNER HEADER

  if ((isCustomer || isVendor || isRunner) && user) {
    return (
      <header
        className={`${
          isVendor
            ? "vendor-topbar"
            : isRunner
              ? "runner-topbar"
              : "customer-topbar"
        } sticky top-0 z-50 w-full shadow-sm`}
      >
        <div className="bg-primary text-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-[72px] sm:px-8">

            <BrandLogo href={homeHref} />

            <div className="flex items-center gap-3 sm:gap-6">
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  aria-label="Account menu"
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="t-nav flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/10"
                >
                  <NavIcon name="user" />

                  <span className="hidden max-w-40 truncate text-sm sm:inline">
                    {user.name}
                  </span>

                  <NavIcon
                    name="chevron"
                    className="h-4 w-4"
                  />
                </button>

                {accountOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close account menu"
                      className="fixed inset-0 z-40 cursor-default"
                      onClick={() => setAccountOpen(false)}
                    />

                    <div className="absolute right-0 top-full z-50 mt-3 w-60 overflow-hidden rounded-xl border border-border bg-white text-foreground shadow-xl">

                      <div className="border-b border-border bg-background p-4">
                        <p className="t-nav text-primary">
                          {user.name}
                        </p>

                        <p className="t-desc mt-1 text-xs text-muted-foreground">
                          {ROLE_LABEL[user.role]} account
                        </p>
                      </div>

                      <div className="p-2">
                        <Link
                          href="/profile"
                          onClick={() => setAccountOpen(false)}
                          className="t-nav flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-background"
                        >
                          <NavIcon name="user" />
                          My profile
                        </Link>

                        <Link
                          href={accountLink}
                          onClick={() => setAccountOpen(false)}
                          className="t-nav flex items-center gap-3 rounded-lg p-3 text-sm hover:bg-background"
                        >
                          <NavIcon name="orders" />
                          {accountLabel}
                        </Link>

                        <button
                          type="button"
                          onClick={leave}
                          className="t-nav flex w-full items-center gap-3 rounded-lg p-3 text-left text-sm text-primary hover:bg-background"
                        >
                          <NavIcon name="logout" />
                          Sign out
                        </button>
                      </div>

                    </div>
                  </>
                )}
              </div>

              {isCustomer && (
                <>
                  <div className="h-7 w-px bg-white/40" />

                  <Link
                    href="/menu#cart"
                    aria-label={`Shopping cart, ${count} items`}
                    className="relative flex h-10 w-10 items-center justify-center"
                  >
                    <NavIcon
                      name="cart"
                      className="h-7 w-7"
                    />

                    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-xs font-bold text-primary">
                      {count}
                    </span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="border-b border-border bg-[#fff8ef]">
          <div className="mx-auto flex max-w-7xl min-w-0 flex-col px-4 sm:px-8 md:flex-row md:items-center md:justify-between md:gap-6">

            <nav
              aria-label="Main navigation"
              className="flex h-14 min-w-0 items-stretch gap-4 overflow-x-auto sm:gap-8"
            >
              {navigationItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    isActive(item.href) ? "page" : undefined
                  }
                  onClick={() => setAccountOpen(false)}
                  className={`t-nav relative flex shrink-0 items-center gap-2 whitespace-nowrap px-1 text-sm sm:px-3 sm:text-base ${
                    isActive(item.href)
                      ? "text-primary"
                      : "text-foreground hover:text-primary"
                  }`}
                >
                  <NavIcon name={item.icon} />
                  {item.label}

                  {isActive(item.href) && (
                    <span className="absolute inset-x-0 bottom-1 h-[3px] rounded-full bg-primary" />
                  )}
                </Link>
              ))}
            </nav>

            {isCustomer && pathname === "/menu" && (
              <Suspense fallback={<SearchForm />}>
                <CustomerSearch />
              </Suspense>
            )}

          </div>
        </div>
      </header>
    );
  }

  // GUEST NAVIGATION

  const guestLinks = (
    <>
      <Link
        href="/menu"
        className="t-nav"
        onClick={() => setOpen(false)}
      >
        Menu
      </Link>

      <Link
        href="/register"
        className="t-nav"
        onClick={() => setOpen(false)}
      >
        Register
      </Link>

      <Link
        href="/login"
        className={buttonVariants({ variant: "secondary" })}
        onClick={() => setOpen(false)}
      >
        Sign in
      </Link>
    </>
  );

  return (
    <header className="app-topbar sticky top-0 z-40 bg-primary text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8">

        <BrandLogo />

        <nav className="hidden items-center gap-5 md:flex">
          {guestLinks}
        </nav>

        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 md:hidden"
        >
          <NavIcon name={open ? "close" : "hamburger"} />
        </button>

      </div>

      {open && (
        <nav className="flex flex-col gap-4 border-t border-white/10 px-4 py-4 md:hidden">
          {guestLinks}
        </nav>
      )}
    </header>
  );
}