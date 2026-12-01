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

/** Nom lu dans une table jointe (Supabase renvoie un objet, ou un tableau selon le lien). */
const nomJoint = (v: unknown): string | null => {
  const ligne = (Array.isArray(v) ? v[0] : v) as { nom?: string } | null | undefined;
  return ligne?.nom ?? null;
};

/** Le profil de la personne connectée, ou null si personne n'est connecté. Lu une seule fois par requête. */
export const lireProfil = cache(async (): Promise<Profil | null> => {
  const supabase = await createClient();
  // getClaims vérifie la signature du jeton de connexion (comme proxy.ts), sans aller-retour réseau
  // quand le projet utilise des clés de signature asymétriques.
  const { data: auth } = await supabase.auth.getClaims();
  const idPersonne = auth?.claims?.sub;
  if (!idPersonne) return null;

  // Une seule requête : le profil, le nom de son organisation et le nom de son équipe.
  const { data: p, error } = await supabase
    .from("profiles")
    .select(
      "id, firstname, lastname, email, role, id_organisation, id_equipe, " +
        "organisation:organisations!profiles_id_organisation_fkey(nom), equipe:equipes!profiles_id_equipe_fkey(nom)",
    )
    .eq("id", idPersonne)
    .single<{
      id: string;
      firstname: string | null;
      lastname: string | null;
      email: string;
      role: string;
      id_organisation: number | null;
      id_equipe: number | null;
      organisation: unknown;
      equipe: unknown;
    }>();
  if (error || !p) throw new Error("Profil introuvable : " + (error?.message ?? "aucune ligne"));

  return {
    id: p.id,
    firstname: p.firstname,
    lastname: p.lastname,
    email: p.email,
    role: p.role === "admin" ? "admin" : "membre",
    idOrganisation: p.id_organisation,
    idEquipe: p.id_equipe,
    organisation: p.id_organisation ? nomJoint(p.organisation) : null,
    equipe: p.id_equipe ? nomJoint(p.equipe) : null,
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
