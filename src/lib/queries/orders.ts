import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderStatus } from "@/constants/dashboard";
import type {
  DbOrderChannel,
  OrderItemRecord,
  OrderListResult,
  OrderMutationResult,
  OrderRecord,
  PaymentStatus,
} from "@/constants/orders";
import { recentOrders } from "@/configs/dashboard/mockData";
import { translate } from "@/configs/translate/dictionary";
import {
  createSupabaseServerClient,
  MOCK_STORE_ID,
  toPublicErrorMessage,
} from "@/lib/supabase/server";
import type {
  CreateOrderPayload,
  OrderListQuery,
} from "@/lib/validation/orders";

const ORDER_SELECT = `
  id,
  store_id,
  order_number,
  customer_name,
  customer_email,
  customer_phone,
  status,
  payment_method,
  payment_status,
  channel,
  subtotal,
  tax,
  shipping,
  discount,
  total,
  notes,
  placed_at,
  completed_at,
  cancelled_at,
  created_at,
  updated_at,
  order_items (
    id,
    product_id,
    product_name,
    sku,
    quantity,
    unit_price,
    line_total
  )
`;

interface OrderItemRow {
  id: string;
  product_id: string | null;
  product_name: string;
  sku: string | null;
  quantity: number | string;
  unit_price: number | string;
  line_total: number | string;
}

interface OrderRow {
  id: string;
  store_id: string;
  order_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  status: OrderStatus;
  payment_method: OrderRecord["paymentMethod"];
  payment_status: PaymentStatus;
  channel: DbOrderChannel;
  subtotal: number | string;
  tax: number | string;
  shipping: number | string;
  discount: number | string;
  total: number | string;
  notes: string | null;
  placed_at: string;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItemRow[] | null;
}

export class OrderNotFoundError extends Error {
  constructor(id: string) {
    super(`Order ${id} was not found.`);
    this.name = "OrderNotFoundError";
  }
}

function toNumber(value: number | string | null | undefined): number {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function generateOrderNumber(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.floor(100 + Math.random() * 900);
  return `ORD-${stamp}-${suffix}`;
}

function mapOrderItemRow(row: OrderItemRow): OrderItemRecord {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    sku: row.sku,
    quantity: toNumber(row.quantity),
    unitPrice: toNumber(row.unit_price),
    lineTotal: toNumber(row.line_total),
  };
}

function mapOrderRow(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    storeId: row.store_id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    channel: row.channel,
    subtotal: toNumber(row.subtotal),
    tax: toNumber(row.tax),
    shipping: toNumber(row.shipping),
    discount: toNumber(row.discount),
    total: toNumber(row.total),
    notes: row.notes,
    placedAt: row.placed_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: (row.order_items ?? []).map(mapOrderItemRow),
  };
}

function cloneOrder(order: OrderRecord): OrderRecord {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
  };
}

function buildMockOrders(): OrderRecord[] {
  return recentOrders.map((order) => {
    const productName = translate("en", order.productKey);
    const unitPrice = round2(order.amount / Math.max(order.items, 1));
    const paymentStatus: PaymentStatus =
      order.status === "delivered"
        ? "paid"
        : order.status === "cancelled"
          ? "refunded"
          : "unpaid";
    const channel: DbOrderChannel =
      order.channel === "inStore" ? "in_store" : order.channel;

    return {
      id: order.id,
      storeId: MOCK_STORE_ID,
      orderNumber: order.id,
      customerName: order.customer,
      customerEmail: null,
      customerPhone: null,
      status: order.status,
      paymentMethod: order.payment,
      paymentStatus,
      channel,
      subtotal: order.amount,
      tax: 0,
      shipping: 0,
      discount: 0,
      total: order.amount,
      notes: null,
      placedAt: order.date,
      completedAt: order.status === "delivered" ? order.date : null,
      cancelledAt: order.status === "cancelled" ? order.date : null,
      createdAt: order.date,
      updatedAt: order.date,
      items: [
        {
          id: `${order.id}-item-1`,
          productId: null,
          productName,
          sku: null,
          quantity: order.items,
          unitPrice,
          lineTotal: order.amount,
        },
      ],
    };
  });
}

let mockOrders: OrderRecord[] = buildMockOrders();

/** Used by the Sales mock fallback so mock mutations stay in sync. */
export function getMockOrdersSnapshot(): OrderRecord[] {
  return mockOrders.map(cloneOrder);
}

function listMockOrders(params: OrderListQuery): OrderListResult {
  const term = params.search.toLocaleLowerCase();
  const filtered = mockOrders
    .filter((order) => {
      if (params.status !== "all" && order.status !== params.status) {
        return false;
      }
      if (!term) {
        return true;
      }
      const haystack = [
        order.orderNumber,
        order.customerName,
        order.customerEmail ?? "",
        order.customerPhone ?? "",
        ...order.items.map((item) => item.productName),
      ]
        .join(" ")
        .toLocaleLowerCase();
      return haystack.includes(term);
    })
    .sort(
      (a, b) =>
        new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime(),
    );

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const page = Math.min(params.page, totalPages);
  const start = (page - 1) * params.pageSize;
  const orders = filtered
    .slice(start, start + params.pageSize)
    .map(cloneOrder);

  return {
    orders,
    total,
    page,
    pageSize: params.pageSize,
    totalPages,
    source: "mock",
  };
}

