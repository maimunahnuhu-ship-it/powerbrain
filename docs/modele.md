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

## Règles appliquées plus tard dans la base

Ces règles ne se voient pas dans le schéma Whimsical. Elles seront posées au moment de créer la base (contraintes, valeurs par défaut, vérifications).

1. **Titre unique dans une équipe** : le couple (`Fiches.ID_Equipe`, `Fiches.Titre`) est unique.
2. **Nom d'équipe unique dans une organisation** : le couple (`Equipes.id_Organisations`, `Equipes.Nom`) est unique.
3. **Couple de fiches unique dans Liens** : le couple (`Fiche 1`, `Fiche 2`) est unique.
4. **Pas de lien d'une fiche vers elle-même** : `Fiche 1` ≠ `Fiche 2`.
5. **Les deux fiches d'un lien sont dans la même équipe** : `Fiche 1` et `Fiche 2` ont le même `ID_Equipe`.
6. **L'équipe d'un utilisateur appartient à son organisation** : l'équipe `Utilisateurs.ID_Equipe` a pour organisation `Utilisateurs.ID_Organisations`.
7. **Valeurs possibles de `Role`** : `admin` ou `membre`, avec `membre` par défaut.
8. **Valeurs possibles de `Source`** : `main`, `dictée`, `collé` ou `vidéo`.
9. **Ordre des fiches dans un lien** : `Fiche 1` < `Fiche 2` (le plus petit id en premier). Avec la règle 3, un même lien ne peut pas exister deux fois, ni sous la forme (A, B) ni sous la forme (B, A).
10. **Suppression en cascade des liens** : quand une fiche est supprimée, tous ses liens sont supprimés avec elle, qu'elle soit en `Fiche 1` ou en `Fiche 2`.
