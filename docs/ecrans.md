# Écrans et parcours — PowerBrain

> Écrit à partir de [brief.md](brief.md) et [modele.md](modele.md). Les noms de tables et de champs sont ceux du modèle.
> Les numéros entre crochets renvoient aux user stories du brief (V = visiteur, M = membre, A = admin).

## 0. Règles communes

### Accès

| Profil | Qui c'est | Écrans accessibles |
|---|---|---|
| **Visiteur** | Pas connecté | Connexion, Inscription |
| **Connecté sans organisation** | Compte créé, `Utilisateurs.ID_Organisations` vide | Bienvenue (créer mon organisation) |
| **Membre** | `Role` = `membre`, avec une organisation et une équipe | Tous les écrans de l'application sauf l'administration |
| **Admin** | `Role` = `admin` | Tous les écrans |

- Un visiteur qui ouvre une page de l'application est renvoyé vers **Connexion** [V2].
- Une personne connectée sans organisation est toujours renvoyée vers **Bienvenue**, quelle que soit la page demandée.
- Un membre qui ouvre une page d'administration est renvoyé vers le **Dashboard**. Le front cache aussi les boutons interdits, mais c'est la RLS qui protège réellement les données.
- Après la connexion, on arrive sur le **Dashboard** (`/dashboard`).

### Nom affiché d'une personne

`Utilisateurs.Prénom` + `Utilisateurs.Nom` s'ils sont remplis ; sinon, l'e-mail (`Utilisateurs.Mail`). Cette règle vaut partout : auteur d'une fiche, liste des membres, barre de navigation [M12].

**Avatar (MVP)** : un rond coloré avec les initiales du prénom et du nom, ou la première lettre de l'e-mail s'ils sont vides. Rien n'est stocké : le champ `Utilisateurs.Avatar` n'est pas utilisé dans le MVP. L'envoi d'une photo est en priorité 2.

### Barre de navigation (en haut, sur tous les écrans de l'application)

Visible pour les membres et les admins :

- **Dashboard** → `/dashboard`
- **Fiches** → `/fiches`
- **Exporter** → `/export`
- **+ Nouvelle fiche** (bouton mis en avant) → `/fiches/nouvelle`
- **Équipes** et **Membres** → `/admin/equipes`, `/admin/membres` (admin seulement)
- Nom de l'organisation (`Organisations.Nom`)
- Nom affiché et avatar de la personne connectée → **Mon profil** (`/profil`), et **Se déconnecter** → `/connexion` [V2]

Le cerveau n'a pas d'entrée à lui dans la barre : il est au centre du Dashboard, et le bouton **Agrandir** l'ouvre en plein écran (`/cerveau`).

### Barre latérale des fiches (sur `/fiches`, `/fiches/nouvelle`, `/fiches/[id]`, `/fiches/[id]/modifier`) [M13]

- La liste des fiches visibles, rangées **par tag** dans des menus dépliables (un menu par tag, à partir de `Fiches.Tags`).
- Une fiche qui a plusieurs tags apparaît sous chacun de ses tags. Les fiches sans tag sont rangées sous **« Sans tag »**.
- Pour l'admin, un premier niveau **par équipe** (`Equipes.Nom`), puis par tag à l'intérieur de chaque équipe.
- Un clic sur une fiche l'ouvre (`/fiches/[id]`). La fiche ouverte est mise en évidence.
- **Pas de sous-fiches** : le modèle n'a pas de hiérarchie. Les fiches liées s'affichent dans le détail de la fiche (E8), pas dans la barre latérale.

### Fiches visibles

Partout dans l'application (dashboard, cerveau, liste, recherche, barre latérale, export, suggestions) :

- un **membre** voit les fiches de son équipe : `Fiches.ID_Equipe` = `Utilisateurs.ID_Equipe` ;
- un **admin** voit toutes les fiches des équipes de son organisation : `Fiches.ID_Equipe` → `Equipes.id_Organisations` = `Utilisateurs.ID_Organisations`.

### Filtres

- **Tag** : pour tout le monde.
- **Équipe** : pour l'admin seulement. Un membre n'a qu'une équipe, le filtre ne lui servirait à rien.

### Le cerveau par zones [M9]

Le cerveau 3D a la forme d'un vrai cerveau (deux hémisphères, des lobes), dessiné par une silhouette translucide. Il est découpé en **8 zones**.

