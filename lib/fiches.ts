import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/auth";
import type { Source } from "@/lib/fiches-regles";

/**
 * Accès aux fiches côté serveur (DAL).
 * Fiches visibles (ecrans.md § 0) : un membre voit celles de son équipe ;
 * un admin voit celles de toutes les équipes de son organisation.
 * La base applique les mêmes règles avec la RLS (migration 0007) : ce filtrage ici n'est qu'un confort.
 */

export type Equipe = { id: number; nom: string };

export type Fiche = {
  id: number;
  titre: string;
  contenu: string;
  tags: string[];
  idEquipe: number;
  idAuteur: string;
  source: Source;
  urlSource: string | null;
  createdAt: string;
};

type LigneFiche = {
  id_fiche: number;
  titre: string;
  contenu: string | null;
  tags: string[] | null;
  id_equipe: number;
  id_auteur: string;
  source: Source;
  url_source: string | null;
  created_at: string;
};

const COLONNES = "id_fiche, titre, contenu, tags, id_equipe, id_auteur, source, url_source, created_at";

function versFiche(l: LigneFiche): Fiche {
  return {
    id: l.id_fiche,
    titre: l.titre,
    contenu: l.contenu ?? "",
    tags: l.tags ?? [],
    idEquipe: l.id_equipe,
    idAuteur: l.id_auteur,
    source: l.source,
    urlSource: l.url_source,
    createdAt: l.created_at,
  };
}

/** Les équipes de l'organisation de la personne, triées par nom. */
export const equipesOrganisation = cache(async (idOrganisation: number): Promise<Equipe[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("equipes")
    .select("id_equipe, nom")
    .eq("id_organisation", idOrganisation)
    .order("nom");
  if (error) throw new Error("Équipes illisibles : " + error.message);
  return (data ?? []).map((e) => ({ id: e.id_equipe, nom: e.nom }));
});

/** Les équipes dont la personne voit les fiches. */
export async function equipesVisibles(profil: Profil): Promise<Equipe[]> {
  const toutes = await equipesOrganisation(profil.idOrganisation!);
  if (profil.role === "admin") return toutes;
  return toutes.filter((e) => e.id === profil.idEquipe);
}

/** Supabase renvoie 1 000 lignes au maximum par requête : on lit par pages jusqu'à la fin. */
async function toutesLesPages<T>(page: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await page(de, de + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

/**
 * Toutes les fiches visibles (les plus récentes d'abord), les liens entre elles,
 * et le nombre de liens de chaque fiche.
 */
export const fichesVisibles = cache(async (profil: Profil) => {
  const vide = { fiches: [] as Fiche[], liens: [] as [number, number][], nbLiens: {} as Record<number, number> };
  const admin = profil.role === "admin";
  if (!admin && !profil.idEquipe) return { equipes: [] as Equipe[], ...vide };

  // Les équipes et les fiches sont lues en même temps (pas l'une après l'autre) :
  // un membre lit les fiches de son équipe, un admin celles des équipes de son organisation (jointure).
  const supabase = await createClient();
  const [equipes, lignes] = await Promise.all([
    equipesVisibles(profil),
    toutesLesPages<LigneFiche>((de, a) => {
      const requete = admin
        ? supabase
            .from("fiches")
            .select(COLONNES + ", equipes!inner(id_organisation)")
            .eq("equipes.id_organisation", profil.idOrganisation!)
        : supabase.from("fiches").select(COLONNES).eq("id_equipe", profil.idEquipe!);
      return requete.order("created_at", { ascending: false }).order("id_fiche").range(de, a) as unknown as PromiseLike<{
        data: LigneFiche[] | null;
        error: { message: string } | null;
      }>;
    }).catch((e: Error) => {
      throw new Error("Fiches illisibles : " + e.message);
    }),
  ]);
  if (!equipes.length) return { equipes, ...vide };
  const fiches = lignes.map(versFiche);

  // Les deux fiches d'un lien sont toujours dans la même équipe : on lit les liens dont la fiche_1 est visible.
  const liens: [number, number][] = [];
  const nbLiens: Record<number, number> = {};
  const idsFiches = fiches.map((f) => f.id);
  for (let i = 0; i < idsFiches.length; i += 300) {
    const morceau = idsFiches.slice(i, i + 300);
    const lus = await toutesLesPages<{ fiche_1: number; fiche_2: number }>((de, a) =>
      supabase.from("liens").select("fiche_1, fiche_2").in("fiche_1", morceau).order("id_lien").range(de, a),
    ).catch((e: Error) => {
      throw new Error("Liens illisibles : " + e.message);
    });
    for (const l of lus) {
      liens.push([l.fiche_1, l.fiche_2]);
      nbLiens[l.fiche_1] = (nbLiens[l.fiche_1] ?? 0) + 1;
      nbLiens[l.fiche_2] = (nbLiens[l.fiche_2] ?? 0) + 1;
    }
  }
  return { equipes, fiches, liens, nbLiens };
});

/** Une fiche, seulement si la personne a le droit de la voir. Sinon null (« Fiche introuvable »). */
export async function ficheVisible(profil: Profil, id: number): Promise<Fiche | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("fiches").select(COLONNES).eq("id_fiche", id).maybeSingle();
  if (error) throw new Error("Fiche illisible : " + error.message);
  if (!data) return null;
  const fiche = versFiche(data as LigneFiche);
  const equipes = await equipesVisibles(profil);
  return equipes.some((e) => e.id === fiche.idEquipe) ? fiche : null;
}

/** Titres déjà pris dans une équipe (pour la règle « titre unique dans l'équipe »). */
export async function titresEquipe(idEquipe: number, saufId?: number): Promise<{ id: number; titre: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("fiches").select("id_fiche, titre").eq("id_equipe", idEquipe);
  if (error) throw new Error("Titres illisibles : " + error.message);
  return (data ?? []).filter((f) => f.id_fiche !== saufId).map((f) => ({ id: f.id_fiche, titre: f.titre }));
}

/** Nom affiché de l'auteur d'une fiche (ou « Compte supprimé »). */
export async function nomAuteur(idAuteur: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("firstname, lastname, email").eq("id", idAuteur).maybeSingle();
  if (!data) return "Compte supprimé";
  const nom = `${(data.firstname ?? "").trim()} ${(data.lastname ?? "").trim()}`.trim();
  return nom || data.email;
}

/* ---------- Droits (ecrans.md E8, E9 ; brief M4, M5, A5, A6) ---------- */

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
