/**
 * Règles des fiches, sans accès à la base : utilisables côté serveur comme dans le navigateur.
 * Sources : docs/modele.md (règle 8), docs/ecrans.md (E6 à E8), docs/design-system.md (§ 7.4, § 8.6).
 */

import { indexTag, zoneEquipe } from "@/lib/cerveau-regles";

/** Valeurs enregistrées en base (colonne fiches.source). */
export type Source = "main" | "dictée" | "collé" | "vidéo";
export const SOURCES: Source[] = ["main", "dictée", "collé", "vidéo"];

/** Libellé affiché et nom de la classe CSS du badge (design-system § 8.6). */
export const SOURCE_INFO: Record<Source, { libelle: string; classe: string; couleur: string }> = {
  main: { libelle: "Écrite", classe: "main", couleur: "var(--lobe-0)" },
  dictée: { libelle: "Dictée", classe: "dictee", couleur: "var(--lobe-1)" },
  collé: { libelle: "Collée", classe: "colle", couleur: "var(--lobe-2)" },
  vidéo: { libelle: "Vidéo", classe: "video", couleur: "var(--lobe-3)" },
};

/** Les 3 façons de créer une fiche. La source en découle (voir sourceDepuisMode). */
export type Mode = "ecrire" | "dicter" | "coller";

/** Adresse YouTube (youtube.com, m.youtube.com, youtu.be). */
export function estYoutube(url: string): boolean {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\.|^m\./, "");
    return h === "youtube.com" || h === "youtu.be" || h.endsWith(".youtube.com");
  } catch {
    return false;
  }
}

/** Source enregistrée automatiquement : écrire = main, dicter = dictée, coller = collé (vidéo si l'url_source est YouTube). */
export function sourceDepuisMode(mode: Mode, urlSource: string): Source {
  if (mode === "dicter") return "dictée";
  if (mode === "coller") return estYoutube(urlSource) ? "vidéo" : "collé";
  return "main";
}

/** Mode de départ quand on modifie une fiche existante. */
export function modeDepuisSource(source: Source): Mode {
  if (source === "dictée") return "dicter";
  if (source === "collé" || source === "vidéo") return "coller";
  return "ecrire";
}

/** Couleur d'un tag : somme des codes des lettres du nom, modulo 8 (ecrans.md § 0). Sans tag : gris neutre. */
export function couleurTag(nom: string | null | undefined): string {
  if (!nom) return "var(--no-tag)";
  return `var(--lobe-${indexTag(nom)})`;
}

/** Couleur d'une équipe : la couleur de son lobe, zone = Id_Equipe modulo 8. */
export function couleurEquipe(idEquipe: number): string {
  return `var(--lobe-${zoneEquipe(idEquipe)})`;
}

/** Halo d'un point de couleur, plus doux en mode clair (token --glow). */
export function halo(couleur: string, flou = 8): string {
  return `0 0 ${flou}px color-mix(in srgb, ${couleur} var(--glow), transparent)`;
}

/** Comparaison de titres sans tenir compte des majuscules ni des espaces autour. */
export function memeTitre(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase("fr") === b.trim().toLocaleLowerCase("fr");
}

/**
 * Titre d'une copie dans une équipe (ecrans.md E8, A6) : le titre d'origine s'il est libre,
 * sinon « Titre (copie) », puis « Titre (copie 2) », « Titre (copie 3) »…
 */
export function titreDeCopie(titre: string, titresPris: string[]): string {
  const pris = (t: string) => titresPris.some((x) => memeTitre(x, t));
  if (!pris(titre)) return titre;
  if (!pris(`${titre} (copie)`)) return `${titre} (copie)`;
  for (let n = 2; n < 1000; n++) {
    const t = `${titre} (copie ${n})`;
    if (!pris(t)) return t;
  }
  return `${titre} (copie ${Date.now()})`;
}

/** Nettoie une liste de tags : sans « # », en minuscules, sans doublon ni vide. */
export function nettoyerTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const v = t.trim().replace(/^#+/, "").trim().toLocaleLowerCase("fr");
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/** Nombre de jours (à l'heure de Paris) entre une date et maintenant : 0 = aujourd'hui, 1 = hier… */
export function joursDepuis(iso: string, maintenant: Date): number {
  const jour = (d: Date) => {
    const [a, m, j] = d.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }).split("-").map(Number);
    return Date.UTC(a, m - 1, j) / 86400000;
  };
  return Math.max(0, jour(maintenant) - jour(new Date(iso)));
}

