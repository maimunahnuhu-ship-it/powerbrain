/**
 * Règles du serveur MCP de PowerBrain — fonctions pures, sans base de données (testées dans tests/mcp-regles.test.ts).
 * Ce sont les mêmes règles que l'application (lib/fiches-regles.ts), recopiées ici parce que le serveur MCP
 * est un petit programme Node à part, qui ne passe pas par Next.js.
 */

/** Limites de saisie, identiques à l'application. */
export const LIMITES = { titre: 140, contenu: 100_000, tag: 40, tags: 20, url: 2000 };

/** Minuscules et sans accents : « Stratégie » et « strategie » se trouvent pareil. */
export function normaliser(texte: string): string {
  return texte.toLocaleLowerCase("fr").normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Deux titres identiques, sans tenir compte des majuscules ni des espaces autour (comme l'index unique de la base). */
export function memeTitre(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase("fr") === b.trim().toLocaleLowerCase("fr");
}

/** Tags : sans « # », en minuscules, sans doublon ni vide. */
export function nettoyerTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const v = t.trim().replace(/^#+/, "").trim().toLocaleLowerCase("fr");
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}

/** Un lien est toujours enregistré avec fiche_1 < fiche_2 (le plus petit id en premier). */
export function ordreLien(a: number, b: number): { fiche_1: number; fiche_2: number } {
  return { fiche_1: Math.min(a, b), fiche_2: Math.max(a, b) };
}

/** Adresse web acceptée pour url_source : seulement http(s). */
export function urlValide(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Une fiche désignée par l'utilisateur : un numéro (« 12 », « #12 ») ou un titre.
 * Renvoie { id } ou { titre }.
 */
export function referenceFiche(valeur: string | number): { id: number } | { titre: string } {
  if (typeof valeur === "number" && Number.isInteger(valeur) && valeur > 0) return { id: valeur };
  const v = String(valeur).trim();
  const m = /^#?(\d+)$/.exec(v);
  if (m) return { id: Number(m[1]) };
  return { titre: v };
}

/** Un extrait du contenu (environ 200 caractères), centré sur le texte cherché s'il y est. */
export function extrait(contenu: string, cherche = "", longueur = 200): string {
  const plat = contenu.replace(/\s+/g, " ").trim();
  if (plat.length <= longueur) return plat;
  const pos = cherche ? normaliser(plat).indexOf(normaliser(cherche)) : -1;
  const debut = pos < 0 ? 0 : Math.max(0, pos - Math.floor(longueur / 3));
  const morceau = plat.slice(debut, debut + longueur).trim();
  return `${debut > 0 ? "…" : ""}${morceau}${debut + longueur < plat.length ? "…" : ""}`;
}

/** La fiche correspond-elle à la recherche (titre, contenu ou tags, sans majuscules ni accents) ? */
export function correspond(f: { titre: string; contenu: string; tags: string[] }, cherche: string): boolean {
  const t = normaliser(cherche.trim());
  if (!t) return true;
  return normaliser(f.titre).includes(t) || normaliser(f.contenu).includes(t) || f.tags.some((x) => normaliser(x).includes(t));
}

/**
 * La clé donnée au serveur doit être la clé PUBLIQUE de Supabase. Une clé secrète (sb_secret_…, ou un jeton
 * « service_role ») contournerait la RLS : le serveur refuse de démarrer avec.
 */
export function cleAutorisee(cle: string): boolean {
  if (!cle || cle.startsWith("sb_secret_")) return false;
  if (cle.startsWith("eyJ")) {
    try {
      const corps = JSON.parse(Buffer.from(cle.split(".")[1] ?? "", "base64url").toString("utf8")) as { role?: string };
      if (corps.role === "service_role") return false;
    } catch {
      return false;
    }
  }
  return true;
}
