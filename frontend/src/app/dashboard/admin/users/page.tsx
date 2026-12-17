
"use client";

import { useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useMenu } from "@/components/menu-provider";
import { useOrders } from "@/components/orders-provider";

type UserRole = "Customer" | "Vendor" | "Runner";

type DirectoryUser = {
  id: string;
  name: string;
  role: UserRole;
  activity: string;
  canteenId?: number;
};

type Filter = "All users" | "Customers" | "Vendors" | "Runners";

const FILTERS: Filter[] = [
  "All users",
  "Customers",
  "Vendors",
  "Runners",
];

const ROLE_STYLES: Record<UserRole, string> = {
  Customer: "bg-blue-100 text-blue-800",
  Vendor: "bg-purple-100 text-purple-800",
  Runner: "bg-amber-100 text-amber-800",
};

// Temporary vendor account for frontend demonstration.
// Replace with registered users from Laravel when
// the admin user management API is available.

const DEMO_VENDORS: DirectoryUser[] = [
  {
    id: "vendor-1",
    name: "Vendor User",
    role: "Vendor",
    canteenId: 1,
    activity: "Menu and order management",
  },
];

function UsersContent() {
  const { orders } = useOrders();
  const { canteens } = useMenu();

  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<Filter>("All users");

  // CUSTOMERS

  const customerNames = Array.from(
    new Set(orders.map((o) => o.customer))
  );

  const customers: DirectoryUser[] =
    customerNames.map((name) => ({
      id: `customer-${name}`,
      name,
      role: "Customer",
      activity: `${
        orders.filter((o) => o.customer === name).length
      } orders`,
    }));

  // VENDORS

  const vendors = DEMO_VENDORS;

  // RUNNERS

  const runnerNames = Array.from(
    new Set(
      orders
        .map((o) => o.runner)
        .filter((name): name is string => Boolean(name))
    )
  );

  const runners: DirectoryUser[] =
    runnerNames.map((name) => ({
      id: `runner-${name}`,
      name,
      role: "Runner",
      activity: `${
        orders.filter((o) => o.runner === name).length
      } claimed orders`,
    }));

  // ALL USERS

  const users = [
    ...customers,
    ...vendors,
    ...runners,
  ];

  const stats = [
    {
      label: "Total recorded users",
      value: users.length,
    },
    {
      label: "Customers",
      value: customers.length,
    },
    {
      label: "Vendors",
      value: vendors.length,
    },
    {
      label: "Runners",
      value: runners.length,
    },
  ];

  // SEARCH AND FILTER

  const filteredUsers = users.filter((user) => {
    const canteenName =
      canteens.find((c) => c.id === user.canteenId)
        ?.name ?? "";

    const query = search.trim().toLowerCase();

    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query) ||
      canteenName.toLowerCase().includes(query);

    const matchesFilter =
      filter === "All users" ||
      (filter === "Customers" &&
        user.role === "Customer") ||
      (filter === "Vendors" &&
        user.role === "Vendor") ||
      (filter === "Runners" &&
        user.role === "Runner");

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-w-0 space-y-7">

      {/* STATISTICS CARDS */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="rounded-2xl border-border bg-white shadow-sm"
          >
            <CardContent className="space-y-3 p-5 sm:p-6">
              <p className="t-desc text-sm text-muted-foreground">
                {stat.label}
              </p>

              <p className="t-price text-3xl text-primary sm:text-4xl">
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* SECTION HEADING */}

      <section className="space-y-1">
        <h2 className="t-section text-2xl text-primary">
          User directory
        </h2>

        <p className="t-desc text-sm text-muted-foreground">
          View customers, vendors and runners in the
          campus ordering system.
        </p>

        <p className="text-xs text-muted-foreground">
          Preview data — not yet connected to the
          registered user directory.
        </p>
      </section>

      {/* SEARCH AND FILTERS */}

      <Card className="min-w-0 rounded-2xl bg-white shadow-sm">
        <CardContent className="min-w-0 space-y-3 p-4">

          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role or canteen..."
            className="h-11 rounded-xl bg-[#FDF0E0]"
          />

          <div className="flex w-full min-w-0 flex-nowrap gap-2 overflow-x-auto pb-1">

            {FILTERS.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={filter === tab}
                onClick={() => setFilter(tab)}
                className={`t-nav shrink-0 whitespace-nowrap rounded-xl px-5 py-3 text-sm transition-colors ${
                  filter === tab
                    ? "bg-primary text-white"
                    : "bg-[#FDF0E0] text-foreground hover:bg-[#F6E3CC]"
                }`}
              >
                {tab}
              </button>
            ))}

          </div>

        </CardContent>
      </Card>

      {/* USER DIRECTORY TABLE */}

      <Card className="min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm">
        <CardContent className="min-w-0 p-0">

          <div className="w-full overflow-x-auto">

            <table className="w-full min-w-[680px] text-left text-sm">

              <thead className="bg-[#FFF8EF] text-primary">
                <tr>
                  <th className="t-nav px-6 py-5">
                    Name
                  </th>

                  <th className="t-nav px-6 py-5">
                    Role
                  </th>

                  <th className="t-nav px-6 py-5">
                    Assigned canteen
                  </th>

                  <th className="t-nav px-6 py-5">
                    Activity
                  </th>
                </tr>
              </thead>

              <tbody>

                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-12 text-center text-muted-foreground"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-border/70 transition-colors last:border-0 hover:bg-[#FFF8EF]"
                    >

                      {/* USER NAME */}

                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDF0E0] font-semibold text-primary">
                            {user.name
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <span className="t-nav whitespace-nowrap">
                            {user.name}
                          </span>

                        </div>
                      </td>

                      {/* USER ROLE */}

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${ROLE_STYLES[user.role]}`}
                        >
                          {user.role}
                        </span>
                      </td>

                      {/* ASSIGNED CANTEEN */}

                      <td className="t-desc px-6 py-5">
                        {user.role === "Vendor"
                          ? canteens.find(
                              (c) =>
                                c.id === user.canteenId
                            )?.name ?? "Not assigned"
                          : "—"}
                      </td>

                      {/* ACTIVITY */}

                      <td className="t-desc whitespace-nowrap px-6 py-5">
                        {user.activity}
                      </td>

                    </tr>
                  ))
                )}

              </tbody>

            </table>

          </div>

          {/* TABLE FOOTER */}

          <div className="border-t border-border px-6 py-4">
            <p className="t-desc text-sm text-muted-foreground">
              Showing {filteredUsers.length} of{" "}
              {users.length} users
            </p>
          </div>

        </CardContent>
      </Card>

    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <DashboardShell
      role="admin"
      title="User management"
      subtitle="Monitor campus users and account activity"
    >
      <UsersContent />
    </DashboardShell>
  );
}
