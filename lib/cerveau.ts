import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/auth";
import { equipesOrganisation, fichesVisibles } from "@/lib/fiches";
import { joursDepuis, nombreMots, normaliser, quand, type Source } from "@/lib/fiches-regles";

/** Une fiche telle que le cerveau et le Dashboard en ont besoin (le contenu seulement sous forme de texte de recherche). */
export type NeuroneFiche = {
  id: number;
  titre: string;
  tags: string[];
  idEquipe: number;
  source: Source;
  mots: number;
  /** jours depuis la création (0 = aujourd'hui), heure de Paris */
  jour: number;
  quand: string;
  /** Titre, tags et contenu en minuscules sans accents : pour la recherche qui illumine les neurones. */
  texte: string;
};

export type DonneesCerveau = {
  admin: boolean;
  idEquipe: number | null;
  nomEquipe: string | null;
  organisation: { nom: string; creeLe: string; jours: number };
  /** Équipes de l'organisation (admin) ou sa seule équipe (membre). */
  equipes: { id: number; nom: string }[];
  fiches: NeuroneFiche[];
  liens: [number, number][];
};

/**
 * Données du Dashboard et du cerveau plein écran (Lot 4).
 * Seulement les fiches que la personne a le droit de voir, et les liens entre elles.
 * Les dates sont converties ici en nombres de jours : le navigateur ne calcule rien avec l'heure.
 */
export async function donneesCerveau(profil: Profil): Promise<DonneesCerveau> {
  const supabase = await createClient();
  const [{ fiches, liens }, toutes, org] = await Promise.all([
    fichesVisibles(profil),
    equipesOrganisation(profil.idOrganisation!),
    supabase.from("organisations").select("nom, created_at").eq("id_organisation", profil.idOrganisation!).single(),
  ]);
  if (org.error) throw new Error("Organisation illisible : " + org.error.message);
  const maintenant = new Date();
  const admin = profil.role === "admin";

  return {
    admin,
    idEquipe: profil.idEquipe,
    nomEquipe: profil.equipe,
    organisation: {
      nom: org.data.nom,
      creeLe: new Date(org.data.created_at).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/Paris",
      }),
      jours: joursDepuis(org.data.created_at, maintenant),
    },
    equipes: admin ? toutes : toutes.filter((e) => e.id === profil.idEquipe),
    fiches: fiches.map((f) => ({
      id: f.id,
      titre: f.titre,
      tags: f.tags,
      idEquipe: f.idEquipe,
      source: f.source,
      mots: nombreMots(f.contenu),
      jour: joursDepuis(f.createdAt, maintenant),
      quand: quand(f.createdAt, maintenant),
      texte: normaliser(`${f.titre} ${f.tags.join(" ")} ${f.contenu}`),
    })),
    liens,
  };
}
