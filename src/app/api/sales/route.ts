import { connection } from "next/server";
import { getSalesDashboard } from "@/lib/queries/sales";
import {
  getSupabaseErrorStatus,
  toPublicErrorMessage,
} from "@/lib/supabase/server";

export async function GET() {
  await connection();

  try {
    const result = await getSalesDashboard();
    return Response.json(result);
  } catch (error) {
    return Response.json(
      { error: toPublicErrorMessage(error) },
      { status: getSupabaseErrorStatus(error) },
    );
  }
}
