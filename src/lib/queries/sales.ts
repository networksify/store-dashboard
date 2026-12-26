import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  PaymentMethod,
  SalesRange,
  SalesSeriesMap,
} from "@/constants/dashboard";
import {
  ORDER_CHANNELS,
  PAYMENT_METHODS,
  type DbOrderChannel,
  type SalesBreakdownItem,
  type SalesDashboardData,
  type SalesKpiSummary,
  type SalesProductBreakdown,
} from "@/constants/orders";
import { salesSeries } from "@/configs/dashboard/mockData";
import { getMockOrdersSnapshot } from "@/lib/queries/orders";
import {
  createSupabaseServerClient,
  toPublicErrorMessage,
} from "@/lib/supabase/server";

const DAY_MS = 24 * 60 * 60 * 1000;
const BREAKDOWN_RANGE: SalesRange = "30d";

const RANGE_CONFIG: Record<
  SalesRange,
  { days: number; points: number; stepDays: number }
> = {
  "7d": { days: 7, points: 7, stepDays: 1 },
  "30d": { days: 30, points: 15, stepDays: 2 },
  "90d": { days: 90, points: 18, stepDays: 5 },
};

interface SaleRow {
  id: string;
  order_id: string;
  order_number: string;
  customer_name: string | null;
  subtotal: number | string;
  tax: number | string;
  shipping: number | string;
  discount: number | string;
  total_amount: number | string;
  payment_method: PaymentMethod;
  channel: DbOrderChannel;
  sale_date: string;
}

interface SaleItemRow {
  order_id: string;
  product_name: string;
  quantity: number | string;
  unit_price: number | string;
  line_total: number | string;
}

interface NormalizedSaleItem {
  productName: string;
  quantity: number;
  revenue: number;
}

interface NormalizedSale {
  orderId: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  channel: DbOrderChannel;
  saleDateMs: number;
  items: NormalizedSaleItem[];
}

