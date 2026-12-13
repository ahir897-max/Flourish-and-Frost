import { supabase } from "../../utils/supabase/client";
import { projectId, publicAnonKey } from "../../utils/supabase/info";

const baseUrl = `https://${projectId}.supabase.co/functions/v1/make-server-6aa5e583`;

export type AccountRole = "OWNER" | "CUSTOMER";

export interface Account {
  id: string;
  email: string;
  name: string;
  role: AccountRole;
}

export interface CakeProduct {
  id: string;
  name: string;
  size: string;
  weight: string;
  price: number;
  active: boolean;
}

export interface PricingAddon {
  id: string;
  label: string;
  price: string;
}

export interface PricingFlavour {
  id: string;
  name: string;
  emoji: string;
  price: string;
}

export interface PricingDetails {
  addons: PricingAddon[];
  flavours: PricingFlavour[];
}

export interface CakeOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  productId: string;
  productName: string;
  cakeSize: string;
  flavour: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  deliveryDate: string;
  deliveryTime: string;
  deliveryAddress: string;
  specialInstructions: string;
  orderType: "regular" | "custom";
  frostingColor: string;
  cakeMessage: string;
  inspirationPhotoId: string;
  paymentMethod: "bkash" | "cash";
  transactionId: string;
  paymentStatus: "Pending Verification" | "Verified" | "Rejected" | "Pay on Delivery";
  paymentSubmittedAt: string | null;
  paymentVerifiedAt: string | null;
  status: "Pending" | "Confirmed" | "Rejected" | "Preparing" | "Ready" | "Delivered" | "Cancelled";
  createdAt: string;
  updatedAt: string;
}

async function request<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const session = authenticated ? (await supabase.auth.getSession()).data.session : null;
  if (authenticated && !session) throw new Error("Please log in to continue.");
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      apikey: publicAnonKey,
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

export const getCurrentAccount = () => request<Account>("/me");
export const getProducts = () => request<{ products: CakeProduct[] }>("/products", {}, false);
export const getPricingDetails = () => request<PricingDetails>("/pricing-details", {}, false);
export const getPublicSettings = () => request<{ settings: WebsiteSettings }>("/settings", {}, false);
export const saveProducts = (products: CakeProduct[]) =>
  request<{ products: CakeProduct[] }>("/products", {
    method: "PUT",
    body: JSON.stringify({ products }),
  });
export const savePricingDetails = (details: PricingDetails) =>
  request<PricingDetails>("/pricing-details", {
    method: "PUT",
    body: JSON.stringify(details),
  });
export const createOrder = (order: Record<string, unknown>) =>
  request<{ order: CakeOrder }>("/orders", { method: "POST", body: JSON.stringify(order) });
export const getOrders = () => request<{ orders: CakeOrder[] }>("/orders");
export const updateOrderStatus = (id: string, status: CakeOrder["status"]) =>
  request<{ order: CakeOrder }>(`/orders/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
export const updatePaymentStatus = (
  id: string,
  paymentStatus: "Pending Verification" | "Verified" | "Rejected",
) =>
  request<{ order: CakeOrder }>(`/orders/${id}/payment`, {
    method: "PATCH",
    body: JSON.stringify({ paymentStatus }),
  });
export const submitBkashPayment = (id: string, transactionId: string) =>
  request<{ order: CakeOrder }>(`/orders/${id}/payment`, {
    method: "POST",
    body: JSON.stringify({ transactionId }),
  });
export const getCustomers = () => request<{ customers: AdminCustomer[] }>("/admin/customers");
export const setCustomerDeactivated = (id: string, deactivated: boolean) =>
  request<{ success: boolean }>(`/admin/customers/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ deactivated }),
  });
export const getReports = () => request<AdminReports>("/admin/reports");
export const getSettings = () => request<{ settings: WebsiteSettings }>("/admin/settings");
export const saveSettings = (settings: WebsiteSettings) =>
  request<{ settings: WebsiteSettings }>("/admin/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });

export interface AdminCustomer {
  id: string;
  email: string;
  name: string;
  role: AccountRole;
  createdAt: string;
  lastSignInAt?: string;
  deactivated: boolean;
}

export interface AdminReports {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  pendingPayments: number;
  revenue: number;
}

export interface WebsiteSettings {
  bakeryName: string;
  phone: string;
  address: string;
  announcement: string;
}
