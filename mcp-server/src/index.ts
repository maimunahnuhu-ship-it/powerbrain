#!/usr/bin/env node
/**
 * PowerBrain — serveur MCP LOCAL (transport stdio), pour que Claude (Desktop ou Code) lise et écrive dans le cerveau.
 *
 * Il se connecte AVEC LE COMPTE POWERBRAIN DE LA PERSONNE (e-mail + mot de passe, Supabase Auth) et la clé PUBLIQUE :
 * jamais avec la clé secrète. La RLS s'applique donc comme dans l'application. Voir mcp-server/README.md.
 * Les 4 outils sont dans lib/mcp/outils.ts, partagés avec le connecteur en ligne (app/mcp).
 *
 * Important : sur stdio, la sortie standard est réservée au protocole MCP. Les messages vont sur stderr.
 */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { PowerBrain } from "../../lib/mcp/powerbrain.ts";
import { creerServeurPowerBrain } from "../../lib/mcp/outils.ts";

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

await creerServeurPowerBrain(powerbrain).connect(new StdioServerTransport());
console.error("[powerbrain-mcp] prêt (stdio).");
