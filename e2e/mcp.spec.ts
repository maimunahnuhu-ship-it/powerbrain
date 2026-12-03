import { test, expect } from "@playwright/test";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { COMPTES, PREFIXE, unique, clientConnecte, monProfil, creerFicheTest, supprimerFichesTest } from "./outils";

/**
 * Serveur MCP local (mcp-server/) : on le lance pour de vrai, avec le compte de Léa (membre, équipe Marketing),
 * et on lui parle en JSON-RPC sur stdio, exactement comme Claude Desktop ou Claude Code.
 * Il utilise la clé PUBLIQUE et la session de Léa : la RLS s'applique. Léa ne doit RIEN voir de l'équipe Produit.
 */

/** Petit client MCP : envoie une requête JSON-RPC, attend la réponse qui a le même id. */
class ClientMcp {
  private proc: ChildProcessWithoutNullStreams;
  private tampon = "";
  private attentes = new Map<number, (r: { result?: unknown; error?: { message: string } }) => void>();
  private suivant = 1;

  constructor(email: string) {
    this.proc = spawn(process.execPath, ["mcp-server/src/index.ts"], {
      env: {
        ...process.env,
        SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        POWERBRAIN_EMAIL: email,
        POWERBRAIN_PASSWORD: process.env.E2E_PASSWORD,
      },
    });
    this.proc.stdout.setEncoding("utf8");
    this.proc.stdout.on("data", (morceau: string) => {
      this.tampon += morceau;
      let i;
      while ((i = this.tampon.indexOf("\n")) >= 0) {
        const ligne = this.tampon.slice(0, i).trim();
        this.tampon = this.tampon.slice(i + 1);
        if (!ligne) continue;
        const msg = JSON.parse(ligne);
        if (msg.id !== undefined) this.attentes.get(msg.id)?.(msg);
      }
    });
  }

  requete(method: string, params: unknown = {}) {
    const id = this.suivant++;
    return new Promise<{ result?: unknown; error?: { message: string } }>((resolve) => {
      this.attentes.set(id, resolve);
      this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  async demarrer() {
    const r = await this.requete("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test-e2e", version: "1.0.0" } });
    this.proc.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
    return r;
  }

  /** Appelle un outil ; renvoie son texte et s'il s'agit d'une erreur. */
  async outil(name: string, args: Record<string, unknown>) {
    const r = await this.requete("tools/call", { name, arguments: args });
    const res = r.result as { content: { text: string }[]; isError?: boolean };
    return { texte: res.content.map((c) => c.text).join("\n"), erreur: Boolean(res.isError) };
  }

  arreter() {
    this.proc.kill();
  }
}

let lea: ClientMcp;
let ficheProduit: number;
let titreProduit: string;
const id = unique();

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const admin = await clientConnecte(COMPTES.admin);
  await supprimerFichesTest(admin);
  const tom = await clientConnecte(COMPTES.tom);
  const pTom = await monProfil(tom);
  titreProduit = `${PREFIXE} MCP Produit secret ${id}`;
  ficheProduit = await creerFicheTest(tom, { titre: titreProduit, id_equipe: pTom.id_equipe, id_auteur: pTom.id, contenu: "Contenu confidentiel Produit." });
  lea = new ClientMcp(COMPTES.lea);
  await lea.demarrer();
});

test.afterAll(async () => {
  lea?.arreter();
  await supprimerFichesTest(await clientConnecte(COMPTES.admin));
});

test("MCP : les 7 outils sont proposés à Claude", async () => {
  const r = await lea.requete("tools/list");
  const noms = (r.result as { tools: { name: string }[] }).tools.map((t) => t.name).sort();
  expect(noms).toEqual(["creer_equipe", "creer_fiche", "lire_fiche", "modifier_fiche", "rechercher_fiches", "relier_fiches", "supprimer_fiche"]);
});

