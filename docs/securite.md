# PowerBrain — Sécurité

> Étape 6 « Sécuriser ». Ce document décrit **qui peut faire quoi**, comment la base l'impose (RLS, migrations `supabase/migrations/0007_securite_rls.sql` et `0008_revoke_fonctions_trigger.sql`), les limites connues, les tests réalisés (manuels, E2E et unitaires) et l'état de la prod.

## 1. Les profils

| Profil | Qui c'est |
|---|---|
| **Visiteur** | Personne qui n'est pas connectée. |
| **Membre** | Compte connecté, rôle `membre` : uniquement son équipe. |
| **Admin** | Compte connecté, rôle `admin` : toute son organisation. |
| **Autre organisation** | Compte connecté d'une autre organisation. |

Le rôle, l'équipe et l'organisation sont **toujours lus en base** (`profiles`) à partir de `(select auth.uid())`, jamais dans le jeton (JWT) ni envoyés par le navigateur. Cacher un bouton dans l'interface n'est qu'un confort : c'est la base qui refuse.

## 2. Qui peut faire quoi (tableau validé)

| Action | Visiteur | Membre | Admin | Autre organisation |
|---|---|---|---|---|
| Organisation : voir son nom | ❌ | ✅ | ✅ | ❌ |
| Organisation : la renommer | ❌ | ❌ | ✅ | ❌ |
| Équipes : voir | ❌ | ✅ la sienne | ✅ toutes | ❌ |
| Équipes : créer, renommer, supprimer | ❌ | ❌ | ✅ (pas si fiches/membres, pas la dernière) | ❌ |
| Profils : voir le sien | ❌ | ✅ | ✅ | ❌ |
| Profils : voir les autres | ❌ | ✅ auteurs des fiches visibles | ✅ toute l'organisation | ❌ |
| Profils : modifier prénom et nom | ❌ | ✅ le sien | ✅ le sien | ❌ |
| Profils : changer rôle ou équipe | ❌ | ❌ | ✅ (pas le dernier admin) | ❌ |
| Membres : ajouter, retirer | ❌ | ❌ | ✅ (pas le dernier admin) | ❌ |
| Fiches : voir | ❌ | ✅ son équipe | ✅ toutes | ❌ |
| Fiches : créer | ❌ | ✅ son équipe | ✅ toute équipe | ❌ |
| Fiches : modifier | ❌ | ✅ son équipe | ✅ toutes | ❌ |
| Fiches : changer équipe ou auteur | ❌ | ❌ | ❌ | ❌ |
| Fiches : supprimer | ❌ | ✅ les siennes | ✅ toutes | ❌ |
| Fiches : dupliquer vers une autre équipe | ❌ | ❌ | ✅ | ❌ |
| Liens : voir | ❌ | ✅ son équipe | ✅ tous | ❌ |
| Liens : créer, retirer | ❌ | ✅ son équipe | ✅ | ❌ |
| Liens : entre deux équipes | ❌ | ❌ | ❌ | ❌ |
| Export | ❌ | ✅ son équipe | ✅ tout ou une équipe | ❌ |
| Cerveau : autres zones | ❌ | 🎨 décor | ✅ vraies données | ❌ |

« Toutes » veut toujours dire : toutes celles **de son organisation**.

## 3. Comment la base l'impose (migrations 0003 à 0008)

Avant la base, un **premier filtre** dans l'application : `proxy.ts` passe avant chaque page, rafraîchit la session Supabase et renvoie vers `/connexion` toute personne non connectée qui ouvre une page privée (pages publiques : `/connexion`, `/inscription`, `/auth/callback`). Ce n'est qu'un confort : chaque page et chaque action revérifient la personne côté serveur (`lib/auth.ts`), et la base décide.

Dans la base, trois protections s'ajoutent les unes aux autres :

1. **Les droits de base (GRANT)**, posés aux migrations 0003 à 0005 :
   - aucun droit pour le visiteur (`anon`) ;
   - sur `profiles`, seuls le prénom et le nom sont modifiables ;
   - sur `fiches`, seuls le titre, le contenu, les tags, la source et l'URL sont modifiables : l'équipe et l'auteur ne changent jamais ;
   - aucune écriture directe dans `organisations` ni `equipes`.
2. **La RLS (row level security)**, activée sur les 5 tables (migration 0007) : tout est fermé, puis une policy ouvre chaque porte du tableau. La migration 0008 retire en plus le droit d'appeler directement les 2 fonctions de trigger (§ 7.4).
3. **Les fonctions d'admin** (migrations 0002 et 0006, `security definer`) : créer une organisation, gérer les équipes, ajouter ou retirer un membre, changer un rôle ou une équipe. Chacune vérifie elle-même le rôle admin lu dans `profiles` et applique les règles :
   - pas la dernière équipe ;
   - pas d'équipe avec des fiches ou des membres ;
   - pas le dernier admin ;
   - pas son propre rôle.