- **Zone d'une équipe** = `Equipes.Id_Equipe` modulo 8 (zones 0 à 7). Elle est calculée à l'affichage et jamais stockée. Un membre peut donc calculer la zone de son équipe tout seul, sans voir les autres équipes, que la RLS lui cache.
- **Chaque fiche** est un neurone placé dans la zone de son équipe (`Fiches.ID_Equipe`). La simulation physique la garde dans sa zone et dans le cerveau. Les liens n'existant qu'à l'intérieur d'une équipe, les synapses restent dans leur zone.
- **Ce que voit un membre** : la zone de son équipe est allumée. Le reste du cerveau est une silhouette éteinte, **toujours découpée en 8 zones, sans nom d'équipe ni chiffre**. Il ne peut rien déduire des autres équipes, pas même leur nombre.
- **Ce que voit l'admin** : les zones de toutes les équipes de l'organisation sont allumées, et la légende donne le nom de l'équipe de chaque zone. Si deux équipes tombent sur la même zone, le lobe est partagé en deux, avec une fine ligne de séparation.
- **Organisation avec une seule équipe** (une personne seule, par exemple) : ses fiches remplissent tout le cerveau.

### Couleurs du cerveau (préférence d'affichage) [M14]

Un sélecteur sur le Dashboard (E4) et sur le cerveau plein écran (E5), avec 3 modes :

- **Couleur unie** : tous les neurones ont la couleur d'accent ; un léger contour dessine chaque lobe ;
- **Une couleur par équipe** : chaque zone prend la couleur de la palette qui lui correspond (zone 0 à 7 → couleur 1 à 8 de la direction D) ;
- **Une couleur par tag** : les fiches restent dans la zone de leur équipe, mais elles sont coloriées selon leur **premier** tag (`Fiches.Tags`). Une fiche sans tag est **gris clair neutre**. Un léger contour coloré dessine chaque lobe, pour que les zones restent visibles.

Ce choix est une **préférence d'affichage enregistrée dans le navigateur, pas dans la base**. Il est partagé entre le Dashboard et `/cerveau`, et il est conservé quand on revient sur l'application avec le même navigateur.

### Chiffres calculés

Tous les chiffres affichés (compteurs, santé du cerveau, activité, taille des neurones…) sont **calculés à l'affichage** à partir des tables `Fiches`, `Liens`, `Equipes` et `Utilisateurs`. **Aucun n'est stocké** dans la base.

---

## 1. Liste des écrans

| # | Écran | URL | Accès | User stories |
|---|---|---|---|---|
| E1 | Connexion | `/connexion` | Visiteur | V2 |
| E2 | Inscription | `/inscription` | Visiteur | V1 |
| E3 | Bienvenue (créer mon organisation) | `/bienvenue` | Connecté sans organisation | V1 |
| E4 | **Dashboard** (écran principal, avec le cerveau 3D) | `/dashboard` | Membre, admin | M11, M9, M14, A3 |
| E5 | Cerveau plein écran | `/cerveau` | Membre, admin | M9, M14 |
| E6 | Fiches (liste et recherche) | `/fiches` | Membre, admin | M8, M13, A3 |
| E7 | Nouvelle fiche | `/fiches/nouvelle` | Membre, admin | M1, M2, M3, M13, A4 |
| E8 | Fiche (détail, liens, suggestions) | `/fiches/[id]` | Membre, admin | M5, M6, M7, M13, A5, A6 |
| E9 | Modifier une fiche | `/fiches/[id]/modifier` | Membre, admin | M4, M13 |
| E10 | Exporter | `/export` | Membre, admin | M10 |
| E11 | Équipes | `/admin/equipes` | Admin | A1 |
| E12 | Membres | `/admin/membres` | Admin | A2 |
| E13 | Mon profil | `/profil` | Membre, admin | M12 |

---

## 2. Détail des écrans

### E1. Connexion — `/connexion`

**Accès :** visiteur.

**On voit :**
- le nom et le slogan de PowerBrain ;
- un formulaire : e-mail, mot de passe.

**On peut :**
- **Se connecter** : avec de bons identifiants, on va vers `/dashboard` (ou vers `/bienvenue` si le compte n'a pas encore d'organisation) ; avec de mauvais identifiants, un message clair s'affiche et on reste sur la page [V2] ;
- cliquer sur **Créer un compte**.

