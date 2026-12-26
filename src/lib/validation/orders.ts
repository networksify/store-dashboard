import { z } from "zod";
import {
  ORDER_CHANNELS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from "@/constants/orders";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null));

const optionalEmail = z
  .union([z.literal(""), z.string().trim().email().max(254)])
  .nullish()
  .transform((value) => (value ? value : null));

export const orderIdSchema = z.string().trim().min(1).max(100);

export const orderListQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  status: z
    .enum(["all", ...ORDER_STATUSES])
    .optional()
    .default("all"),
  page: z.coerce.number().int().min(1).max(100_000).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(8),
});

export const createOrderItemSchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  productName: z.string().trim().min(1).max(200),
  sku: optionalText(100),
  quantity: z.coerce.number().int().min(1).max(10_000),
  unitPrice: z.coerce.number().min(0).max(10_000_000),
});

export const createOrderSchema = z
  .object({
    orderNumber: optionalText(50),
    customerName: z.string().trim().min(1).max(200),
    customerEmail: optionalEmail,
    customerPhone: optionalText(50),
    status: z.enum(ORDER_STATUSES).optional().default("pending"),
    paymentMethod: z.enum(PAYMENT_METHODS).optional().default("card"),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional().default("unpaid"),
    channel: z.enum(ORDER_CHANNELS).optional().default("online"),
    taxRate: z.coerce.number().min(0).max(100).optional().default(0),
    shipping: z.coerce.number().min(0).max(10_000_000).optional().default(0),
    discount: z.coerce.number().min(0).max(10_000_000).optional().default(0),
    notes: optionalText(1000),
    items: z.array(createOrderItemSchema).min(1).max(50),
  })
  .superRefine((data, ctx) => {
    const subtotal = data.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
    const tax = subtotal * (data.taxRate / 100);
    const maxDiscount = subtotal + tax + data.shipping;

    if (data.discount > maxDiscount) {
      ctx.addIssue({
        code: "custom",
        path: ["discount"],
        message: "Discount cannot exceed subtotal, tax and shipping.",
      });
    }
  });

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
export type CreateOrderPayload = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusPayload = z.infer<typeof updateOrderStatusSchema>;

export function formatZodIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
