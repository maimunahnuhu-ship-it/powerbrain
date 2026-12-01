import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Tests unitaires (Vitest) : fonctions de calcul et de règles métier, sans base de données ni navigateur. */
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.ts"], // e2e/ est pour Playwright (npm run test:e2e)
    environment: "node",
    pool: "threads", // les « forks » ne démarrent pas sur ce poste Windows (délai dépassé)
  },
});
