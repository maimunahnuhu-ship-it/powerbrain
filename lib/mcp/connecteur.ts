/**
 * Connecteur MCP en ligne de PowerBrain (connecteur personnalisé de Claude, ChatGPT…) — partie serveur.
 *
 * L'IA se connecte par OAuth 2.1 au serveur d'autorisation de SUPABASE (pas de PowerBrain) : la personne se connecte
 * et clique sur « Autoriser » (page /oauth/consent), puis Supabase donne à l'IA un jeton à son nom.
 * Chaque appel à /mcp porte ce jeton (« Authorization: Bearer … ») : on le vérifie, puis on lit la base AVEC ce jeton,
 * donc la RLS s'applique. Aucune clé secrète.
 */
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createClient } from "@supabase/supabase-js";
import { PowerBrain } from "./powerbrain.ts";
import { creerServeurPowerBrain } from "./outils.ts";

const URL_SUPABASE = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CLE_PUBLIQUE = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Adresse publique du site, derrière Vercel (en-têtes x-forwarded-*), sinon celle de la requête. */
export function origineDe(requete: Request): string {
  const u = new URL(requete.url);
  const hote = requete.headers.get("x-forwarded-host") ?? u.host;
  const protocole = requete.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${protocole}://${hote}`;
}

/**
 * Fiche « ressource protégée » (RFC 9728) : dit à l'IA que /mcp demande un jeton, et où l'obtenir (Supabase Auth).
 * Servie à /.well-known/oauth-protected-resource (et /…/mcp), voir next.config.ts.
 */
export function ficheRessourceProtegee(origine: string) {
  return {
    resource: `${origine}/mcp`,
    authorization_servers: [`${URL_SUPABASE()}/auth/v1`],
    bearer_methods_supported: ["header"],
    resource_name: "PowerBrain",
    resource_documentation: `${origine}/`,
  };
}

/** Réponse 401 qui indique à l'IA où trouver la fiche ci-dessus (début de la connexion OAuth). */
function nonAutorise(origine: string, message: string, jetonInvalide: boolean) {
  // En-tête HTTP : texte ASCII seulement (le message en français est dans le corps).
  const detail = jetonInvalide ? `, error="invalid_token", error_description="Invalid or expired token"` : "";
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message }, id: null }), {
    status: 401,
    headers: {
      "Content-Type": "application/json",
      "WWW-Authenticate": `Bearer resource_metadata="${origine}/.well-known/oauth-protected-resource"${detail}`,
      "Cache-Control": "no-store",
    },
  });
}

/** Le jeton de l'en-tête « Authorization: Bearer … », ou null. */
export function jetonDe(requete: Request): string | null {
  const m = /^Bearer\s+(\S+)$/i.exec(requete.headers.get("authorization") ?? "");
  return m ? m[1] : null;
}

/** Traite une requête MCP (POST, GET, DELETE) : vérifie le jeton, puis répond avec les 4 outils PowerBrain. */
export async function traiterRequeteMcp(requete: Request): Promise<Response> {
  const origine = origineDe(requete);
  const jeton = jetonDe(requete);
  if (!jeton) return nonAutorise(origine, "Connexion à PowerBrain requise.", false);

  // Vérification du jeton par Supabase (signature, date d'expiration) avant tout accès aux données.
  const verif = createClient(URL_SUPABASE(), CLE_PUBLIQUE(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await verif.auth.getClaims(jeton);
  if (error || !data?.claims?.sub) return nonAutorise(origine, "Jeton PowerBrain invalide ou expiré.", true);

  // Un serveur et un transport par requête (sans session) : rien n'est gardé entre deux appels.
  const powerbrain = new PowerBrain({ url: URL_SUPABASE(), cle: CLE_PUBLIQUE(), jeton });
  const serveur = creerServeurPowerBrain(powerbrain);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await serveur.connect(transport);
  return transport.handleRequest(requete);
}
