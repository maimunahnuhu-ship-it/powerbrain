import type { Profil } from "@/lib/auth";
import type { Equipe, Fiche } from "@/lib/fiches";

/**
 * Droits côté application (ecrans.md E8, E9 ; brief M4, M5, A5, A6) — fonctions pures, testables.
 * Elles servent à afficher ou cacher les boutons : c'est la base (RLS, migration 0007) qui refuse vraiment.
 */

/** Modifier : les membres de l'équipe de la fiche, et l'admin de l'organisation. */
export function peutModifier(profil: Profil, fiche: Fiche, equipesOrga: Equipe[]): boolean {
  if (profil.role === "admin") return equipesOrga.some((e) => e.id === fiche.idEquipe);
  return fiche.idEquipe === profil.idEquipe;
}

/** Supprimer : l'auteur de la fiche, et l'admin de l'organisation. */
export function peutSupprimer(profil: Profil, fiche: Fiche, equipesOrga: Equipe[]): boolean {
  if (profil.role === "admin") return equipesOrga.some((e) => e.id === fiche.idEquipe);
  return fiche.idAuteur === profil.id && fiche.idEquipe === profil.idEquipe;
}

/** Dupliquer vers une autre équipe : l'admin seulement. */
export function peutDupliquer(profil: Profil): boolean {
  return profil.role === "admin";
}
