# Écrans et parcours — PowerBrain

> Écrit à partir de [brief.md](brief.md) et [modele.md](modele.md). Les noms de tables et de champs sont ceux du modèle.
> Prototype cliquable de tous ces écrans : [prototype/index.html](../prototype/index.html).
> Chaque écran fonctionne sur mobile (375 px), tablette (768 px) et ordinateur (1440 px) : voir [design-system.md](design-system.md), § 9, et la ligne « Sur mobile » de chaque écran.
> Chaque écran existe en **mode sombre** et en **mode clair** : voir [design-system.md](design-system.md), § 10, et le bouton soleil/lune de l'en-tête.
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

### En-tête (en haut, sur tous les écrans de l'application)

Le style suit la maquette validée : logo, POWERBRAIN et sous-titre, puis le nom de l'organisation (`Organisations.Nom`) dans une pastille.

- **Navigation :** **Dashboard** → `/dashboard` · **Fiches** → `/fiches` · **Exporter** → `/export` ; pour l'admin seulement : **Équipes** → `/admin/equipes` · **Membres** → `/admin/membres`.
- **Recherche** (raccourci Ctrl K) → `/fiches` avec la recherche saisie.
- **Dicter** → `/fiches/nouvelle` avec la dictée lancée.
- **+ Nouvelle fiche** (bouton principal) → `/fiches/nouvelle`.
- **Bouton « ? »**, à gauche du bouton soleil/lune : relance la **visite guidée** du Dashboard (voir E4) ; depuis un autre écran, il ouvre d'abord le Dashboard. Sur tablette, il passe sur la 2e ligne, juste avant « Dicter une fiche » ; sur mobile, il est dans le menu burger (« Revoir la visite guidée »).
- **Bouton soleil/lune**, à gauche de l'avatar : passe du mode sombre au mode clair, et inversement. Par défaut, l'application suit le réglage de l'ordinateur ou du téléphone ; le choix fait avec ce bouton est gardé dans le navigateur. Sur les écrans sans en-tête (Connexion, Inscription, Bienvenue), le bouton est en haut à droite ; sur le cerveau plein écran, à côté de « Réduire ».
- **Avatar** (initiales) : il ouvre un menu avec **Mon profil** → `/profil` et **Se déconnecter** → `/connexion` [V2].

Le cerveau n'a pas d'entrée à lui dans la navigation : il est au centre du Dashboard, et le bouton **Agrandir**, en haut à droite du cerveau, l'ouvre en plein écran (`/cerveau`).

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
- **Isolées** (liste des fiches) : seulement les fiches sans aucun lien. C'est ce filtre qu'ouvre le lien « Relier n neurones isolés → » du Dashboard.
- Sur le cerveau (Dashboard et plein écran), les filtres Tag et Équipe sont à côté du sélecteur de couleurs. Une fiche filtrée disparaît du cerveau, avec ses synapses. Les neurones décoratifs ne sont pas filtrés.

### Couleur d'un tag

Un tag a **toujours la même couleur**, partout (cerveau en mode « Par tag », pastilles, répartition). Elle se calcule à partir du nom du tag : un nombre fixe calculé depuis les lettres du nom, **modulo 8**, donne l'une des 8 couleurs de la palette. Rien n'est stocké, et un membre obtient le même résultat qu'un admin. Une fiche sans tag est gris clair neutre (`#C3CDD6`).

### Le cerveau par zones [M9]

> Référence visuelle : [maquette-dashboard.html](maquette-dashboard.html) (validée). Le détail du rendu est dans [design-system.md](design-system.md), § 7.7.

