"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lireProfil, type Profil } from "@/lib/auth";
import {
  equipesOrganisation,
  ficheVisible,
  peutDupliquer,
  peutModifier,
  peutSupprimer,
  titresEquipe,
} from "@/lib/fiches";
import {
  LIMITES,
  memeTitre,
  nettoyerTags,
  sourceDepuisMode,
  titreDeCopie,
  type Mode,
} from "@/lib/fiches-regles";

/**
 * Actions sur les fiches. Chaque action revérifie la personne connectée et ses droits côté serveur
 * (rôle lu dans profiles) : masquer un bouton dans l'interface n'est pas une sécurité.
 */

export type EtatFiche = {
  erreur?: string;
  /** Erreurs par champ : le formulaire les affiche sous le champ concerné. */
  champs?: Partial<Record<"titre" | "url" | "tags" | "contenu" | "equipe", string>>;
  /** Fiche existante qui porte déjà ce titre dans l'équipe (lien « Voir la fiche »). */
  doublon?: { id: number; titre: string; equipe: string };
};

async function exigerConnexion(): Promise<Profil> {
  const profil = await lireProfil();
  if (!profil) redirect("/connexion");
  if (!profil.idOrganisation) redirect("/bienvenue");
  return profil;
}

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim();

/** Lit et vérifie les champs communs à la création et à la modification. */
function lireChamps(form: FormData) {
  const titre = texte(form, "titre");
  const contenu = String(form.get("contenu") ?? "").replace(/\s+$/, "");
  const urlSource = texte(form, "url_source");
  const modeBrut = texte(form, "mode");
  const mode: Mode = modeBrut === "dicter" || modeBrut === "coller" ? modeBrut : "ecrire";
  let tags: string[] = [];
  try {
    const brut = JSON.parse(String(form.get("tags") ?? "[]"));
    if (Array.isArray(brut)) tags = nettoyerTags(brut.map(String));
  } catch {
    tags = [];
  }

  const champs: EtatFiche["champs"] = {};
  if (!titre) champs.titre = "Le titre est obligatoire.";
  else if (titre.length > LIMITES.titre) champs.titre = `Le titre est trop long (${LIMITES.titre} caractères au maximum).`;
  if (contenu.length > LIMITES.contenu) champs.contenu = "Le contenu est trop long.";
  if (tags.length > LIMITES.tags) champs.tags = `${LIMITES.tags} tags au maximum.`;
  else if (tags.some((t) => t.length > LIMITES.tag)) champs.tags = `Un tag fait ${LIMITES.tag} caractères au maximum.`;
  if (urlSource) {
    let ok = false;
    try {
      const u = new URL(urlSource);
      ok = (u.protocol === "https:" || u.protocol === "http:") && urlSource.length <= LIMITES.url;
    } catch {
      ok = false;
    }
    if (!ok) champs.url = "Saisis une adresse web complète, qui commence par https://";
  }

  return { titre, contenu, urlSource, mode, tags, source: sourceDepuisMode(mode, urlSource), champs };
}

/** Message « titre déjà pris » avec la fiche concernée, ou null si le titre est libre. */
async function verifierTitre(titre: string, idEquipe: number, nomEquipe: string, saufId?: number) {
  const existantes = await titresEquipe(idEquipe, saufId);
  const doublon = existantes.find((f) => memeTitre(f.titre, titre));
  if (!doublon) return null;
  return {
    champs: { titre: `Une fiche « ${doublon.titre} » existe déjà dans l'équipe ${nomEquipe}. Choisis un autre titre.` },
    doublon: { id: doublon.id, titre: doublon.titre, equipe: nomEquipe },
  } satisfies EtatFiche;
}

/* ------------------------------------------------------------------ */
/* E7 Nouvelle fiche                                                    */
/* ------------------------------------------------------------------ */
export async function creerFiche(_: EtatFiche, form: FormData): Promise<EtatFiche> {
  const profil = await exigerConnexion();
  const c = lireChamps(form);
  const equipes = await equipesOrganisation(profil.idOrganisation!);

  // Équipe : l'admin choisit parmi les équipes de SON organisation ; un membre crée toujours dans la sienne.
  let idEquipe = profil.idEquipe;
  if (profil.role === "admin") {
    const choisie = Number(form.get("equipe"));
    if (!equipes.some((e) => e.id === choisie)) return { champs: { ...c.champs, equipe: "Choisis une équipe." } };
    idEquipe = choisie;
  }
  if (!idEquipe) return { erreur: "Tu n'as pas encore d'équipe : demande à un admin de t'en attribuer une." };
  if (Object.keys(c.champs).length) return { champs: c.champs };

  const nomEquipe = equipes.find((e) => e.id === idEquipe)?.nom ?? "";
  const pris = await verifierTitre(c.titre, idEquipe, nomEquipe);
  if (pris) return pris;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fiches")
    .insert({
      titre: c.titre,
      contenu: c.contenu || null,
      tags: c.tags,
      id_equipe: idEquipe,
      id_auteur: profil.id, // toujours la personne connectée, jamais une valeur envoyée par le navigateur
      source: c.source,
      url_source: c.urlSource || null,
    })
    .select("id_fiche")
    .single();
  if (error) {
    // 23505 : quelqu'un a pris ce titre entre-temps (index unique de la migration 0001)
    if (error.code === "23505") return (await verifierTitre(c.titre, idEquipe, nomEquipe)) ?? { erreur: "Ce titre existe déjà dans l'équipe." };
    console.error("[fiche] création refusée :", error.code, error.message);
    return { erreur: "La fiche n'a pas pu être enregistrée. Réessaie dans un instant." };
  }
  revalidatePath("/", "layout"); // la barre latérale et la liste se mettent à jour
  redirect(`/fiches/${data.id_fiche}?message=creee`);
}

