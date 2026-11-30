# Écrans et parcours — PowerBrain

> Écrit à partir de [brief.md](brief.md) et [modele.md](modele.md). Les noms de tables et de champs sont ceux du modèle.
> Les numéros entre crochets renvoient aux user stories du brief (V = visiteur, M = membre, A = admin).

## 0. Règles communes

### Accès

| Profil | Qui c'est | Écrans accessibles |
|---|---|---|
| **Visiteur** | Pas connecté | Connexion, Inscription |
| **Connecté sans organisation** | Compte créé, `Utilisateurs.ID_Organisations` vide | Créer mon organisation |
| **Membre** | `Role` = `membre`, avec une organisation et une équipe | Tous les écrans de l'application sauf l'administration |
| **Admin** | `Role` = `admin` | Tous les écrans |

- Un visiteur qui ouvre une page de l'application est renvoyé vers **Connexion** [V2].
- Une personne connectée sans organisation est toujours renvoyée vers **Créer mon organisation**, quelle que soit la page demandée.
- Un membre qui ouvre une page d'administration est renvoyé vers **Fiches**. Le front cache aussi les boutons interdits, mais c'est la RLS qui protège réellement les données.

### Barre de navigation (tous les écrans de l'application)

Visible pour les membres et les admins :

- **Fiches** → `/fiches`
- **Cerveau** → `/cerveau`
- **Exporter** → `/export`
- **Nouvelle fiche** (bouton mis en avant) → `/fiches/nouvelle`
- **Équipes** et **Membres** → `/admin/equipes`, `/admin/membres` (admin seulement)
- Nom de l'organisation (`Organisations.Nom`), adresse e-mail de la personne connectée (`Utilisateurs.Mail`), et **Se déconnecter** → `/connexion` [V2]

### Fiches visibles

Partout dans l'application (liste, recherche, cerveau, export, suggestions) :

- un **membre** voit les fiches de son équipe : `Fiches.ID_Equipe` = `Utilisateurs.ID_Equipe` ;
- un **admin** voit toutes les fiches des équipes de son organisation : `Fiches.ID_Equipe` → `Equipes.id_Organisations` = `Utilisateurs.ID_Organisations`.

### Filtres

- **Tag** : pour tout le monde.
- **Équipe** : pour l'admin seulement. Un membre n'a qu'une équipe, le filtre ne lui servirait à rien.

---

## 1. Liste des écrans

| # | Écran | URL | Accès | User stories |
|---|---|---|---|---|
| E1 | Connexion | `/connexion` | Visiteur | V2 |
| E2 | Inscription | `/inscription` | Visiteur | V1 |
| E3 | Créer mon organisation | `/bienvenue` | Connecté sans organisation | V1 |
| E4 | Fiches (liste et recherche) | `/fiches` | Membre, admin | M8, A3 |
| E5 | Nouvelle fiche | `/fiches/nouvelle` | Membre, admin | M1, M2, M3, A4 |
| E6 | Fiche (détail, liens, suggestions) | `/fiches/[id]` | Membre, admin | M5, M6, M7, A5, A6 |
| E7 | Modifier une fiche | `/fiches/[id]/modifier` | Membre, admin | M4 |
| E8 | Cerveau 3D | `/cerveau` | Membre, admin | M9 |
| E9 | Exporter | `/export` | Membre, admin | M10 |
| E10 | Équipes | `/admin/equipes` | Admin | A1 |
| E11 | Membres | `/admin/membres` | Admin | A2 |

Après la connexion, on arrive sur **Fiches** (`/fiches`).

---

## 2. Détail des écrans

### E1. Connexion — `/connexion`

**Accès :** visiteur.

**On voit :**
- le nom et le slogan de PowerBrain ;
- un formulaire : e-mail, mot de passe.

**On peut :**
- **Se connecter** : avec de bons identifiants, on va vers `/fiches` (ou vers `/bienvenue` si le compte n'a pas encore d'organisation) ; avec de mauvais identifiants, un message clair s'affiche et on reste sur la page [V2] ;
- cliquer sur **Créer un compte**.

**Vers :** E2 Inscription, E4 Fiches, E3 Créer mon organisation.

### E2. Inscription — `/inscription`

**Accès :** visiteur.

**On voit :** un formulaire : e-mail, mot de passe.

**On peut :**
- **Créer mon compte** : crée le compte de connexion (`auth.users`) et le profil `Utilisateurs` (`ID_Utilisateurs` = id du compte, `Mail`, `Role` = `membre` par défaut, `created_at`). On va ensuite vers `/bienvenue` ;
- si l'e-mail est déjà utilisé, un message le dit et aucun compte n'est créé [V1] ;
- cliquer sur **J'ai déjà un compte**.