/** « aujourd'hui », « hier », « il y a 3 j » — calculé à l'heure de Paris. À appeler côté serveur. */
export function quand(iso: string, maintenant: Date): string {
  const n = joursDepuis(iso, maintenant);
  return n <= 0 ? "aujourd'hui" : n === 1 ? "hier" : `il y a ${n} j`;
}

/** Les 8 lobes (zone = id de l'équipe modulo 8), design-system.md § 7.4. */
export const ZONES = [
  "Frontal gauche",
  "Frontal droit",
  "Pariétal gauche",
  "Pariétal droit",
  "Temporal gauche",
  "Temporal droit",
  "Occipital gauche",
  "Occipital droit",
];

/** Un lien est toujours enregistré avec fiche_1 < fiche_2 (le plus petit id en premier), quel que soit l'ordre donné. */
export function ordreLien(a: number, b: number): { fiche1: number; fiche2: number } {
  return { fiche1: Math.min(a, b), fiche2: Math.max(a, b) };
}

/* ---------- Suggestions de liens (ecrans.md E8, brief M7) ---------- */

/** Le titre apparaît-il dans le texte, en mots entiers, sans tenir compte des majuscules ? */
export function titreCite(titre: string, texte: string): boolean {
  const t = titre.trim();
  if (!t || !texte) return false;
  const echappe = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${echappe}(?=$|[^\\p{L}\\p{N}])`, "iu").test(texte);
}

export type FichePourSuggestion = {
  id: number;
  titre: string;
  contenu: string;
  tags: string[];
  idEquipe: number;
  source: Source;
  urlSource: string | null;
};
export type Raison = { type: "tag" | "cite" | "url"; libelle: string; tag?: string };

/**
 * Fiches suggérées pour A : même équipe, pas déjà reliées, pas A elle-même,
 * et au moins une raison : même tag, titre cité (dans un sens ou dans l'autre), même url_source.
 * Calculé à l'affichage : rien n'est enregistré.
 */
export function suggestions(a: FichePourSuggestion, autres: FichePourSuggestion[], dejaReliees: Set<number>) {
  const out: { fiche: FichePourSuggestion; raisons: Raison[] }[] = [];
  for (const b of autres) {
    if (b.id === a.id || b.idEquipe !== a.idEquipe || dejaReliees.has(b.id)) continue;
    const raisons: Raison[] = [];
    const communs = a.tags.filter((t) => b.tags.includes(t));
    for (const t of communs) raisons.push({ type: "tag", libelle: `même tag : ${t}`, tag: t });
    if (titreCite(b.titre, a.contenu)) raisons.push({ type: "cite", libelle: "citée dans le contenu" });
    else if (titreCite(a.titre, b.contenu)) raisons.push({ type: "cite", libelle: "cite cette fiche" });
    const ua = a.urlSource?.trim(), ub = b.urlSource?.trim();
    if (ua && ub && ua === ub) {
      const video = estYoutube(ua) || a.source === "vidéo" || b.source === "vidéo";
      raisons.push({ type: "url", libelle: video ? "même vidéo" : "même page" });
    }
    if (raisons.length) out.push({ fiche: b, raisons });
  }
  // Les plus « fortes » d'abord (plus de raisons), puis par titre.
  return out.sort((x, y) => y.raisons.length - x.raisons.length || x.fiche.titre.localeCompare(y.fiche.titre, "fr"));
}

/** Minuscules et sans accents : « Stratégie » et « strategie » se trouvent pareil dans une recherche. */
export function normaliser(texte: string): string {
  return texte.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Nombre de mots d'un texte. */
export function nombreMots(texte: string | null | undefined): number {
  const m = String(texte ?? "").trim().match(/[\p{L}\p{N}'’-]+/gu);
  return m ? m.length : 0;
}

/** Limites de saisie. */
export const LIMITES = { titre: 140, contenu: 100_000, tag: 40, tags: 20, url: 2000 };
