"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lireProfil } from "@/lib/auth";

/**
 * Actions d'administration (Lot 5). Chacune appelle une fonction de la base (migration 0006) :
 * c'est la base qui vérifie que la personne est admin (rôle lu dans profiles) et qui applique les règles.
 * Ici, on traduit seulement ses refus en messages clairs.
 */

export type Resultat = { erreur?: string; ok?: string; details?: { fiches: number; membres: number } };

async function exigerConnexion() {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (!profil.idOrganisation) redirect("/bienvenue");
  return profil;
}

type ErreurBase = { message: string; hint?: string | null; details?: string | null; code?: string };

/** Les fonctions de la base renvoient un message en français ; on garde celui-ci, sauf erreur inattendue. */
function traduire(error: ErreurBase): Resultat {
  const connus = [
    "pas_admin", "nom_vide", "nom_long", "nom_pris", "equipe_introuvable", "derniere_equipe", "equipe_non_vide",
    "compte_introuvable", "deja_membre", "autre_organisation", "membre_introuvable", "role_invalide", "son_propre_role",
    "dernier_admin",
  ];
  if (error.hint && connus.includes(error.hint)) {
    if (error.hint === "equipe_non_vide" && error.details?.includes(";")) {
      const [fiches, membres] = error.details.split(";").map(Number);
      return { erreur: error.message, details: { fiches, membres } };
    }
    return { erreur: error.message };
  }
  console.error("[admin] refus inattendu :", error.code, error.message);
  return { erreur: "L'action n'a pas pu être faite. Réessaie dans un instant." };
}

async function appeler(fonction: string, args: Record<string, unknown>, ok: string): Promise<Resultat> {
  await exigerConnexion();
  const supabase = await createClient();
  const { error } = await supabase.rpc(fonction, args);
  if (error) return traduire(error);
  revalidatePath("/", "layout"); // listes, compteurs, en-tête, cerveau…
  return { ok };
}

/* ---------- Équipes (E11) ---------- */
export async function creerEquipe(nom: string) {
  return appeler("creer_equipe", { p_nom: nom }, `Équipe « ${nom.trim()} » créée.`);
}
export async function renommerEquipe(idEquipe: number, nom: string) {
  return appeler("renommer_equipe", { p_equipe: idEquipe, p_nom: nom }, `Équipe renommée en « ${nom.trim()} ».`);
}
export async function supprimerEquipe(idEquipe: number, nom: string) {
  return appeler("supprimer_equipe", { p_equipe: idEquipe }, `Équipe « ${nom} » supprimée.`);
}

/* ---------- Membres (E12) ---------- */
export async function ajouterMembre(email: string, idEquipe: number) {
  const e = email.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return { erreur: "Saisis une adresse e-mail valide." };
  return appeler("ajouter_membre", { p_email: e, p_equipe: idEquipe }, `${e} fait maintenant partie de l'organisation.`);
}
export async function changerEquipeMembre(idMembre: string, idEquipe: number, nom: string) {
  return appeler("changer_equipe_membre", { p_membre: idMembre, p_equipe: idEquipe }, `Équipe de ${nom} modifiée.`);
}
export async function changerRole(idMembre: string, role: "admin" | "membre", nom: string) {
  return appeler(
    "changer_role",
    { p_membre: idMembre, p_role: role },
    role === "admin" ? `${nom} est maintenant admin.` : `${nom} n'est plus admin.`,
  );
}
export async function retirerMembre(idMembre: string, nom: string) {
  return appeler("retirer_membre", { p_membre: idMembre }, `${nom} a été retiré·e de l'organisation. Ses fiches restent dans leur équipe.`);
}
