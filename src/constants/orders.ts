import type {
  OrderStatus,
  PaymentMethod,
  SalesRange,
  SalesSeriesMap,
} from "@/constants/dashboard";

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const satisfies readonly OrderStatus[];

export const PAYMENT_METHODS = [
  "card",
  "cash",
  "wallet",
] as const satisfies readonly PaymentMethod[];

export const PAYMENT_STATUSES = ["unpaid", "paid", "refunded"] as const;

export const ORDER_CHANNELS = ["online", "in_store", "phone"] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type DbOrderChannel = (typeof ORDER_CHANNELS)[number];
export type DataSource = "supabase" | "mock";

export interface OrderItemRecord {
  id: string;
  productId: string | null;
  productName: string;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  storeId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  channel: DbOrderChannel;
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  notes: string | null;
  placedAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}

export interface OrderListResult {
  orders: OrderRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  source: DataSource;
}

export interface OrderMutationResult {
  order: OrderRecord;
  source: DataSource;
}

export interface SalesKpiSummary {
  revenue: number;
  completedSales: number;
  averageOrderValue: number;
  itemsSold: number;
  revenueDelta: number;
  completedSalesDelta: number;
  averageOrderValueDelta: number;
  itemsSoldDelta: number;
}

export interface SalesBreakdownItem {
  key: string;
  revenue: number;
  count: number;
  share: number;
}

export interface SalesProductBreakdown {
  productName: string;
  quantity: number;
  revenue: number;
}

export interface SalesDashboardData {
  kpis: SalesKpiSummary;
  series: SalesSeriesMap;
  breakdown: {
    byChannel: SalesBreakdownItem[];
    byPayment: SalesBreakdownItem[];
    topProducts: SalesProductBreakdown[];
  };
  breakdownRange: SalesRange;
  source: DataSource;
}
