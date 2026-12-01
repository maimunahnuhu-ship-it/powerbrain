import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (anciennement « middleware ») : passe avant chaque page.
 * 1. Rafraîchit la session Supabase (cookies) pour qu'elle n'expire pas en cours de visite.
 * 2. Contrôle rapide : sans connexion, toute page privée renvoie vers /connexion ;
 *    une personne connectée qui ouvre /connexion ou /inscription va vers /dashboard.
 * Ce n'est qu'un premier filtre : chaque page et chaque action revérifient la personne côté serveur
 * (lib/auth.ts), et la base protège les données avec la RLS (migrations 0007 et 0008, docs/securite.md).
 */

/** Pages accessibles sans être connecté. */
const PAGES_PUBLIQUES = ["/connexion", "/inscription", "/auth/callback"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Une réponse qui pose des cookies de session ne doit jamais être mise en cache.
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // getClaims vérifie le jeton de connexion (ne jamais faire confiance au cookie sans le vérifier).
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims?.sub);

  const chemin = request.nextUrl.pathname;
  const publique = PAGES_PUBLIQUES.some((p) => chemin === p || chemin.startsWith(p + "/"));

  if (!connecte && !publique) {
    return redirection(request, "/connexion", response);
  }
  if (connecte && (chemin === "/connexion" || chemin === "/inscription")) {
    return redirection(request, "/dashboard", response);
  }
  return response;
}

/** Redirige en gardant les cookies de session qui viennent d'être rafraîchis. */
function redirection(request: NextRequest, vers: string, response: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = vers;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  // Toutes les pages, sauf les fichiers statiques et les images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
