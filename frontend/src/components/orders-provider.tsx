"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, fetchAllPages } from "@/lib/api";

import {
  API_TO_ORDER_STATUS,
  ORDER_TO_API_STATUS,
  type ApiOrderStatus,
  type Order,
  type OrderStatus,
} from "@/lib/orders-data";

type DeliveryJobStatus =
  | "available"
  | "claimed"
  | "picked_up"
  | "delivered"
  | "cancelled";

type ApiOrderItem = {
  id: number;
  item_name: string;
  quantity: number;
};

type ApiOrder = {
  id: number;
  order_number: string;
  customer_id?: number;
  canteen_id: number;
  recipient_name?: string;
  contact_number?: string;
  delivery_instructions?: string | null;
  delivery_address?: string;
  subtotal?: string | number;
  delivery_fee?: string | number;
  total_amount?: string | number;
  status: ApiOrderStatus;
  items_count?: number;
  delivery_job?: { deliveryperson?: { id: number; name: string } | null } | null;

  customer?: {
    id: number;
    name: string;
  } | null;

  canteen?: {
    id: number;
    name: string;
    physical_address?: string;
  } | null;

  campus_location?: {
    id: number;
    name: string;
  } | null;

  items?: ApiOrderItem[];
};

type ApiDeliveryJob = {
  id: number;
  order_id: number;
  deliveryperson_id?: number | null;
  status: DeliveryJobStatus;
  order: ApiOrder;

  deliveryperson?: {
    id: number;
    name: string;
  } | null;
};

export type DeliveryOrder = Order & {
  deliveryJobId: number;
  deliveryJobStatus: DeliveryJobStatus;
};

type OrdersContextValue = {
  orders: Order[];
  availableJobs: DeliveryOrder[];
  myJobs: DeliveryOrder[];

  loading: boolean;
  error: string;
  busy: boolean;

  refreshOrders: () => Promise<void>;

  updateOrderStatus: (
    id: string,
    status: OrderStatus,
    remarks?: string
  ) => Promise<boolean>;

  claimJob: (id: number) => Promise<boolean>;
  pickupJob: (id: number) => Promise<boolean>;
  deliverJob: (id: number) => Promise<boolean>;

  cancelOrder: (
    id: string,
    reason: string
  ) => Promise<boolean>;
};

const OrdersContext =
  createContext<OrdersContextValue | null>(null);

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function mapOrder(order: ApiOrder): Order {
  const items = order.items
    ? order.items
        .map(
          (item) =>
            `${item.quantity}× ${item.item_name}`
        )
        .join(", ")
    : order.items_count !== undefined
      ? `${order.items_count} order item${
          order.items_count === 1 ? "" : "s"
        }`
      : "Item details unavailable";

  return {
    id: order.order_number,

    databaseId: order.id,

    customerId: order.customer_id,
    runner: order.delivery_job?.deliveryperson?.name,
    runnerId: order.delivery_job?.deliveryperson?.id,

    customer:
      order.customer?.name ??
      order.recipient_name ??
      "Not provided",

    canteenId: order.canteen_id,

    canteenName: order.canteen?.name,
    pickupAddress: order.canteen?.physical_address,
    contact: order.contact_number,
    instructions: order.delivery_instructions,

    items,

    subtotal: Number(order.subtotal ?? 0),

    runnerFee: Number(order.delivery_fee ?? 0),

    totalAmount:
      order.total_amount !== undefined
        ? Number(order.total_amount)
        : undefined,

    dropOff:
      order.delivery_address ??
      order.campus_location?.name ??
      "Location unavailable",

    status: API_TO_ORDER_STATUS[order.status],
  };
}

function mapDeliveryJob(
  job: ApiDeliveryJob,
  runnerName?: string
): DeliveryOrder {
  return {
    ...mapOrder(job.order),

    deliveryJobId: job.id,

    deliveryJobStatus: job.status,

    runner:
      job.deliveryperson?.name ??
      (job.deliveryperson_id
        ? runnerName
        : undefined),
  };
}