- **Forme :** un vrai cerveau, avec 2 hémisphères séparés par la fissure, un cervelet, le tronc cérébral, des plis (sulci) en filaments, et un contour lumineux type hologramme (les bords brillent plus que le centre).
- **8 lobes, chacun avec sa couleur fixe**, qu'une équipe y soit ou non : 0 Frontal gauche `#22E6FF`, 1 Frontal droit `#B26BFF`, 2 Pariétal gauche `#3DFFB5`, 3 Pariétal droit `#F06BFF`, 4 Temporal gauche `#5B8CFF`, 5 Temporal droit `#FF6BC1`, 6 Occipital gauche `#9C8BFF`, 7 Occipital droit `#7CFFE4`.
- **Zone d'une équipe** = `Equipes.Id_Equipe` modulo 8. Elle est calculée à l'affichage et jamais stockée. Un membre calcule donc la zone de son équipe tout seul, sans voir les autres équipes, que la RLS lui cache.
- **Chaque fiche** est un neurone placé dans la zone de son équipe (`Fiches.ID_Equipe`), de la couleur du lobe. Chaque lien est une synapse, de la **couleur associée** au lobe (paires 0↔1, 2↔3, 4↔5, 6↔7). Les liens n'existant qu'à l'intérieur d'une équipe, les synapses restent dans leur zone.
- **Ce que voit un membre :** tout le cerveau, en couleur. **Sa zone est plus lumineuse** et contient ses vraies fiches, survolables et cliquables. **Les 7 autres lobes** sont remplis de **neurones décoratifs** générés par le code : forme fixe, **aucune donnée de la base**, sans titre ni clic. Comme les 8 lobes ont toujours leur couleur et leurs neurones, rien ne révèle les autres équipes, pas même leur nombre. La légende indique « Ton équipe · ta zone » et « 7 autres lobes · non accessibles ». **La RLS ne change pas.**
- **Ce que voit l'admin :** les zones de toutes les équipes de l'organisation, avec leurs vraies fiches. Les lobes sans équipe sont décoratifs. La légende donne, pour chaque équipe, son nom et son lobe.
- **Deux équipes dans la même zone :** le lobe est partagé en deux, **avant et arrière** (l'équipe qui a le plus petit id prend l'avant). Ce partage n'existe que dans la vue admin : un membre ne sait pas si sa zone est partagée, il voit donc son lobe entier.
- **Organisation avec une seule équipe** (une personne seule, par exemple) : sa zone contient ses fiches, et les 7 autres lobes sont décoratifs, comme pour l'admin.

### Couleurs du cerveau (préférence d'affichage) [M14]

Un sélecteur « **Par équipe / Par tag / Unie** » sur le Dashboard (E4) et sur le cerveau plein écran (E5) :

