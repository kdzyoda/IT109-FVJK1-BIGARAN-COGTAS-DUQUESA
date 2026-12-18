"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, fetchAllPages } from "@/lib/api";

type Payout = {
  id: number;
  amount: string;
  payout_type: "vendor_sales" | "runner_fee";
  status: "pending" | "paid";
  reference_number: string | null;
  recipient?: { name: string };
  canteen: { name: string } | null;
};

type Summary = {
  paid_payouts_total: string;
  pending_payouts_total: string;
  runner_completion_rate_percent: number;
};

export function PayoutRecords() {
  const { token, user } = useAuth();
  const admin = user?.role === "admin";
  const [records, setRecords] = useState<Payout[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token || (!admin && user?.role !== "vendor")) return;
    let active = true;
    Promise.all([
      fetchAllPages<Payout>(admin ? "/api/admin/payouts" : "/api/vendor/payouts", token),
      admin ? apiRequest<{ data: Summary }>("/api/admin/reports/summary", { token }) : null,
    ]).then(([payouts, report]) => {
      if (!active) return;
      setRecords(payouts);
      setSummary(report?.data ?? null);
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [token, admin, user?.role]);

  return (
    <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="space-y-2 p-6">
        <h2 className="t-section text-xl text-primary">Payout records</h2>
        {summary && (
          <div className="flex flex-wrap gap-5 text-sm">
            <span>Pending ₱{summary.pending_payouts_total}</span>
            <span>Paid ₱{summary.paid_payouts_total}</span>
            <span>Delivery completion {summary.runner_completion_rate_percent}%</span>
          </div>
        )}
        {error ? <p role="alert">{error}</p> : !records ? <p>Loading payouts…</p>
          : !records.length && <p className="text-sm text-muted-foreground">No payouts recorded yet.</p>}
      </div>
      {!!records?.length && (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-[#fff8ef] text-primary">
              <tr>
                {admin && <th className="p-4">Recipient</th>}
                <th className="p-4">Source</th><th className="p-4">Amount</th>
                <th className="p-4">Status</th><th className="p-4">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {records.map((record) => (
                <tr key={record.id}>
                  {admin && <td className="p-4">{record.recipient?.name}</td>}
                  <td className="p-4">{record.payout_type === "runner_fee" ? "Runner fee" : record.canteen?.name ?? "Vendor sales"}</td>
                  <td className="p-4">₱{Number(record.amount).toFixed(2)}</td>
                  <td className="p-4 capitalize">{record.status}</td>
                  <td className="p-4">{record.reference_number ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
