export const ORDER_STATUSES = [
  "Pending",
  "Paid",
  "Accepted",
  "Preparing",
  "Ready for Pickup",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Rejected",
] as const;

export type OrderStatus =
  (typeof ORDER_STATUSES)[number];

export type ApiOrderStatus =
  | "pending"
  | "paid"
  | "accepted"
  | "preparing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "rejected";

export const API_TO_ORDER_STATUS: Record<
  ApiOrderStatus,
  OrderStatus
> = {
  pending: "Pending",
  paid: "Paid",
  accepted: "Accepted",
  preparing: "Preparing",
  ready_for_pickup: "Ready for Pickup",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export const ORDER_TO_API_STATUS: Record<
  OrderStatus,
  ApiOrderStatus
> = {
  Pending: "pending",
  Paid: "paid",
  Accepted: "accepted",
  Preparing: "preparing",
  "Ready for Pickup": "ready_for_pickup",
  "Out for Delivery": "out_for_delivery",
  Delivered: "delivered",
  Cancelled: "cancelled",
  Rejected: "rejected",
};

export type Order = {
  id: string;
  databaseId?: number;
  customerId?: number;
  customer: string;
  canteenId: number;
  canteenName?: string;
  items: string;
  subtotal: number;
  runnerFee: number;
  totalAmount?: number;
  dropOff: string;
  pickupAddress?: string;
  contact?: string;
  instructions?: string | null;
  status: OrderStatus;
  runner?: string;
  runnerId?: number;
};

export function isOngoingOrder(
  status: OrderStatus
): boolean {
  return (
    status !== "Delivered" &&
    status !== "Cancelled" &&
    status !== "Rejected"
  );
}
