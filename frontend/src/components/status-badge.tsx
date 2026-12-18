import type { OrderStatus } from "@/lib/orders-data";

const styles: Record<OrderStatus, string> = {
  Pending: "bg-amber-100 text-amber-800",

  Paid: "bg-emerald-100 text-emerald-800",

  Accepted: "bg-cyan-100 text-cyan-800",

  Preparing: "bg-blue-100 text-blue-800",

  "Ready for Pickup":
    "bg-purple-100 text-purple-800",

  "Out for Delivery":
    "bg-orange-100 text-orange-800",

  Delivered: "bg-green-100 text-green-800",

  Cancelled: "bg-gray-100 text-gray-700",

  Rejected: "bg-red-100 text-red-800",
};

export function StatusBadge({
  status,
}: {
  status: OrderStatus;
}) {
  return (
    <span
      className={`t-nav inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs ${
        styles[status] ??
        "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}