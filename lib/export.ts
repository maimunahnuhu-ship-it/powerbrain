import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profil } from "@/lib/auth";
import { fichesVisibles } from "@/lib/fiches";
import { SOURCE_INFO } from "@/lib/fiches-regles";
import { nomSur, nomUnique, yaml } from "@/lib/export-regles";
import type { FichierZip } from "@/lib/zip";

/**
 * Export Markdown (Lot 6, écran E10, brief M10).
 * Seules les fiches que la personne a le droit de voir sont exportées (fichesVisibles) :
 * un membre exporte son équipe ; un admin toute l'organisation, ou une équipe.
 */

export type DossierExport = {
  idEquipe: number;
  nomEquipe: string;
  dossier: string;
  fichiers: { idFiche: number; nom: string; contenu: string }[];
  liens: number;
};

const jourParis = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

/** Construit tous les dossiers et fichiers de l'export (toutes les fiches visibles). */
export async function construireExport(profil: Profil) {
  const { equipes, fiches, liens } = await fichesVisibles(profil);

  // Noms des auteurs (nom affiché, sinon e-mail)
  const supabase = await createClient();
  const idsAuteurs = [...new Set(fiches.map((f) => f.idAuteur))];
  const auteurs: Record<string, string> = {};
  if (idsAuteurs.length) {
    const { data, error } = await supabase.from("profiles").select("id, firstname, lastname, email").in("id", idsAuteurs);
    if (error) throw new Error("Auteurs illisibles : " + error.message);
    for (const p of data ?? []) auteurs[p.id] = `${p.firstname ?? ""} ${p.lastname ?? ""}`.trim() || p.email;
  }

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
  const lienObsidian = (id: number) => {
    const f = fiches.find((x) => x.id === id);
    return f ? `[[${dossierDe.get(f.idEquipe)}/${fichierDe.get(id)}]]` : null;
  };

  const dossiers: DossierExport[] = [];
  for (const e of equipes) {
    const dossier = dossierDe.get(e.id);
    if (!dossier) continue;
    const ficheEquipe = parAnciennete.filter((f) => f.idEquipe === e.id);
    const fichiers = ficheEquipe
      .map((f) => {
        const reliees = (voisins.get(f.id) ?? [])
          .map(lienObsidian)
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

/** Le README.md à la racine du .zip. */
export function readme(organisation: string, dossiers: DossierExport[], date: string): string {
  const nbFiches = dossiers.reduce((s, d) => s + d.fichiers.length, 0);
  const nbLiens = dossiers.reduce((s, d) => s + d.liens, 0);
  return [
    `# PowerBrain — ${organisation}`,
    "",
    `Export du ${date} : ${nbFiches} fiche(s), ${nbLiens} lien(s), ${dossiers.length} équipe(s).`,
    "",
    "## Ce que contient ce dossier",
    "",
    "- **Un dossier par équipe**, et dans chaque dossier **un fichier `.md` par fiche** (une idée par fiche), nommé d'après son titre.",
    "- En tête de chaque fichier, un bloc d'informations entre deux lignes `---` : équipe, tags, source, url_source, auteur, date de création.",
    "- Puis le contenu de la fiche.",
    "- Puis une section **Liens** : les fiches reliées, au format `[[Équipe/Titre]]`.",
    "",
    "Dossiers :",
    "",
    ...dossiers.map((d) => `- \`${d.dossier}/\` : ${d.fichiers.length} fiche(s)`),
    "",
    "## L'ouvrir dans Obsidian",
    "",
    "1. Décompresse le fichier .zip.",
    "2. Dans Obsidian : « Ouvrir un dossier comme coffre » (Open folder as vault), puis choisis le dossier décompressé.",
    "3. Les liens `[[Équipe/Titre]]` deviennent cliquables, et la vue en graphe montre les fiches reliées, comme le cerveau de PowerBrain.",
    "",
    "## Le donner à une IA (Claude, ChatGPT…)",
    "",
    "- Envoie le fichier .zip (ou quelques fichiers .md) à ton IA, ou ajoute-les aux connaissances d'un projet.",
    "- Exemple de demande : « Voici le savoir de notre organisation, une idée par fichier. Utilise-le pour répondre, et cite le titre des fiches que tu utilises. »",
    "- Le bloc d'informations en tête de chaque fichier aide l'IA à savoir de quelle équipe vient l'idée et à quoi elle est reliée.",
    "",
  ].join("\n");
}

/** « powerbrain-Studio-Nova-2026-12-01.zip » */
export function nomDuZip(organisation: string, date: string): string {
  return `powerbrain-${nomSur(organisation).replace(/\s+/g, "-")}-${date}.zip`;
}

/** Liste des fichiers du .zip : README à la racine, puis un dossier par équipe. */
export function fichiersDuZip(organisation: string, dossiers: DossierExport[], date: string): FichierZip[] {
  return [
    { chemin: "README.md", contenu: readme(organisation, dossiers, date) },
    ...dossiers.flatMap((d) => d.fichiers.map((f) => ({ chemin: `${d.dossier}/${f.nom}`, contenu: f.contenu }))),
  ];
}
