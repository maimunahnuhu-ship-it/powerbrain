import { test, expect, type Page } from "@playwright/test";
import { COMPTES, clientConnecte, monProfil, seConnecterUI } from "./outils";

/**
 * Export Markdown (Lot 6) : le .zip téléchargé contient EXACTEMENT les fiches que la base autorise.
 * - admin : toutes les fiches de son organisation, ni plus ni moins ;
 * - Léa (membre) : seulement les fiches de son équipe (Marketing), même si elle demande une autre équipe.
 * La référence est ce que la base donne au même compte (RLS), lu par l'API.
 */

type Entree = { nom: string; texte: string };

/** Lecteur de .zip minimal (méthode « stockée », sans compression), indépendant de lib/zip.ts. */
function lireZip(octets: Buffer): Entree[] {
  const fin = octets.length - 22; // fin de l'index central (pas de commentaire)
  expect(octets.readUInt32LE(fin)).toBe(0x06054b50);
  const nb = octets.readUInt16LE(fin + 10);
  let p = octets.readUInt32LE(fin + 16);
  const entrees: Entree[] = [];
  for (let i = 0; i < nb; i++) {
    expect(octets.readUInt32LE(p)).toBe(0x02014b50);
    expect(octets.readUInt16LE(p + 10)).toBe(0); // stocké
    const taille = octets.readUInt32LE(p + 20);
    const lNom = octets.readUInt16LE(p + 28), lExtra = octets.readUInt16LE(p + 30), lComm = octets.readUInt16LE(p + 32);
    const local = octets.readUInt32LE(p + 42);
    const nom = octets.subarray(p + 46, p + 46 + lNom).toString("utf8");
    const debut = local + 30 + octets.readUInt16LE(local + 26) + octets.readUInt16LE(local + 28);
    entrees.push({ nom, texte: octets.subarray(debut, debut + taille).toString("utf8") });
    p += 46 + lNom + lExtra + lComm;
  }
  return entrees;
}

/** Les fiches d'un .zip : « équipe | titre », lus dans l'en-tête YAML de chaque fichier. */
function fichesDuZip(entrees: Entree[]): string[] {
  return entrees
    .filter((e) => e.nom !== "README.md")
    .map((e) => {
      const champ = (k: string) => JSON.parse(e.texte.match(new RegExp(`^${k}: (.*)$`, "m"))![1]) as string;
      return `${champ("equipe")} | ${champ("titre")}`;
    })
    .sort();
}

/** Les fiches que la base donne à ce compte : « équipe | titre ». */
async function fichesAutorisees(email: string): Promise<string[]> {
  const c = await clientConnecte(email);
  const { data, error } = await c.from("fiches").select("titre, equipes(nom)").limit(5000);
  expect(error).toBeNull();
  return (data ?? []).map((f) => `${(f.equipes as unknown as { nom: string }).nom} | ${f.titre}`).sort();
}

async function telecharger(page: Page, chemin = "/export/telecharger") {
  const r = await page.request.get(chemin);
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("application/zip");
  return lireZip(await r.body());
}

/** Structure : un README à la racine, puis uniquement « Dossier/Fichier.md ». */
function verifierStructure(entrees: Entree[]) {
  expect(entrees.filter((e) => e.nom === "README.md")).toHaveLength(1);
  for (const e of entrees) if (e.nom !== "README.md") expect(e.nom).toMatch(/^[^/]+\/[^/]+\.md$/);
}

test("Export admin : exactement les fiches autorisées de son organisation", async ({ page }) => {
  const attendues = await fichesAutorisees(COMPTES.admin);
  expect(attendues.length).toBeGreaterThan(0);

  await seConnecterUI(page, COMPTES.admin);
  const entrees = await telecharger(page);
  verifierStructure(entrees);
  expect(fichesDuZip(entrees)).toEqual(attendues);

  // Les dossiers = les équipes de son organisation qui ont des fiches.
  const admin = await clientConnecte(COMPTES.admin);
  const { data: equipes } = await admin.from("equipes").select("nom").eq("id_organisation", (await monProfil(admin)).id_organisation);
  const nomsEquipes = new Set((equipes ?? []).map((e) => e.nom));
  for (const f of fichesDuZip(entrees)) expect(nomsEquipes.has(f.split(" | ")[0])).toBe(true);
});

test("Export Léa : seulement les fiches Marketing, même en demandant une autre équipe", async ({ page }) => {
  const attendues = await fichesAutorisees(COMPTES.lea);
  expect(attendues.length).toBeGreaterThan(0);
  expect(new Set(attendues.map((f) => f.split(" | ")[0]))).toEqual(new Set(["Marketing"]));

  await seConnecterUI(page, COMPTES.lea);
  const entrees = await telecharger(page);
  verifierStructure(entrees);
  expect(fichesDuZip(entrees)).toEqual(attendues);

  // Attaque : demander l'export de l'équipe de Tom (Produit) → aucune fiche.
  const pTom = await monProfil(await clientConnecte(COMPTES.tom));
  const autre = await telecharger(page, `/export/telecharger?equipe=${pTom.id_equipe}`);
  expect(fichesDuZip(autre)).toEqual([]);
});
