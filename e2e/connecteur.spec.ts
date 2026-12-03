import { test, expect, type APIRequestContext } from "@playwright/test";
import { COMPTES, PREFIXE, unique, clientConnecte, monProfil, creerFicheTest, supprimerFichesTest } from "./outils";

/**
 * Connecteur MCP en ligne (/mcp, OAuth). Une IA y arrive avec le jeton Supabase de la personne.
 * Ici, on prend le jeton de Léa (membre, Marketing) directement auprès de Supabase, comme si l'IA l'avait obtenu
 * après « Autoriser » : la RLS doit s'appliquer exactement comme dans l'application.
 */

let jetonLea: string;
let titreProduit: string;
let ficheProduit: number;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const admin = await clientConnecte(COMPTES.admin);
  await supprimerFichesTest(admin);
  const tom = await clientConnecte(COMPTES.tom);
  const pTom = await monProfil(tom);
  titreProduit = `${PREFIXE} Connecteur Produit secret ${unique()}`;
  ficheProduit = await creerFicheTest(tom, { titre: titreProduit, id_equipe: pTom.id_equipe, id_auteur: pTom.id, contenu: "Confidentiel." });
  const lea = await clientConnecte(COMPTES.lea);
  jetonLea = (await lea.auth.getSession()).data.session!.access_token;
});

test.afterAll(async () => {
  await supprimerFichesTest(await clientConnecte(COMPTES.admin));
});

const ENTETES = { "content-type": "application/json", accept: "application/json, text/event-stream" };

async function mcp(request: APIRequestContext, jeton: string | null, method: string, params: unknown = {}) {
  const r = await request.post("/mcp", {
    headers: jeton ? { ...ENTETES, authorization: `Bearer ${jeton}` } : ENTETES,
    data: { jsonrpc: "2.0", id: 1, method, params },
  });
  return { statut: r.status(), entetes: r.headers(), corps: await r.json().catch(() => null) };
}

test("Connecteur : la fiche .well-known dit où se connecter (Supabase Auth)", async ({ request }) => {
  for (const chemin of ["/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"]) {
    const r = await request.get(chemin);
    expect(r.status()).toBe(200);
    const f = await r.json();
    expect(f.resource).toMatch(/\/mcp$/);
    expect(f.authorization_servers).toEqual([`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`]);
  }
});

test("Connecteur : sans jeton ou avec un faux jeton → refusé (401), rien n'est lu", async ({ request }) => {
  const sans = await mcp(request, null, "tools/list");
  expect(sans.statut).toBe(401);
  expect(sans.entetes["www-authenticate"]).toContain('resource_metadata="');
  expect(JSON.stringify(sans.corps)).not.toContain("rechercher_fiches");

  const faux = await mcp(request, "faux.jeton.signature", "tools/call", { name: "rechercher_fiches", arguments: { texte: "" } });
  expect(faux.statut).toBe(401);
  expect(faux.entetes["www-authenticate"]).toContain('error="invalid_token"');
});

test("Connecteur : avec le jeton de Léa, les 7 outils, et RIEN de l'équipe Produit", async ({ request }) => {
  const init = await mcp(request, jetonLea, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } });
  expect(init.statut).toBe(200);
  expect(init.corps.result.serverInfo.name).toBe("powerbrain");

  const outils = await mcp(request, jetonLea, "tools/list");
  expect(outils.corps.result.tools.map((t: { name: string }) => t.name).sort()).toEqual([
    "creer_equipe",
    "creer_fiche",
    "lire_fiche",
    "modifier_fiche",
    "rechercher_fiches",
    "relier_fiches",
    "supprimer_fiche",
  ]);

  const lire = await mcp(request, jetonLea, "tools/call", { name: "lire_fiche", arguments: { fiche: ficheProduit } });
  expect(lire.corps.result.isError).toBe(true);
  expect(lire.corps.result.content[0].text).toContain("Fiche introuvable");
  expect(lire.corps.result.content[0].text).not.toContain("Confidentiel");

  const chercher = await mcp(request, jetonLea, "tools/call", { name: "rechercher_fiches", arguments: { texte: "Connecteur Produit secret" } });
  expect(chercher.corps.result.content[0].text).toContain("Aucune fiche");

  const tout = await mcp(request, jetonLea, "tools/call", { name: "rechercher_fiches", arguments: { texte: "" } });
  const equipes = [...String(tout.corps.result.content[0].text).matchAll(/équipe ([^—\n]+?)(?: —|\n|$)/g)].map((m) => m[1].trim());
  expect(new Set(equipes)).toEqual(new Set(["Marketing"]));
});

test("Se déconnecter de PowerBrain ne coupe pas la session de l'IA (connecteur)", async ({ page }) => {
  // La session « de l'IA » : obtenue à part, comme celle que Supabase donne au connecteur après « Autoriser ».
  const ia = await clientConnecte(COMPTES.lea);
  // Léa se connecte puis se déconnecte dans le navigateur.
  await page.addInitScript(() => localStorage.setItem("pb-visite-vue", "1"));
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(COMPTES.lea);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("**/dashboard");
  await page.getByRole("button", { name: /^Menu de / }).click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await page.waitForURL("**/connexion");
  // La session de l'IA peut toujours se renouveler (elle serait révoquée avec une déconnexion « globale »).
  const { data, error } = await ia.auth.refreshSession();
  expect(error).toBeNull();
  expect(data.session?.access_token).toBeTruthy();
});

test("Page « Autoriser l'accès » : connexion d'abord, puis retour ; demande invalide → message clair", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pb-visite-vue", "1"));
  await page.goto("/oauth/consent?authorization_id=demande-inventee");
  await page.waitForURL(/\/connexion\?suivant=/);
  await page.getByLabel("E-mail").fill(COMPTES.lea);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL(/\/oauth\/consent\?authorization_id=demande-inventee/);
  await expect(page.getByRole("heading", { name: "Demande d'accès expirée" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Autoriser" })).toHaveCount(0);

  await page.goto("/oauth/consent");
  await expect(page.getByRole("heading", { name: "Demande d'accès incomplète" })).toBeVisible();
});
