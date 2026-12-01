import { test, expect } from "@playwright/test";
import { COMPTES, PREFIXE, unique, clientConnecte, monProfil, creerFicheTest, supprimerFichesTest, seConnecterUI } from "./outils";

/**
 * Deux parcours « heureux », dans le vrai navigateur, comme une personne qui utilise PowerBrain.
 * Tout ce qui est créé est supprimé à la fin (fiches « [E2E] … », équipe « E2E … »).
 */

test.describe("Parcours de Léa (membre)", () => {
  const id = unique();
  const TAG = `e2e${id}`; // tag commun aux deux fiches : il fait naître la suggestion
  const cible = `${PREFIXE} Cible ${id}`;
  const nouvelle = `${PREFIXE} Parcours Léa ${id}`;

  test.beforeAll(async () => {
    // Une fiche existante dans l'équipe de Léa, avec le tag commun.
    const lea = await clientConnecte(COMPTES.lea);
    const p = await monProfil(lea);
    await creerFicheTest(lea, { titre: cible, id_equipe: p.id_equipe, id_auteur: p.id, tags: [TAG] });
  });

  test.afterAll(async () => {
    await supprimerFichesTest(await clientConnecte(COMPTES.admin));
  });

  test("se connecte, crée une fiche, la relie via une suggestion, la retrouve dans la liste", async ({ page }) => {
    await seConnecterUI(page, COMPTES.lea);

    // Créer la fiche (E7).
    await page.goto("/fiches/nouvelle");
    await page.getByLabel("Titre").fill(nouvelle);
    await page.getByLabel("Contenu").fill("Fiche créée par le parcours E2E de Léa.");
    await page.getByLabel("Tags").fill(TAG);
    await page.getByLabel("Tags").press("Enter");
    await page.getByRole("button", { name: "Enregistrer la fiche" }).click();
    await page.waitForURL(/\/fiches\/\d+/);
    await expect(page.getByRole("heading", { name: nouvelle })).toBeVisible();

    // La suggestion apparaît (même tag) : on la valide avec ✓.
    const suggestions = page.locator("section", { has: page.getByRole("heading", { name: "Suggestions" }) });
    await suggestions.getByRole("button", { name: `Relier à « ${cible} »` }).click();

    // La fiche cible passe dans les Connexions.
    const connexions = page.locator("section", { has: page.getByRole("heading", { name: "Connexions" }) });
    await expect(connexions.getByRole("link", { name: cible })).toBeVisible();

    // Après rechargement, le lien est bien enregistré en base.
    await page.reload();
    await expect(connexions.getByRole("link", { name: cible })).toBeVisible();

    // Retrouver la fiche dans la liste (E5) avec la recherche.
    await page.goto("/fiches");
    await page.locator("#q").fill(nouvelle);
    await expect(page.getByRole("link", { name: new RegExp(nouvelle.replace(/[[\]]/g, "\\$&")) })).toBeVisible();
  });
});

test.describe("Parcours de l'admin", () => {
  const equipe = `E2E Équipe ${unique()}`;

  test.afterAll(async () => {
    // Si le test s'est arrêté en route, on supprime l'équipe restée en base.
    const admin = await clientConnecte(COMPTES.admin);
    const { data } = await admin.from("equipes").select("id_equipe").eq("nom", equipe);
    for (const e of data ?? []) await admin.rpc("supprimer_equipe", { p_equipe: e.id_equipe });
  });

  test("se connecte, voit le Dashboard et le cerveau, crée une équipe puis la supprime", async ({ page }) => {
    await seConnecterUI(page, COMPTES.admin);

    // Dashboard (E4) avec son cerveau.
    await expect(page.getByRole("main", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Cerveau" })).toBeVisible();
    await expect(page.getByRole("img", { name: /^Cerveau 3D/ })).toBeVisible(); // le <canvas> du cerveau
    await expect(page.getByRole("complementary", { name: "Chiffres du cerveau" })).toBeVisible();

    // Cerveau en plein écran (E6).
    await page.goto("/cerveau");
    await expect(page.getByRole("main", { name: "Cerveau en plein écran" })).toBeVisible();
    await expect(page.getByRole("img", { name: /^Cerveau 3D/ })).toBeVisible();

    // Équipes (E11) : créer…
    await page.goto("/admin/equipes");
    await page.getByLabel("Nouvelle équipe").fill(equipe);
    await page.getByRole("button", { name: "Créer l'équipe" }).click();
    const ligne = page.getByRole("row", { name: new RegExp(equipe) });
    await expect(ligne).toBeVisible();

    // … puis supprimer (elle est vide).
    await ligne.getByRole("button", { name: "Supprimer" }).click();
    const fenetre = page.getByRole("dialog", { name: "Supprimer l'équipe ?" });
    await expect(fenetre).toBeVisible();
    await fenetre.getByRole("button", { name: "Supprimer l'équipe" }).click();
    await expect(fenetre).toBeHidden();
    await expect(page.getByRole("row", { name: new RegExp(equipe) })).toHaveCount(0);
  });
});
