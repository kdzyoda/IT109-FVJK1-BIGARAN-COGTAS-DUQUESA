"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/components/cart-provider";
import { Role, useAuth } from "@/components/auth-provider";

const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  vendor: "Vendor",
  runner: "Runner",
  admin: "Admin",
};

export function Navbar() {
  const { count } = useCart();
  const { user, ready, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The sidebar is only for signed-in users. Guests keep the top bar.
  const showSidebar = ready && !!user;

  function leave() {
    setOpen(false);
    signOut();
    router.push("/");
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const sideItems = user
    ? [
        { href: "/menu", label: "Menu", badge: count },
        { href: `/dashboard/${user.role}`, label: "Dashboard", badge: 0 },
        { href: "/profile", label: "Profile", badge: 0 },
      ]
    : [];

  // Top bar links (guests, phones and tablets)
  const links = (
    <>
      <Link href="/menu" className="t-nav flex items-center gap-2" onClick={() => setOpen(false)}>
        Menu
        {count > 0 && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{count}</span>
        )}
      </Link>

      {user ? (
        <>
          <Link href={`/dashboard/${user.role}`} className="t-nav" onClick={() => setOpen(false)}>
            Dashboard
          </Link>
          <Link href="/profile" className="t-nav" onClick={() => setOpen(false)}>
            Profile
          </Link>
          <span className="t-desc text-sm text-primary-foreground/70">
            {user.username} ({user.role})
          </span>
          <button
            className="t-nav w-fit rounded-lg border border-secondary/60 px-3 py-1.5 text-secondary hover:bg-secondary hover:text-secondary-foreground"
            onClick={leave}
          >
            Sign out
          </button>
        </>
      ) : (
        <>
          <Link href="/register" className="t-nav" onClick={() => setOpen(false)}>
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
      )}
    </>
  );

  return (
    <>
      {/* Desktop, signed in: floating side navigation (see globals.css) */}
      {showSidebar && user && (
        <aside
          className="app-sidebar fixed bottom-3 left-3 top-3 z-40 w-60 flex-col overflow-y-auto rounded-2xl text-primary-foreground shadow-2xl"
          style={{ background: "linear-gradient(180deg, #7a1414 0%, #5a0d0d 100%)" }}
        >
          <div className="px-6 pb-5 pt-7">
            <Link href="/" className="t-brand text-3xl text-secondary">
              PaddlerGo
            </Link>
          </div>

          <div className="mx-5 mb-5 border-b border-white/15 pb-5">
            <p className="t-nav truncate text-base">{user.name}</p>
            <p className="t-nav mt-1.5 text-xs uppercase tracking-widest text-secondary">
              {ROLE_LABEL[user.role]}
            </p>
          </div>

          <nav className="flex flex-1 flex-col gap-1 px-4">
            {sideItems.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                className={`t-nav relative flex items-center justify-between rounded-xl px-4 py-3 transition ${
                  isActive(it.href)
                    ? "bg-white/15 text-white"
                    : "text-primary-foreground/85 hover:bg-white/10 hover:text-primary-foreground"
                }`}
              >
                {isActive(it.href) && (
                  <span className="absolute bottom-2.5 left-0 top-2.5 w-0.75  rounded-full bg-secondary" />
                )}
                <span>{it.label}</span>
                {it.badge ? (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                    {it.badge}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>

          <div className="p-4">
            <button
              className="t-nav w-full rounded-xl border border-secondary/60 px-3 py-2.5 text-secondary hover:bg-secondary hover:text-secondary-foreground"
              onClick={leave}
            >
              Sign out
            </button>
          </div>
        </aside>
      )}

      {/* Top bar: guests, phones and tablets (hidden on desktop only when the sidebar shows) */}
      <header className="app-topbar sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/" className="t-brand text-2xl text-secondary">
            PaddlerGo
          </Link>

          <nav className="hidden items-center gap-5 md:flex">{links}</nav>

          <button
            className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>

        {open && (
          <nav className="flex flex-col gap-4 border-t border-white/10 bg-black/20 px-4 py-4 md:hidden">
            {links}
          </nav>
        )}
      </header>
    </>
  );
}