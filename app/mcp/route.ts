import { traiterRequeteMcp } from "@/lib/mcp/connecteur";

/**
 * Connecteur MCP en ligne de PowerBrain : https://<site>/mcp (transport « Streamable HTTP », sans session).
 * Il faut un jeton OAuth de la personne (Authorization: Bearer …), sinon 401 avec l'adresse de la fiche
 * /.well-known/oauth-protected-resource. Les 4 outils et la vérification sont dans lib/mcp/.
 */
export async function POST(requete: Request) {
  return traiterRequeteMcp(requete);
}

export async function GET(requete: Request) {
  return traiterRequeteMcp(requete);
}

export async function DELETE(requete: Request) {
  return traiterRequeteMcp(requete);
}
