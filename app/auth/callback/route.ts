import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Lien de confirmation de l'e-mail (si la confirmation est activée dans Supabase).
 * Supabase renvoie ici avec un code à usage unique : on l'échange contre une session,
 * puis on envoie la personne vers /bienvenue (le Dashboard si elle a déjà une organisation).
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const url = request.nextUrl.clone();
  url.search = "";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      url.pathname = "/bienvenue";
      return NextResponse.redirect(url);
    }
  }
  url.pathname = "/connexion";
  return NextResponse.redirect(url);
}
