"use client";

import { PayoutRecords } from "@/components/payout-records";
import { DashboardShell } from "@/components/dashboard-shell";
import { useOrders } from "@/components/orders-provider";
import { useMenu } from "@/components/menu-provider";

function money(value: number) {
  return `₱${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function PayoutsContent() {
  const { orders } = useOrders();
  const { canteens } = useMenu();

  const delivered = orders.filter(
    (o) => o.status === "Delivered"
  );

  const claimed = orders.filter((o) => o.runner);

  const vendorTotal = delivered.reduce(
    (sum, o) => sum + o.subtotal,
    0
  );

  const runnerTotal = delivered
    .filter((o) => o.runner)
    .reduce((sum, o) => sum + o.runnerFee, 0);

  const runners = Array.from(
    new Set(claimed.map((o) => o.runnerId))
  ).map((id) => {
    const mine = claimed.filter((o) => o.runnerId === id);
    const name = mine[0].runner;

    const completed = mine.filter(
      (o) => o.status === "Delivered"
    );

    return {
      id,
      name,
      claimed: mine.length,
      completed: completed.length,
      rate: Math.round(
        (completed.length / mine.length) * 100
      ),
      earnings: completed.reduce(
        (sum, o) => sum + o.runnerFee,
        0
      ),
    };
  });

  return (
    <div className="min-w-0 space-y-7">

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Vendor payouts",
            value: money(vendorTotal),
            description: "Food subtotal from delivered orders",
          },
          {
            label: "Runner earnings",
            value: money(runnerTotal),
            description: "Completed delivery fees",
          },
          {
            label: "Completed orders",
            value: delivered.length,
            description: "Successfully delivered orders",
          },
        ].map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-border bg-white p-6 shadow-sm"
          >
            <p className="t-desc text-sm text-muted-foreground">
              {stat.label}
            </p>

            <p className="t-price mt-3 text-3xl text-primary">
              {stat.value}
            </p>

            <p className="t-desc mt-2 text-xs text-muted-foreground">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      <PayoutRecords />

      {/* VENDOR PAYOUTS */}

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="p-6">
          <h2 className="t-section text-xl text-primary">
            Vendor payouts
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Calculated food sales from completed deliveries.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="bg-[#fff8ef] text-primary">
              <tr className="t-nav">
                <th className="px-6 py-4">Canteen</th>
                <th className="px-6 py-4">Delivered orders</th>
                <th className="px-6 py-4">Calculated payout</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {canteens.map((canteen) => {
                const mine = delivered.filter(
                  (o) => o.canteenId === canteen.id
                );

                const total = mine.reduce(
                  (sum, o) => sum + o.subtotal,
                  0
                );

                return (
                  <tr key={canteen.id}>
                    <td className="t-nav px-6 py-5">
                      {canteen.name}
                    </td>

                    <td className="px-6 py-5">
                      {mine.length}
                    </td>

                    <td className="t-price px-6 py-5 text-primary">
                      {money(total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot className="border-t border-border bg-[#fff8ef]">
              <tr>
                <td className="t-nav px-6 py-4">
                  Total
                </td>

                <td className="px-6 py-4">
                  {delivered.length}
                </td>

                <td className="t-price px-6 py-4 text-primary">
                  {money(vendorTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* RUNNER PERFORMANCE */}

      <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="p-6">
          <h2 className="t-section text-xl text-primary">
            Runner performance
          </h2>

          <p className="t-desc mt-1 text-sm text-muted-foreground">
            Delivery completion and calculated runner earnings.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-[#fff8ef] text-primary">
              <tr className="t-nav">
                <th className="px-6 py-4">Runner</th>
                <th className="px-6 py-4">Claimed</th>
                <th className="px-6 py-4">Delivered</th>
                <th className="px-6 py-4">Completion</th>
                <th className="px-6 py-4">Earnings</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {runners.map((runner) => (
                <tr key={runner.id}>
                  <td className="t-nav px-6 py-5">
                    {runner.name}
                  </td>

                  <td className="px-6 py-5">
                    {runner.claimed}
                  </td>

                  <td className="px-6 py-5">
                    {runner.completed}
                  </td>

                  <td className="px-6 py-5">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-green-500"
                          style={{ width: `${runner.rate}%` }}
                        />
                      </div>

                      <span>{runner.rate}%</span>
                    </div>
                  </td>

                  <td className="t-price px-6 py-5 text-primary">
                    {money(runner.earnings)}
                  </td>
                </tr>
              ))}

              {runners.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No runner activity recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="t-desc text-xs text-muted-foreground">
        Earnings are calculated from delivered orders. Payout records show amounts recorded by administrators.
      </p>

    </div>
  );
}

export default function AdminPayoutsPage() {
  return (
    <DashboardShell
      role="admin"
      title="Payouts and performance"
      subtitle="Monitor vendor sales and runner earnings"
    >
      <PayoutsContent />
    </DashboardShell>
  );
}