**Vers :** E1 Connexion, E3 Créer mon organisation.

### E3. Créer mon organisation — `/bienvenue`

**Accès :** personne connectée dont `Utilisateurs.ID_Organisations` est vide. Ça couvre deux cas : quelqu'un qui vient de s'inscrire, et quelqu'un qui s'est inscrit mais qu'aucun admin n'a encore ajouté.

**On voit :**
- un message d'accueil ;
- une explication : « Si un admin doit t'ajouter à son organisation, donne-lui ton e-mail ; sinon, crée ton organisation » ;
- l'e-mail de la personne (`Utilisateurs.Mail`) ;
- un formulaire : nom de l'organisation.

**On peut :**
- **Créer mon organisation**. En une seule action :
  - crée la ligne `Organisations` (`Nom`) ;
  - crée la première équipe dans `Equipes` (`Nom`, `id_Organisations`) ;
  - met à jour le profil `Utilisateurs` : `ID_Organisations`, `ID_Equipe` = la première équipe, `Role` = `admin` [V1].
  
  On va ensuite vers `/fiches`, prêt à créer une première fiche ;
- **Actualiser**, pour vérifier si un admin nous a ajouté entre-temps (si oui, on va vers `/fiches`) ;
- **Se déconnecter**.

**Vers :** E4 Fiches, E1 Connexion.

### E4. Fiches (liste et recherche) — `/fiches`

**Accès :** membre, admin.

**On voit :**
- un champ de recherche ;
- les filtres : **tag** (tous les tags des fiches visibles, à partir de `Fiches.Tags`), et **équipe** pour l'admin (`Equipes.Nom` de son organisation) ;
- la liste des fiches visibles. Pour chaque fiche : `Titre`, le début du `Contenu`, les `Tags`, la `Source`, `created_at`, et le nom de l'équipe (`Equipes.Nom`, utile à l'admin) ;
- le nombre de résultats ;
- si rien ne correspond : un message « Aucune fiche ne correspond » [M8] ;
- si l'équipe n'a encore aucune fiche : un message d'accueil et un bouton **Créer ma première fiche**.

**On peut :**
- taper une recherche : elle porte sur `Titre`, `Contenu` et `Tags` [M8] ;
- filtrer par tag, et par équipe pour l'admin [M8, A3] ;
- cliquer sur une fiche pour l'ouvrir ;
- cliquer sur **Nouvelle fiche**.

**Vers :** E5 Nouvelle fiche, E6 Fiche, et les écrans de la barre de navigation.

### E5. Nouvelle fiche — `/fiches/nouvelle`

**Accès :** membre, admin.

**On voit :** un formulaire.
- **Titre** (obligatoire) ;
- **Contenu** (grande zone de texte, qui accepte un long texte collé) ;
- **Tags** : on en ajoute un ou plusieurs, et on peut en retirer ; enregistrés dans `Fiches.Tags` (liste de textes) ;
- **Source** : main / dictée / collé / vidéo (`main` par défaut) ;
- **url_source** (facultatif) : adresse d'une vidéo, d'un article… ;
- **Équipe** :
  - pour un membre, ce champ n'apparaît pas : la fiche va dans son équipe (`Utilisateurs.ID_Equipe`) [M1] ;
  - pour l'admin, une liste de toutes les équipes de son organisation (`Equipes`) [A4].

**On peut :**
- **Dicter** : lance la dictée du navigateur, le texte s'écrit dans le Contenu et la Source passe à `dictée` ; si le navigateur ne gère pas la dictée, un message le dit et on peut écrire à la main [M2] ;
- coller un texte dans le Contenu et choisir la Source `collé` ou `vidéo` ; pour une vidéo, renseigner `url_source` [M3] ;
- **Enregistrer** : crée la ligne `Fiches` (`Titre`, `Contenu`, `Tags`, `Source`, `url_source`, `ID_Equipe`, `Id_auteurs` = la personne connectée, `created_at`). On va ensuite vers la fiche créée (E6) ;
  - sans titre : un message le dit et rien n'est enregistré [M1] ;
  - titre déjà utilisé dans l'équipe : un message le dit et rien n'est enregistré [M1] ;
- **Annuler** : retour à la page précédente.

**Vers :** E6 Fiche, E4 Fiches.

### E6. Fiche (détail, liens, suggestions) — `/fiches/[id]`