test("MCP : Léa ne peut PAS lire une fiche Produit (ni par numéro, ni par titre, ni par recherche)", async () => {
  const parNumero = await lea.outil("lire_fiche", { fiche: ficheProduit });
  expect(parNumero.erreur).toBe(true);
  expect(parNumero.texte).toContain("Fiche introuvable");
  expect(parNumero.texte).not.toContain("confidentiel");

  const parTitre = await lea.outil("lire_fiche", { fiche: titreProduit });
  expect(parTitre.erreur).toBe(true);
  expect(parTitre.texte).toContain("Fiche introuvable");

  const recherche = await lea.outil("rechercher_fiches", { texte: "MCP Produit secret" });
  expect(recherche.texte).toContain("Aucune fiche");

  // Et toute recherche ne renvoie que l'équipe Marketing.
  const tout = await lea.outil("rechercher_fiches", { texte: "" });
  const equipes = [...tout.texte.matchAll(/équipe ([^—\n]+?)(?: —|\n|$)/g)].map((m) => m[1].trim());
  expect(equipes.length).toBeGreaterThan(0);
  expect(new Set(equipes)).toEqual(new Set(["Marketing"]));
});

test("MCP : créer une fiche (équipe de Léa, source « collé »), refuser un titre déjà pris, puis la lire", async () => {
  const titre = `${PREFIXE} MCP Léa ${id}`;
  const cree = await lea.outil("creer_fiche", { titre, contenu: "Créée par Claude via le MCP.", tags: ["#MCP", "Test"], url_source: "https://exemple.fr/mcp" });
  expect(cree.erreur).toBe(false);
  expect(cree.texte).toContain("dans l'équipe Marketing");

  const doublon = await lea.outil("creer_fiche", { titre: titre.toUpperCase(), contenu: "x" });
  expect(doublon.erreur).toBe(true);
  expect(doublon.texte).toContain("Titre déjà pris");

  const autreEquipe = await lea.outil("creer_fiche", { titre: `${titre} bis`, contenu: "x", equipe: "Produit" });
  expect(autreEquipe.erreur).toBe(true);
  expect(autreEquipe.texte).toContain("Seul un admin");

  const lue = await lea.outil("lire_fiche", { fiche: titre });
  expect(lue.erreur).toBe(false);
  expect(lue.texte).toContain("équipe Marketing — source : collé");
  expect(lue.texte).toContain("Tags : mcp, test");

  // Vérifié en base : auteur = Léa, source « collé ».
  const base = await clientConnecte(COMPTES.lea);
  const { data } = await base.from("fiches").select("source, id_auteur").eq("titre", titre).single();
  expect(data!.source).toBe("collé");
  expect(data!.id_auteur).toBe((await monProfil(base)).id);
});

test("MCP : relier — même équipe, pas de doublon, jamais avec une autre équipe", async () => {
  const a = `${PREFIXE} MCP lien A ${id}`;
  const b = `${PREFIXE} MCP lien B ${id}`;
  await lea.outil("creer_fiche", { titre: a, contenu: "A" });
  await lea.outil("creer_fiche", { titre: b, contenu: "B" });

  const lien = await lea.outil("relier_fiches", { fiche_a: b, fiche_b: a });
  expect(lien.erreur).toBe(false);
  expect(lien.texte).toContain("Lien créé");

  const doublon = await lea.outil("relier_fiches", { fiche_a: a, fiche_b: b });
  expect(doublon.erreur).toBe(true);
  expect(doublon.texte).toContain("déjà reliées");

  const vers = await lea.outil("relier_fiches", { fiche_a: a, fiche_b: ficheProduit });
  expect(vers.erreur).toBe(true);
  expect(vers.texte).toContain("Fiche introuvable"); // Léa ne voit pas la fiche Produit

  const lue = await lea.outil("lire_fiche", { fiche: a });
  expect(lue.texte).toContain(`« ${b} »`);
});

