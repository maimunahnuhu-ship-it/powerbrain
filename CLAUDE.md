# PowerBrain

SaaS de « cerveau partagé » : une organisation centralise son savoir en petites fiches (une idée par fiche), reliées entre elles, affichées sous forme de cerveau 3D de style science-fiction, et exportables en Markdown vers n'importe quelle IA. Projet final de formation (méthode : brief → modèle → écrans → design system → prototype → code → sécurité → préprod/prod).

## Stack

- **Next.js** (App Router, TypeScript, Tailwind CSS, shadcn/ui), avec `@supabase/ssr` pour la session.
- **Supabase** : authentification (e-mail + mot de passe), base Postgres, RLS.
- **Vercel** : mise en ligne, une préprod et une prod.
- Les clients Supabase sont dans `lib/supabase/client.ts` (navigateur) et `lib/supabase/server.ts` (serveur).
- Next.js 16 : lire `AGENTS.md` et le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code Next.js.

## Avant de coder

Lis **docs/brief.md**, **docs/modele.md**, **docs/ecrans.md** et **docs/design-system.md** (le **§ 7 est la direction finale**, le § 8 décrit les composants des autres écrans).

**Le prototype (`prototype/`) est la référence visuelle.** Chaque écran de l'application reprend son écran du prototype : mise en page, couleurs, composants, textes. `docs/maquette-dashboard.html` est la maquette validée du Dashboard : on ne la modifie pas.

## Règles

- **Base de données :** tout changement de schéma passe par un **nouveau fichier de migration** dans `supabase/migrations/` (`0002_…sql`, `0003_…sql`…). On ne modifie jamais une migration déjà lancée, et on ne change pas le schéma à la main sans migration.
- **Clés et secrets :** les clés ne vont **jamais** dans le code. Elles sont **uniquement dans `.env`**, qui n'est **jamais commité**. `.env.example` liste les noms des variables, sans valeur. Les clés d'API d'IA (priorité 2) restent côté serveur.
- **Git :** **commits locaux uniquement**. Maimunah pousse elle-même. Jamais de `git push`, jamais de nouvelle branche sans qu'elle le demande.
- **Boucle de travail :** une fonctionnalité à la fois. Décrire → coder → dire quoi tester → attendre le test de Maimunah → commit. Pas de commit avant son test.
- **Avant de dire qu'un travail est fini :** `npm run build` doit passer, en plus de `npm test` et `npm run test:e2e`.
- **Pas d'invention :** pas de fonctionnalité, de champ ou de chiffre qui ne soit pas dans le brief, le modèle ou les écrans. Si une idée en plus semble utile, la proposer et laisser décider.
- **Sécurité :** la RLS sera posée à l'étape « Sécuriser ». Le rôle se lit en base (`profiles.role`), jamais dans le front ni dans le JWT. Cacher un bouton dans l'interface n'est pas une sécurité.
- **Responsive :** chaque écran doit fonctionner sur **mobile (375 px), tablette (768 px) et ordinateur (1440 px)**. Vérifie les 3 tailles avant de me dire qu'un écran est fini (règles : `docs/design-system.md`, § 9).
- **Mode clair / sombre :** Chaque écran doit être vérifié en mode clair et en mode sombre. Les couleurs passent toujours par les tokens, jamais en dur (`docs/design-system.md`, § 10).
- **Langue :** interface et messages en français.
- **Explications :** une phrase simple pour dire ce qu'on fait et pourquoi, à chaque étape.

## Repères

| Dossier | Contenu |
|---|---|
| `docs/` | brief, modèle, écrans, design system, maquette du Dashboard |
| `prototype/` | prototype HTML cliquable (référence visuelle), à ouvrir avec `prototype/index.html` |
| `supabase/migrations/` | schéma de la base, une migration par changement |
| `app/` | pages Next.js |
| `components/ui/` | composants shadcn/ui |
| `lib/supabase/` | clients Supabase |
| `e2e/` | tests E2E Playwright (`npm run test:e2e`, préprod uniquement, comptes de test dans `.env`) |
| `extension/` | extension Chrome « Envoyer à PowerBrain » (bonus, aucune clé) |
| `mcp-server/` | serveur MCP local (bonus, compte de la personne, jamais la clé secrète) ; exclu du build Next.js |
