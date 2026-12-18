"use client";

import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { useMenu } from "@/components/menu-provider";
import type { Order } from "@/lib/orders-data";

export function OrderCard({
  order,
  showCustomer,
  children,
}: {
  order: Order;
  showCustomer?: boolean;
  children?: React.ReactNode;
}) {
  const { canteens } = useMenu();

  const name =
    order.canteenName ??
    canteens.find(
      (canteen) => canteen.id === order.canteenId
    )?.name ??
    "Canteen";

  const total =
    order.totalAmount ??
    order.subtotal + order.runnerFee;

  return (
    <Card>
      <CardContent className="space-y-2 pt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="t-food break-all text-lg">
              {order.id}
            </p>

            <p className="t-desc text-sm text-muted-foreground">
              {name}
            </p>
          </div>

          <StatusBadge status={order.status} />
        </div>

        <p className="t-desc text-sm">
          {order.items}
        </p>

        <p className="t-desc text-sm text-muted-foreground">
          Drop-off: {order.dropOff}
        </p>

        {showCustomer && (
          <p className="t-desc text-sm text-muted-foreground">
            Customer: {order.customer}
          </p>
        )}

        {order.runner && (
          <p className="t-desc text-sm text-muted-foreground">
            Runner: {order.runner}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="t-price text-lg text-primary">
            ₱{total.toFixed(2)}
          </span>

          <div className="flex flex-wrap gap-2">
            {children}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}