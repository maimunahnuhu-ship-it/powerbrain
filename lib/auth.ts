import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Couche d'accès aux données (DAL) pour la personne connectée.
 * Toutes les pages et actions passent par ici : la personne est toujours revérifiée côté serveur.
 * Le rôle est lu en base (profiles.role), jamais dans le navigateur ni dans le jeton.
 */

export type Profil = {
  id: string;
  firstname: string | null;
  lastname: string | null;
  email: string;
  role: "admin" | "membre";
  idOrganisation: number | null;
  idEquipe: number | null;
  organisation: string | null;
  equipe: string | null;
};

/** Le profil de la personne connectée, ou null si personne n'est connecté. Lu une seule fois par requête. */
export const lireProfil = cache(async (): Promise<Profil | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;

  const { data: p, error } = await supabase
    .from("profiles")
    .select("id, firstname, lastname, email, role, id_organisation, id_equipe")
    .eq("id", auth.user.id)
    .single();
  if (error || !p) throw new Error("Profil introuvable : " + (error?.message ?? "aucune ligne"));

  const [org, equipe] = await Promise.all([
    p.id_organisation
      ? supabase.from("organisations").select("nom").eq("id_organisation", p.id_organisation).single()
      : null,
    p.id_equipe ? supabase.from("equipes").select("nom").eq("id_equipe", p.id_equipe).single() : null,
  ]);

  return {
    id: p.id,
    firstname: p.firstname,
    lastname: p.lastname,
    email: p.email,
    role: p.role === "admin" ? "admin" : "membre",
    idOrganisation: p.id_organisation,
    idEquipe: p.id_equipe,
    organisation: org?.data?.nom ?? null,
    equipe: equipe?.data?.nom ?? null,
  };
});

/** Pour les pages de l'application : connecté ET dans une organisation. Sinon, redirection. */
export async function exigerMembre(): Promise<Profil> {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (!profil.idOrganisation) redirect("/bienvenue");
  return profil;
}

/** Pour les pages d'administration : un membre est renvoyé vers le Dashboard (docs/ecrans.md § 0). */
export async function exigerAdmin(): Promise<Profil> {
  const profil = await exigerMembre();
  if (profil.role !== "admin") redirect("/dashboard");
  return profil;
}