/* ------------------------------------------------------------------ */
/* E9 Modifier une fiche                                                */
/* ------------------------------------------------------------------ */
export async function modifierFiche(id: number, _: EtatFiche, form: FormData): Promise<EtatFiche> {
  const profil = await exigerConnexion();
  const fiche = await ficheVisible(profil, id);
  const equipes = await equipesOrganisation(profil.idOrganisation!);
  if (!fiche || !peutModifier(profil, fiche, equipes)) {
    return { erreur: "Tu n'as pas le droit de modifier cette fiche." };
  }
  const c = lireChamps(form);
  if (Object.keys(c.champs).length) return { champs: c.champs };

  const nomEquipe = equipes.find((e) => e.id === fiche.idEquipe)?.nom ?? "";
  const pris = await verifierTitre(c.titre, fiche.idEquipe, nomEquipe, fiche.id);
  if (pris) return pris;

  const supabase = await createClient();
  // L'équipe et l'auteur ne changent jamais (et la migration 0004 ne permet pas de les modifier).
  const { error, count } = await supabase
    .from("fiches")
    .update(
      { titre: c.titre, contenu: c.contenu || null, tags: c.tags, source: c.source, url_source: c.urlSource || null },
      { count: "exact" },
    )
    .eq("id_fiche", fiche.id);
  if (error) {
    if (error.code === "23505") return (await verifierTitre(c.titre, fiche.idEquipe, nomEquipe, fiche.id)) ?? { erreur: "Ce titre existe déjà dans l'équipe." };
    console.error("[fiche] modification refusée :", error.code, error.message);
    return { erreur: "Les modifications n'ont pas pu être enregistrées. Réessaie dans un instant." };
  }
  // Un refus de la RLS ne renvoie pas d'erreur : 0 ligne modifiée.
  if (!count) return { erreur: "Tu n'as pas le droit de modifier cette fiche." };
  revalidatePath("/", "layout");
  redirect(`/fiches/${fiche.id}?message=modifiee`);
}

/* ------------------------------------------------------------------ */
/* Supprimer (auteur et admin) — les liens partent avec (cascade)       */
/* ------------------------------------------------------------------ */
export async function supprimerFiche(id: number): Promise<{ erreur?: string }> {
  const profil = await exigerConnexion();
  const fiche = await ficheVisible(profil, id);
  const equipes = await equipesOrganisation(profil.idOrganisation!);
  if (!fiche || !peutSupprimer(profil, fiche, equipes)) {
    return { erreur: "Seul l'auteur de la fiche ou un admin peut la supprimer." };
  }
  const supabase = await createClient();
  const { error, count } = await supabase.from("fiches").delete({ count: "exact" }).eq("id_fiche", fiche.id);
  if (error) {
    console.error("[fiche] suppression refusée :", error.code, error.message);
    return { erreur: "La fiche n'a pas pu être supprimée. Réessaie dans un instant." };
  }
  // Un refus de la RLS ne renvoie pas d'erreur : 0 ligne supprimée.
  if (!count) return { erreur: "Seul l'auteur de la fiche ou un admin peut la supprimer." };
  revalidatePath("/", "layout");
  redirect("/dashboard?message=supprimee");
}

/* ------------------------------------------------------------------ */
/* Dupliquer vers une autre équipe (admin seulement)                    */
/* ------------------------------------------------------------------ */
export async function dupliquerFiche(
  id: number,
  idEquipeCible: number,
): Promise<{ erreur?: string; nouvelle?: { id: number; titre: string; equipe: string } }> {
  const profil = await exigerConnexion();
  if (!peutDupliquer(profil)) return { erreur: "Seul un admin peut dupliquer une fiche vers une autre équipe." };
  const fiche = await ficheVisible(profil, id);
  if (!fiche) return { erreur: "Fiche introuvable." };
  const equipes = await equipesOrganisation(profil.idOrganisation!);
  const cible = equipes.find((e) => e.id === idEquipeCible);
  if (!cible || cible.id === fiche.idEquipe) return { erreur: "Choisis une autre équipe de ton organisation." };

  const supabase = await createClient();
  // Deux essais : si quelqu'un prend le même titre au même moment, on recalcule « (copie n) ».
  for (let essai = 0; essai < 2; essai++) {
    const pris = (await titresEquipe(cible.id)).map((f) => f.titre);
    const titre = titreDeCopie(fiche.titre, pris);
    const { data, error } = await supabase
      .from("fiches")
      .insert({
        titre,
        contenu: fiche.contenu || null,
        tags: fiche.tags,
        id_equipe: cible.id,
        id_auteur: profil.id,
        source: fiche.source,
        url_source: fiche.urlSource,
      })
      .select("id_fiche")
      .single();
    if (!error) {
      revalidatePath("/", "layout");
      return { nouvelle: { id: data.id_fiche, titre, equipe: cible.nom } };
    }
    if (error.code !== "23505") {
      console.error("[fiche] duplication refusée :", error.code, error.message);
      break;
    }
  }
  return { erreur: "La fiche n'a pas pu être dupliquée. Réessaie dans un instant." };
}
