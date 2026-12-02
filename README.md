# PowerBrain — système neuronal de savoir

> **PowerBrain est un SaaS de « cerveau partagé » : une organisation y centralise son savoir en petites fiches reliées entre elles, l'explore sous forme de cerveau 3D, et l'exporte vers n'importe quelle IA.**

**Application en ligne :** https://powerbrain-gamma.vercel.app
**Comptes de démonstration :** voir [docs/comptes-test.md](docs/comptes-test.md)

Projet final de formation, construit étape par étape : brief → modèle de données → écrans → design system → prototype → code → sécurité → tests → préprod / prod.

---

## Le problème

Le savoir d'une personne ou d'une équipe est éparpillé : dans les conversations avec l'IA (Claude, ChatGPT), dans des documents rangés à droite et à gauche, dans des vidéos regardées puis oubliées, dans la tête des gens. Il n'y a ni structure ni endroit unique : on ne retrouve plus ce qu'on a déjà appris ou décidé, et l'IA qu'on utilise chaque jour ne connaît pas ce savoir.

**Ce qui le distingue de Notion :** Notion range des documents. PowerBrain capture le savoir **en parlant ou en collant un texte**, le **montre sous forme de cerveau visuel**, et le rend **exportable vers n'importe quelle IA**.

## Pour qui

Des indépendants, des entrepreneurs et des équipes qui accumulent du savoir dans beaucoup d'outils (surtout des conversations avec l'IA) et qui veulent le retrouver, le relier et le donner à leur IA.

## Fonctionnalités

