/**
 * Règles de nommage de l'export (Lot 6) — fonctions pures, testables.
 * Les noms de dossiers et de fichiers doivent marcher sous Windows, macOS, Linux et dans Obsidian.
 */

import type { Equipe, Fiche } from "@/lib/fiches";
import { SOURCE_INFO } from "@/lib/fiches-regles";

const NOMS_RESERVES_WINDOWS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/**
 * Nom de fichier ou de dossier sûr :
 * - caractères interdits sous Windows (< > : " / \ | ? *) et caractères de contrôle → « - » ;
 * - caractères qui gênent les liens Obsidian (# ^ [ ]) → « - » ;
 * - pas d'espace ni de point à la fin, pas de nom réservé (CON, NUL, COM1…), 100 caractères au plus.
 */
export function nomSur(texte: string): string {
  let n = texte
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f#^[\]]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  if (n.length > 100) n = n.slice(0, 100).trim();
  n = n.replace(/[. ]+$/, "");
  if (!n) n = "Sans titre";
  if (NOMS_RESERVES_WINDOWS.test(n)) n = `${n}_`;
  return n;
}

/** Rend un nom unique dans une liste (sans tenir compte des majuscules) : « Titre », « Titre (2) », « Titre (3) »… */
export function nomUnique(base: string, dejaPris: Set<string>): string {
  let n = base;
  for (let i = 2; dejaPris.has(n.toLocaleLowerCase("fr")); i++) n = `${base} (${i})`;
  dejaPris.add(n.toLocaleLowerCase("fr"));
  return n;
}

/** Texte YAML sûr : une chaîne JSON entre guillemets est aussi une chaîne YAML valide. */
export function yaml(valeur: string | null | undefined): string {
  return valeur == null || valeur === "" ? "null" : JSON.stringify(valeur);
}

/** Lien Obsidian vers une fiche : [[Dossier/Fichier]] (= [[NomÉquipe/Titre]], en noms sûrs). */
export function lienObsidian(dossier: string, fichier: string): string {
  return `[[${dossier}/${fichier}]]`;
}

const jourParis = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

export type DossierExport = {
  idEquipe: number;
  nomEquipe: string;
  dossier: string;
  fichiers: { idFiche: number; nom: string; contenu: string }[];
  liens: number;
};

/**
 * Construit les dossiers et fichiers Markdown de l'export à partir des fiches déjà lues (sans base de données).
 * Un dossier par équipe qui a des fiches ; un fichier par fiche ; les liens au format [[Équipe/Titre]].
 */
export function dossiersExport(
  equipes: Equipe[],
  fiches: Fiche[],
  liens: [number, number][],
  auteurs: Record<string, string>,
): DossierExport[] {
  // 1. Un dossier par équipe (noms sûrs et uniques), seulement pour les équipes qui ont des fiches
  const dossiersPris = new Set<string>();
  const dossierDe = new Map<number, string>();
  for (const e of equipes) {
    if (fiches.some((f) => f.idEquipe === e.id)) dossierDe.set(e.id, nomUnique(nomSur(e.nom), dossiersPris));
  }

  // 2. Un fichier par fiche, nommé d'après son titre (les plus anciennes gardent le nom sans numéro)
  const parAnciennete = [...fiches].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
  const nomsPris = new Map<number, Set<string>>();
  const fichierDe = new Map<number, string>();
  for (const f of parAnciennete) {
    if (!nomsPris.has(f.idEquipe)) nomsPris.set(f.idEquipe, new Set());
    fichierDe.set(f.id, nomUnique(nomSur(f.titre), nomsPris.get(f.idEquipe)!));
  }

  // 3. Les liens de chaque fiche, au format [[Dossier/Fichier]] (= [[NomÉquipe/Titre]], en noms sûrs)
  const voisins = new Map<number, number[]>();
  for (const [a, b] of liens) {
    voisins.set(a, [...(voisins.get(a) ?? []), b]);
    voisins.set(b, [...(voisins.get(b) ?? []), a]);
  }
  const lienVers = (id: number) => {
    const f = fiches.find((x) => x.id === id);
    return f ? lienObsidian(dossierDe.get(f.idEquipe)!, fichierDe.get(id)!) : null;
  };

  const dossiers: DossierExport[] = [];
  for (const e of equipes) {
    const dossier = dossierDe.get(e.id);
    if (!dossier) continue;
    const ficheEquipe = parAnciennete.filter((f) => f.idEquipe === e.id);
    const fichiers = ficheEquipe
      .map((f) => {
        const reliees = (voisins.get(f.id) ?? [])
          .map(lienVers)
          .filter((x): x is string => !!x)
          .sort((a, b) => a.localeCompare(b, "fr"));
        const contenu = [
          "---",
          `titre: ${yaml(f.titre)}`,
          `equipe: ${yaml(e.nom)}`,
          `tags: [${f.tags.map((t) => yaml(t)).join(", ")}]`,
          `source: ${yaml(SOURCE_INFO[f.source].libelle)}`,
          `url_source: ${yaml(f.urlSource)}`,
          `auteur: ${yaml(auteurs[f.idAuteur] ?? "Compte supprimé")}`,
          `cree_le: ${jourParis(f.createdAt)}`,
          "---",
          "",
          `# ${f.titre}`,
          "",
          f.contenu.trim() || "_Pas de contenu._",
          "",
          "## Liens",
          "",
          reliees.length ? reliees.map((l) => `- ${l}`).join("\n") : "_Aucune fiche reliée._",
          "",
        ].join("\n");
        return { idFiche: f.id, nom: `${fichierDe.get(f.id)}.md`, contenu };
      })
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    const ids = new Set(ficheEquipe.map((f) => f.id));
    dossiers.push({
      idEquipe: e.id,
      nomEquipe: e.nom,
      dossier,
      fichiers,
      liens: liens.filter(([a, b]) => ids.has(a) && ids.has(b)).length,
    });
  }
  return dossiers;
}
