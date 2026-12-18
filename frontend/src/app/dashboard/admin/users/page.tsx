
"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/components/auth-provider";
import { fetchAllPages } from "@/lib/api";

type UserRole = "Customer" | "Vendor" | "Runner";

type DirectoryUser = {
  id: number;
  name: string;
  username: string;
  is_active: boolean;
  role: "customer" | "vendor" | "deliveryperson";
  orders_count: number;
  delivery_jobs_count: number;
  canteens: { name: string }[];
};

const labels: Record<DirectoryUser["role"], UserRole> = {
  customer: "Customer", vendor: "Vendor", deliveryperson: "Runner",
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

function UsersContent() {
  const { token } = useAuth();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All users");
  const [records, setRecords] = useState<DirectoryUser[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchAllPages<DirectoryUser>("/api/admin/users", token)
      .then((data) => { if (active) setRecords(data); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [token]);

  if (error) return <p role="alert">{error}</p>;
  if (!records) return <p>Loading users…</p>;

  const users = records.map((user) => ({
    ...user,
    role: labels[user.role],
    canteenName: user.canteens.map((c) => c.name).join(", "),
    activity: !user.is_active ? "Deactivated"
      : user.role === "customer" ? user.orders_count + " orders"
      : user.role === "deliveryperson" ? user.delivery_jobs_count + " claimed orders"
      : user.canteens.length + " assigned canteens",
  }));

  const stats = [
    {
      label: "Total recorded users",
      value: users.length,
    },
    {
      label: "Customers",
      value: users.filter((u) => u.role === "Customer").length,
    },
    {
      label: "Vendors",
      value: users.filter((u) => u.role === "Vendor").length,
    },
    {
      label: "Runners",
      value: users.filter((u) => u.role === "Runner").length,
    },
  ];

  // SEARCH AND FILTER

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query) ||
      user.username.toLowerCase().includes(query) ||
      user.canteenName.toLowerCase().includes(query);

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
                            <small className="block text-muted-foreground">@{user.username}</small>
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
                          ? user.canteenName || "Not assigned"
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