- **Comptes et organisations** : inscription par e-mail et mot de passe, création de son organisation (avec une première équipe), rôles **membre** et **admin**.
- **Fiches** (une idée par fiche) : création à la main, **à l'oral** (dictée du navigateur) ou **en collant un texte** ; titre, contenu, tags, source et lien web (`url_source`) ; modification, suppression, duplication vers une autre équipe (admin).
- **Liens entre fiches** dans une même équipe, et **suggestions de liens** calculées sans IA (même tag, titre cité, même `url_source`), avec leur raison.
- **Recherche et filtres** (titre, contenu, tags ; tag, source, équipe, fiches isolées) et barre latérale par tag.
- **Dashboard** avec le **cerveau 3D** au centre (8 lobes, une zone par équipe, un neurone par fiche, une synapse par lien), un panneau de chiffres (fiches, liens, mots, santé du cerveau, répartitions) et un panneau d'activité (série de jours, carte sur 18 semaines, sources, dernières fiches). Cerveau aussi en plein écran.
- **Export Markdown** : un .zip compatible Obsidian, un dossier par équipe, les liens au format `[[Équipe/Titre]]`.
- **Administration** : équipes (créer, renommer, supprimer) et membres (ajouter par e-mail, changer d'équipe ou de rôle, retirer).
- **Mon profil**, **visite guidée** à la première connexion, **mode clair / sombre**, interface **responsive** (mobile, tablette, ordinateur), en français.
- **Sécurité** : chaque organisation, équipe et rôle est isolé **par la base** (RLS de Supabase), pas seulement par l'interface.
- **Bonus : connecteur MCP en ligne** : dans Claude (web, appli, téléphone) ou une autre IA compatible, « Ajouter un connecteur personnalisé » avec l'adresse `https://<PowerBrain>/mcp`, puis « Autoriser » sur PowerBrain (OAuth 2.1, aucun mot de passe donné à l'IA). Voir [mcp-server/README.md](mcp-server/README.md).
- **Bonus : serveur MCP local** : Claude (Desktop ou Code) cherche, lit, crée et relie des fiches, avec le compte de la personne (la RLS s'applique). Voir [mcp-server/README.md](mcp-server/README.md).
- **Bonus : extension Chrome « Envoyer à PowerBrain »** : envoie une page, une vidéo YouTube (avec sa transcription) ou un texte sélectionné vers « Nouvelle fiche », pré-remplie, à vérifier avant d'enregistrer. Sans aucune clé. Voir [extension/README.md](extension/README.md).

## Stack

| Partie | Outil |
|---|---|
| Application | **Next.js 16** (App Router, TypeScript), Tailwind CSS, shadcn/ui |
| Base, authentification, sécurité | **Supabase** (Postgres, Auth e-mail + mot de passe, RLS), avec `@supabase/ssr` |
| Mise en ligne | **Vercel** (une préprod et une prod) |
| Tests | **Vitest** (tests unitaires), **Playwright** (tests E2E) |

## Lancer le projet en local

Prérequis : Node.js 20 ou plus, et un projet Supabase.

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Créer le fichier `.env` à la racine à partir de [.env.example](.env.example), et y mettre l'URL et la **clé publique** (publishable) du projet Supabase. Le `.env` n'est **jamais** commité.
3. Créer la base : lancer dans l'ordre, dans le SQL Editor de Supabase, les migrations de [supabase/migrations/](supabase/migrations/) (`0001_init.sql` à `0008_…sql`).
4. Données de démonstration (facultatif) : créer les 3 comptes de [docs/comptes-test.md](docs/comptes-test.md) dans Supabase (Authentication), puis lancer [supabase/seed.sql](supabase/seed.sql).
5. Lancer l'application :
   ```bash
   npm run dev
   ```
   puis ouvrir http://localhost:3000.

## Lancer les tests

| Commande | Ce qu'elle teste |
|---|---|
| `npm test` | **Tests unitaires** (Vitest, dossier [tests/](tests/)) : les règles métier et les calculs (suggestions de liens, ordre des liens, titre d'une copie, cerveau, chiffres du Dashboard, export, droits). Sans base de données ni navigateur. |
| `npm run test:e2e` | **Tests E2E** (Playwright, dossier [e2e/](e2e/)) : les attaques de sécurité A2 à A10 contre l'API, deux parcours complets (membre et admin) et le contenu de l'export. |

Les tests E2E écrivent dans la base : ils ne tournent **que sur la préprod**. Ils lisent le `.env` (URL et clé publique de la préprod, et `E2E_PASSWORD`, le mot de passe des comptes de test) et s'arrêtent si le `.env` pointe ailleurs. Tout ce qu'ils créent est supprimé à la fin. Ces identifiants ne vont jamais dans Vercel.

## Documentation

| Document | Contenu |
|---|---|
| [docs/brief.md](docs/brief.md) | Le besoin : problème, cible, rôles, user stories, MVP, hors périmètre, règles décidées |
| [docs/modele.md](docs/modele.md) | Le modèle de données (tables, colonnes, relations, règles) |
| [docs/ecrans.md](docs/ecrans.md) | Les écrans, leurs contenus et leurs règles |
| [docs/design-system.md](docs/design-system.md) | Le design system (direction « Bioluminescence holographique », couleurs, composants, responsive, mode clair) |
| [docs/maquette-dashboard.html](docs/maquette-dashboard.html) | La maquette validée du Dashboard |
| [docs/securite.md](docs/securite.md) | Qui peut faire quoi, la RLS, les tests et attaques, la revue de sécurité |
| [docs/comptes-test.md](docs/comptes-test.md) | Les comptes de démonstration et ce qu'on peut tester avec chacun |

Le prototype cliquable (référence visuelle) est dans [prototype/](prototype/) : ouvrir `prototype/index.html`.

## Arborescence

| Dossier | Contenu |
|---|---|
| `app/` | pages et actions serveur Next.js |
| `components/` | composants (cerveau 3D, fiches, en-tête…) |
| `lib/` | accès aux données et règles métier (fonctions pures testées) |
| `supabase/` | migrations SQL et données de démonstration |
| `tests/` | tests unitaires (Vitest) |
| `e2e/` | tests E2E (Playwright) |
| `docs/` | documentation du projet |
| `extension/` | extension Chrome « Envoyer à PowerBrain » (bonus) |
| `mcp-server/` | serveur MCP local pour Claude (bonus) |
| `prototype/` | prototype HTML cliquable |
