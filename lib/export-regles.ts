/**
 * Règles de nommage de l'export (Lot 6) — fonctions pures, testables.
 * Les noms de dossiers et de fichiers doivent marcher sous Windows, macOS, Linux et dans Obsidian.
 */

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
