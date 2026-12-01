# Modèle de données — PowerBrain

> Modèle fait à la main par Maimunah sur Whimsical, sans IA (consigne du cours). Ce fichier le recopie fidèlement : noms, types, clés, « unique » et « obligatoire » sont repris tels quels, sans aucune modification.
> « x » = oui ; case vide = non.

## Tables

### Organisations

| Champ | Clé | Type | Unique | Obligatoire |
|---|---|---|---|---|
| Id_Organisation | PK | Number | x | x |
| Nom | | texte | | x |
| created_at | | timestamptz (date du jour par défaut) | | x |

> `Organisations.created_at` sert à calculer « jours depuis la création » sur le Dashboard.

### Equipes

| Champ | Clé | Type | Unique | Obligatoire |
|---|---|---|---|---|
| Id_Equipe | PK | Number | x | x |
| Nom | | texte | | x |
| id_Organisations | FK → Organisations | number | | x |

### Utilisateurs / Profil

| Champ | Clé | Type | Unique | Obligatoire |
|---|---|---|---|---|
| ID_Utilisateurs | PK (= id du compte `auth.users`) | UUID | x | x |
| Nom | | Texte | | |
| Prénom | | Texte | | |
| Mail | | Texte | x | x |
| Role | | Texte | | x |
| Avatar | | texte | | |
| created_at | | timestamptz (date du jour par défaut) | | x |
| ID_Equipe | FK → Equipes | Number | | |
| ID_Organisations | FK → Organisations | Number | | |

> `ID_Utilisateurs` est l'id du compte de connexion Supabase (`auth.users.id`) : chaque profil correspond à un compte, avec le même uuid.
>
> `Avatar` n'est pas utilisé dans le MVP : l'application affiche les initiales dans un rond coloré. Il servira en priorité 2, pour l'envoi d'une photo (Supabase Storage).

### Fiches

| Champ | Clé | Type | Unique | Obligatoire |
|---|---|---|---|---|
| ID_Fiches | PK | number | x | x |
| Titre | | texte | | x |
| Contenu | | texte | | |
| Tags | | text[] (liste de textes) | | |
| ID_Equipe | FK → Equipes | number | | x |
| Id_auteurs | FK → Utilisateurs / Profil | UUID | | x |
| Source | | texte | | x |
| url_source | | texte | | |
| created_at | | timestamptz (date du jour par défaut) | | x |

### Liens

| Champ | Clé | Type | Unique | Obligatoire |
|---|---|---|---|---|
| ID_Lien | PK | number | x | x |
| Fiche 1 | FK → Fiches | number | | x |
| Fiche 2 | FK → Fiches | number | | x |
| created_at | | timestamptz (date du jour par défaut) | | x |

## Relations

| Relation | Cardinalité | Porté par |
|---|---|---|
| Une organisation a plusieurs équipes ; une équipe appartient à une organisation | 1 – n | `Equipes.id_Organisations` |
| Une organisation a plusieurs utilisateurs ; un utilisateur appartient à une organisation | 1 – n | `Utilisateurs.ID_Organisations` |
| Une équipe a plusieurs utilisateurs ; un utilisateur appartient à une équipe | 1 – n | `Utilisateurs.ID_Equipe` |
| Une équipe a plusieurs fiches ; une fiche appartient à une équipe | 1 – n | `Fiches.ID_Equipe` |
| Un utilisateur écrit plusieurs fiches ; une fiche a un auteur | 1 – n | `Fiches.Id_auteurs` |
| Une fiche apparaît dans plusieurs liens (comme Fiche 1 ou comme Fiche 2) ; un lien relie deux fiches | 2 × (1 – n) | `Liens.Fiche 1` et `Liens.Fiche 2` |

`Liens` joue le rôle de table de jonction : elle porte la relation n – n « une fiche est reliée à plusieurs fiches ».

## Diagramme

