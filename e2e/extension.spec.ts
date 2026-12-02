import { test, expect } from "@playwright/test";
import { COMPTES, PREFIXE, unique, clientConnecte, supprimerFichesTest } from "./outils";

/**
 * Extension Chrome « Envoyer à PowerBrain » (bonus), côté PowerBrain.
 * On simule ce que fait l'extension (extension/background.js, fonction « deposer ») : un window.postMessage
 * dans la page /fiches/nouvelle?depuis=extension. On vérifie que le formulaire se remplit, que RIEN n'est
 * enregistré sans le clic, et le retour au formulaire après la connexion.
 */

const ADRESSE = "/fiches/nouvelle?depuis=extension";

test.afterAll(async () => {
  await supprimerFichesTest(await clientConnecte(COMPTES.admin));
});

/** Ce que fait l'extension : envoyer la fiche quand la page est prête, et attendre l'accusé de réception. */
async function deposer(page: import("@playwright/test").Page, fiche: Record<string, unknown>) {
  return page.evaluate(
    (f) =>
      new Promise<boolean>((resolve) => {
        const envoyer = () => window.postMessage({ type: "powerbrain:fiche", fiche: f }, location.origin);
        const fin = setTimeout(() => resolve(false), 15000);
        window.addEventListener("message", (e) => {
          if (e.source !== window || !e.data) return;
          if (e.data.type === "powerbrain:pret") envoyer();
          if (e.data.type === "powerbrain:recu") {
            clearTimeout(fin);
            resolve(true);
          }
        });
        envoyer();
      }),
    fiche,
  );
}

test("Non connecté·e : connexion, puis retour au formulaire « depuis l'extension »", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pb-visite-vue", "1"));
  await page.goto(ADRESSE);
  await page.waitForURL(/\/connexion\?suivant=/);
  await page.getByLabel("E-mail").fill(COMPTES.lea);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname === "/fiches/nouvelle" && u.searchParams.get("depuis") === "extension");
  await expect(page.getByText("En attente du contenu envoyé par l'extension")).toBeVisible();
});

test("Le formulaire se remplit, rien n'est enregistré sans le clic, puis Enregistrer crée la fiche", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pb-visite-vue", "1"));
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(COMPTES.lea);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("**/dashboard");

  await page.goto(ADRESSE);
  const titre = `${PREFIXE} Extension ${unique()}`;
  const url = "https://www.youtube.com/watch?v=e2e-extension";
  const recu = await deposer(page, { titre, contenu: "Description :\nUne vidéo de test.", urlSource: url, avertissement: "Pas de transcription disponible sur cette vidéo : test." });
  expect(recu).toBe(true);

  // Formulaire rempli, en mode « Coller », source « Vidéo » (lien YouTube), avec le message de l'extension.
  await expect(page.getByLabel("Titre")).toHaveValue(titre);
  await expect(page.getByLabel("Contenu")).toHaveValue("Description :\nUne vidéo de test.");
  await expect(page.getByLabel(/Lien web/)).toHaveValue(url);
  await expect(page.getByRole("button", { name: "Coller" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Pas de transcription disponible sur cette vidéo")).toBeVisible();

  // Un second envoi est ignoré (une seule fiche acceptée).
  await page.evaluate(() => window.postMessage({ type: "powerbrain:fiche", fiche: { titre: "Intrus", contenu: "x" } }, location.origin));
  await page.waitForTimeout(300);
  await expect(page.getByLabel("Titre")).toHaveValue(titre);

  // Rien n'est enregistré tant qu'on ne clique pas.
  const lea = await clientConnecte(COMPTES.lea);
  expect((await lea.from("fiches").select("id_fiche").eq("titre", titre)).data).toHaveLength(0);

  // Le clic « Enregistrer la fiche » crée la fiche, avec la source « vidéo ».
  await page.getByRole("button", { name: "Enregistrer la fiche" }).click();
  await page.waitForURL(/\/fiches\/\d+/);
  const { data } = await lea.from("fiches").select("source, url_source").eq("titre", titre);
  expect(data).toEqual([{ source: "vidéo", url_source: url }]);
});

test("Retour après la connexion : jamais vers un autre site", async ({ page }) => {
  await page.goto("/connexion?suivant=" + encodeURIComponent("//pirate.example/vol"));
  await page.getByLabel("E-mail").fill(COMPTES.lea);
  await page.getByLabel("Mot de passe").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("**/dashboard");
  expect(new URL(page.url()).host).toBe(new URL(page.url()).host); // même site
  expect(page.url()).not.toContain("pirate");
});
