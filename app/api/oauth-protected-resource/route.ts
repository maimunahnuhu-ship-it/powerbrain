import { ficheRessourceProtegee, origineDe } from "@/lib/mcp/connecteur";

/**
 * Fiche « ressource protégée » du connecteur MCP (RFC 9728), servie aussi à /.well-known/oauth-protected-resource
 * et /.well-known/oauth-protected-resource/mcp (réécriture dans next.config.ts). Publique : elle ne contient aucun secret,
 * seulement l'adresse de /mcp et celle du serveur d'autorisation (Supabase Auth).
 */
export async function GET(requete: Request) {
  return Response.json(ficheRessourceProtegee(origineDe(requete)), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
  });
}