test("MCP : modifier — Léa modifie une fiche de son équipe, jamais une fiche Produit", async () => {
  const titre = `${PREFIXE} MCP à modifier ${id}`;
  await lea.outil("creer_fiche", { titre, contenu: "Avant", tags: ["avant"] });
  const ok = await lea.outil("modifier_fiche", { fiche: titre, contenu: "Après", tags: ["Après", "#mcp"] });
  expect(ok.erreur).toBe(false);
  const lue = await lea.outil("lire_fiche", { fiche: titre });
  expect(lue.texte).toContain("Après");
  expect(lue.texte).toContain("Tags : après, mcp");

  const produit = await lea.outil("modifier_fiche", { fiche: ficheProduit, contenu: "piraté" });
  expect(produit.erreur).toBe(true);
  expect(produit.texte).toContain("Fiche introuvable");
  const admin = await clientConnecte(COMPTES.admin);
  const { data } = await admin.from("fiches").select("contenu").eq("id_fiche", ficheProduit).single();
  expect(data!.contenu).toBe("Contenu confidentiel Produit.");

  const rien = await lea.outil("modifier_fiche", { fiche: titre });
  expect(rien.erreur).toBe(true);
  expect(rien.texte).toContain("Rien à modifier");
});

test("MCP : supprimer — titre à confirmer, seulement ses propres fiches (membre)", async () => {
  const sienne = `${PREFIXE} MCP à supprimer ${id}`;
  await lea.outil("creer_fiche", { titre: sienne, contenu: "x" });
  const admin = await clientConnecte(COMPTES.admin);
  const pLea = await monProfil(await clientConnecte(COMPTES.lea));
  const pAdmin = await monProfil(admin);
  const titreAdmin = `${PREFIXE} MCP fiche de l'admin ${id}`;
  await creerFicheTest(admin, { titre: titreAdmin, id_equipe: pLea.id_equipe, id_auteur: pAdmin.id });

  const sansConfirmer = await lea.outil("supprimer_fiche", { fiche: sienne, confirmer_titre: "autre chose" });
  expect(sansConfirmer.erreur).toBe(true);
  expect(sansConfirmer.texte).toContain("Suppression non confirmée");

  const pasLaSienne = await lea.outil("supprimer_fiche", { fiche: titreAdmin, confirmer_titre: titreAdmin });
  expect(pasLaSienne.erreur).toBe(true);
  expect(pasLaSienne.texte).toContain("Seul l'auteur de la fiche ou un admin");
  expect((await admin.from("fiches").select("id_fiche").eq("titre", titreAdmin)).data).toHaveLength(1);

  const produit = await lea.outil("supprimer_fiche", { fiche: ficheProduit, confirmer_titre: titreProduit });
  expect(produit.erreur).toBe(true);
  expect((await admin.from("fiches").select("id_fiche").eq("id_fiche", ficheProduit)).data).toHaveLength(1);

  const ok = await lea.outil("supprimer_fiche", { fiche: sienne, confirmer_titre: sienne });
  expect(ok.erreur).toBe(false);
  expect((await admin.from("fiches").select("id_fiche").eq("titre", sienne)).data).toHaveLength(0);
});

test("MCP : créer une équipe — refusé à Léa, permis à l'admin", async () => {
  const nom = `E2E MCP ${id}`;
  const refus = await lea.outil("creer_equipe", { nom });
  expect(refus.erreur).toBe(true);
  expect(refus.texte).toContain("Réservé aux admins");
  const admin = await clientConnecte(COMPTES.admin);
  expect((await admin.from("equipes").select("id_equipe").eq("nom", nom)).data).toHaveLength(0);

  const mcpAdmin = new ClientMcp(COMPTES.admin);
  await mcpAdmin.demarrer();
  try {
    const ok = await mcpAdmin.outil("creer_equipe", { nom });
    expect(ok.erreur).toBe(false);
    expect(ok.texte).toContain(`Équipe créée : « ${nom} »`);
    const doublon = await mcpAdmin.outil("creer_equipe", { nom: nom.toUpperCase() });
    expect(doublon.erreur).toBe(true);
    expect(doublon.texte).toContain("existe déjà");
  } finally {
    mcpAdmin.arreter();
    const { data } = await admin.from("equipes").select("id_equipe").eq("nom", nom);
    for (const e of data ?? []) await admin.rpc("supprimer_equipe", { p_equipe: e.id_equipe });
  }
  expect((await admin.from("equipes").select("id_equipe").eq("nom", nom)).data).toHaveLength(0);
});
