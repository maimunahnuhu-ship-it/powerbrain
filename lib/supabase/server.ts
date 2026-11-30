import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

/**
 * Client Supabase pour le serveur (composants serveur, actions serveur, route handlers).
 * La session de la personne connectée est lue dans les cookies.
 * Un nouveau client par requête (ne jamais le partager entre deux requêtes).
 */
export async function createClient() {
  // Tout ce qui lit la session se fait au moment de la visite, jamais pendant le préchargement :
  // la bibliothèque Supabase lit l'heure (Date.now) pour vérifier l'expiration de la session.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appelé depuis un composant serveur : on ne peut pas écrire de cookie ici.
            // Pas grave : le proxy (proxy.ts) rafraîchit la session à chaque requête.
          }
        },
      },
    },
  );
}
