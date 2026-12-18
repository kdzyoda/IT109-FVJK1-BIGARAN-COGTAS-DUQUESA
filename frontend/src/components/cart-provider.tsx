
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { apiRequest } from "@/lib/api";

export type CartLine = {
  id: number; // Laravel cart item ID
  menuItemId: number;
  canteenId: number;
  name: string;
  price: number;
  qty: number;
  available: boolean;
};

type AddCartItem = {
  id: number; // Menu item ID
  canteenId: number;
  name: string;
  price: number;
};

type ApiCartItem = {
  id: number;
  menu_item_id: number;
  name: string;
  unit_price: string | number;
  quantity: number;
  is_available: boolean;
};

type ApiCart = {
  id: number;
  canteen_id: number | null;
  items: ApiCartItem[];
  total_items: number;
  subtotal: string | number;
  can_checkout: boolean;
  delivery_fee: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  deliveryFee: number;
  loading: boolean;
  add: (item: AddCartItem) => Promise<void>;
  increase: (id: number) => Promise<void>;
  decrease: (id: number) => Promise<void>;
  clear: () => Promise<void>;
  refresh: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

function mapCart(cart: ApiCart): CartLine[] {
  return cart.items.map((item) => ({
    id: item.id,
    menuItemId: item.menu_item_id,
    canteenId: cart.canteen_id ?? 0,
    name: item.name,
    price: Number(item.unit_price),
    qty: item.quantity,
    available: item.is_available,
  }));
}

function getError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Unable to update your cart. Please try again.";
}

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, ready } = useAuth();

  const [cart, setCart] = useState<ApiCart | null>(null);
  const lines = useMemo(() => cart ? mapCart(cart) : [], [cart]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!token || user?.role !== "customer") {
      setCart(null);
      return;
    }

    try {
      const response = await apiRequest<ApiResponse<ApiCart>>(
        "/api/cart",
        { token }
      );

      setCart(response.data);
    } catch (error) {
      setCart(null);
      toast.error(getError(error));
    }
  }, [token, user?.role]);

  useEffect(() => {
    if (!ready) return;

    let active = true;

    async function loadCart() {
      if (!token || user?.role !== "customer") {
        setCart(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const response = await apiRequest<ApiResponse<ApiCart>>(
          "/api/cart",
          { token }
        );

        if (active) {
          setCart(response.data);
        }
      } catch (error) {
        if (active) {
          setCart(null);
          toast.error(getError(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadCart();

    return () => {
      active = false;
    };
  }, [ready, token, user?.role]);

  const add = useCallback(
    async (item: AddCartItem) => {
      if (!token || user?.role !== "customer") {
        toast.error("Please sign in as a customer first.");
        return;
      }

      try {
        const response = await apiRequest<ApiResponse<ApiCart>>(
          "/api/cart/items",
          {
            method: "POST",
            token,
            body: {
              menu_item_id: item.id,
              quantity: 1,
            },
          }
        );

        setCart(response.data);
        toast.success(`${item.name} added to your order`);
      } catch (error) {
        toast.error(getError(error));
      }
    },
    [token, user?.role]
  );

  const increase = useCallback(
    async (id: number) => {
      if (!token) return;

      const item = lines.find((line) => line.id === id);
      if (!item) return;

      try {
        const response = await apiRequest<ApiResponse<ApiCart>>(
          `/api/cart/items/${id}`,
          {
            method: "PATCH",
            token,
            body: { quantity: item.qty + 1 },
          }
        );

        setCart(response.data);
      } catch (error) {
        toast.error(getError(error));
      }
    },
    [token, lines]
  );

  const decrease = useCallback(
    async (id: number) => {
      if (!token) return;

      const item = lines.find((line) => line.id === id);
      if (!item) return;

      try {
        const response =
          item.qty <= 1
            ? await apiRequest<ApiResponse<ApiCart>>(
                `/api/cart/items/${id}`,
                {
                  method: "DELETE",
                  token,
                }
              )
            : await apiRequest<ApiResponse<ApiCart>>(
                `/api/cart/items/${id}`,
                {
                  method: "PATCH",
                  token,
                  body: { quantity: item.qty - 1 },
                }
              );

        setCart(response.data);
      } catch (error) {
        toast.error(getError(error));
      }
    },
    [token, lines]
  );

  const clear = useCallback(async () => {
    if (!token) {
      setCart(null);
      return;
    }

    try {
      const response = await apiRequest<ApiResponse<ApiCart>>(
        "/api/cart",
        {
          method: "DELETE",
          token,
        }
      );

      setCart(response.data);
      toast.info("Cart cleared");
    } catch (error) {
      toast.error(getError(error));
    }
  }, [token]);

  const count = cart?.total_items ?? 0;
  const subtotal = Number(cart?.subtotal ?? 0);
  const deliveryFee = Number(cart?.delivery_fee ?? 0);

  return (
    <CartContext.Provider
      value={{
        lines,
        count,
        subtotal,
        deliveryFee,
        loading,
        add,
        increase,
        decrease,
        clear,
        refresh,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);

  if (!ctx) {
    throw new Error("useCart must be used inside <CartProvider>");
  }

  return ctx;
}