### Fonctions d'aide

Elles sont en `security definer` et ne renvoient que des informations sur la personne connectée :

| Fonction | Renvoie |
|---|---|
| `mon_organisation()` | l'organisation de la personne connectée |
| `mon_equipe()` | son équipe |
| `est_admin()` | vrai si elle est admin d'une organisation |
| `equipes_visibles()` | membre : son équipe ; admin : toutes les équipes de son organisation |

### Policies, table par table

| Table | Lire | Créer | Modifier | Supprimer |
|---|---|---|---|---|
| `organisations` | la sienne | ❌ (fonction `creer_organisation`) | ❌ (voir limites) | ❌ |
| `equipes` | `equipes_visibles()` | ❌ (fonctions admin) | ❌ (fonctions admin) | ❌ (fonctions admin) |
| `profiles` | le sien ; toute l'organisation si admin ; les auteurs des fiches visibles | ❌ (créé à l'inscription par un trigger) | le sien : prénom et nom seulement | ❌ |
| `fiches` | équipe dans `equipes_visibles()` | équipe dans `equipes_visibles()` **et** auteur = soi | équipe dans `equipes_visibles()` (colonnes limitées) | admin : équipe visible ; membre : la sienne (auteur = soi) |
| `liens` | fiche_1 dans une équipe visible | fiche_1 **et** fiche_2 dans une équipe visible | ❌ | fiche_1 dans une équipe visible |

Pour les liens, le trigger `liens_meme_equipe` (migration 0001) empêche toujours de relier deux équipes différentes.

### Côté application

- Une écriture refusée par la RLS ne renvoie pas toujours une erreur : il y a simplement 0 ligne modifiée. La modification et la suppression d'une fiche, ainsi que l'enregistrement du profil, vérifient donc le nombre de lignes modifiées et affichent un message clair.
- Les boutons interdits sont cachés avec la même logique (confort seulement).

## 4. Limites connues

