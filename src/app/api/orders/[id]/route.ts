import {
  OrderNotFoundError,
  updateOrderStatus,
} from "@/lib/queries/orders";
import {
  getSupabaseErrorStatus,
  toPublicErrorMessage,
} from "@/lib/supabase/server";
import {
  formatZodIssues,
  orderIdSchema,
  updateOrderStatusSchema,
} from "@/lib/validation/orders";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = orderIdSchema.safeParse(id);
  if (!parsedId.success) {
    return Response.json(
      {
        error: "Invalid order id.",
        issues: formatZodIssues(parsedId.error),
      },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateOrderStatusSchema.safeParse(body);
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
    const result = await updateOrderStatus(parsedId.data, parsed.data.status);
    return Response.json(result);
  } catch (error) {
    if (error instanceof OrderNotFoundError) {
      return Response.json({ error: error.message }, { status: 404 });
    }
    return Response.json(
      { error: toPublicErrorMessage(error) },
      { status: getSupabaseErrorStatus(error) },
    );
  }
}
