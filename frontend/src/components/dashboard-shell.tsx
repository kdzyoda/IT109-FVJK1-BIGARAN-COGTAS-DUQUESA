"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { PageBanner } from "@/components/page-banner";
import { RoleGuard } from "@/components/role-guard";
import type { Role } from "@/components/auth-provider";

export function DashboardShell({
  role,
  title,
  subtitle,
  children,
}: {
  role: Role;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isCustomer = role === "customer";
  const isVendor = role === "vendor";
  const isRunner = role === "runner";
  const isAdmin = role === "admin";

  const isVendorDashboard =
    isVendor && pathname === "/dashboard/vendor";

  const isRunnerDashboard =
    isRunner && pathname === "/dashboard/runner";

  const useRoundedBanner =
    isAdmin ||
    (isVendor && !isVendorDashboard) ||
    (isRunner && !isRunnerDashboard);

  return (
    <div className="flex min-h-screen flex-col">

      <Navbar />

      {useRoundedBanner && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-8">

          <div className="overflow-hidden rounded-2xl shadow-sm">
            <PageBanner
              title={title}
              subtitle={subtitle}
            />
          </div>

        </div>
      )}

      {isCustomer && (
        <PageBanner
          title={title}
          subtitle={subtitle}
        />
      )}

      <RoleGuard role={role}>
        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-8">

          {children}

        </main>
      </RoleGuard>

      <footer className="bg-primary px-6 py-5 text-center text-sm text-primary-foreground/70">
        <span className="t-brand text-secondary">
          PaddlerGo
        </span>{" "}
        · Food ordering for the campus
      </footer>

    </div>
  );
}