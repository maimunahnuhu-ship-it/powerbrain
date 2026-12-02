import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cheminDeRetour } from "@/lib/extension";

/**
 * Proxy (anciennement « middleware ») : passe avant chaque page.
 * 1. Rafraîchit la session Supabase (cookies) pour qu'elle n'expire pas en cours de visite.
 * 2. Contrôle rapide : sans connexion, toute page privée renvoie vers /connexion ;
 *    une personne connectée qui ouvre /connexion ou /inscription va vers /dashboard.
 *    La page demandée est gardée dans « ?suivant= » (chemin interne seulement) : après la connexion, on y revient
 *    (par exemple le formulaire « Nouvelle fiche » pré-rempli par l'extension Chrome).
 * Ce n'est qu'un premier filtre : chaque page et chaque action revérifient la personne côté serveur
 * (lib/auth.ts), et la base protège les données avec la RLS (migrations 0007 et 0008, docs/securite.md).
 */

/** Pages accessibles sans être connecté. */
const PAGES_PUBLIQUES = ["/connexion", "/inscription", "/auth/callback"];
/** Connecteur MCP en ligne : il gère lui-même sa sécurité (jeton OAuth obligatoire), sans session ni redirection. */
const ROUTES_MCP = ["/mcp", "/.well-known/oauth-protected-resource", "/api/oauth-protected-resource"];

export async function proxy(request: NextRequest) {
  const mcp = request.nextUrl.pathname;
  if (ROUTES_MCP.some((p) => mcp === p || mcp.startsWith(p + "/"))) return NextResponse.next({ request });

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
    const suivant = cheminDeRetour(chemin + request.nextUrl.search);
    const garder = suivant && chemin !== "/" && chemin !== "/dashboard";
    return redirection(request, "/connexion", response, garder ? suivant : null);
  }
  if (connecte && (chemin === "/connexion" || chemin === "/inscription")) {
    const suivant = cheminDeRetour(request.nextUrl.searchParams.get("suivant"));
    if (suivant) {
      const [vers, recherche = ""] = suivant.split("?");
      return redirection(request, vers, response, null, recherche);
    }
    return redirection(request, "/dashboard", response);
  }
  return response;
}

/** Redirige en gardant les cookies de session qui viennent d'être rafraîchis. */
function redirection(request: NextRequest, vers: string, response: NextResponse, suivant: string | null = null, recherche = "") {
  const url = request.nextUrl.clone();
  url.pathname = vers;
  url.search = recherche ? `?${recherche}` : "";
  if (suivant) url.searchParams.set("suivant", suivant);
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  // Toutes les pages, sauf les fichiers statiques et les images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
