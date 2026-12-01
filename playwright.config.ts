import { defineConfig, devices } from "@playwright/test";

/**
 * Tests E2E (étape « Industrialiser »), lancés avec `npm run test:e2e`.
 * Ils lisent le .env local (jamais commité) : URL et clé publique de Supabase, et E2E_PASSWORD
 * (mot de passe des comptes de test Studio Nova). Ces identifiants ne vont JAMAIS dans Vercel.
 *
 * Par défaut, l'application est lancée en local (next dev) et parle à la base du .env.
 * Pour viser une application déjà en ligne (préprod Vercel) : E2E_BASE_URL=https://… npm run test:e2e
 */
try {
  process.loadEnvFile(".env");
} catch {
  /* pas de .env : la vérification ci-dessous arrête tout */
}

// Garde-fou : les tests écrivent dans la base. Ils ne tournent QUE sur le projet Supabase de préprod.
const REF_PREPROD = "lnbftqkuqwdqgjwomjem";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!url.includes(`://${REF_PREPROD}.supabase.co`)) {
  throw new Error(`Le .env ne pointe pas sur la préprod (${REF_PREPROD}) : tests E2E arrêtés.`);
}
if (!process.env.E2E_PASSWORD) {
  throw new Error("E2E_PASSWORD manque dans le .env : tests E2E arrêtés.");
}

const PORT = 3100;
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // Les tests partagent les mêmes comptes et la même base : un seul à la fois.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "fr-FR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: true,
        timeout: 180_000,
      },
});
