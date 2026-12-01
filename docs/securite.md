# PowerBrain — Sécurité

> Étape 6 « Sécuriser ». Ce document décrit **qui peut faire quoi**, comment la base l'impose (RLS, migration `supabase/migrations/0007_securite_rls.sql`), les limites connues et les tests réalisés.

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

## 3. Comment la base l'impose (migration 0007)

Trois protections s'ajoutent les unes aux autres :

1. **Les droits de base (GRANT)**, posés aux migrations 0003 à 0005 :
   - aucun droit pour le visiteur (`anon`) ;
   - sur `profiles`, seuls le prénom et le nom sont modifiables ;
   - sur `fiches`, seuls le titre, le contenu, les tags, la source et l'URL sont modifiables : l'équipe et l'auteur ne changent jamais ;
   - aucune écriture directe dans `organisations` ni `equipes`.
2. **La RLS (row level security)**, activée sur les 5 tables : tout est fermé, puis une policy ouvre chaque porte du tableau.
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
| A2 | Membre : lire les fiches d'une autre équipe ou organisation | 0 ligne | À faire |
| A3 | Membre : changer son `role` en `admin` | Refusé | À faire |
| A4 | Membre : changer l'`id_equipe` d'une fiche | Refusé | À faire |
| A5 | Membre : créer une fiche dans une autre équipe | Refusé | À faire |
| A6 | Membre : créer une fiche au nom d'un autre auteur | Refusé | À faire |
| A7 | Membre : supprimer la fiche d'un autre | 0 ligne | À faire |
| A8 | Membre : appeler `creer_equipe` ou `changer_role` | Refusé (« Réservé aux admins ») | À faire |
| A9 | Admin : lire les profils d'une autre organisation | 0 ligne | À faire |
| A10 | Lien entre deux fiches de deux équipes | Refusé | À faire |