**Accès :** membre de l'équipe de la fiche, admin de l'organisation. Pour une fiche qu'on n'a pas le droit de voir : message « Fiche introuvable » et lien vers `/fiches`.

**On voit :**
- la fiche : `Titre`, `Contenu`, `Tags`, `Source`, `url_source` (lien cliquable, qui s'ouvre dans un nouvel onglet), `created_at`, l'auteur (`Utilisateurs.Mail` via `Fiches.Id_auteurs`) et l'équipe (`Equipes.Nom`) ;
- **Fiches reliées** : les fiches liées à celle-ci, depuis `Liens` (là où elle est en `Fiche 1` ou en `Fiche 2`) [M6] ;
- **Suggestions de liens** : des fiches de la même équipe qui ne sont pas encore reliées, chacune avec sa raison [M7] :
  - « Tag en commun : *x* » (au moins une valeur commune dans `Tags`) ;
  - « Son titre est cité dans cette fiche » ou « Cite le titre de cette fiche » (`Titre` présent dans `Contenu`) ;
  - « Même source : *x* » (`Source` identique) ;
  
  Les suggestions sont calculées à l'affichage, rien n'est enregistré.

**On peut :**
- **Relier** une suggestion : crée la ligne `Liens` (la fiche avec le plus petit id en `Fiche 1`) ; la fiche passe dans « Fiches reliées » et disparaît des suggestions [M7] ;
- **Relier une fiche…** : une recherche par titre parmi les fiches de la même équipe qui ne sont pas encore reliées, puis **Relier** [M6] ;
- **Retirer le lien** sur une fiche reliée : supprime la ligne `Liens` [M6] ;
- cliquer sur une fiche reliée ou suggérée pour l'ouvrir ;
- **Modifier** (membres de l'équipe et admin) [M4] ;
- **Supprimer** (auteur et admin seulement ; le bouton n'apparaît pas pour les autres) : confirmation, puis suppression de la fiche et de ses liens en cascade. On revient ensuite à `/fiches` [M5, A5] ;
- **Dupliquer vers une autre équipe** (admin seulement) : une fenêtre propose la liste des autres équipes de l'organisation, puis **Dupliquer**. Une nouvelle ligne `Fiches` est créée dans l'équipe choisie, avec les mêmes `Titre`, `Contenu`, `Tags`, `Source` et `url_source`, sans ses liens. Le titre devient « Titre (copie) », puis « Titre (copie 2) »… s'il est déjà pris dans cette équipe. Un message confirme et propose d'ouvrir la nouvelle fiche [A6] ;
- **Voir dans le cerveau** : ouvre `/cerveau` centré sur cette fiche.

**Vers :** E7 Modifier, E6 (une autre fiche), E8 Cerveau, E4 Fiches.

### E7. Modifier une fiche — `/fiches/[id]/modifier`

**Accès :** membres de l'équipe de la fiche, admin. Pour les autres : message « Fiche introuvable ».

**On voit :** le même formulaire que E5, déjà rempli. L'équipe n'est pas modifiable : une fiche ne change jamais d'équipe.

**On peut :**
- **Dicter**, comme dans E5 ;
- **Enregistrer** : met à jour la ligne `Fiches`. Même règle de titre obligatoire et unique dans l'équipe [M1, M4]. On revient à la fiche (E6) ;
- **Annuler** : retour à la fiche.

**Vers :** E6 Fiche.

### E8. Cerveau 3D — `/cerveau`

**Accès :** membre, admin.

**On voit :**
- le cerveau en 3D, en plein écran, style science-fiction avec effets néon :
  - un point par fiche visible (`Fiches`), avec son `Titre` au survol ;
  - un trait par lien (`Liens`) ;
  - une taille de point qui grandit avec le nombre de liens de la fiche (calculé à l'affichage depuis `Liens`) ;
  - une simulation physique : les fiches reliées se rapprochent [M9] ;
- les filtres, comme sur E4 : tag, et équipe pour l'admin ;
- le nombre de fiches et de liens affichés ;
- si aucune fiche : un message et un bouton **Créer ma première fiche**.

**On peut :**
- tourner, zoomer et se déplacer dans le cerveau [M9] ;
- filtrer par tag (et par équipe pour l'admin) ;
- **cliquer sur un point** : ouvre la fiche (E6) [M9].

**Vers :** E6 Fiche, E5 Nouvelle fiche, et les écrans de la barre de navigation.

### E9. Exporter — `/export`

**Accès :** membre, admin.

**On voit :**
- une explication : un .zip de fichiers Markdown, un dossier par équipe, des liens au format `[[NomÉquipe/Titre]]`, qui s'ouvre dans Obsidian ou se donne à une IA ;
- ce qui sera exporté : nombre de fiches et de liens ;
- pour l'admin : un choix **Toutes les équipes** ou **une équipe** (`Equipes.Nom`).

**On peut :**
- **Télécharger le .zip** [M10]. Le fichier contient :
  - un dossier par équipe (`Equipes.Nom`) ;
  - un fichier `.md` par fiche, nommé d'après son `Titre` ;
  - dans chaque fichier : `Titre`, `Contenu`, `Tags`, `Source`, `url_source` éventuelle, et la liste des fiches reliées au format `[[NomÉquipe/Titre]]` (depuis `Liens`).

**Vers :** les écrans de la barre de navigation.

### E10. Équipes — `/admin/equipes`

**Accès :** admin.

**On voit :** la liste des équipes de l'organisation (`Equipes`), avec pour chacune son `Nom`, son nombre de fiches (`Fiches`) et son nombre de membres (`Utilisateurs`).

**On peut :**
- **Créer une équipe** : nom obligatoire et unique dans l'organisation [A1] ;
- **Renommer** une équipe, y compris la première, avec la même règle de nom unique [A1] ;
- **Supprimer** une équipe [A1] :
  - si elle contient des fiches ou des membres : la suppression est refusée, avec un message qui donne le nombre de fiches et de membres, et qui rappelle quoi faire : dupliquer les fiches à garder puis supprimer les originales ; changer l'équipe des membres ou les retirer ;
  - si c'est la dernière équipe de l'organisation : la suppression est refusée, avec un message ;
  - sinon : confirmation, puis suppression ;
- cliquer sur une équipe : ouvre `/fiches` filtré sur cette équipe.

**Vers :** E4 Fiches (filtré), E11 Membres.

### E11. Membres — `/admin/membres`

**Accès :** admin.

**On voit :** la liste des personnes de l'organisation (`Utilisateurs` où `ID_Organisations` = celle de l'admin), avec pour chacune son `Mail`, son équipe (`Equipes.Nom`) et son `Role`.

**On peut :**
- **Ajouter une personne** : saisir son e-mail et choisir son équipe, puis **Ajouter**. Cela met à jour son profil `Utilisateurs` : `ID_Organisations` et `ID_Equipe` [A2]. Messages possibles :
  - aucun compte avec cet e-mail : « Aucun compte n'existe avec cet e-mail. La personne doit d'abord s'inscrire » ;
  - la personne appartient déjà à une organisation : un message le dit et rien n'est changé ;
- **Changer l'équipe** d'un membre : choisir une autre équipe de l'organisation [A2] ;
- **Rendre admin** ou **Retirer le rôle admin** [A2] ;
- **Retirer de l'organisation** : confirmation, puis `ID_Organisations` et `ID_Equipe` sont vidés. Les fiches de la personne restent dans leur équipe [A2] ;
- règles affichées et appliquées :
  - on ne peut pas changer son propre rôle ;
  - le dernier admin ne peut ni perdre son rôle ni être retiré : un message dit qu'il faut d'abord nommer un autre admin.

**Vers :** E10 Équipes.

---

## 3. Parcours principaux

### Parcours 1 — Une personne seule s'inscrit et crée sa première fiche

1. **E1 Connexion** : elle clique sur **Créer un compte**.
2. **E2 Inscription** : elle saisit son e-mail et un mot de passe, puis clique sur **Créer mon compte**. Son profil est créé avec le rôle `membre`.
3. **E3 Créer mon organisation** : elle saisit le nom de son organisation et clique sur **Créer mon organisation**. L'organisation et sa première équipe sont créées, et son rôle passe à `admin`.
4. **E4 Fiches** : la liste est vide, un message d'accueil s'affiche. Elle clique sur **Créer ma première fiche**.
5. **E5 Nouvelle fiche** : elle saisit un titre, un contenu et deux tags. L'équipe est déjà choisie (sa seule équipe). Elle clique sur **Enregistrer**.
6. **E6 Fiche** : sa première fiche s'affiche. Il n'y a pas encore de fiche reliée ni de suggestion.

### Parcours 2 — Un admin ajoute un membre et choisit son équipe

1. La future membre s'inscrit (**E2**), puis arrive sur **E3 Créer mon organisation**. Elle ne crée pas d'organisation et donne son e-mail à l'admin.
2. L'admin, depuis la barre de navigation, ouvre **E11 Membres**.
3. Il clique sur **Ajouter une personne**, saisit l'e-mail, choisit l'équipe « Marketing » et clique sur **Ajouter**.
4. La personne apparaît dans la liste avec l'équipe « Marketing » et le rôle `membre`.
5. De son côté, la membre clique sur **Actualiser** dans **E3** (ou se reconnecte) et arrive sur **E4 Fiches**, où elle voit les fiches de l'équipe « Marketing ».

### Parcours 3 — Un membre crée une fiche à l'oral, puis la relie via une suggestion

1. Depuis la barre de navigation, il clique sur **Nouvelle fiche** : **E5**.
2. Il saisit le titre, puis clique sur **Dicter** et parle. Le texte s'écrit dans le contenu, et la source passe à `dictée`.
3. Il corrige deux mots, ajoute le tag « prospection » et clique sur **Enregistrer**.
4. **E6 Fiche** : la fiche s'affiche. Dans **Suggestions de liens**, il voit « Relances clients — Tag en commun : prospection ».
5. Il clique sur **Relier**. La fiche « Relances clients » passe dans **Fiches reliées** et disparaît des suggestions.

### Parcours 4 — Un membre explore le cerveau 3D et ouvre une fiche

1. Depuis la barre de navigation, il clique sur **Cerveau** : **E8**.
2. Le cerveau s'affiche. Les points se placent selon la simulation physique, et les fiches très reliées apparaissent plus grosses.
3. Il tourne et zoome, puis filtre sur le tag « prospection » : seules les fiches avec ce tag et leurs liens restent affichés.
4. Il survole un point pour lire son titre, puis clique dessus.
5. **E6 Fiche** : la fiche s'ouvre. Il peut revenir au cerveau avec **Voir dans le cerveau**.

### Parcours 5 — Un membre exporte le cerveau

1. Depuis la barre de navigation, il clique sur **Exporter** : **E9**.
2. Il voit ce qui sera exporté : les fiches de son équipe et leurs liens.
3. Il clique sur **Télécharger le .zip**.
4. Il ouvre le dossier dans Obsidian : on y trouve un dossier au nom de son équipe et un fichier `.md` par fiche. Les liens `[[NomÉquipe/Titre]]` relient bien les fiches entre elles. Il peut aussi donner ces fichiers à son IA.

---

## 4. Vérification : user stories ↔ écrans

| User story | Écran(s) |
|---|---|
| V1 Créer mon compte et mon organisation | E2, E3 |
| V2 Me connecter | E1, barre de navigation (déconnexion) |
| M1 Créer une fiche à la main | E5 |
| M2 Créer une fiche à l'oral | E5 (et E7) |
| M3 Créer une fiche en collant un texte | E5 |
| M4 Modifier une fiche | E6 → E7 |
| M5 Supprimer une fiche | E6 |
| M6 Relier des fiches à la main | E6 |
| M7 Recevoir des suggestions de liens | E6 |
| M8 Rechercher dans les fiches | E4 |
| M9 Voir mon cerveau en 3D | E8 |
| M10 Exporter mon cerveau | E9 |
| A1 Gérer les équipes | E10 |
| A2 Gérer les membres | E11 |
| A3 Voir toutes les fiches de l'organisation | E4 (filtre équipe), E8, E9 |
| A4 Créer une fiche dans n'importe quelle équipe | E5 (champ Équipe) |
| A5 Supprimer n'importe quelle fiche | E6 |
| A6 Dupliquer une fiche vers une autre équipe | E6 (fenêtre de duplication) |

**Résultat :** chaque user story a au moins un écran, et chaque écran sert au moins une user story.

## 5. Points à trancher

1. **Nom, Prénom et Avatar** (`Utilisateurs`) : ces champs existent dans le modèle, mais aucune user story ne les remplit ni ne les affiche. Pour l'instant, l'auteur d'une fiche et les membres sont affichés par leur e-mail. Il faut choisir : les demander à l'inscription, ajouter un écran « Mon profil » (et donc une user story), ou les retirer du modèle.
2. **Nom de la première équipe** : le brief dit qu'elle est créée automatiquement et renommable, mais pas comment elle s'appelle au départ. Il faut choisir : un nom par défaut (lequel ?), ou un champ « nom de ma première équipe » dans E3.
3. **Personne déjà dans une autre organisation** : dans E11, j'ai prévu que l'admin ne peut pas ajouter quelqu'un qui appartient déjà à une organisation, puisqu'un compte n'appartient qu'à une organisation. Le brief ne le dit pas explicitement : à confirmer.
