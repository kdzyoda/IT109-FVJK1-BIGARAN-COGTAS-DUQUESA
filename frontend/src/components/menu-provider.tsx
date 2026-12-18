
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, fetchAllPages } from "@/lib/api";
import type { Canteen, MenuItem } from "@/lib/menu-data";

const DEFAULT_CANTEEN_LOGOS: Record<string, string> = {
  "Main Canteen Grill": "/images/canteens/main-canteen-grill.png",
  "CCIS Snack Hub": "/images/canteens/ccis-snack-hub.png",
  "Library Cafe": "/images/canteens/library-cafe.png",
};

const DEFAULT_FOOD_IMAGES: Record<string, string> = {
  "Chicken Adobo Rice": "/images/foods/chicken-adobo.jpg",
  "Pork Sisig": "/images/foods/pork-sisig.jpg",
  "Beef Tapa": "/images/foods/beef-tapa.jpg",
  "Lumpiang Shanghai": "/images/foods/lumpiang-shanghai.jpg",
  "Pancit Canton": "/images/foods/pancit-canton.jpg",
  "Iced Calamansi Juice": "/images/foods/iced-calamansi.jpg",
  "Iced Latte": "/images/foods/iced-latte.jpg",
  "Ensaymada": "/images/foods/ensaymada.jpg",
  "Tuna Sandwich": "/images/foods/tuna-sandwich.jpg",
};

// ==========================================
// TYPES
// ==========================================

export type MenuItemInput = Omit<MenuItem, "id"> & {
  id?: number;
};

export type CanteenInput = Omit<Canteen, "id" | "active" | "status"> & {
  id?: number;
  vendorId?: number;
  campusLocationId?: number;
  physicalAddress?: string;
};

export type VendorOption = {
  id: number;
  name: string;
  username: string;
  email?: string;
};

export type CampusLocationOption = {
  id: number;
  name: string;
  location_type: string;
};

type ApiCanteen = {
  id: number;
  name: string;
  description: string | null;
  status: string;
  logo_url?: string | null;
  physical_address?: string | null;
  vendor_id: number;
  campus_location_id: number;
};