export function OrdersProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, ready } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);

  const [availableJobs, setAvailableJobs] =
    useState<DeliveryOrder[]>([]);

  const [myJobs, setMyJobs] =
    useState<DeliveryOrder[]>([]);

  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const requestId = useRef(0);
  const mutationLock = useRef(false);

  const role = user?.role;
  const runnerName = user?.name;

  const loadOrders = useCallback(async () => {
    if (!token || !role) return;
    const currentRequest = ++requestId.current;

    try {
      if (role === "runner") {
        const [available, assigned] =
          await Promise.all([
            fetchAllPages<ApiDeliveryJob>(
              "/api/delivery/jobs/available",
              token
            ),

            fetchAllPages<ApiDeliveryJob>(
              "/api/delivery/jobs/mine",
              token
            ),
          ]);

        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        const mappedAvailable = available.map(
          (job) => mapDeliveryJob(job)
        );

        const mappedAssigned = assigned.map(
          (job) => mapDeliveryJob(job, runnerName)
        );

        setAvailableJobs(mappedAvailable);
        setMyJobs(mappedAssigned);

        setError("");
        setOrders([
          ...mappedAvailable,
          ...mappedAssigned,
        ]);
      } else {
        const records =
          await fetchAllPages<ApiOrder>(
            "/api/orders",
            token
          );

        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        setError("");
        setOrders(records.map(mapOrder));
        setAvailableJobs([]);
        setMyJobs([]);
      }
    } catch (err) {
      if (
        currentRequest !== requestId.current
      ) {
        return;
      }

      const message = getErrorMessage(err);

      setError(message);
      toast.error(message);
    } finally {
      if (
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }
    }
  }, [token, role, runnerName]);

  const refreshOrders = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    await loadOrders();
  }, [token, loadOrders]);

  useEffect(() => {
    if (!ready) return;

    // Coalesce the initial fetch when React mounts and cleans up an effect twice.
    const timer = window.setTimeout(loadOrders, 0);

    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [ready, loadOrders]);

  const performAction = useCallback(
    async (
      endpoint: string,
      body?: unknown,
      successMessage?: string
    ): Promise<boolean> => {
      if (!token) {
        toast.error("Please sign in first.");
        return false;
      }

      if (mutationLock.current) {
        return false;
      }

      mutationLock.current = true;
      setBusy(true);

      try {
        const response = await apiRequest<{
          success: boolean;
          message?: string;
        }>(endpoint, {
          method: "PATCH",
          token,
          body,
        });

        toast.success(
          response.message ??
            successMessage ??
            "Updated successfully."
        );

        await refreshOrders();

        return true;
      } catch (err) {
        toast.error(getErrorMessage(err));
        return false;
      } finally {
        mutationLock.current = false;
        setBusy(false);
      }
    },
    [token, refreshOrders]
  );

  const updateOrderStatus = useCallback(
    async (
      id: string,
      status: OrderStatus,
      remarks?: string
    ): Promise<boolean> => {
      if (role !== "vendor") {
        toast.error(
          "Only vendors can update preparation status."
        );
        return false;
      }

      const order = orders.find(
        (record) => record.id === id
      );

      if (!order?.databaseId) {
        toast.error("Order not found.");
        return false;
      }

      const allowedTransitions: Partial<
        Record<OrderStatus, OrderStatus[]>
      > = {
        Pending: ["Accepted", "Rejected"],

        Paid: [
          "Accepted",
          "Preparing",
          "Rejected",
        ],

        Accepted: ["Preparing"],

        Preparing: ["Ready for Pickup"],
      };

      const allowed =
        allowedTransitions[order.status] ?? [];

      if (!allowed.includes(status)) {
        toast.error(
          "Invalid order status transition."
        );
        return false;
      }

      if (
        status === "Rejected" &&
        !remarks?.trim()
      ) {
        toast.error(
          "Please provide a rejection reason."
        );
        return false;
      }

      return performAction(
        `/api/orders/${order.databaseId}/status`,
        {
          status: ORDER_TO_API_STATUS[status],
          ...(remarks?.trim()
            ? { remarks: remarks.trim() }
            : {}),
        },
        "Order status updated."
      );
    },
    [role, orders, performAction]
  );

  const claimJob = useCallback(
    async (id: number): Promise<boolean> => {
      if (role !== "runner") {
        return false;
      }

      return performAction(
        `/api/delivery/jobs/${id}/claim`,
        undefined,
        "Delivery job claimed."
      );
    },
    [role, performAction]
  );

  const pickupJob = useCallback(
    async (id: number): Promise<boolean> => {
      if (role !== "runner") {
        return false;
      }

      return performAction(
        `/api/delivery/jobs/${id}/pickup`,
        undefined,
        "Order picked up."
      );
    },
    [role, performAction]
  );

  const deliverJob = useCallback(
    async (id: number): Promise<boolean> => {
      if (role !== "runner") {
        return false;
      }

      return performAction(
        `/api/delivery/jobs/${id}/deliver`,
        undefined,
        "Order delivered."
      );
    },
    [role, performAction]
  );

  const cancelOrder = useCallback(
    async (
      id: string,
      reason: string
    ): Promise<boolean> => {
      if (role !== "customer") {
        return false;
      }

      const order = orders.find(
        (record) => record.id === id
      );

      if (!order?.databaseId) {
        toast.error("Order not found.");
        return false;
      }

      if (order.status !== "Pending") {
        toast.error(
          "Only pending orders can be cancelled."
        );
        return false;
      }

      if (!reason.trim()) {
        toast.error(
          "Please provide a cancellation reason."
        );
        return false;
      }

      return performAction(
        `/api/orders/${order.databaseId}/cancel`,
        {
          reason: reason.trim(),
        },
        "Order cancelled."
      );
    },
    [role, orders, performAction]
  );

  return (
    <OrdersContext.Provider
      value={{
        orders,
        availableJobs,
        myJobs,
        loading,
        error,
        busy,
        refreshOrders,
        updateOrderStatus,
        claimJob,
        pickupJob,
        deliverJob,
        cancelOrder,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);

  if (!ctx) {
    throw new Error(
      "useOrders must be used inside <OrdersProvider>"
    );
  }

  return ctx;
}