import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createClient as createSsrServerClient } from "../../../utils/supabase/server";

export const MOCK_STORE_ID = "11111111-1111-4111-8111-111111111111";

export class SupabaseAuthRequiredError extends Error {
  constructor() {
    super(
      "Supabase requires a signed-in store user (RLS). Sign in with an account linked to a store profile, or for local testing only add SUPABASE_SERVICE_ROLE_KEY to .env.local and run `bun run dev`.",
    );
    this.name = "SupabaseAuthRequiredError";
  }
}

export interface SupabaseServerConfig {
  url: string;
  publishableKey: string | null;
  serviceRoleKey: string | null;
  usingServiceRole: boolean;
}

/**
 * Server-only Supabase configuration.
 *
 * The service role key is read ONLY on the server and ONLY outside production
 * for local testing before auth/RLS is wired. Never import this module from a
 * "use client" file and never expose the key with a NEXT_PUBLIC_ prefix.
 */
function getPublishableKey(): string | null {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    null
  );
}

function getDevServiceRoleKey(): string | null {
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null;
}

export function getSupabaseServerConfig(): SupabaseServerConfig | null {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim();
  if (!url) {
    return null;
  }

  const publishableKey = getPublishableKey();
  const serviceRoleKey = getDevServiceRoleKey();
  if (!publishableKey && !serviceRoleKey) {
    return null;
  }

  return {
    url,
    publishableKey,
    serviceRoleKey,
    usingServiceRole: Boolean(serviceRoleKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseServerConfig() !== null;
}

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const config = getSupabaseServerConfig();
  if (!config) {
    return null;
  }

  // Prefer the cookie-bound SSR client whenever a real user session exists.
  if (config.publishableKey) {
    const cookieStore = await cookies();
    const ssrClient = createSsrServerClient(cookieStore);

    try {
      const { data, error } = await ssrClient.auth.getUser();
      if (!error && data.user) {
        return ssrClient;
      }
    } catch {
      // Fall through to the local dev bypass or the friendly auth message.
    }
  }

  // Local testing only: server-only service role bypass for dev when no user
  // session exists. Ignored in production by getDevServiceRoleKey().
  if (config.serviceRoleKey) {
    return createClient(config.url, config.serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  throw new SupabaseAuthRequiredError();
}

export function getSupabaseErrorStatus(error: unknown): number {
  if (error instanceof SupabaseAuthRequiredError) {
    return 401;
  }

  const message = getErrorMessage(error);
  if (
    /row-level security|permission denied|blocked this request with RLS|table permissions are missing/i.test(
      message,
    )
  ) {
    return 403;
  }

  return 500;
}

function getErrorMessage(error: unknown): string {
  if (!error) {
    return "";
  }

  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && "message" in error) {
    return String((error as { message?: unknown }).message ?? "");
  }

  return String(error);
}

export function toPublicErrorMessage(error: unknown): string {
  const fallback = "Something went wrong while talking to Supabase.";

  if (error instanceof SupabaseAuthRequiredError) {
    return error.message;
  }

  const message = getErrorMessage(error);
  if (!message) {
    return fallback;
  }

  if (/permission denied for table/i.test(message)) {
    return "Supabase table permissions are missing. Run supabase/schema.sql (or the grants in supabase/verify-rls.sql) in the SQL Editor.";
  }

  if (/row-level security|permission denied/i.test(message)) {
    return "Supabase blocked this request with RLS. Make sure your signed-in user has an active profile linked to the store, or for local testing only add SUPABASE_SERVICE_ROLE_KEY to .env.local and restart `bun run dev`.";
  }

  if (/relation .* does not exist|could not find the table/i.test(message)) {
    return "The Supabase tables were not found. Run supabase/schema.sql in the SQL Editor first.";
  }

  return message;
}
