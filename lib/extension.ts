/**
 * Extension Chrome « Envoyer à PowerBrain » (bonus) — règles pures, testées (tests/extension.test.ts).
 *
 * L'extension ne parle jamais à la base et ne contient aucune clé : elle ouvre /fiches/nouvelle?depuis=extension
 * et dépose le contenu de la page dans le formulaire par un message du navigateur (window.postMessage).
 * Rien n'est enregistré sans le clic « Enregistrer la fiche » ; la RLS s'applique comme d'habitude.
 */
import { LIMITES } from "@/lib/fiches-regles";

/** Types des messages échangés entre l'extension et la page (même fenêtre, même origine). */
export const MESSAGE_PRET = "powerbrain:pret"; // la page est prête à recevoir
export const MESSAGE_FICHE = "powerbrain:fiche"; // l'extension envoie la fiche
export const MESSAGE_RECU = "powerbrain:recu"; // la page a rempli le formulaire

export type FicheExtension = { titre: string; contenu: string; urlSource: string; avertissement: string | null };

/**
 * Chemin de retour après la connexion (« ?suivant=… ») : seulement un chemin interne à PowerBrain.
 * Refusé : adresse d'un autre site (« https://… », « //site », « /\site »), retours à la ligne, chemin trop long.
 * Sans ça, un lien piégé pourrait renvoyer vers un autre site après la connexion (redirection ouverte).
 */
export function cheminDeRetour(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  const v = valeur.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\")) return null;
  if (/[\r\n\t\\]/.test(v) || v.length > 300) return null;
  return v;
}

const texte = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/\u0000/g, "").trim().slice(0, max);

/**
 * Lit la fiche envoyée par l'extension : on ne garde que les champs attendus, en texte, coupés aux limites de saisie.
 * L'url_source n'est gardée que si c'est une adresse http(s). Renvoie null si le message n'est pas une fiche.
 */
export function lireFicheExtension(donnees: unknown): FicheExtension | null {
  if (!donnees || typeof donnees !== "object") return null;
  const d = donnees as Record<string, unknown>;
  if (d.type !== MESSAGE_FICHE || !d.fiche || typeof d.fiche !== "object") return null;
  const f = d.fiche as Record<string, unknown>;
  let urlSource = texte(f.urlSource, LIMITES.url);
  try {
    const u = new URL(urlSource);
    if (u.protocol !== "http:" && u.protocol !== "https:") urlSource = "";
  } catch {
    urlSource = "";
  }
  const fiche = {
    titre: texte(f.titre, LIMITES.titre),
    contenu: texte(f.contenu, LIMITES.contenu),
    urlSource,
    avertissement: texte(f.avertissement, 300) || null,
  };
  return fiche.titre || fiche.contenu || fiche.urlSource ? fiche : null;
}