- **Renommer l'organisation :** le tableau l'autorise à l'admin, mais aucun écran du MVP ne le propose. On n'ouvre donc pas cette porte. Si l'écran est ajouté, il faudra une migration avec le droit de modification sur `organisations.nom` et une policy réservée à l'admin.
- **Cerveau, zones des autres équipes (membre) :** ce sont des zones de décor. Aucune donnée des autres équipes n'est envoyée au navigateur, puisque la base ne les donne pas.
- **Fonctions d'aide appelables :** une personne connectée peut appeler `mon_organisation()`, `mon_equipe()`, `est_admin()` et `equipes_visibles()` directement. Elles ne révèlent que ses propres informations.
- **Ajouter un membre par e-mail :** l'admin peut savoir si un e-mail a déjà un compte, et s'il appartient à une autre organisation (message d'erreur). C'est un choix du brief : on ajoute une personne déjà inscrite.

## 5. Tests réalisés

Faits par Maimunah en préprod le 1er décembre 2026, après la migration 0007. Méthode : **deux comptes** (un admin, un membre d'une autre équipe), puis un compte d'une **autre organisation**, en **rechargeant la page** à chaque fois (un refus de la RLS est souvent silencieux).

| # | Scénario | Attendu | Résultat |
|---|---|---|---|
| 1 | Membre : liste des fiches | Seulement les fiches de son équipe | ✅ OK |
| 2 | Membre : ouvrir `/fiches/{id}` d'une autre équipe | « Fiche introuvable » | ✅ OK |
| 3 | Membre : créer, modifier une fiche de son équipe | Accepté | ✅ OK |
| 4 | Membre : supprimer la fiche d'un collègue | Refusé | ✅ OK |
| 5 | Membre : relier, délier deux fiches de son équipe | Accepté | ✅ OK |
| 6 | Membre : ouvrir `/admin/equipes` | Renvoyé au Dashboard | ✅ OK |
| 7 | Membre : export | Seulement son équipe | ✅ OK |
| 8 | Admin : liste, export, cerveau | Toutes les équipes de l'organisation | ✅ OK |
| 9 | Admin : dupliquer une fiche vers une autre équipe | Accepté | ✅ OK |
| 10 | Admin : équipes et membres (créer, renommer, supprimer, rôle, retirer) | Règles respectées | ✅ OK |
| 11 | Autre organisation : aucune donnée de la première organisation visible | Rien | ✅ OK |
| 12 | Mon profil : modifier prénom et nom | Accepté | ✅ OK |

## 6. Attaques testées

Tests faits **hors de l'interface**, directement contre l'API Supabase (clé publique et jeton d'une personne connectée), pour vérifier que la base refuse même si on contourne l'application.

| # | Attaque | Attendu | Résultat |
|---|---|---|---|
| A1 | Visiteur (sans connexion) : lire `fiches`, `profiles` | Refusé | ✅ OK (5 tables : « permission denied » ; `creer_equipe` refusée) |
| A2 | Membre : lire les fiches d'une autre équipe ou organisation | 0 ligne | ✅ OK : 0 ligne (par id et par équipe). Sans filtre, Léa ne reçoit que les fiches, l'équipe et l'organisation qui sont les siennes. |
| A3 | Membre : changer son `role` en `admin` | Refusé | ✅ OK : refusé (`42501` permission denied, idem pour `id_equipe`). Relu en base : toujours `membre`, même équipe. |
| A4 | Membre : changer l'`id_equipe` d'une fiche | Refusé | ✅ OK : refusé (`42501`, idem pour `id_auteur`). Relu par l'admin : équipe et auteur inchangés. |
| A5 | Membre : créer une fiche dans une autre équipe | Refusé | ✅ OK : refusé (`42501`, policy d'insertion). Aucune fiche créée. |
| A6 | Membre : créer une fiche au nom d'un autre auteur | Refusé | ✅ OK : refusé (`42501`). Aucune fiche créée. |
| A7 | Membre : supprimer la fiche d'un autre | 0 ligne | ✅ OK : 0 ligne supprimée (refus silencieux), dans son équipe comme dans une autre. La fiche existe toujours. |
| A8 | Membre : appeler `creer_equipe` ou `changer_role` | Refusé (« Réservé aux admins ») | ✅ OK : « Réservé aux admins de l'organisation. » pour `creer_equipe` et `changer_role` (sur Tom et sur elle-même). Aucune équipe créée, rôles inchangés. |
| A9 | Admin : lire les profils d'une autre organisation | 0 ligne | ✅ OK : 0 profil hors de son organisation (autre organisation ou sans organisation). Une seule organisation visible : la sienne. |
| A10 | Lien entre deux fiches de deux équipes | Refusé | ✅ OK : refusé pour Léa et même pour l'admin (trigger « Les deux fiches d'un lien doivent appartenir à la même équipe. »). Aucun lien créé. |

A1 a été testée par Claude Code le 1er décembre 2026 avec la clé publique, sans connexion.

A2 à A10 sont automatisées dans `e2e/securite.spec.ts` (Playwright), lancées le 1er décembre 2026 sur la base de préprod avec `npm run test:e2e` : **9 / 9 OK**. Chaque test se connecte avec la clé publique et le jeton d'un compte de test (Léa et Tom, membres de deux équipes ; l'admin de Studio Nova), tente l'attaque, puis **relit la base avec un compte qui a le droit** pour prouver que rien n'a été lu ni modifié (un refus de la RLS est souvent silencieux). Les fiches créées pour les tests (« [E2E] … ») sont supprimées à la fin.

Remarques :
- **A10 :** pour un lien entre deux équipes, c'est le trigger `liens_meme_equipe` qui répond en premier (il passe avant la vérification de la RLS). La policy d'insertion des liens refuserait aussi pour un membre.
- **A2, A9 :** les comptes de test sont tous dans Studio Nova. Les tests prouvent qu'on ne reçoit **que** des données de sa propre organisation ; ils ne s'appuient pas sur un compte connu d'une autre organisation (ce cas a été vérifié à la main : test 11).

## 7. Revue de sécurité

> Revue faite par Claude Code le 1er décembre 2026, sur le code du commit `bc74cec` et les migrations 0001 à 0007. Rien n'a été modifié pendant la revue. Revue validée par Maimunah.

### 7.1 Secrets → OK

| Point vérifié | Résultat |
|---|---|
| Clé secrète (`sb_secret_…`, `service_role`, jeton `eyJ…`) dans le code | OK : aucune. |
| Clé secrète dans l'historique git (toutes les branches) | OK : aucune. |
| `.env` commité | OK : jamais dans l'historique ; `.gitignore` exclut `.env*` sauf `.env.example`. |
| `.env.example` | OK : seulement les noms, sans valeur. |
| Variables `NEXT_PUBLIC_` | OK : seulement `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (clé `sb_publishable_…`). Aucune autre variable d'environnement dans le code. |

### 7.2 Front adapté aux droits, action par action → OK

Chaque action serveur relit la personne avec `lireProfil()` (rôle lu dans `profiles`, jamais envoyé par le navigateur), puis la base refait la vérification (RLS ou fonction admin).

| Action / route | Bouton masqué dans l'interface | Vérification serveur | Vérification base |
|---|---|---|---|
| `seConnecter`, `sInscrire` | (pages publiques) | Supabase Auth | — |
| `seDeconnecter` | — | Session | — |
| Route `GET /auth/callback` | (page publique) | Échange le code du lien de confirmation d'e-mail contre une session Supabase | Supabase Auth |
| `creerOrganisation` | Écran Bienvenue seulement si pas d'organisation | Connecté et sans organisation | `creer_organisation` : `auth.uid()`, refuse si déjà dans une organisation |
| `actualiserBienvenue` | — | Connecté | — |
| `enregistrerProfil` | — | Connecté ; met à jour **son** id seulement | Policy « modifier le sien » ; GRANT prénom et nom seulement |
| `creerFiche` | — | Membre : son équipe imposée ; admin : équipe de son organisation | Policy insert (équipe visible, auteur = soi) |
| `modifierFiche` | « Modifier » masqué si `peutModifier` est faux | `ficheVisible` + `peutModifier` | Policy update ; GRANT sans équipe ni auteur |
| `supprimerFiche` | « Supprimer » masqué si `peutSupprimer` est faux (message « Seul l'auteur… ») | `ficheVisible` + `peutSupprimer` | Policy delete (admin, ou auteur dans son équipe) |
| `dupliquerFiche` | Fenêtre de duplication seulement pour l'admin | `peutDupliquer` (admin) + équipe cible de son organisation | Policy insert |
| `relierFiches`, `retirerLien` | Actions de lien masquées si la fiche n'est pas modifiable | Deux fiches visibles, même équipe, `peutModifier` | Policies liens + trigger « même équipe » |
| `creerEquipe`, `renommerEquipe`, `supprimerEquipe` | Liens « Équipes » et « Membres » seulement pour l'admin ; page protégée par `exigerAdmin` | Connecté et dans une organisation | Fonctions 0006 : `organisation_si_admin()` (rôle lu en base) |
| `ajouterMembre`, `changerEquipeMembre`, `changerRole`, `retirerMembre` | Idem | Idem | Idem + règles « dernier admin », « son propre rôle » |
| Route `GET /export/telecharger` | Page Export | Connecté et dans une organisation ; `?equipe=` filtre seulement parmi les équipes visibles | RLS sur fiches, liens, profils |
| Pages `/admin/*` | — | `exigerAdmin()` : un membre est renvoyé au Dashboard | — |
| Toutes les autres pages | — | `exigerMembre()` | RLS |

Les actions d'admin ne revérifient pas le rôle en TypeScript avant d'appeler la base : c'est voulu, la fonction de la base le vérifie (une seule source de vérité).

### 7.3 RLS → OK, un écart connu

- La RLS est activée sur les 5 tables : `organisations`, `equipes`, `profiles`, `fiches`, `liens`.
- Chaque ligne du tableau du § 2 a sa protection : une policy, une fonction admin, ou un GRANT qui ferme la porte.
- **Écart : « Organisation : la renommer » (admin ✅).** Il n'y a pas de policy, ni de droit de modification, parce qu'aucun écran du MVP ne le propose.
  - **Décision (Maimunah, 1er décembre 2026) :** on garde ainsi (moindre droit), et l'écart reste noté dans le § 4. Si l'écran est ajouté un jour, il faudra une migration avec `grant update (nom) on organisations` et une policy update réservée à l'admin de l'organisation.

### 7.4 Fonctions dans la base → OK (amélioration faite en 0008)

15 fonctions. **Toutes** ont `set search_path = ''`.

| Fonction | Qui l'appelle / vérification |
|---|---|
| `creer_organisation` | `auth.uid()` obligatoire ; refuse si déjà dans une organisation ; `authenticated` seulement |
| `organisation_si_admin` + les 7 fonctions admin (0006) | Rôle admin lu dans `profiles` avec `auth.uid()` ; `authenticated` seulement |
| `mon_organisation`, `mon_equipe`, `est_admin`, `equipes_visibles` | Ne renvoient que les infos de la personne connectée ; `authenticated` seulement |
| `check_lien_meme_equipe`, `handle_new_user` | Fonctions de trigger : impossibles à appeler directement (Postgres refuse hors d'un trigger) |

- **Amélioration (non bloquante) :** retirer le droit d'exécution des 2 fonctions de trigger à `public`, `anon` et `authenticated`, pour que l'API ne les propose même pas. L'outil Security Advisor de Supabase peut le signaler.
  - **Correction faite :** migration `0008_revoke_fonctions_trigger.sql`, avec deux lignes `revoke execute … from public, anon, authenticated`. Les triggers continuent de marcher.

### 7.5 Dépendances → OK

`npm audit` : **0 vulnérabilité** (1er décembre 2026).

### 7.6 Données envoyées au navigateur → OK

- **Fiches, liens, équipes et auteurs** : ils sont lus avec la session de la personne, donc filtrés par la RLS. La base ne renvoie rien d'une autre équipe (membre) ni d'une autre organisation.
- **Fenêtre de duplication** : les équipes cibles ne sont calculées que pour l'admin. Pour un membre, la liste est vide.
- **Cerveau** : les zones de décor (8 zones × 13 neurones) sont générées dans le navigateur à partir d'une graine fixe (`moteur.js`). Elles n'utilisent aucune donnée. Les seules données réelles envoyées sont les fiches et les liens visibles.
- **Export** : le `.zip` est fabriqué sur le serveur à partir des seules fiches visibles, avec `Cache-Control: private, no-store`.

### 7.7 Hors de cette revue

- Les réglages Auth du tableau de bord Supabase : confirmation d'e-mail, longueur minimale des mots de passe, protection contre les mots de passe divulgués. **Faits depuis** par Maimunah : voir § 8 et § 10.
- Les attaques A2 à A10 : **faites depuis** avec les tests E2E (§ 6 et § 9).

## 8. Security Advisor de Supabase

> Avertissements du Security Advisor (Supabase → Advisors → Security) et décision prise pour chacun.

| Avertissement | Décision |
|---|---|
| **Fonctions de trigger exposées** (`check_lien_meme_equipe`, `handle_new_user`) | **Corrigé** par la migration `0008` (`revoke execute` à `public`, `anon` et `authenticated`). |
| **Fonctions métier appelables par un utilisateur connecté** : `creer_organisation`, `organisation_si_admin`, `creer_equipe`, `renommer_equipe`, `supprimer_equipe`, `ajouter_membre`, `changer_equipe_membre`, `changer_role`, `retirer_membre` | **Voulu.** C'est par elles que passent la création d'organisation et les actions d'admin. Chacune vérifie qui l'appelle : `auth.uid()`, et le rôle admin lu dans `profiles`. Aucune n'est appelable sans connexion (`revoke execute … from public, anon`). |
| **Fonctions d'aide de la RLS** : `mon_organisation`, `mon_equipe`, `est_admin`, `equipes_visibles` | **Nécessaires aux policies.** Elles ne renvoient que les informations de la personne connectée et ne sont pas appelables sans connexion. |
| **Leaked Password Protection** (refuser les mots de passe connus comme divulgués) | **Réservé au plan payant** de Supabase : prévu en V2. |
| **Mot de passe et confirmation d'e-mail** | Mot de passe : **8 caractères minimum** (réglage Supabase, revérifié par l'application à l'inscription). Confirmation d'e-mail : **désactivée pour le MVP**, à cause de la limite d'envoi d'e-mails du service gratuit. À **réactiver en V2** avec un vrai service d'e-mails. L'application gère déjà les deux cas : sans confirmation, l'inscription mène directement à l'écran Bienvenue ; avec confirmation, un message invite à ouvrir le lien reçu. |

## 9. Tests automatisés

Deux commandes, lancées le 1er décembre 2026, puis le 2 décembre 2026 avec les tests de l'extension : **tout est OK**.

### Tests E2E (Playwright) — `npm run test:e2e` : 28 / 28 OK

Ils tournent **uniquement sur la préprod** : `playwright.config.ts` s'arrête si le `.env` pointe sur un autre projet Supabase. Ils utilisent les 3 comptes de démonstration ([comptes-test.md](comptes-test.md)), dont le mot de passe est lu dans le `.env` (`E2E_PASSWORD`, jamais commité, jamais dans Vercel). Tout ce qu'ils créent est supprimé à la fin.

| Fichier | Tests | Ce qu'il prouve |
|---|---|---|
| `e2e/securite.spec.ts` | 9 | Les attaques A2 à A10 du § 6, faites directement contre l'API avec la clé publique et le jeton d'un compte connecté : chaque attaque est refusée, et une relecture avec un compte autorisé prouve que rien n'a été lu ni modifié. |
| `e2e/export.spec.ts` | 2 | Le .zip téléchargé contient **exactement** les fiches autorisées : toutes celles de l'organisation pour l'admin ; **seulement Marketing pour Léa**, même si elle demande l'export d'une autre équipe (`?equipe=` de l'équipe de Tom → aucune fiche). Le test lit le .zip avec son propre lecteur, indépendant du code de l'export. |
| `e2e/connecteur.spec.ts` | 5 | Connecteur MCP en ligne (bonus, § 13) : `.well-known`, refus sans jeton ou avec un faux jeton, jeton de Léa → rien de Produit, page « Autoriser l'accès ». |
| `e2e/mcp.spec.ts` | 7 | Serveur MCP local (bonus, § 12) : lancé avec le compte de Léa, il ne laisse **rien** lire, modifier ni supprimer de l'équipe Produit (numéro, titre, recherche, lien) ; Léa ne supprime que ses fiches, titre confirmé ; création d'équipe refusée à Léa, permise à l'admin ; création dans Marketing, titre déjà pris refusé, liens sans doublon. |
| `e2e/extension.spec.ts` | 3 | Extension Chrome (bonus, § 11) : le formulaire `?depuis=extension` se remplit par un message du navigateur, n'accepte qu'un envoi, **n'enregistre rien sans le clic** ; sans connexion, retour au formulaire après la connexion ; `?suivant=//autre-site` ne sort jamais de PowerBrain. |
| `e2e/parcours.spec.ts` | 2 | Deux parcours complets dans le navigateur : Léa se connecte, crée une fiche, la relie via une suggestion et la retrouve dans la liste ; l'admin voit le Dashboard et le cerveau, crée une équipe puis la supprime. |

### Tests unitaires (Vitest) — `npm test` : 41 / 41 OK

Sans base de données ni navigateur, sur les fonctions de règles métier (dossier `tests/`) :

| Fichier | Ce qu'il teste |
|---|---|
| `tests/fiches-regles.test.ts` | Suggestions de liens (même tag ; titre cité en mots entiers sans tenir compte des majuscules, « Art » ne correspond pas à « partir » ; même `url_source` non vide ; jamais la fiche elle-même, une fiche déjà reliée ou une autre équipe) ; ordre `fiche_1 < fiche_2` ; titre d'une copie (« (copie) », « (copie 2) »…). |
| `tests/cerveau.test.ts` | Zone d'une équipe = id modulo 8 ; couleur d'un tag stable ; position d'une fiche stable et dans le lobe de son équipe. |
| `tests/dashboard.test.ts` | Santé du cerveau, fiches isolées, série de jours, mots, filtres tag et équipe. |
| `tests/connecteur.test.ts` | Connecteur en ligne : lecture du jeton `Bearer`, adresse publique derrière Vercel, fiche `.well-known` sans aucun secret. |
| `tests/mcp-regles.test.ts` | Serveur MCP : recherche sans majuscules ni accents, extrait, numéro ou titre d'une fiche, titres et tags, ordre des liens, **refus de toute clé secrète**. |
| `tests/extension.test.ts` | Extension Chrome : chemin de retour après la connexion (seulement interne) ; lecture de la fiche envoyée (champs attendus, `url_source` en http(s), limites de saisie). |
| `tests/export-droits.test.ts` | Noms de fichiers sûrs sous Windows, noms uniques, liens `[[Équipe/Titre]]` ; **droits côté application** (`lib/droits.ts` : qui peut modifier, supprimer, dupliquer), qui décident des boutons affichés (§ 7.2). |

## 10. Prod

| Élément | État (1er décembre 2026) |
|---|---|
| URL | https://powerbrain-gamma.vercel.app (Vercel Production) |
| Base | projet Supabase **`powerbrain-prod`**, séparé de la préprod |
| Schéma et sécurité | migrations **0001 à 0008** lancées dans l'ordre (dont la RLS 0007 et le `revoke` 0008) |
| Réglages Auth | mot de passe **8 caractères minimum** ; confirmation d'e-mail **désactivée pour le MVP** (§ 8) |
| Données | les 3 comptes de démonstration et les données Studio Nova (`supabase/seed.sql`) |
| Clés | l'application n'utilise que deux variables : l'URL et la clé **publique** de Supabase (variables d'environnement de Vercel). Aucune clé secrète. `E2E_PASSWORD` sert seulement aux tests E2E, en local, et ne va jamais dans Vercel. |

Les tests manuels (§ 5) et automatisés (§ 9) ont été faits sur la préprod, qui a exactement le même schéma (migrations 0001 à 0008).

## 11. Extension Chrome « Envoyer à PowerBrain » (bonus)

**L'extension ne contient aucune clé, et c'est voulu.** Une extension est un simple dossier de fichiers JavaScript : toute personne qui l'installe peut lire son code. Une clé placée dedans serait donc publique. Une clé **secrète** (`sb_secret_…`, `service_role`) ouvrirait toute la base sans RLS. Même la clé **publique** ne servirait à rien sans la session de la personne, et il faudrait alors gérer une connexion dans l'extension.

| Question | Réponse |
|---|---|
| L'extension écrit-elle dans la base ? | **Non.** Elle ne contacte ni Supabase ni aucun serveur. Elle lit la page, ouvre `/fiches/nouvelle?depuis=extension` et dépose le contenu dans le formulaire. |
| Qui enregistre la fiche ? | **PowerBrain**, quand la personne clique sur « Enregistrer la fiche » : l'action `creerFiche` habituelle, avec **sa** session. Les droits sont revérifiés côté serveur, et la RLS de `fiches` s'applique (équipe visible, auteur = soi). |
| Le contenu passe-t-il dans l'adresse ? | **Non.** L'adresse ne contient que `depuis=extension`. Le texte reste dans la mémoire de session de l'extension (`chrome.storage.session`, effacée à la fermeture de Chrome), puis il est envoyé à la page par `window.postMessage` et effacé dès que la page l'a reçu. Il n'apparaît donc ni dans l'historique, ni dans les journaux du serveur, ni dans un lien partagé. |
| Un autre site peut-il remplir le formulaire ? | La page n'accepte que les messages **de sa propre fenêtre et de sa propre origine** (`event.source === window`, `event.origin`), une seule fois. Elle ne garde que titre, contenu et url_source, en texte, coupés aux limites de saisie, et seulement une url_source en `http(s)` (`lib/extension.ts`, testé). **Rien n'est enregistré sans clic** : au pire, un formulaire pré-rempli que la personne voit et peut annuler. |
| L'extension peut-elle lire toutes mes pages ? | **Non.** Droit `activeTab` : seulement l'onglet où la personne clique sur le logo ou sur « Envoyer à PowerBrain », au moment du clic. Elle n'écrit que sur PowerBrain : la prod et `localhost` sont déclarées dans le manifeste ; toute autre adresse demande l'accord de la personne (droit facultatif). |
| Retour après la connexion (`?suivant=`) | `proxy.ts` garde la page demandée dans `?suivant=`, et la connexion y revient. Seul un **chemin interne** est accepté (`cheminDeRetour`, testé) : pas d'adresse d'un autre site, pas de `//site`, ni de `/\site`. Cela évite qu'un lien piégé renvoie vers un autre site après la connexion (« redirection ouverte »). |

## 12. Serveur MCP local (bonus)

**Le MCP utilise le compte de la personne : la RLS s'applique.**

| Question | Réponse |
|---|---|
| Avec quoi le serveur se connecte-t-il ? | Avec **le compte PowerBrain de la personne** : e-mail + mot de passe, Supabase Auth (`signInWithPassword`), et la **clé publique** (`sb_publishable_…`). Chaque requête porte la session de la personne : **la RLS s'applique** exactement comme dans l'application. |
| Et la clé secrète ? | **Jamais.** Elle contournerait toute la RLS. Le serveur **refuse de démarrer** avec une clé `sb_secret_…` ou un jeton `service_role` (`cleAutorisee`, testé). |
| Où sont les identifiants ? | Dans `mcp-server/.env`, **ignoré par git** (règle `.env*`). `mcp-server/.env.example` ne liste que les noms. Le serveur tourne sur l'ordinateur de la personne : ses identifiants ne quittent pas sa machine, sauf vers Supabase pour la connexion. |
| Que voit Claude ? | **Seulement ce que la personne a le droit de voir.** Un membre : son équipe ; l'admin : son organisation. Une fiche d'une autre équipe est « introuvable », comme dans l'application : la RLS ne la renvoie pas. |
| Que peut écrire Claude ? | Ce que la personne peut écrire, avec les mêmes protections : policy d'insertion des fiches (équipe visible, auteur = soi), droits par colonne (GRANT), trigger « même équipe » pour les liens, index uniques (titre unique dans l'équipe, lien unique). Le serveur refait aussi les contrôles de l'application pour des messages clairs (titre déjà pris, équipes différentes, « seul un admin… »), mais **c'est la base qui décide** : modifier (policy update + colonnes autorisées : l'équipe et l'auteur ne changent jamais), supprimer (policy delete : l'auteur ou l'admin), créer une équipe (fonction `creer_equipe`, admin lu en base). |
| Et la suppression ? | **Définitive** (fiche et liens, sans corbeille). Garde-fous : la description de l'outil demande à l'IA d'obtenir l'accord explicite de la personne ; l'outil exige le **titre exact** recopié (`confirmer_titre`) ; il est marqué « destructif » pour les IA qui demandent une confirmation. Un archivage réversible serait une V2. |
| Le rôle vient-il du serveur ? | Non. Le rôle et l'équipe sont **lus dans `profiles`** avec la session de la personne. Un membre qui demanderait une autre équipe est refusé par le serveur, et le serait aussi par la RLS. |

**Testé** (`e2e/mcp.spec.ts`, 4 tests) : le vrai serveur est lancé avec le compte de **Léa** (membre, Marketing) et piloté en JSON-RPC comme le ferait Claude. Léa **ne peut pas lire une fiche Produit**, ni par numéro, ni par titre, ni par recherche, et ne peut pas la relier ; ses recherches ne renvoient que Marketing. Une fiche créée par Léa va dans Marketing, avec Léa comme autrice et la source « collé » ; un titre déjà pris est refusé.

## 13. Connecteur MCP en ligne (bonus)

**Même principe que le MCP local (§ 12) : l'IA agit avec le compte de la personne, la RLS s'applique. Mais sans mot de passe : par OAuth 2.1.**

| Question | Réponse |
|---|---|
| Qui donne l'accès à l'IA ? | **Supabase Auth**, en serveur d'autorisation OAuth 2.1 (avec PKCE). L'IA découvre la configuration toute seule (`/.well-known/oauth-protected-resource` → Supabase), s'inscrit comme client, puis envoie la personne sur `/oauth/consent`. |
| La personne voit-elle ce qu'elle accorde ? | Oui. La page **« Autoriser <IA> ? »** affiche le nom de l'IA, ce qu'elle pourra faire (les 7 outils, avec les droits de la personne ; « créer des équipes » seulement pour un admin), ce qu'elle ne pourra pas faire, le compte utilisé et le site de retour. **Rien n'est accordé sans le clic « Autoriser »** ; « Refuser » renvoie un refus à l'IA. Sans connexion, la page passe d'abord par `/connexion` (retour par `?suivant=`, chemin interne seulement, § 11). |
| L'IA a-t-elle le mot de passe ? | **Non.** Elle reçoit un **jeton Supabase au nom de la personne** (avec expiration et renouvellement gérés par Supabase). |
| Comment `/mcp` vérifie-t-il ? | Chaque requête doit avoir `Authorization: Bearer <jeton>`. Le jeton est **vérifié par Supabase** (signature, expiration) avant tout accès. Sinon : **401** avec l'adresse de la fiche `.well-known`. Ensuite, les données sont lues **avec ce jeton** : la RLS s'applique (membre : son équipe ; admin : son organisation). |
| Une clé secrète ? | **Aucune.** `/mcp` utilise la clé publique + le jeton de la personne. |
| Se déconnecter de PowerBrain coupe-t-il l'IA ? | **Non.** « Se déconnecter » ne ferme que la session du navigateur (`signOut({ scope: "local" })`). Par défaut, Supabase ferme **toutes** les sessions de la personne, y compris celle de l'IA, qui était alors déconnectée au bout d'une heure au plus. Testé dans `e2e/connecteur.spec.ts`. |
| Le rôle vient-il du jeton ? | Non. Le jeton ne sert qu'à savoir **qui** appelle ; le rôle et l'équipe sont lus dans `profiles` (règle du projet). |
| Que peut faire l'IA ? | Les 7 outils seulement : chercher, lire, créer, modifier, relier et supprimer des fiches, créer une équipe (admin). Pas de changement d'équipe ou d'auteur d'une fiche, pas de renommage ni de suppression d'équipe, pas de gestion des membres ou des rôles. Les mêmes contrôles que l'application (titre unique, même équipe, droits admin) et, au-dessus, la RLS. |
| Inscription automatique des IA ? | Activée dans Supabase (« dynamic client registration ») pour que Claude, ChatGPT… s'inscrivent seuls. Une IA inscrite **n'a rien** tant que la personne n'a pas cliqué sur « Autoriser ». Supabase vérifie l'adresse de retour enregistrée. |
| Limites connues | Supabase donne des jetons « authenticated » valables pour toute l'API de PowerBrain (pas limités à `/mcp`) : c'est acceptable, car ils ne donnent que les droits de la personne (RLS). Un jeton de session normal de la personne est aussi accepté par `/mcp`. Pour couper l'accès, la personne supprime le connecteur dans son IA ; une page « mes connecteurs autorisés » dans PowerBrain serait une V2. |

**Testé** : `e2e/connecteur.spec.ts` (4 tests) — `.well-known` correct ; sans jeton ou avec un faux jeton : 401 et rien n'est lu ; avec le jeton de Léa : les 7 outils, et **rien de l'équipe Produit** ; page de consentement : connexion puis retour, demande invalide ou absente → message clair, pas de bouton « Autoriser ». `tests/connecteur.test.ts` (3 tests unitaires). Le parcours complet avec une vraie IA (claude.ai) se teste sur la préprod déployée.
