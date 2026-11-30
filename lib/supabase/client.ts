import { createBrowserClient } from "@supabase/ssr";

/**
 * Client Supabase pour les composants qui tournent dans le navigateur ("use client").
 * N'utilise que l'URL et la clé publique (publishable) : la sécurité repose sur la RLS.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