function createMockOrder(payload: CreateOrderPayload): OrderMutationResult {
  const now = new Date().toISOString();
  const subtotal = round2(
    payload.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    ),
  );
  const tax = round2(subtotal * (payload.taxRate / 100));
  const total = round2(
    Math.max(0, subtotal + tax + payload.shipping - payload.discount),
  );
  const orderId = crypto.randomUUID();

  const order: OrderRecord = {
    id: orderId,
    storeId: MOCK_STORE_ID,
    orderNumber: payload.orderNumber ?? generateOrderNumber(),
    customerName: payload.customerName,
    customerEmail: payload.customerEmail,
    customerPhone: payload.customerPhone,
    status: payload.status,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus,
    channel: payload.channel,
    subtotal,
    tax,
    shipping: payload.shipping,
    discount: payload.discount,
    total,
    notes: payload.notes,
    placedAt: now,
    completedAt: payload.status === "delivered" ? now : null,
    cancelledAt: payload.status === "cancelled" ? now : null,
    createdAt: now,
    updatedAt: now,
    items: payload.items.map((item) => ({
      id: crypto.randomUUID(),
      productId: item.productId ?? null,
      productName: item.productName,
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: round2(item.quantity * item.unitPrice),
    })),
  };

  mockOrders = [order, ...mockOrders];
  return { order: cloneOrder(order), source: "mock" };
}

function updateMockOrderStatus(
  id: string,
  status: OrderStatus,
): OrderMutationResult {
  const index = mockOrders.findIndex(
    (order) => order.id === id || order.orderNumber === id,
  );
  if (index === -1) {
    throw new OrderNotFoundError(id);
  }

  const existing = mockOrders[index];
  if (!existing) {
    throw new OrderNotFoundError(id);
  }

  const now = new Date().toISOString();
  const updated: OrderRecord = {
    ...existing,
    status,
    completedAt: status === "delivered" ? now : null,
    cancelledAt: status === "cancelled" ? now : null,
    updatedAt: now,
  };

  mockOrders = mockOrders.map((order, orderIndex) =>
    orderIndex === index ? updated : order,
  );

  return { order: cloneOrder(updated), source: "mock" };
}

async function getDefaultStoreId(client: SupabaseClient): Promise<string> {
  const { data, error } = await client
    .from("stores")
    .select("id")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  if (!data || typeof data.id !== "string") {
    throw new Error("No store found. Run supabase/seed.sql first.");
  }

  return data.id;
}

async function getOrderById(
  client: SupabaseClient,
  id: string,
): Promise<OrderRecord> {
  const { data, error } = await client
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  if (!data) {
    throw new OrderNotFoundError(id);
  }

  return mapOrderRow(data as unknown as OrderRow);
}

export async function listOrders(
  params: OrderListQuery,
): Promise<OrderListResult> {
  const client = await createSupabaseServerClient();
  if (!client) {
    return listMockOrders(params);
  }

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  let query = client
    .from("orders")
    .select(ORDER_SELECT, { count: "exact" })
    .order("placed_at", { ascending: false })
    .range(from, to);

  if (params.status !== "all") {
    query = query.eq("status", params.status);
  }

  const term = params.search
    .replace(/[(),%]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (term) {
    query = query.or(
      `order_number.ilike.%${term}%,customer_name.ilike.%${term}%,customer_email.ilike.%${term}%`,
    );
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  const orders = ((data ?? []) as unknown as OrderRow[]).map(mapOrderRow);
  const total = count ?? orders.length;

  return {
    orders,
    total,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
    source: "supabase",
  };
}

export async function createOrder(
  payload: CreateOrderPayload,
): Promise<OrderMutationResult> {
  const client = await createSupabaseServerClient();
  if (!client) {
    return createMockOrder(payload);
  }

  const storeId = await getDefaultStoreId(client);
  const subtotal = round2(
    payload.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    ),
  );
  const tax = round2(subtotal * (payload.taxRate / 100));
  const total = round2(
    Math.max(0, subtotal + tax + payload.shipping - payload.discount),
  );
  const now = new Date().toISOString();

  const { data: inserted, error: orderError } = await client
    .from("orders")
    .insert({
      store_id: storeId,
      order_number: payload.orderNumber ?? generateOrderNumber(),
      customer_name: payload.customerName,
      customer_email: payload.customerEmail,
      customer_phone: payload.customerPhone,
      status: payload.status,
      payment_method: payload.paymentMethod,
      payment_status: payload.paymentStatus,
      channel: payload.channel,
      subtotal,
      tax,
      shipping: payload.shipping,
      discount: payload.discount,
      total,
      notes: payload.notes,
      placed_at: now,
      completed_at: payload.status === "delivered" ? now : null,
      cancelled_at: payload.status === "cancelled" ? now : null,
    })
    .select("id")
    .single();

  if (orderError || !inserted) {
    throw new Error(toPublicErrorMessage(orderError));
  }

  const orderId = String((inserted as { id: string }).id);
  const itemRows = payload.items.map((item) => ({
    order_id: orderId,
    product_id: item.productId ?? null,
    product_name: item.productName,
    sku: item.sku,
    quantity: item.quantity,
    unit_price: item.unitPrice,
  }));

  const { error: itemsError } = await client
    .from("order_items")
    .insert(itemRows);

  if (itemsError) {
    // Best-effort rollback so a failed item insert does not leave an empty order.
    await client.from("orders").delete().eq("id", orderId);
    throw new Error(toPublicErrorMessage(itemsError));
  }

  const order = await getOrderById(client, orderId);
  return { order, source: "supabase" };
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<OrderMutationResult> {
  const client = await createSupabaseServerClient();
  if (!client) {
    return updateMockOrderStatus(id, status);
  }

  const now = new Date().toISOString();
  const { data, error } = await client
    .from("orders")
    .update({
      status,
      completed_at: status === "delivered" ? now : null,
      cancelled_at: status === "cancelled" ? now : null,
    })
    .eq("id", id)
    .select(ORDER_SELECT)
    .maybeSingle();

  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  if (!data) {
    throw new OrderNotFoundError(id);
  }

  return { order: mapOrderRow(data as unknown as OrderRow), source: "supabase" };
}