Le même modèle, sous forme de diagramme Mermaid (GitHub et VS Code l'affichent directement).

Pour respecter la syntaxe Mermaid, et seulement pour ça :
- les noms avec un espace ou un accent sont écrits sans (`Utilisateurs` pour « Utilisateurs / Profil », `Fiche_1` pour « Fiche 1 », `Prenom` pour « Prénom »), et le nom exact est rappelé en commentaire ;
- `Tags` a le type `liste_texte` (« liste texte » sur Whimsical, `text[]` dans la base) ;
- `PK` = clé primaire, `FK` = clé étrangère, `UK` = unique ; « obligatoire » est indiqué en commentaire.

Côté relations, `||` veut dire « exactement un » et `|o` veut dire « zéro ou un ». Les FK obligatoires donnent donc `||` et les FK facultatives (`Utilisateurs.ID_Equipe`, `Utilisateurs.ID_Organisations`) donnent `|o`. Le côté `o{` veut dire « zéro, un ou plusieurs ».

```mermaid
erDiagram
    Organisations {
        number Id_Organisation PK "obligatoire"
        texte Nom "obligatoire"
        timestamptz created_at "obligatoire, date du jour par défaut"
    }

    Equipes {
        number Id_Equipe PK "obligatoire"
        texte Nom "obligatoire"
        number id_Organisations FK "obligatoire"
    }

    Utilisateurs {
        uuid ID_Utilisateurs PK "obligatoire, = auth.users.id"
        texte Nom
        texte Prenom "Prénom"
        texte Mail UK "obligatoire"
        texte Role "obligatoire"
        texte Avatar
        timestamptz created_at "obligatoire, date du jour par défaut"
        number ID_Equipe FK
        number ID_Organisations FK
    }

    Fiches {
        number ID_Fiches PK "obligatoire"
        texte Titre "obligatoire"
        texte Contenu
        liste_texte Tags
        number ID_Equipe FK "obligatoire"
        uuid Id_auteurs FK "obligatoire"
        texte Source "obligatoire"
        texte url_source
        timestamptz created_at "obligatoire, date du jour par défaut"
    }

    Liens {
        number ID_Lien PK "obligatoire"
        number Fiche_1 FK "Fiche 1, obligatoire"
        number Fiche_2 FK "Fiche 2, obligatoire"
        timestamptz created_at "obligatoire, date du jour par défaut"
    }

    Organisations ||--o{ Equipes : "id_Organisations"
    Organisations |o--o{ Utilisateurs : "ID_Organisations"
    Equipes |o--o{ Utilisateurs : "ID_Equipe"
    Equipes ||--o{ Fiches : "ID_Equipe"
    Utilisateurs ||--o{ Fiches : "Id_auteurs"
    Fiches ||--o{ Liens : "Fiche 1"
    Fiches ||--o{ Liens : "Fiche 2"
```

## Dans la base : les vrais noms SQL

Le modèle Whimsical ci-dessus est recopié tel quel. Dans la base Supabase (migration `supabase/migrations/0001_init.sql`), les noms sont en minuscules, sans espace ni accent :

| Modèle (Whimsical) | Base (SQL) |
|---|---|
| `Organisations` : `Id_Organisation`, `Nom`, `created_at` | `organisations` : `id_organisation`, `nom`, `created_at` |
| `Equipes` : `Id_Equipe`, `Nom`, `id_Organisations` | `equipes` : `id_equipe`, `nom`, `id_organisation` |
| `Utilisateurs / Profil` : `ID_Utilisateurs`, `Prénom`, `Nom`, `Mail`, `Avatar`, `Role`, `created_at`, `ID_Equipe`, `ID_Organisations` | `profiles` : `id` (= `auth.users.id`), `firstname`, `lastname`, `email`, `avatar_url`, `role`, `created_at`, `id_equipe`, `id_organisation` |
| `Fiches` : `ID_Fiches`, `Titre`, `Contenu`, `Tags`, `ID_Equipe`, `Id_auteurs`, `Source`, `url_source`, `created_at` | `fiches` : `id_fiche`, `titre`, `contenu`, `tags`, `id_equipe`, `id_auteur`, `source`, `url_source`, `created_at` |
| `Liens` : `ID_Lien`, `Fiche 1`, `Fiche 2`, `created_at` | `liens` : `id_lien`, `fiche_1`, `fiche_2`, `created_at` |

Types : « Number » → `bigint` généré automatiquement (identity) ; « texte » → `text` ; « liste texte » → `text[]` ; `timestamptz` → `timestamptz` (`now()` par défaut).

## Règles appliquées dans la base

Ces règles ne se voient pas dans le schéma Whimsical. Elles sont **appliquées par la base** depuis la migration `0001_init.sql` (contraintes, index, valeurs par défaut, trigger).

| # | Règle | Comment la base l'applique |
|---|---|---|
| 1 | **Titre unique dans une équipe**, **sans tenir compte des majuscules** (« Roadmap T1 » = « roadmap t1 ») | index unique `fiches_titre_unique_par_equipe` sur (`id_equipe`, `lower(titre)`) |
| 2 | **Nom d'équipe unique dans une organisation**, **sans tenir compte des majuscules** | index unique `equipes_nom_unique_par_organisation` sur (`id_organisation`, `lower(nom)`) |
| 3 | **Couple de fiches unique dans `liens`** | contrainte `liens_couple_unique` (`fiche_1`, `fiche_2`) |
| 4 | **Pas de lien d'une fiche vers elle-même** | contrainte `liens_fiche1_inferieure_fiche2` (`fiche_1 < fiche_2`), qui interdit aussi `fiche_1 = fiche_2` |
| 5 | **Les deux fiches d'un lien sont dans la même équipe** | trigger `liens_meme_equipe` (fonction `check_lien_meme_equipe`) avant chaque ajout ou modification |
| 6 | **L'équipe d'un utilisateur appartient à son organisation** | clé étrangère composée `profiles_equipe_dans_son_organisation` (`id_equipe`, `id_organisation`) → `equipes`, et contrainte `profiles_equipe_avec_organisation` (pas d'équipe sans organisation) |
| 7 | **Valeurs possibles de `role`** : `admin` ou `membre`, `membre` par défaut | contrainte `profiles_role_valeurs` et valeur par défaut |
| 8 | **Valeurs possibles de `source`** : `main`, `dictée`, `collé` ou `vidéo` | contrainte `fiches_source_valeurs` |
| 9 | **Ordre des fiches dans un lien** : `fiche_1` < `fiche_2` (le plus petit id en premier). Avec la règle 3, un même lien ne peut pas exister deux fois, ni (A, B) ni (B, A) | contrainte `liens_fiche1_inferieure_fiche2` ; l'application range toujours les deux id dans cet ordre (`ordreLien`, `lib/fiches-regles.ts`, testé) |
| 10 | **Suppression en cascade des liens** : quand une fiche est supprimée, tous ses liens partent avec elle, en `fiche_1` comme en `fiche_2` | `on delete cascade` sur `liens.fiche_1` et `liens.fiche_2` |

Autres éléments de la base :
- **Création du profil à l'inscription** : le trigger `handle_new_user` ajoute la ligne `profiles` (rôle `membre`, sans organisation ni équipe, prénom et nom s'ils ont été donnés) à chaque nouveau compte `auth.users`.
- **Suppression d'un compte** : la ligne `profiles` part avec le compte (`on delete cascade` sur `profiles.id`).
- **Fonctions et sécurité** : la création d'organisation (0002), les actions d'admin sur les équipes et les membres (0006), les droits par colonne (0003 à 0005) et la RLS (0007, 0008) sont décrits dans [securite.md](securite.md).