**Vers :** E2 Inscription, E4 Dashboard, E3 Bienvenue.

### E2. Inscription — `/inscription`

**Accès :** visiteur.

**On voit :** un formulaire :
- e-mail et mot de passe (obligatoires) ;
- prénom et nom (facultatifs, modifiables plus tard dans **Mon profil**) [V1, M12].

**On peut :**
- **Créer mon compte** : crée le compte de connexion (`auth.users`) et le profil `Utilisateurs` (`ID_Utilisateurs` = id du compte, `Mail`, `Prénom` et `Nom` s'ils sont remplis, `Role` = `membre` par défaut, `created_at`). On va ensuite vers `/bienvenue` ;
- si l'e-mail est déjà utilisé, un message le dit et aucun compte n'est créé [V1] ;
- cliquer sur **J'ai déjà un compte**.

**Vers :** E1 Connexion, E3 Bienvenue.

### E3. Bienvenue (créer mon organisation) — `/bienvenue`

**Accès :** personne connectée dont `Utilisateurs.ID_Organisations` est vide. Ça couvre deux cas : quelqu'un qui vient de s'inscrire, et quelqu'un qui s'est inscrit mais qu'aucun admin n'a encore ajouté.

**On voit :**
- un message d'accueil avec le nom affiché de la personne ;
- une explication : « Si un admin doit t'ajouter à son organisation, donne-lui ton e-mail ; sinon, crée ton organisation » ;
- l'e-mail de la personne (`Utilisateurs.Mail`) ;
- un champ **« Nom de ton organisation »** (facultatif : « Mon organisation » s'il est vide).

**On peut :**
- **Créer mon organisation**. En une seule action :
  - crée la ligne `Organisations` (`Nom` = le nom saisi, ou « Mon organisation ») ;
  - crée la première équipe dans `Equipes` (`Nom` = « Mon équipe », `id_Organisations`), renommable ensuite par l'admin ;
  - met à jour le profil `Utilisateurs` : `ID_Organisations`, `ID_Equipe` = « Mon équipe », `Role` = `admin` [V1].
  
  On va ensuite vers `/dashboard` ;
- **Actualiser**, pour vérifier si un admin nous a ajouté entre-temps (si oui, on va vers `/dashboard`) ;
- **Se déconnecter**.

**Vers :** E4 Dashboard, E1 Connexion.

### E4. Dashboard — `/dashboard`

**Accès :** membre, admin. C'est l'écran d'arrivée après la connexion : tout part de là [M11].

**Au centre, en grand : le cerveau 3D** [M9]
- un cerveau en forme de vrai cerveau, découpé en 8 zones, une par équipe (voir « Le cerveau par zones » au § 0) ;
- un neurone par fiche visible (`Fiches`), placé dans la zone de son équipe, avec son `Titre` au survol ;
- une synapse par lien (`Liens`) ;
- une taille de neurone qui grandit avec le nombre de liens de la fiche ;
- une simulation physique : les fiches reliées se rapprochent, sans sortir de leur zone ;
- pour un membre : sa zone allumée, et le reste en silhouette éteinte et anonyme ;
- le style de la direction D, « Bioluminescence holographique » (voir design-system.md) ;
- on peut tourner, zoomer et se déplacer ;
- **un clic sur un neurone ouvre la fiche** (E8) ;
- les filtres : tag, et équipe pour l'admin ;
- le **sélecteur de couleurs** (couleur unie / par équipe / par tag) ;
- un bouton **Agrandir** : ouvre le cerveau en plein écran (E5).

**Panneau gauche : l'organisation et son cerveau**
- le nom de l'organisation (`Organisations.Nom`) ;
- le **nombre de fiches** visibles (`Fiches`) ;
- le **nombre de liens** entre ces fiches (`Liens`) ;
- le **nombre de mots** : la somme des mots des `Contenu` des fiches visibles ;
- le **nombre de jours depuis la création** de l'organisation (depuis `Organisations.created_at`) ;
- la **santé du cerveau** : le pourcentage de fiches visibles reliées à au moins une autre fiche (depuis `Liens`) ;
- la **répartition** des fiches par tag (`Fiches.Tags`), et par équipe pour l'admin (`Equipes.Nom`).

**Panneau droit : l'activité**
- les **fiches créées par jour** (depuis `Fiches.created_at`) ;
- la **série de jours** : le nombre de jours consécutifs, jusqu'à aujourd'hui, avec au moins une fiche créée ;
- la **carte d'activité sur 18 semaines** : une case par jour, plus ou moins intense selon le nombre de fiches créées ce jour-là ;
- la **répartition par source** : main / dictée / collé / vidéo (`Fiches.Source`) ;
- les **dernières fiches** créées (`Titre`, `created_at`) : un clic ouvre la fiche ;
- les **fiches isolées** : les fiches visibles sans aucun lien (absentes de `Liens`). Un clic ouvre la fiche, pour la relier.

Tous ces chiffres sont **calculés à l'affichage, jamais stockés**. Ils portent sur les fiches visibles (celles de l'équipe pour un membre, celles de l'organisation pour l'admin) et suivent les filtres actifs.

**Accès rapides**
- **+ Nouvelle fiche** → E7 ;
- **Rechercher** → E6, avec le curseur dans le champ de recherche ;
- **Exporter** → E10.

**Si aucune fiche :** le cerveau est vide, un message d'accueil s'affiche avec un bouton **Créer ma première fiche**, et les compteurs sont à zéro.

**Vers :** E5 Cerveau plein écran, E6 Fiches, E7 Nouvelle fiche, E8 Fiche, E10 Exporter, et les écrans de la barre de navigation.

### E5. Cerveau plein écran — `/cerveau`

**Accès :** membre, admin.

**On voit :** le même cerveau 3D que sur le Dashboard, sur tout l'écran, avec les filtres et le sélecteur de couleurs [M9]. Ouvert depuis une fiche (**Voir dans le cerveau**), il est centré sur cette fiche.

**On peut :**
- tourner, zoomer et se déplacer ;
- filtrer par tag (et par équipe pour l'admin) ;
- changer le mode de couleurs ;
- **cliquer sur un point** : ouvre la fiche (E8) [M9] ;
- **Réduire** : retour au Dashboard.

**Vers :** E4 Dashboard, E8 Fiche.

### E6. Fiches (liste et recherche) — `/fiches`

**Accès :** membre, admin.

**On voit :**
- la **barre latérale des fiches** (par tag, et par équipe pour l'admin) ;
- un champ de recherche ;
- les filtres : tag, et équipe pour l'admin (`Equipes.Nom` de son organisation) ;
- la liste des fiches visibles. Pour chaque fiche : `Titre`, le début du `Contenu`, les `Tags`, la `Source`, `created_at`, et le nom de l'équipe (`Equipes.Nom`, utile à l'admin) ;
- le nombre de résultats ;
- si rien ne correspond : un message « Aucune fiche ne correspond » [M8].

**On peut :**
- taper une recherche : elle porte sur `Titre`, `Contenu` et `Tags` [M8] ;
- filtrer par tag, et par équipe pour l'admin [M8, A3] ;
- cliquer sur une fiche (dans la liste ou dans la barre latérale) pour l'ouvrir ;
- cliquer sur **+ Nouvelle fiche**.

**Vers :** E7 Nouvelle fiche, E8 Fiche, et les écrans de la barre de navigation.

### E7. Nouvelle fiche — `/fiches/nouvelle`

**Accès :** membre, admin.

**On voit :** la **barre latérale des fiches**, et un formulaire :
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
- **Enregistrer** : crée la ligne `Fiches` (`Titre`, `Contenu`, `Tags`, `Source`, `url_source`, `ID_Equipe`, `Id_auteurs` = la personne connectée, `created_at`). On va ensuite vers la fiche créée (E8) ;
  - sans titre : un message le dit et rien n'est enregistré [M1] ;
  - titre déjà utilisé dans l'équipe : un message le dit et rien n'est enregistré [M1] ;
- **Annuler** : retour à la page précédente.

**Vers :** E8 Fiche, la page précédente.

### E8. Fiche (détail, liens, suggestions) — `/fiches/[id]`

**Accès :** membre de l'équipe de la fiche, admin de l'organisation. Pour une fiche qu'on n'a pas le droit de voir : message « Fiche introuvable » et lien vers `/fiches`.

**On voit :**
- la **barre latérale des fiches**, avec la fiche ouverte mise en évidence ;
- la fiche : `Titre`, `Contenu`, `Tags`, `Source`, `url_source` (lien cliquable, qui s'ouvre dans un nouvel onglet), `created_at`, l'auteur (nom affiché, via `Fiches.Id_auteurs`) et l'équipe (`Equipes.Nom`) ;
- **Fiches reliées** : les fiches liées à celle-ci, depuis `Liens` (là où elle est en `Fiche 1` ou en `Fiche 2`) [M6] ;
- **Suggestions de liens** [M7]. Une fiche B est suggérée pour la fiche ouverte A si au moins une de ces règles est vraie :
  - **même tag** : A et B ont au moins un tag en commun (`Fiches.Tags`) ;
  - **titre cité** : le titre de B apparaît dans le contenu de A (ou l'inverse), en mots entiers, sans tenir compte des majuscules (`Titre`, `Contenu`) ;
  - **même url_source** : A et B ont la même `url_source`, et elle n'est pas vide (= même vidéo ou même page). Ce n'est **pas** le champ `Source` (main / dictée / collé / vidéo).
  
  Et dans tous les cas :
  - B est dans la même équipe que A (`Fiches.ID_Equipe`) ;
  - B n'est pas déjà reliée à A (absente de `Liens` avec A) ;
  - B n'est pas A.
  
  Chaque suggestion affiche sa raison, par exemple « même tag : marketing », « citée dans le contenu », « même vidéo ». Les suggestions sont calculées à l'affichage, rien n'est enregistré.

**On peut :**
- **Relier** une suggestion : crée la ligne `Liens` (la fiche avec le plus petit id en `Fiche 1`) ; la fiche passe dans « Fiches reliées » et disparaît des suggestions [M7] ;
- **Relier une fiche…** : une recherche par titre parmi les fiches de la même équipe qui ne sont pas encore reliées, puis **Relier** [M6] ;
- **Retirer le lien** sur une fiche reliée : supprime la ligne `Liens` [M6] ;
- cliquer sur une fiche reliée ou suggérée pour l'ouvrir ;
- **Modifier** (membres de l'équipe et admin) [M4] ;
- **Supprimer** (auteur et admin seulement ; le bouton n'apparaît pas pour les autres) : confirmation, puis suppression de la fiche et de ses liens en cascade. On revient ensuite au Dashboard [M5, A5] ;
- **Dupliquer vers une autre équipe** (admin seulement) : une fenêtre propose la liste des autres équipes de l'organisation, puis **Dupliquer**. Une nouvelle ligne `Fiches` est créée dans l'équipe choisie, avec les mêmes `Titre`, `Contenu`, `Tags`, `Source` et `url_source`, sans ses liens. Le titre devient « Titre (copie) », puis « Titre (copie 2) »… s'il est déjà pris dans cette équipe. Un message confirme et propose d'ouvrir la nouvelle fiche [A6] ;
- **Voir dans le cerveau** : ouvre `/cerveau` centré sur cette fiche.

**Vers :** E9 Modifier, E8 (une autre fiche), E5 Cerveau plein écran, E4 Dashboard.

### E9. Modifier une fiche — `/fiches/[id]/modifier`

**Accès :** membres de l'équipe de la fiche, admin. Pour les autres : message « Fiche introuvable ».

**On voit :** la **barre latérale des fiches**, et le même formulaire que E7, déjà rempli. L'équipe n'est pas modifiable : une fiche ne change jamais d'équipe.

**On peut :**
- **Dicter**, comme dans E7 ;
- **Enregistrer** : met à jour la ligne `Fiches`. Même règle de titre obligatoire et unique dans l'équipe [M1, M4]. On revient à la fiche (E8) ;
- **Annuler** : retour à la fiche.

**Vers :** E8 Fiche.

### E10. Exporter — `/export`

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

**Vers :** E4 Dashboard, et les écrans de la barre de navigation.

### E11. Équipes — `/admin/equipes`

**Accès :** admin.

**On voit :** la liste des équipes de l'organisation (`Equipes`), avec pour chacune son `Nom`, son nombre de fiches (`Fiches`) et son nombre de membres (`Utilisateurs`).

**On peut :**
- **Créer une équipe** : nom obligatoire et unique dans l'organisation [A1] ;
- **Renommer** une équipe, y compris « Mon équipe », avec la même règle de nom unique [A1] ;
- **Supprimer** une équipe [A1] :
  - si elle contient des fiches ou des membres : la suppression est refusée, avec un message qui donne le nombre de fiches et de membres, et qui rappelle quoi faire : dupliquer les fiches à garder puis supprimer les originales ; changer l'équipe des membres ou les retirer ;
  - si c'est la dernière équipe de l'organisation : la suppression est refusée, avec un message ;
  - sinon : confirmation, puis suppression ;
- cliquer sur une équipe : ouvre `/fiches` filtré sur cette équipe.

**Vers :** E6 Fiches (filtré), E12 Membres.

### E12. Membres — `/admin/membres`

**Accès :** admin.

**On voit :** la liste des personnes de l'organisation (`Utilisateurs` où `ID_Organisations` = celle de l'admin), avec pour chacune son nom affiché, son `Mail`, son équipe (`Equipes.Nom`) et son `Role`.

**On peut :**
- **Ajouter une personne** : saisir son e-mail et choisir son équipe, puis **Ajouter**. Cela met à jour son profil `Utilisateurs` : `ID_Organisations` et `ID_Equipe` [A2]. Messages possibles :
  - aucun compte avec cet e-mail : « Aucun compte n'existe avec cet e-mail. La personne doit d'abord s'inscrire » ;
  - la personne appartient déjà à une autre organisation : « Cette personne appartient déjà à une autre organisation », et rien n'est changé ;
- **Changer l'équipe** d'un membre : choisir une autre équipe de l'organisation [A2] ;
- **Rendre admin** ou **Retirer le rôle admin** [A2] ;
- **Retirer de l'organisation** : confirmation, puis `ID_Organisations` et `ID_Equipe` sont vidés. Les fiches de la personne restent dans leur équipe [A2] ;
- règles affichées et appliquées :
  - on ne peut pas changer son propre rôle ;
  - le dernier admin ne peut ni perdre son rôle ni être retiré : un message dit qu'il faut d'abord nommer un autre admin.

**Vers :** E11 Équipes.

### E13. Mon profil — `/profil`

**Accès :** membre, admin (chacun pour son propre profil).

**On voit :** son avatar (rond coloré avec ses initiales), son e-mail (`Utilisateurs.Mail`), son prénom, son nom, son équipe (`Equipes.Nom`) et son rôle (`Role`). L'e-mail, l'équipe et le rôle sont en lecture seule [M12].

**On peut :**
- modifier **Prénom** et **Nom**, puis **Enregistrer** (mise à jour de `Utilisateurs`). L'avatar suit : ses initiales changent ;
- laisser ces champs vides : c'est alors l'e-mail qui s'affiche, et la première lettre de l'e-mail dans l'avatar.

**Vers :** E4 Dashboard, et les écrans de la barre de navigation.

---

## 3. Parcours principaux

### Parcours 1 — Une personne seule s'inscrit et crée sa première fiche

1. **E1 Connexion** : elle clique sur **Créer un compte**.
2. **E2 Inscription** : elle saisit son e-mail et un mot de passe, ajoute son prénom (facultatif), puis clique sur **Créer mon compte**. Son profil est créé avec le rôle `membre`.
3. **E3 Bienvenue** : elle saisit « Studio Lune » comme nom d'organisation et clique sur **Créer mon organisation**. L'organisation et l'équipe « Mon équipe » sont créées, et son rôle passe à `admin`.
4. **E4 Dashboard** : le cerveau est vide et les compteurs sont à zéro. Elle clique sur **Créer ma première fiche**.
5. **E7 Nouvelle fiche** : elle saisit un titre, un contenu et deux tags. L'équipe est déjà choisie (sa seule équipe). Elle clique sur **Enregistrer**.
6. **E8 Fiche** : sa première fiche s'affiche. La barre latérale la montre sous ses deux tags.
7. De retour sur le **Dashboard**, le cerveau a un premier neurone. Comme l'organisation n'a qu'une équipe, ses fiches peuvent occuper tout le cerveau. Il y a 1 fiche et 0 lien, et la fiche apparaît dans « Fiches isolées ».

### Parcours 2 — Un admin ajoute un membre et choisit son équipe

1. La future membre s'inscrit (**E2**), puis arrive sur **E3 Bienvenue**. Elle ne crée pas d'organisation et donne son e-mail à l'admin.
2. L'admin, depuis la barre de navigation, ouvre **E12 Membres**.
3. Il clique sur **Ajouter une personne**, saisit l'e-mail, choisit l'équipe « Marketing » et clique sur **Ajouter**.
4. La personne apparaît dans la liste avec l'équipe « Marketing » et le rôle `membre`.
5. De son côté, la membre clique sur **Actualiser** dans **E3** (ou se reconnecte) et arrive sur le **Dashboard**, où elle voit le cerveau de l'équipe « Marketing ».

### Parcours 3 — Un membre crée une fiche à l'oral, puis la relie via une suggestion

1. Sur le **Dashboard**, il clique sur **+ Nouvelle fiche** : **E7**.
2. Il saisit le titre, puis clique sur **Dicter** et parle. Le texte s'écrit dans le contenu, et la source passe à `dictée`.
3. Il corrige deux mots, ajoute le tag « prospection » et clique sur **Enregistrer**.
4. **E8 Fiche** : la fiche s'affiche. Dans **Suggestions de liens**, il voit « Relances clients — même tag : prospection ».
5. Il clique sur **Relier**. La fiche « Relances clients » passe dans **Fiches reliées** et disparaît des suggestions.

### Parcours 4 — Un membre explore le cerveau 3D et ouvre une fiche

1. Il se connecte et arrive sur le **Dashboard** (**E4**). Le cerveau occupe le centre de l'écran : la zone de son équipe est allumée, et le reste du cerveau est une silhouette éteinte, sans nom ni chiffre.
2. Les neurones de sa zone se placent selon la simulation physique, et les fiches très reliées apparaissent plus grosses.
3. Il choisit **Une couleur par tag** dans le sélecteur de couleurs, puis filtre sur le tag « prospection » : seules les fiches avec ce tag et leurs liens restent affichés.
4. Il clique sur **Agrandir** pour passer en plein écran (**E5**), tourne et zoome, puis survole un neurone pour lire son titre et clique dessus.
5. **E8 Fiche** : la fiche s'ouvre. Il peut revenir au cerveau avec **Voir dans le cerveau**.

### Parcours 5 — Un membre exporte le cerveau

1. Sur le **Dashboard**, il clique sur **Exporter** : **E10**.
2. Il voit ce qui sera exporté : les fiches de son équipe et leurs liens.
3. Il clique sur **Télécharger le .zip**.
4. Il ouvre le dossier dans Obsidian : on y trouve un dossier au nom de son équipe et un fichier `.md` par fiche. Les liens `[[NomÉquipe/Titre]]` relient bien les fiches entre elles. Il peut aussi donner ces fichiers à son IA.

---

## 4. Vérification : user stories ↔ écrans

| User story | Écran(s) |
|---|---|
| V1 Créer mon compte et mon organisation | E2, E3 |
| V2 Me connecter | E1, barre de navigation (déconnexion) |
| M1 Créer une fiche à la main | E7 |
| M2 Créer une fiche à l'oral | E7 (et E9) |
| M3 Créer une fiche en collant un texte | E7 |
| M4 Modifier une fiche | E8 → E9 |
| M5 Supprimer une fiche | E8 |
| M6 Relier des fiches à la main | E8 |
| M7 Recevoir des suggestions de liens | E8 |
| M8 Rechercher dans les fiches | E6 |
| M9 Voir mon cerveau en 3D | E4 (au centre), E5 (plein écran) |
| M10 Exporter mon cerveau | E10 |
| M11 Voir mon Dashboard | E4 |
| M12 Gérer mon profil | E2 (prénom, nom), E13, avatar partout |
| M13 Parcourir mes fiches par tag | Barre latérale de E6, E7, E8, E9 |
| M14 Choisir les couleurs du cerveau | E4, E5 |
| A1 Gérer les équipes | E11 |
| A2 Gérer les membres | E12 |
| A3 Voir toutes les fiches de l'organisation | E4, E5, E6 (filtre équipe), E10 |
| A4 Créer une fiche dans n'importe quelle équipe | E7 (champ Équipe) |
| A5 Supprimer n'importe quelle fiche | E8 |
| A6 Dupliquer une fiche vers une autre équipe | E8 (fenêtre de duplication) |

**Chaque user story a au moins un écran, et chaque écran sert au moins une user story.**

## 5. Points à trancher

Aucun pour l'instant.