function toNumber(value: number | string | null | undefined): number {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function percentChange(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return round2(((current - previous) / previous) * 100);
}

function sumRevenue(sales: NormalizedSale[]): number {
  return round2(sales.reduce((sum, sale) => sum + sale.totalAmount, 0));
}

function sumItems(sales: NormalizedSale[]): number {
  return sales.reduce(
    (sum, sale) =>
      sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
}

function buildKpis(
  sales: NormalizedSale[],
  nowMs: number,
  days: number,
): SalesKpiSummary {
  const currentStart = nowMs - days * DAY_MS;
  const previousStart = nowMs - 2 * days * DAY_MS;

  const current = sales.filter(
    (sale) => sale.saleDateMs >= currentStart && sale.saleDateMs <= nowMs,
  );
  const previous = sales.filter(
    (sale) =>
      sale.saleDateMs >= previousStart && sale.saleDateMs < currentStart,
  );

  const revenue = sumRevenue(current);
  const previousRevenue = sumRevenue(previous);
  const completedSales = current.length;
  const previousCompletedSales = previous.length;
  const averageOrderValue =
    completedSales > 0 ? round2(revenue / completedSales) : 0;
  const previousAverage =
    previousCompletedSales > 0
      ? round2(previousRevenue / previousCompletedSales)
      : 0;
  const itemsSold = sumItems(current);
  const previousItemsSold = sumItems(previous);

  return {
    revenue,
    completedSales,
    averageOrderValue,
    itemsSold,
    revenueDelta: percentChange(revenue, previousRevenue),
    completedSalesDelta: percentChange(
      completedSales,
      previousCompletedSales,
    ),
    averageOrderValueDelta: percentChange(
      averageOrderValue,
      previousAverage,
    ),
    itemsSoldDelta: percentChange(itemsSold, previousItemsSold),
  };
}

function buildSeries(
  sales: NormalizedSale[],
  now: Date,
  range: SalesRange,
): number[] {
  const { points, stepDays } = RANGE_CONFIG[range];
  const todayStart = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );

  return Array.from({ length: points }, (_, index) => {
    const endExclusive =
      todayStart + DAY_MS - (points - 1 - index) * stepDays * DAY_MS;
    const start = endExclusive - stepDays * DAY_MS;
    const bucketRevenue = sales
      .filter(
        (sale) =>
          sale.saleDateMs >= start && sale.saleDateMs < endExclusive,
      )
      .reduce((sum, sale) => sum + sale.totalAmount, 0);
    return round2(bucketRevenue);
  });
}

function buildBreakdown(
  sales: NormalizedSale[],
  nowMs: number,
): SalesDashboardData["breakdown"] {
  const start = nowMs - RANGE_CONFIG[BREAKDOWN_RANGE].days * DAY_MS;
  const recent = sales.filter(
    (sale) => sale.saleDateMs >= start && sale.saleDateMs <= nowMs,
  );
  const totalRevenue = sumRevenue(recent);

  const groupBy = (
    keys: readonly string[],
    getKey: (sale: NormalizedSale) => string,
  ): SalesBreakdownItem[] =>
    keys
      .map((key) => {
        const matching = recent.filter((sale) => getKey(sale) === key);
        const revenue = sumRevenue(matching);
        return {
          key,
          revenue,
          count: matching.length,
          share:
            totalRevenue > 0
              ? round2((revenue / totalRevenue) * 100)
              : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

  const productMap = new Map<string, SalesProductBreakdown>();
  for (const sale of recent) {
    for (const item of sale.items) {
      const existing = productMap.get(item.productName);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue = round2(existing.revenue + item.revenue);
      } else {
        productMap.set(item.productName, {
          productName: item.productName,
          quantity: item.quantity,
          revenue: round2(item.revenue),
        });
      }
    }
  }

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    byChannel: groupBy(ORDER_CHANNELS, (sale) => sale.channel),
    byPayment: groupBy(PAYMENT_METHODS, (sale) => sale.paymentMethod),
    topProducts,
  };
}

function emptySeries(): SalesSeriesMap {
  return {
    "7d": Array.from({ length: RANGE_CONFIG["7d"].points }, () => 0),
    "30d": Array.from({ length: RANGE_CONFIG["30d"].points }, () => 0),
    "90d": Array.from({ length: RANGE_CONFIG["90d"].points }, () => 0),
  };
}

function emptyKpis(): SalesKpiSummary {
  return {
    revenue: 0,
    completedSales: 0,
    averageOrderValue: 0,
    itemsSold: 0,
    revenueDelta: 0,
    completedSalesDelta: 0,
    averageOrderValueDelta: 0,
    itemsSoldDelta: 0,
  };
}

function getMockSalesDashboard(): SalesDashboardData {
  const deliveredOrders = getMockOrdersSnapshot().filter(
    (order) => order.status === "delivered",
  );

  const sales: NormalizedSale[] = deliveredOrders.map((order) => ({
    orderId: order.id,
    totalAmount: order.total,
    paymentMethod: order.paymentMethod,
    channel: order.channel,
    saleDateMs: new Date(order.placedAt).getTime(),
    items: order.items.map((item) => ({
      productName: item.productName,
      quantity: item.quantity,
      revenue: item.lineTotal,
    })),
  }));

  const revenue = sumRevenue(sales);
  const completedSales = sales.length;
  const averageOrderValue =
    completedSales > 0 ? round2(revenue / completedSales) : 0;
  const itemsSold = sumItems(sales);
  const latestSaleMs = sales.reduce(
    (latest, sale) => Math.max(latest, sale.saleDateMs),
    0,
  );

  return {
    kpis: {
      revenue,
      completedSales,
      averageOrderValue,
      itemsSold,
      revenueDelta: 12.5,
      completedSalesDelta: 8.2,
      averageOrderValueDelta: 4.6,
      itemsSoldDelta: 6.1,
    },
    series: {
      "7d": [...salesSeries["7d"]],
      "30d": [...salesSeries["30d"]],
      "90d": [...salesSeries["90d"]],
    },
    breakdown: buildBreakdown(sales, latestSaleMs || Date.now()),
    breakdownRange: BREAKDOWN_RANGE,
    source: "mock",
  };
}

async function fetchSalesRows(
  client: SupabaseClient,
  startIso: string,
): Promise<SaleRow[]> {
  const { data, error } = await client
    .from("sales")
    .select(
      "id, order_id, order_number, customer_name, subtotal, tax, shipping, discount, total_amount, payment_method, channel, sale_date",
    )
    .gte("sale_date", startIso)
    .order("sale_date", { ascending: true })
    .limit(10_000);

  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  return (data ?? []) as unknown as SaleRow[];
}

async function fetchSaleItems(
  client: SupabaseClient,
  orderIds: string[],
): Promise<Map<string, NormalizedSaleItem[]>> {
  const map = new Map<string, NormalizedSaleItem[]>();
  if (orderIds.length === 0) {
    return map;
  }

  const { data, error } = await client
    .from("order_items")
    .select("order_id, product_name, quantity, unit_price, line_total")
    .in("order_id", orderIds);

  if (error) {
    throw new Error(toPublicErrorMessage(error));
  }

  for (const row of (data ?? []) as unknown as SaleItemRow[]) {
    const item: NormalizedSaleItem = {
      productName: row.product_name,
      quantity: toNumber(row.quantity),
      revenue: toNumber(row.line_total),
    };
    const existing = map.get(row.order_id);
    if (existing) {
      existing.push(item);
    } else {
      map.set(row.order_id, [item]);
    }
  }

  return map;
}

export async function getSalesDashboard(): Promise<SalesDashboardData> {
  const client = await createSupabaseServerClient();
  if (!client) {
    return getMockSalesDashboard();
  }

  const now = new Date();
  const nowMs = now.getTime();
  const startIso = new Date(nowMs - 180 * DAY_MS).toISOString();

  const saleRows = await fetchSalesRows(client, startIso);
  if (saleRows.length === 0) {
    return {
      kpis: emptyKpis(),
      series: emptySeries(),
      breakdown: {
        byChannel: [],
        byPayment: [],
        topProducts: [],
      },
      breakdownRange: BREAKDOWN_RANGE,
      source: "supabase",
    };
  }

  const orderIds = Array.from(new Set(saleRows.map((row) => row.order_id)));
  const itemsByOrder = await fetchSaleItems(client, orderIds);

  const sales: NormalizedSale[] = saleRows.map((row) => ({
    orderId: row.order_id,
    totalAmount: toNumber(row.total_amount),
    paymentMethod: row.payment_method,
    channel: row.channel,
    saleDateMs: new Date(row.sale_date).getTime(),
    items: itemsByOrder.get(row.order_id) ?? [],
  }));

  return {
    kpis: buildKpis(sales, nowMs, RANGE_CONFIG["30d"].days),
    series: {
      "7d": buildSeries(sales, now, "7d"),
      "30d": buildSeries(sales, now, "30d"),
      "90d": buildSeries(sales, now, "90d"),
    },
    breakdown: buildBreakdown(sales, nowMs),
    breakdownRange: BREAKDOWN_RANGE,
    source: "supabase",
  };
}
