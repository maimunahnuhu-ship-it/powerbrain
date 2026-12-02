#!/usr/bin/env node
/**
 * PowerBrain — serveur MCP local (transport stdio), pour que Claude (Desktop ou Code) lise et écrive dans le cerveau.
 *
 * Il se connecte AVEC LE COMPTE POWERBRAIN DE LA PERSONNE (e-mail + mot de passe, Supabase Auth) et la clé PUBLIQUE :
 * jamais avec la clé secrète. La RLS s'applique donc comme dans l'application. Voir mcp-server/README.md.
 *
 * Important : sur stdio, la sortie standard est réservée au protocole MCP. Les messages vont sur stderr.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { ErreurPowerBrain, PowerBrain } from "./powerbrain.ts";

// Identifiants : mcp-server/.env (jamais commité). Les variables déjà définies (par ex. dans la config de Claude) restent prioritaires.
try {
  process.loadEnvFile(join(dirname(fileURLToPath(import.meta.url)), "..", ".env"));
} catch {
  /* pas de fichier .env : on utilise les variables d'environnement */
}

const powerbrain = new PowerBrain({
  url: process.env.SUPABASE_URL ?? "",
  cle: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
  email: process.env.POWERBRAIN_EMAIL ?? "",
  motDePasse: process.env.POWERBRAIN_PASSWORD ?? "",
});

const serveur = new McpServer({ name: "powerbrain", version: "1.0.0" });

/** Réponse texte pour Claude ; une ErreurPowerBrain devient un message d'erreur clair (isError). */
async function repondre(action: () => Promise<string>) {
  try {
    return { content: [{ type: "text" as const, text: await action() }] };
  } catch (e) {
    const message = e instanceof ErreurPowerBrain ? e.message : `Erreur inattendue : ${e instanceof Error ? e.message : String(e)}`;
    if (!(e instanceof ErreurPowerBrain)) console.error("[powerbrain-mcp]", e);
    return { content: [{ type: "text" as const, text: message }], isError: true };
  }
}

const refFiche = z
  .union([z.number().int().positive(), z.string().min(1)])
  .describe("Le numéro de la fiche (par exemple 12) ou son titre exact.");

serveur.registerTool(
  "rechercher_fiches",
  {
    title: "Rechercher des fiches",
    description:
      "Cherche dans les fiches PowerBrain que la personne a le droit de voir (titre, contenu et tags, sans tenir compte des majuscules ni des accents). " +
      "Renvoie pour chaque fiche : numéro, titre, équipe, tags et un extrait. 25 résultats au plus. Texte vide = toutes les fiches (avec le filtre de tag éventuel).",
    inputSchema: {
      texte: z.string().describe("Le texte à chercher. Peut être vide pour lister les fiches."),
      tag: z.string().optional().describe("Facultatif : ne garder que les fiches qui ont ce tag (sans « # »)."),
    },
    annotations: { readOnlyHint: true },
  },
  ({ texte, tag }) =>
    repondre(async () => {
      const r = await powerbrain.rechercher(texte, tag);
      if (!r.total) return `Aucune fiche ne correspond${texte ? ` à « ${texte} »` : ""}${tag ? ` avec le tag « ${tag} »` : ""}.`;
      const lignes = r.fiches.map(
        (f) => `- n°${f.id} « ${f.titre} » — équipe ${f.equipe}${f.tags.length ? ` — tags : ${f.tags.join(", ")}` : ""}\n  ${f.extrait || "(sans contenu)"}`,
      );
      const plus = r.total > r.fiches.length ? `\n(${r.total - r.fiches.length} autres fiches : précise la recherche.)` : "";
      return `${r.total} fiche(s) trouvée(s) :\n${lignes.join("\n")}${plus}`;
    }),
);

serveur.registerTool(
  "lire_fiche",
  {
    title: "Lire une fiche",
    description:
      "Lit une fiche PowerBrain complète (titre, équipe, tags, source, url_source, date, contenu) et la liste de ses fiches reliées. " +
      "La fiche se désigne par son numéro ou son titre exact. Une fiche d'une équipe que la personne ne peut pas voir est « introuvable ».",
    inputSchema: { fiche: refFiche },
    annotations: { readOnlyHint: true },
  },
  ({ fiche }) =>
    repondre(async () => {
      const f = await powerbrain.lire(fiche);
      return [
        `# ${f.titre}`,
        `n°${f.id} — équipe ${f.equipe} — source : ${f.source} — créée le ${f.creeLe}`,
        `Tags : ${f.tags.length ? f.tags.join(", ") : "aucun"}`,
        `url_source : ${f.urlSource ?? "aucune"}`,
        "",
        f.contenu || "(pas de contenu)",
        "",
        `Fiches reliées (${f.reliees.length}) :`,
        ...(f.reliees.length ? f.reliees.map((r) => `- n°${r.id} « ${r.titre} »`) : ["- aucune (neurone isolé)"]),
      ].join("\n");
    }),
);

serveur.registerTool(
  "creer_fiche",
  {
    title: "Créer une fiche",
    description:
      "Crée une fiche PowerBrain (une idée par fiche), avec la source « collé ». Elle va dans l'équipe de la personne ; " +
      "seul un admin peut préciser une autre équipe de son organisation. Mêmes règles que l'application : titre obligatoire et unique dans l'équipe " +
      "(sans tenir compte des majuscules), 140 caractères pour le titre, 100 000 pour le contenu, 20 tags au plus.",
    inputSchema: {
      titre: z.string().describe("Le titre de la fiche (unique dans l'équipe)."),
      contenu: z.string().describe("Le contenu de la fiche."),
      tags: z.array(z.string()).optional().describe("Facultatif : les tags (sans « # »)."),
      url_source: z.string().optional().describe("Facultatif : l'adresse web d'origine (vidéo, article…), en http(s)."),
      equipe: z.string().optional().describe("Facultatif, admin seulement : le nom de l'équipe où créer la fiche."),
    },
  },
  ({ titre, contenu, tags, url_source, equipe }) =>
    repondre(async () => {
      const f = await powerbrain.creer({ titre, contenu, tags, urlSource: url_source, equipe });
      return `Fiche créée : n°${f.id} « ${f.titre} » dans l'équipe ${f.equipe} (source : collé${f.tags.length ? `, tags : ${f.tags.join(", ")}` : ""}).`;
    }),
);

serveur.registerTool(
  "relier_fiches",
  {
    title: "Relier deux fiches",
    description:
      "Relie deux fiches PowerBrain (un lien n'a pas de sens : A–B = B–A). Les deux fiches doivent être dans la même équipe ; " +
      "on ne relie pas une fiche à elle-même, ni deux fois les mêmes fiches. Chaque fiche se désigne par son numéro ou son titre exact.",
    inputSchema: { fiche_a: refFiche, fiche_b: refFiche },
  },
  ({ fiche_a, fiche_b }) =>
    repondre(async () => {
      const r = await powerbrain.relier(fiche_a, fiche_b);
      return `Lien créé entre n°${r.a.id} « ${r.a.titre} » et n°${r.b.id} « ${r.b.titre} » (équipe ${r.equipe}).`;
    }),
);

await serveur.connect(new StdioServerTransport());
console.error("[powerbrain-mcp] prêt (stdio).");
