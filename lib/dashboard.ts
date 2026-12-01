import type { DonneesCerveau } from "@/lib/cerveau";
import { SOURCES, couleurEquipe, couleurTag } from "@/lib/fiches-regles";

/**
 * Chiffres du Dashboard (Lot 4) — fonction pure, testable : calculés à l'affichage, jamais stockés,
 * sur les fiches visibles, filtrées par tag et par équipe. Extraite du composant sans changer le calcul.
 *
 * - santé du cerveau : % des fiches reliées (arrondi), 0 s'il n'y a aucune fiche ;
 * - fiches isolées : reliées à aucune autre fiche ;
 * - série : nombre de jours d'affilée, en partant d'aujourd'hui, avec au moins une fiche créée ;
 * - mots : total des mots des fiches.
 */
export function chiffresDashboard(donnees: DonneesCerveau, tag: string, equipeComptee: string, admin: boolean) {
  const liste = donnees.fiches.filter((f) => (!tag || f.tags.includes(tag)) && (!equipeComptee || String(f.idEquipe) === equipeComptee));
  const ids = new Set(liste.map((f) => f.id));
  const liens = donnees.liens.filter(([a, b]) => ids.has(a) && ids.has(b));
  const relies = new Set(donnees.liens.flatMap(([a, b]) => [a, b]));
  const isolees = liste.filter((f) => !relies.has(f.id)).length;
  const mots = liste.reduce((t, f) => t + f.mots, 0);
  const sante = liste.length ? Math.round(((liste.length - isolees) / liste.length) * 100) : 0;
  const parJour: Record<number, number> = {};
  for (const f of liste) parJour[f.jour] = (parJour[f.jour] ?? 0) + 1;
  let serie = 0;
  while (parJour[serie]) serie++;
  let max14 = 1;
  for (let k = 0; k < 14; k++) max14 = Math.max(max14, parJour[k] ?? 0);
  const moisCi = liste.filter((f) => f.jour < 30).length;
  const sources = SOURCES.map((src) => {
    const c = liste.filter((f) => f.source === src).length;
    return { src, c, pct: liste.length ? Math.round((c / liste.length) * 100) : 0 };
  });
  let repartition: { nom: string; couleur: string; n: number }[];
  if (admin) {
    repartition = donnees.equipes
      .map((e) => ({ nom: e.nom, couleur: couleurEquipe(e.id), n: liste.filter((f) => f.idEquipe === e.id).length }))
      .filter((r) => r.n > 0);
  } else {
    const c: Record<string, number> = {};
    for (const f of liste) for (const t of f.tags) c[t] = (c[t] ?? 0) + 1;
    repartition = Object.keys(c)
      .sort((a, b) => c[b] - c[a] || a.localeCompare(b, "fr"))
      .map((t) => ({ nom: t, couleur: couleurTag(t), n: c[t] }));
  }
  const recents = [...liste].sort((a, b) => a.jour - b.jour || b.id - a.id).slice(0, 4);
  return { liste, liens, isolees, mots, sante, parJour, serie, max14, moisCi, sources, repartition, recents };
}