- **Par équipe** (par défaut) : neurones de la couleur du lobe, synapses de la couleur associée ;
- **Par tag** : les fiches restent dans la zone de leur équipe, mais leurs neurones prennent la couleur de leur **premier** tag (voir « Couleur d'un tag »). Une fiche sans tag est **gris clair neutre**. Les synapses sont `#CFE9FF`. La coque et les plis gardent la couleur des lobes, pour que les zones restent visibles ;
- **Unie** : neurones `#22E6FF`, synapses `#B26BFF`, coque cyan.

Ce choix est une **préférence d'affichage enregistrée dans le navigateur, pas dans la base**. Il est partagé entre le Dashboard et `/cerveau`, et il est conservé quand on revient sur l'application avec le même navigateur.

### Chiffres calculés

Tous les chiffres affichés (compteurs, santé du cerveau, activité, taille des neurones…) sont **calculés à l'affichage** à partir des tables `Fiches`, `Liens`, `Equipes` et `Utilisateurs`. **Aucun n'est stocké** dans la base.

### Chargement d'une page

Pendant qu'une page de l'application se charge, un écran « Chargement… » s'affiche tout de suite (`app/(app)/loading.tsx`) : on voit que le clic a été pris en compte.

### Limites de saisie

Titre 140 caractères ; contenu 100 000 ; 20 tags de 40 caractères au plus ; `url_source` 2 000 ; nom d'équipe 60 ; nom d'organisation 80 ; prénom et nom 60 ; mot de passe 8 caractères au minimum. Un message clair s'affiche si une limite est dépassée.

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

**Routes techniques** (pas des écrans) :

| URL | Rôle |
|---|---|
| `/` | renvoie vers `/dashboard` (ou vers `/connexion` si personne n'est connecté) |
| `/auth/callback` | lien de confirmation reçu par e-mail, quand la confirmation d'e-mail est activée dans Supabase |
| `/export/telecharger` | fabrique et télécharge le .zip de l'export (E10) ; `?equipe=id` le limite à une équipe |
| `/fiches/nouvelle?depuis=extension` | E7 pré-rempli par l'extension Chrome « Envoyer à PowerBrain » (bonus, [brief.md](brief.md) § 11) : le contenu arrive par un message du navigateur, jamais dans l'adresse ; rien n'est enregistré sans le clic « Enregistrer la fiche » |
| `/oauth/consent?authorization_id=…` | page « Autoriser <IA> ? » du connecteur MCP en ligne ([brief.md](brief.md) § 13) : ce que l'IA pourra faire, le compte, le site de retour ; boutons **Refuser** / **Autoriser** (sur mobile : l'un sous l'autre, toute la largeur) ; demande absente ou expirée → message clair |
| `/mcp`, `/.well-known/oauth-protected-resource` | connecteur MCP en ligne (pas des écrans) : jeton OAuth obligatoire |
| `/connexion?suivant=…` | après la connexion, retour à la page demandée (chemin interne à PowerBrain seulement) ; mis par le proxy quand une page privée est ouverte sans être connecté |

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

**Sur mobile :** le formulaire prend toute la largeur (marges de 20 px) ; le logo est plus petit. Rien d'autre ne change.

### E2. Inscription — `/inscription`

**Accès :** visiteur.

**On voit :** un formulaire :
- e-mail et mot de passe (obligatoires) ;
- prénom et nom (facultatifs, modifiables plus tard dans **Mon profil**) [V1, M12].

**On peut :**
- **Créer mon compte** : crée le compte de connexion (`auth.users`) et le profil `Utilisateurs` (`ID_Utilisateurs` = id du compte, `Mail`, `Prénom` et `Nom` s'ils sont remplis, `Role` = `membre` par défaut, `created_at`). On va ensuite vers `/bienvenue` ;
- si l'e-mail est déjà utilisé, un message le dit et aucun compte n'est créé [V1] ;
- le mot de passe doit faire au moins 8 caractères (sinon un message sous le champ) ;
- si la confirmation d'e-mail est activée dans Supabase (prévu en V2), le message « Compte créé. Ouvre le lien reçu par e-mail pour confirmer ton adresse » s'affiche au lieu d'aller vers `/bienvenue` ; le lien ramène sur PowerBrain (`/auth/callback`). Dans le MVP, la confirmation est désactivée : on arrive directement sur `/bienvenue` ;
- cliquer sur **J'ai déjà un compte**.

**Vers :** E1 Connexion, E3 Bienvenue.

**Sur mobile :** les champs sont empilés : prénom et nom passent l'un sous l'autre. Le bouton « Créer mon compte » prend toute la largeur.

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

**Sur mobile :** le formulaire prend toute la largeur ; « Actualiser » et « Se déconnecter » restent sous le bouton principal.

### E4. Dashboard — `/dashboard`

**Accès :** membre, admin. C'est l'écran d'arrivée après la connexion : tout part de là [M11].

> Mise en page, styles et cerveau : **[maquette-dashboard.html](maquette-dashboard.html)** (validée, à ne pas modifier). Ses données (« Studio Nova », 72 fiches…) sont des exemples : ici, tout est calculé depuis la base.

**En-tête**
- le logo, `POWERBRAIN` et le sous-titre « SYSTÈME NEURONAL DE SAVOIR » ;
- le nom de l'organisation (`Organisations.Nom`) dans une pastille ;
- un **champ de recherche** (« Rechercher une fiche », raccourci **Ctrl K**) : sur le Dashboard, **chaque lettre tapée illumine dans le cerveau les fiches trouvées** (une pastille avec le nombre de fiches trouvées permet d'effacer la recherche) ; **Entrée** ouvre E6 avec la recherche saisie ;
- un bouton **Dicter** → E7, avec la dictée lancée ;
- un bouton **+ Nouvelle fiche** → E7 ;
- l'avatar (initiales) de la personne connectée.

**Au centre, en grand : le cerveau 3D** [M9] (voir « Le cerveau par zones » au § 0)
- en haut, une pastille **« Actif · N neurones · K lobes »** pour l'admin (K = nombre d'équipes), ou **« Actif · N neurones · ta zone »** pour un membre ;
- le **sélecteur de couleurs** « Par équipe / Par tag / Unie » [M14], et à côté les **filtres** Tag (et Équipe pour l'admin) ;
- en haut à droite du cerveau, le bouton **Agrandir** → E5 (plein écran) ;
- le cerveau en forme de vrai cerveau, avec ses 8 lobes colorés, qui **tourne lentement** tout seul ; on le **tourne à la souris** en glissant ;
- un neurone par fiche visible, dans la zone de son équipe ; sa taille grandit avec son nombre de liens ; les neurones **respirent** ;
- une synapse par lien, parcourue en continu par des **neurotransmetteurs** ; des **décharges en étoile** se propagent aux voisins ;
- **survol** d'un neurone : une bulle avec son `Titre`, son équipe et son nombre de synapses ;
- **clic** sur un neurone : la **carte de la fiche** s'ouvre au centre. Elle affiche « Neurone · Équipe », le `Titre`, les `Tags`, la `Source`, le nombre de mots, la date (`created_at`), et « n synapses vers : » avec les titres des fiches reliées (5 au maximum). Elle propose **Ouvrir la fiche** (→ E8), **Relier à…** (→ E8, sur la partie « Relier une fiche ») et ✕ pour fermer ;
- en bas, la **légende** : pour l'admin, une pastille par équipe (couleur, nom, lobe) ; pour un membre, « Ton équipe · ta zone » et « 7 autres lobes · non accessibles ». En mode « Par tag », la légende montre les 8 premiers tags (ordre alphabétique) ;
- **vue admin** : un clic sur une équipe de la légende **met sa zone en valeur** (plus lumineuse) et **limite les chiffres** à cette équipe (« Vue admin · département X ») ; « Tous les départements » revient à toute l'organisation ;
- une aide : « Glisse pour tourner autour du cerveau · survole ou clique un neurone ».

**Panneau gauche : chiffres du cerveau**
- l'étiquette de vue : « Vue admin · toute l'organisation » ou « Vue membre · équipe X » ;
- **« CERVEAU DE {nom de l'organisation} »** et **« Créé le {date} »** (`Organisations.created_at`) ;
- 4 tuiles : **Fiches** (nombre de fiches visibles), **Liens** (nombre de liens entre ces fiches), **Mots** (somme des mots des `Contenu`), **Jours** (depuis `Organisations.created_at`) ;
- la **santé du cerveau** : un anneau avec le pourcentage de fiches reliées à au moins une autre fiche, « x % des fiches sont reliées » et « n fiches isolées » ;
- la **répartition** : **par équipe pour l'admin** (nombre de fiches par équipe, avec la couleur de son lobe) et **par tag pour un membre** (nombre de fiches par tag). Une barre colorée, puis la liste.

**Panneau droit : activité**
- **Aujourd'hui** : le nombre de fiches créées aujourd'hui (« neurones créés »), avec un mini-histogramme des **14 derniers jours** ;
- **Série** : le nombre de jours consécutifs, jusqu'à aujourd'hui, avec au moins une fiche créée ;
- **Ce mois-ci** : le nombre de fiches créées sur les 30 derniers jours ;
- **Activité sur 18 semaines** : une case par jour (126 jours), 5 intensités selon le nombre de fiches créées ;
- **Sources** : le nombre et la part des fiches par `Source` (Écrite = main, Dictée, Collée, Vidéo), en barres ;
- **Derniers neurones** : les 4 dernières fiches créées (point de couleur, `Titre`, « aujourd'hui », « hier » ou « il y a n j »). Un clic ouvre la carte de la fiche dans le cerveau ;
- **« Relier n neurones isolés → »** : ouvre la liste des fiches (E6) filtrée sur « Isolées ».

Tous ces chiffres sont **calculés à l'affichage depuis `Fiches`, `Liens`, `Equipes` et `Organisations`, jamais stockés**. Ils portent sur les fiches visibles : celles de l'équipe pour un membre, celles de l'organisation pour l'admin. Les neurones décoratifs ne comptent jamais.

**Accès rapides**
- **+ Nouvelle fiche** → E7 ;
- **Rechercher** : le champ de recherche de l'en-tête (illumine le cerveau, Entrée → E6) ;
- **Dicter** → E7, avec la dictée lancée ;
- **Exporter** → E10 : dans la navigation, et en bouton d'accès rapide sur le Dashboard, à côté du bouton Agrandir.

**Si aucune fiche :** le cerveau est vide, le message « Ton cerveau attend sa première idée » s'affiche avec un bouton **+ Nouvelle fiche**, et les compteurs sont à zéro.

**Vers :** E5 Cerveau plein écran, E6 Fiches, E7 Nouvelle fiche, E8 Fiche, E10 Exporter, et les écrans de la barre de navigation.

**Visite guidée (Lot 7)**
- Elle se lance **toute seule à la première arrivée** sur le Dashboard. « Visite déjà vue » est gardé **dans le navigateur** (pas dans la base) : elle ne revient pas ensuite, sauf avec le bouton **« ? »** de l'en-tête.
- Une **bulle** explique chaque zone ; la zone est entourée d'un halo et **le reste de l'écran est légèrement assombri**. La page défile si la zone n'est pas visible.
- Étapes pour un **membre** (6) :
  1. **Bienvenue dans PowerBrain** : ton cerveau d'équipe (bulle au centre) ;
  2. **Le cerveau** : chaque neurone est une fiche, glisse pour tourner autour ;
  3. **Les synapses** : ce sont les liens entre tes fiches ; clique un neurone pour ouvrir sa fiche ;
  4. **Le panneau de chiffres** : la santé de ton cerveau ;
  5. **Le panneau d'activité** : ta série et tes derniers neurones ;
  6. **+ Nouvelle fiche et Dicter** : ajoute ton savoir, en écrivant, en collant ou à l'oral.
- Pour l'**admin** (7) : les textes parlent de l'organisation et des lobes d'équipe, et une étape **Équipes et Membres** (les liens de la navigation) s'ajoute avant la dernière.
- Boutons **Passer**, **Précédent** (à partir de l'étape 2), **Suivant** (« Terminer » à la dernière), et un **compteur** (« 2/6 »). Au clavier : **flèche droite** = suivant, **flèche gauche** = précédent, **Échap** = passer.
- **Sur mobile :** la bulle prend toute la largeur et se place **sous la zone visée** ; quand la zone est dans le menu burger (Équipes et Membres, + Nouvelle fiche et Dicter), la visite montre le bouton du menu et le texte le dit. Sur écran tactile, « glisse le doigt » et « touche un neurone ».

**Sur mobile :** une seule colonne. Le cerveau est en haut, sur toute la largeur (environ 55 % de la hauteur de l'écran), avec ses commandes (couleurs, filtres, Agrandir, Exporter) qui passent sur plusieurs lignes. En dessous, le panneau de chiffres, puis le panneau d'activité. On tourne le cerveau au doigt ; toucher un neurone ouvre sa carte (pas de bulle au survol). La navigation est dans le menu burger. Sur tablette : le cerveau en grand en haut, les deux panneaux côte à côte en dessous.

### E5. Cerveau plein écran — `/cerveau`

**Accès :** membre, admin.

**On voit :** le même cerveau 3D que sur le Dashboard, sur tout l'écran, avec les filtres et le sélecteur de couleurs [M9]. Ouvert depuis une fiche (**Voir dans le cerveau**), il est centré sur cette fiche.

**On peut :**
- tourner le cerveau à la souris ;
- filtrer par tag (et par équipe pour l'admin) ;
- changer le mode de couleurs ;
- **cliquer sur un neurone** : ouvre la carte de la fiche, comme sur le Dashboard [M9] ;
- **Réduire** : retour au Dashboard.

**Vers :** E4 Dashboard, E8 Fiche.

**Sur mobile :** le cerveau occupe tout l'écran ; les commandes passent sur plusieurs lignes en haut. La carte d'un neurone prend presque toute la largeur.

### E6. Fiches (liste et recherche) — `/fiches`

**Accès :** membre, admin.

**On voit :**
- la **barre latérale des fiches** (par tag, et par équipe pour l'admin) ;
- un champ de recherche ;
- les filtres : tag, source, « Isolées », et équipe pour l'admin (`Equipes.Nom` de son organisation) ;
- la liste des fiches visibles. Pour chaque fiche : `Titre`, le début du `Contenu`, les `Tags`, la `Source`, `created_at`, et le nom de l'équipe (`Equipes.Nom`, utile à l'admin) ;
- le nombre de résultats ;
- si rien ne correspond : un message « Aucune fiche ne correspond » [M8].

**On peut :**
- taper une recherche : elle porte sur `Titre`, `Contenu` et `Tags`, sans tenir compte des majuscules ni des accents [M8] ;
- filtrer par tag, par source, par équipe pour l'admin [M8, A3], et sur « Isolées » (fiches sans aucun lien) ;
- cliquer sur une fiche (dans la liste ou dans la barre latérale) pour l'ouvrir ;
- cliquer sur **+ Nouvelle fiche**.

**Vers :** E7 Nouvelle fiche, E8 Fiche, et les écrans de la barre de navigation.

**Sur mobile :** la barre latérale est repliée au-dessus de la liste (un bouton « Mes fiches par tag » l'ouvre). Les filtres sont empilés. Dans chaque ligne de fiche, la source, la date et le nombre de liens passent sous le texte. Sur tablette, la barre latérale est aussi repliable.

### E7. Nouvelle fiche — `/fiches/nouvelle`

**Accès :** membre, admin.

**On voit :** la **barre latérale des fiches**, et un formulaire :
- **Titre** (obligatoire) ;
- **Contenu** (grande zone de texte, qui accepte un long texte collé) ;
- **Tags** : on en ajoute un ou plusieurs (Entrée ou virgule), et on peut en retirer ; ils sont rangés en minuscules, sans « # » ni doublon, dans `Fiches.Tags` (liste de textes) ;
- **Façon d'écrire** : un sélecteur **Écrire / Dicter / Coller** au-dessus du Contenu (Écrire par défaut). **La Source n'est pas choisie à la main : elle est déduite du mode** et affichée sous le Contenu (« Source enregistrée ») : Écrire → `main`, Dicter → `dictée`, Coller → `collé`, ou `vidéo` si l'`url_source` est un lien YouTube. Coller un texte dans une fiche vide en mode Écrire passe en mode Coller ;
- **url_source** (facultatif) : adresse d'une vidéo, d'un article… ;
- **Équipe** :
  - pour un membre, ce champ n'apparaît pas : la fiche va dans son équipe (`Utilisateurs.ID_Equipe`) [M1] ;
  - pour l'admin, une liste de toutes les équipes de son organisation (`Equipes`) [A4].

**On peut :**
- **Dicter** : lance la dictée du navigateur, le texte s'écrit dans le Contenu et la Source passe à `dictée` ; si le navigateur ne gère pas la dictée (ou si le micro est refusé), un message le dit et on peut écrire à la main [M2] ;
- **Coller** un texte dans le Contenu (Source `collé`) ; pour une vidéo, renseigner son adresse dans `url_source` : un lien YouTube fait passer la Source à `vidéo` [M3] ;
- **Enregistrer** : crée la ligne `Fiches` (`Titre`, `Contenu`, `Tags`, `Source`, `url_source`, `ID_Equipe`, `Id_auteurs` = la personne connectée, `created_at`). On va ensuite vers la fiche créée (E8) ;
  - sans titre : un message le dit et rien n'est enregistré [M1] ;
  - titre déjà utilisé dans l'équipe : un message le dit et rien n'est enregistré [M1] ;
- **Annuler** : retour à la page précédente.

**Vers :** E8 Fiche, la page précédente.

**Sur mobile :** un seul champ par ligne, sur toute la largeur. Le bouton « Dicter » reste à côté du libellé « Contenu ». Les boutons Annuler et Enregistrer prennent toute la largeur. La barre latérale est repliée.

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
  
  Chaque suggestion affiche sa raison : « même tag : marketing », « citée dans le contenu » (le titre de B est dans A), « cite cette fiche » (le titre de A est dans B), « même vidéo » ou « même page ». Les suggestions qui ont le plus de raisons passent en premier, puis par titre. Elles sont calculées à l'affichage, rien n'est enregistré.

**On peut :**
- **Relier** une suggestion : crée la ligne `Liens` (la fiche avec le plus petit id en `Fiche 1`) ; la fiche passe dans « Fiches reliées » et disparaît des suggestions [M7] ;
- **Relier une fiche…** : une recherche par titre parmi les fiches de la même équipe qui ne sont pas encore reliées, puis **Relier** [M6] ;
- **Masquer une suggestion** (✕) : elle disparaît pour cette fiche ; ce choix est gardé dans le navigateur, pas dans la base ;
- **Retirer le lien** sur une fiche reliée (avec une petite confirmation « Retirer ? Oui / Non ») : supprime la ligne `Liens` [M6] ;
- cliquer sur une fiche reliée ou suggérée pour l'ouvrir ;
- **Modifier** (membres de l'équipe et admin) [M4] ;
- **Supprimer** (auteur et admin seulement ; le bouton n'apparaît pas pour les autres) : confirmation, puis suppression de la fiche et de ses liens en cascade. On revient ensuite au Dashboard [M5, A5] ;
- **Dupliquer vers une autre équipe** (admin seulement) : une fenêtre propose la liste des autres équipes de l'organisation, puis **Dupliquer**. Une nouvelle ligne `Fiches` est créée dans l'équipe choisie, avec les mêmes `Titre`, `Contenu`, `Tags`, `Source` et `url_source`, sans ses liens. Le titre devient « Titre (copie) », puis « Titre (copie 2) »… s'il est déjà pris dans cette équipe. Un message confirme et propose d'ouvrir la nouvelle fiche [A6] ;
- **Voir dans le cerveau** : ouvre `/cerveau` centré sur cette fiche.

**Vers :** E9 Modifier, E8 (une autre fiche), E5 Cerveau plein écran, E4 Dashboard.

**Sur mobile :** les boutons (Modifier, Voir dans le cerveau, Dupliquer, Supprimer) passent sur plusieurs lignes sous le titre. « Fiches reliées » et « Suggestions de liens » sont l'une sous l'autre. La fenêtre de duplication prend toute la largeur. La barre latérale est repliée.

### E9. Modifier une fiche — `/fiches/[id]/modifier`

**Accès :** membres de l'équipe de la fiche, admin. Pour les autres : message « Fiche introuvable ».

**On voit :** la **barre latérale des fiches**, et le même formulaire que E7, déjà rempli. L'équipe n'est pas modifiable : une fiche ne change jamais d'équipe.

**On peut :**
- **Dicter**, comme dans E7 ;
- **Enregistrer** : met à jour la ligne `Fiches`. Même règle de titre obligatoire et unique dans l'équipe [M1, M4]. On revient à la fiche (E8) ;
- **Annuler** : retour à la fiche.

**Vers :** E8 Fiche.

**Sur mobile :** comme E7.

### E10. Exporter — `/export`

**Accès :** membre, admin.

**On voit :**
- une explication : un .zip de fichiers Markdown, un dossier par équipe, des liens au format `[[NomÉquipe/Titre]]`, qui s'ouvre dans Obsidian ou se donne à une IA ;
- ce qui sera exporté : nombre de fiches et de liens ;
- pour l'admin : un choix **Toutes les équipes** ou **une équipe** (`Equipes.Nom`).

**On peut :**
- **Télécharger le .zip** [M10]. Le fichier contient :
  - un `README.md` à la racine : ce que contient l'export (nombre de fiches, de liens et d'équipes), comment l'ouvrir dans Obsidian ou le donner à une IA ;
  - un dossier par équipe qui a des fiches (`Equipes.Nom`) ;
  - un fichier `.md` par fiche, nommé d'après son `Titre` ;
  - dans chaque fichier : un **en-tête YAML** (`titre`, `equipe`, `tags`, `source`, `url_source`, `auteur`, `cree_le`), puis `# Titre`, le `Contenu`, et une section **Liens** avec les fiches reliées au format `[[NomÉquipe/Titre]]` (depuis `Liens`) ;
  - des **noms sûrs** pour Windows, macOS, Linux et Obsidian : les caractères `< > : " / \ | ? * # ^ [ ]` deviennent « - », 100 caractères au plus, pas d'espace ni de point à la fin, pas de nom réservé (CON, NUL…) ; deux noms identiques (sans tenir compte des majuscules) : le second prend « (2) », la fiche la plus ancienne garde le nom sans numéro. Les liens `[[…]]` utilisent ces noms sûrs.

**Vers :** E4 Dashboard, et les écrans de la barre de navigation.

**Sur mobile :** « Ce qui sera exporté » et « Aperçu du dossier » passent l'un sous l'autre. L'arborescence et l'exemple de fichier défilent dans leur boîte, pas la page. Le bouton « Télécharger le .zip » prend toute la largeur.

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

**Sur mobile :** le tableau des équipes défile horizontalement dans sa boîte. Le formulaire « Nouvelle équipe » est empilé. Les fenêtres de refus et de confirmation prennent toute la largeur.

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
- **Quitter l'organisation** : sur sa propre ligne, l'admin peut se retirer lui-même (fenêtre « Quitter l'organisation ? »), s'il n'est pas le dernier admin ;
- règles affichées et appliquées :
  - on ne peut pas changer son propre rôle ;
  - le dernier admin ne peut ni perdre son rôle ni être retiré : un message dit qu'il faut d'abord nommer un autre admin.

**Vers :** E11 Équipes.

**Sur mobile :** le tableau des membres défile horizontalement dans sa boîte. Le formulaire d'ajout est empilé (e-mail, équipe, bouton). Les fenêtres prennent toute la largeur.

### E13. Mon profil — `/profil`

**Accès :** membre, admin (chacun pour son propre profil).

**On voit :** son avatar (rond coloré avec ses initiales), son e-mail (`Utilisateurs.Mail`), son prénom, son nom, son équipe (`Equipes.Nom`) et son rôle (`Role`). L'e-mail, l'équipe et le rôle sont en lecture seule [M12].

**On peut :**
- modifier **Prénom** et **Nom**, puis **Enregistrer** (mise à jour de `Utilisateurs`). L'avatar suit : ses initiales changent ;
- laisser ces champs vides : c'est alors l'e-mail qui s'affiche, et la première lettre de l'e-mail dans l'avatar.

**Vers :** E4 Dashboard, et les écrans de la barre de navigation.

**Sur mobile :** prénom et nom passent l'un sous l'autre ; le bouton Enregistrer prend toute la largeur.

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

1. Il se connecte et arrive sur le **Dashboard** (**E4**). Le cerveau tourne lentement au centre de l'écran. Tout le cerveau est en couleur, mais sa zone est plus lumineuse ; la légende indique « Ton équipe · ta zone » et « 7 autres lobes · non accessibles ».
2. Dans sa zone, les neurones respirent, des neurotransmetteurs parcourent les synapses, et des décharges en étoile se propagent. Les fiches très reliées apparaissent plus grosses.
3. Il choisit **Par tag** dans le sélecteur de couleurs : ses neurones prennent la couleur de leur premier tag.
4. Il glisse à la souris pour tourner le cerveau, puis survole un neurone de sa zone : une bulle affiche son titre. Les neurones des autres lobes ne réagissent pas.
5. Il clique sur le neurone : la carte de la fiche s'ouvre, avec ses tags et ses synapses. Il clique sur **Ouvrir la fiche** → **E8**.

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

Aucun pour l'instant. Les 7 écarts entre la maquette et les écrans ont été tranchés :
1. Navigation : Dashboard · Fiches · Exporter, plus Équipes · Membres pour l'admin ; Mon profil et Se déconnecter dans le menu de l'avatar.
2. Exporter : dans la navigation et en accès rapide sur le Dashboard.
3. Filtres du cerveau : Tag (et Équipe pour l'admin), à côté du sélecteur de couleurs.
4. Plein écran gardé : bouton « Agrandir » en haut à droite du cerveau.
5. « Relier n neurones isolés → » ouvre la liste des fiches filtrée sur « Isolées ».
6. Couleur d'un tag : calcul fixe à partir du nom du tag, modulo 8.
7. Deux équipes dans le même lobe : partage avant / arrière (vue admin).

Zoom et simulation physique retirés du cerveau : les neurones sont placés dans leur zone, et on tourne le cerveau à la souris.

## 6. Test du prototype

**Test :** une personne a fait le **parcours client** dans le prototype. **Elle a tout compris.**

| Retour | Ce qu'on en fait |
|---|---|
| **Ajouter un mode clair.** | Ajouté, en plus du mode sombre : [design-system.md](design-system.md), § 10. Toutes les couleurs passent par des tokens (une valeur pour le sombre, une pour le clair). Par défaut, l'application suit le réglage de l'ordinateur ou du téléphone ; un bouton soleil/lune dans l'en-tête permet de choisir, et le choix est gardé dans le navigateur. Le cerveau 3D a sa version claire (couleurs profondes, halos plus doux, coque fine et foncée, ombres légères), avec la même forme et les mêmes animations. |
| **Faire attention au contraste.** | Contrastes recalculés dans les deux modes ([design-system.md](design-system.md), § 10.5) : **tous les textes dépassent 4,5:1** (le plus faible : 5,1:1 en clair, 5,6:1 en sombre). Les couleurs néon ont une version plus foncée en mode clair. Le contraste de chaque texte affiché a aussi été mesuré sur les 15 écrans du prototype, dans les deux modes. Nouvelle règle dans `CLAUDE.md` : chaque écran est vérifié en mode clair et en mode sombre. |

Aucun autre changement d'écran ou de parcours : la personne a compris le parcours tel qu'il est.
