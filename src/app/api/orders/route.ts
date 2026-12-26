import { connection } from "next/server";
import { createOrder, listOrders } from "@/lib/queries/orders";
import {
  getSupabaseErrorStatus,
  toPublicErrorMessage,
} from "@/lib/supabase/server";
import {
  createOrderSchema,
  formatZodIssues,
  orderListQuerySchema,
} from "@/lib/validation/orders";

export async function GET(request: Request) {
  await connection();

  const url = new URL(request.url);
  const parsed = orderListQuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid query parameters.",
        issues: formatZodIssues(parsed.error),
      },
      { status: 400 },
    );
  }

  try {
    const result = await listOrders(parsed.data);
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: toPublicErrorMessage(error) },
      { status: getSupabaseErrorStatus(error) },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Validation failed.",
        issues: formatZodIssues(parsed.error),
      },
      { status: 400 },
    );
  }

  try {
    const result = await createOrder(parsed.data);
    return Response.json(result, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: toPublicErrorMessage(error) },
      { status: getSupabaseErrorStatus(error) },
    );
  }
}