type ApiMenuItem = {
  id: number;
  canteen_id: number;
  name: string;
  description: string | null;
  price: number | string;
  image_url?: string | null;
  availability_status: string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type MenuContextValue = {
  canteens: Canteen[];
  items: MenuItem[];
  vendors: VendorOption[];
  campusLocations: CampusLocationOption[];
  loading: boolean;
  error: string;
  refreshMenu: () => Promise<void>;
  saveItem: (input: MenuItemInput) => Promise<boolean>;
  deleteItem: (id: number) => Promise<void>;
  toggleAvailable: (id: number) => Promise<void>;
  saveCanteen: (input: CanteenInput) => Promise<boolean>;
  setCanteenActive: (
    id: number,
    active: boolean
  ) => Promise<void>;
};

// ==========================================
// CONTEXT
// ==========================================

const MenuContext =
  createContext<MenuContextValue | null>(null);

// ==========================================
// DATA MAPPERS
// ==========================================

function mapCanteen(canteen: ApiCanteen): Canteen {
  return {
    id: canteen.id,
    name: canteen.name,
    note: canteen.description ?? "",
    active: canteen.status === "active",
    status: canteen.status,
    physicalAddress: canteen.physical_address ?? "",
    logo: canteen.logo_url ?? DEFAULT_CANTEEN_LOGOS[canteen.name],
  };
}

function mapMenuItem(item: ApiMenuItem): MenuItem {
  return {
    id: item.id,
    canteenId: item.canteen_id,
    name: item.name,
    desc: item.description ?? "",
    price: Number(item.price),
    available: item.availability_status === "available",
    image: item.image_url ?? DEFAULT_FOOD_IMAGES[item.name],
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

// ==========================================
// PROVIDER
// ==========================================

export function MenuProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, ready } = useAuth();

  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);

  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [campusLocations, setCampusLocations] =
    useState<CampusLocationOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const role = user?.role;

  // ========================================
  // LOAD ALL MENU DATA
  // ========================================

  const loadMenu = useCallback(async () => {
    if (!token || !role) {
      return {
        canteens: [] as Canteen[],
        items: [] as MenuItem[],
        vendors: [] as VendorOption[],
        campusLocations: [] as CampusLocationOption[],
      };
    }

    const canteenEndpoint =
      role === "admin"
        ? "/api/admin/canteens"
        : role === "vendor"
          ? "/api/vendor/canteens"
          : "/api/canteens/active";

    // Load canteens.
    const apiCanteens =
      await fetchAllPages<ApiCanteen>(
        canteenEndpoint,
        token
      );

    const canteenRecords = apiCanteens.map(mapCanteen);

    // Load menu items.
    const menuLists = await Promise.all(
      apiCanteens.map(async (canteen) => {
        const endpoint =
          role === "admin" || role === "vendor"
            ? `/api/canteens/${canteen.id}/menu-items`
            : `/api/canteens/${canteen.id}/menu`;

        return fetchAllPages<ApiMenuItem>(
          endpoint,
          token
        );
      })
    );

    // Admin-only registration options.
    let vendorRecords: VendorOption[] = [];
    let locationRecords: CampusLocationOption[] = [];

    if (role === "admin") {
      const [vendorResponse, locationResponse] =
        await Promise.all([
          apiRequest<ApiResponse<VendorOption[]>>(
            "/api/admin/vendors",
            { token }
          ),

          apiRequest<ApiResponse<CampusLocationOption[]>>(
            "/api/campus-locations",
            { token }
          ),
        ]);

      vendorRecords = vendorResponse.data;
      locationRecords = locationResponse.data;
    }

    return {
      canteens: canteenRecords,
      items: menuLists.flat().map(mapMenuItem),
      vendors: vendorRecords,
      campusLocations: locationRecords,
    };
  }, [token, role]);

  // ========================================
  // REFRESH DATA
  // ========================================

  const refreshMenu = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await loadMenu();

      setCanteens(result.canteens);
      setItems(result.items);
      setVendors(result.vendors);
      setCampusLocations(result.campusLocations);
    } catch (err) {
      const message = errorMessage(err);

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [loadMenu]);

  // ========================================
  // INITIALIZE
  // ========================================

  useEffect(() => {
    if (!ready) return;

    let active = true;

    async function initialize() {
      setLoading(true);
      setError("");

      setCanteens([]);
      setItems([]);
      setVendors([]);
      setCampusLocations([]);

      try {
        const result = await loadMenu();

        if (!active) return;

        setCanteens(result.canteens);
        setItems(result.items);
        setVendors(result.vendors);
        setCampusLocations(result.campusLocations);
      } catch (err) {
        if (!active) return;

        const message = errorMessage(err);

        setError(message);
        toast.error(message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [ready, loadMenu]);

  // ========================================
  // SAVE MENU ITEM
  // ========================================

  const saveItem = useCallback(
    async (input: MenuItemInput) => {
      if (!token) {
        toast.error("Please sign in first.");
        return false;
      }

      if (role !== "admin" && role !== "vendor") {
        toast.error("You cannot manage menu items.");
        return false;
      }

      try {
        const body = {
          name: input.name.trim(),
          description: input.desc.trim() || null,
          price: input.price,
          image_url: input.image || null,
          availability_status: input.available
            ? "available"
            : "unavailable",
        };

        const endpoint = input.id
          ? `/api/menu-items/${input.id}`
          : `/api/canteens/${input.canteenId}/menu-items`;

        await apiRequest<ApiResponse<ApiMenuItem>>(
          endpoint,
          {
            method: input.id ? "PATCH" : "POST",
            token,
            body,
          }
        );

        toast.success(
          input.id
            ? "Menu item updated"
            : "Menu item added"
        );

        await refreshMenu();
        return true;
      } catch (err) {
        toast.error(errorMessage(err));
        return false;
      }
    },
    [token, role, refreshMenu]
  );

  // ========================================
  // DELETE MENU ITEM
  // ========================================

  const deleteItem = useCallback(
    async (id: number) => {
      if (!token) {
        toast.error("Please sign in first.");
        return;
      }

      if (role !== "admin" && role !== "vendor") {
        toast.error("You cannot manage menu items.");
        return;
      }

      try {
        await apiRequest(
          `/api/menu-items/${id}`,
          {
            method: "DELETE",
            token,
          }
        );

        toast.success("Menu item deactivated");

        await refreshMenu();
      } catch (err) {
        toast.error(errorMessage(err));
      }
    },
    [token, role, refreshMenu]
  );

  // ========================================
  // TOGGLE MENU ITEM AVAILABILITY
  // ========================================

  const toggleAvailable = useCallback(
    async (id: number) => {
      if (!token) {
        toast.error("Please sign in first.");
        return;
      }

      if (role !== "admin" && role !== "vendor") {
        toast.error("You cannot manage menu items.");
        return;
      }

      const item = items.find(
        (record) => record.id === id
      );

      if (!item) {
        toast.error("Menu item not found.");
        return;
      }

      try {
        await apiRequest(
          `/api/menu-items/${id}`,
          {
            method: "PATCH",
            token,
            body: {
              availability_status: item.available
                ? "unavailable"
                : "available",
            },
          }
        );

        toast.success("Availability updated");

        await refreshMenu();
      } catch (err) {
        toast.error(errorMessage(err));
      }
    },
    [token, role, items, refreshMenu]
  );

  // ========================================
  // SAVE / REGISTER CANTEEN
  // ========================================

  const saveCanteen = useCallback(
    async (input: CanteenInput) => {
      if (!token) {
        toast.error("Please sign in first.");
        return false;
      }

      if (role !== "admin" && role !== "vendor") {
        toast.error("You cannot manage canteens.");
        return false;
      }

      try {
        // UPDATE EXISTING CANTEEN
        if (input.id) {
          await apiRequest(
            `/api/canteens/${input.id}`,
            {
              method: "PATCH",
              token,
              body: {
                name: input.name.trim(),
                description: input.note.trim() || null,
                physical_address:
                  input.physicalAddress?.trim() || null,
                logo_url: input.logo || null,
              },
            }
          );

          toast.success("Canteen updated");
        }

        // REGISTER NEW CANTEEN
        else {
          if (role !== "admin") {
            toast.error(
              "Only administrators can register canteens."
            );
            return false;
          }

          if (!input.vendorId || !input.campusLocationId) {
            toast.error(
              "A vendor and campus location are required."
            );
            return false;
          }

          await apiRequest(
            "/api/admin/canteens",
            {
              method: "POST",
              token,
              body: {
                name: input.name.trim(),
                description: input.note.trim() || null,
                vendor_id: input.vendorId,
                campus_location_id: input.campusLocationId,
                physical_address:
                  input.physicalAddress?.trim() || null,
                logo_url: input.logo || null,
              },
            }
          );

          toast.success(
            "Canteen registered. Approval is required."
          );
        }

        await refreshMenu();
        return true;
      } catch (err) {
        toast.error(errorMessage(err));
        return false;
      }
    },
    [token, role, refreshMenu]
  );

  // ========================================
  // ACTIVATE / DEACTIVATE CANTEEN
  // ========================================

  const setCanteenActive = useCallback(
    async (id: number, active: boolean) => {
      if (!token) {
        toast.error("Please sign in first.");
        return;
      }

      if (role !== "admin") {
        toast.error(
          "Only administrators can change canteen status."
        );
        return;
      }

      try {
        if (active) {
          await apiRequest(
            `/api/admin/canteens/${id}/approve`,
            {
              method: "PATCH",
              token,
            }
          );

          toast.success("Canteen approved");
        } else {
          await apiRequest(
            `/api/admin/canteens/${id}`,
            {
              method: "DELETE",
              token,
            }
          );

          toast.success("Canteen deactivated");
        }

        await refreshMenu();
      } catch (err) {
        toast.error(errorMessage(err));
      }
    },
    [token, role, refreshMenu]
  );

  // ========================================
  // PROVIDER VALUE
  // ========================================

  return (
    <MenuContext.Provider
      value={{
        canteens,
        items,
        vendors,
        campusLocations,
        loading,
        error,
        refreshMenu,
        saveItem,
        deleteItem,
        toggleAvailable,
        saveCanteen,
        setCanteenActive,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
}

// ==========================================
// USE MENU HOOK
// ==========================================

export function useMenu() {
  const ctx = useContext(MenuContext);

  if (!ctx) {
    throw new Error(
      "useMenu must be used inside <MenuProvider>"
    );
  }

  return ctx;
}
