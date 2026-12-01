import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";

/** Comptes de test Studio Nova (supabase/seed.sql). Le mot de passe est dans le .env (E2E_PASSWORD). */
export const COMPTES = {
  lea: "lea@studionova.test", // membre, équipe Marketing
  tom: "tom@studionova.test", // membre, équipe Produit
  admin: "admin@studionova.test", // admin de Studio Nova (équipe Produit)
} as const;

/** Tout ce que les tests créent commence par ce préfixe : facile à retrouver et à nettoyer. */
export const PREFIXE = "[E2E]";
export const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Un client Supabase « comme un attaquant » : la clé publique + le jeton d'une personne connectée. */
export async function clientConnecte(email: string): Promise<SupabaseClient> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password: process.env.E2E_PASSWORD! });
  if (error) throw new Error(`Connexion impossible pour ${email} : ${error.message}`);
  return supabase;
}

/** Le profil de la personne connectée (lu en base). */
export async function monProfil(supabase: SupabaseClient) {
  const { data: u } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, id_organisation, id_equipe")
    .eq("id", u.user!.id)
    .single();
  if (error) throw new Error("Profil illisible : " + error.message);
  return data as { id: string; role: string; id_organisation: number; id_equipe: number };
}

/** Crée une fiche de test par l'API et renvoie son id. */
export async function creerFicheTest(
  supabase: SupabaseClient,
  f: { titre: string; id_equipe: number; id_auteur: string; tags?: string[]; contenu?: string },
): Promise<number> {
  const { data, error } = await supabase
    .from("fiches")
    .insert({ contenu: "Fiche créée par les tests E2E.", tags: [], source: "main", ...f })
    .select("id_fiche")
    .single();
  if (error) throw new Error("Fiche de test non créée : " + error.message);
  return data.id_fiche as number;
}

/** Nettoyage : l'admin voit et peut supprimer toutes les fiches de l'organisation. */
export async function supprimerFichesTest(admin: SupabaseClient) {
  const { error } = await admin.from("fiches").delete().like("titre", `${PREFIXE}%`);
  if (error) throw new Error("Nettoyage des fiches impossible : " + error.message);
}

/** Connexion par l'écran E1, visite guidée déjà vue (elle masquerait le Dashboard). */
export async function seConnecterUI(page: Page, email: string) {
  await page.addInitScript(() => localStorage.setItem("pb-visite-vue", "1"));
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("**/dashboard");
}
