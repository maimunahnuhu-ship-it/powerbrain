# Brief — PowerBrain

> Projet final de formation (J9 à J12). Ce document cadre le besoin. Il sert de référence pour les étapes suivantes : modèle de données, écrans, design system, prototype, code, sécurité, préprod et prod.

## 1. En une phrase

PowerBrain est un SaaS de « cerveau partagé ». Une organisation y centralise son savoir en petites fiches (une idée par fiche) reliées entre elles. Le tout s'affiche sous forme de cerveau en 3D de style science-fiction, et on peut l'exporter pour le brancher sur n'importe quelle IA (Claude, ChatGPT…).

## 2. Le problème

Le savoir d'une personne ou d'une équipe est éparpillé partout :

- dans des conversations avec l'IA (Claude, ChatGPT) ;
- dans des documents et des projets rangés à droite et à gauche ;
- dans des vidéos regardées puis oubliées ;
- dans la tête des gens.

Il n'y a ni structure ni endroit unique. Résultat : on ne retrouve plus ce qu'on a déjà appris ou décidé, rien n'est compilé au même endroit, et l'IA qu'on utilise au quotidien ne connaît pas ce savoir.

**Ce qui nous distingue de Notion :** Notion range des documents. PowerBrain capture le savoir **en parlant ou en collant un texte**, le **montre sous forme de cerveau visuel**, et le rend **exportable vers n'importe quelle IA**.

## 3. Pour qui

### Cible

Des indépendants, des entrepreneurs et des équipes qui accumulent du savoir dans beaucoup d'outils (surtout des conversations avec l'IA) et qui veulent le retrouver, le relier et le donner à leur IA.

### Personne réelle : Maimunah

- **Qui :** alternante FDE chez Nanotera, elle gère aussi une autre entreprise. Elle jongle donc entre plusieurs contextes de travail.
- **Aujourd'hui :** son savoir est dispersé entre ses conversations Claude et ChatGPT, des documents et des projets à droite et à gauche, sans structure ni endroit unique.
- **Sa frustration :** elle ne retrouve plus ce qu'elle a déjà appris ou décidé, et rien n'est compilé au même endroit.
- **Ce qu'elle attend de PowerBrain :** capturer une idée en quelques secondes (en la dictant ou en collant une conversation IA), la relier à ce qu'elle sait déjà, voir l'ensemble d'un coup d'œil, et exporter le tout pour que son IA travaille avec ce savoir.

## 4. Utilisateurs, organisations et rôles

### Règles générales

- Chaque personne a **un compte** (e-mail + mot de passe) et appartient à **une organisation**.
- **Une organisation ne voit jamais les données d'une autre.**
- Une organisation contient des **équipes**. Un membre appartient à **une seule équipe**.
- Un membre ne voit que **les fiches de son équipe**. L'admin voit **toutes les fiches de son organisation** et peut en créer dans **n'importe quelle équipe**.
- Une fiche appartient à **une seule équipe**.
- Chaque utilisateur a **un rôle obligatoire** : « membre » par défaut, ou « admin ».
- À l'inscription, la personne crée son organisation et son rôle passe à **« admin »**. Une **première équipe** est créée automatiquement (l'admin peut la renommer) : une personne seule (indépendant, projet perso) peut créer des fiches sans rien configurer.
- Pour ajouter quelqu'un, la personne s'inscrit d'abord, puis l'admin l'ajoute à son organisation grâce à son e-mail et **choisit son équipe**. L'admin peut ensuite **changer l'équipe** d'un membre. Si quelqu'un se connecte sans avoir été ajouté à une organisation, on lui propose de créer la sienne. Il n'y a pas d'invitation par e-mail dans le MVP.
- Pour partager une fiche avec une autre équipe, l'admin la **duplique** vers cette équipe (voir A6).

### Rôles

| Rôle | Qui | Ce qu'il fait en plus d'un membre |
|---|---|---|
| **Membre** | Toute personne d'une organisation (rôle par défaut) | — |
| **Admin de l'organisation** | La personne qui a créé l'organisation (au départ), et les membres à qui un admin donne ce rôle | Gère les équipes et les membres, voit toutes les fiches de l'organisation, crée des fiches dans n'importe quelle équipe, supprime n'importe quelle fiche, duplique une fiche vers une autre équipe |

### Qui peut faire quoi sur une fiche

| Action | Qui |
|---|---|
| Voir | Les membres de l'équipe de la fiche, et l'admin |
| Créer | Un membre, dans son équipe ; l'admin, dans n'importe quelle équipe |
| Modifier | Les membres de l'équipe de la fiche, et l'admin |
| Supprimer | L'auteur de la fiche, et l'admin |
| Relier | Seulement à des fiches de **la même équipe** |
| Dupliquer vers une autre équipe | L'admin seulement |

## 5. User stories

### Visiteur (pas encore connecté)

**V1. Créer mon compte et mon organisation**
En tant que visiteur, je veux créer un compte avec mon e-mail et un mot de passe, pour commencer à utiliser PowerBrain.
C'est réussi si…
- je peux m'inscrire avec un e-mail et un mot de passe ; mon prénom et mon nom sont facultatifs ;
- je peux créer mon organisation en lui donnant un nom (« Mon organisation » si je le laisse vide), et mon rôle passe de « membre » à « admin » ;
- une première équipe, « Mon équipe », existe déjà, et je peux créer ma première fiche sans rien configurer d'autre ;
- je ne peux pas m'inscrire deux fois avec le même e-mail.

**V2. Me connecter**
En tant que visiteur, je veux me connecter avec mon e-mail et mon mot de passe, pour retrouver mon cerveau.
C'est réussi si…
- avec de bons identifiants, j'arrive sur le Dashboard ;
- avec de mauvais identifiants, je vois un message clair et je reste sur la page de connexion ;
- sans être connecté, je n'ai accès à aucune page de l'application ;
- je peux me déconnecter.

### Membre

**M1. Créer une fiche à la main**
En tant que membre, je veux écrire une fiche, pour noter une idée.
C'est réussi si…
- une fiche a un titre, un contenu, un ou plusieurs tags, une source (main / dictée / collé / vidéo) et, si je veux, un lien web (`url_source` : vidéo, article…) ;
- je ne choisis pas la source à la main : je choisis une façon d'écrire, **Écrire / Dicter / Coller**, et la source en est déduite (Écrire → main, Dicter → dictée, Coller → collé, ou vidéo si l'`url_source` est un lien YouTube). La source enregistrée est affichée sous le contenu ;
- les tags sont rangés en minuscules, sans « # » ni doublon ;
- la fiche est créée dans mon équipe ;
- une fiche sans titre ne peut pas être enregistrée, et un message me le dit ;
- deux fiches d'une même équipe ne peuvent pas avoir le même titre : si le titre existe déjà dans l'équipe, un message me le dit (la même règle s'applique quand je modifie le titre) ;
- la fiche apparaît tout de suite dans ma liste et dans le cerveau.

**M2. Créer une fiche à l'oral**
En tant que membre, je veux dicter ma fiche, pour capturer une idée sans taper.
C'est réussi si…
- un bouton « Dicter » lance la dictée du navigateur et le texte s'écrit dans le contenu ;
- je peux corriger le texte avant d'enregistrer ;
- la source est remplie automatiquement à « dictée » ;
- si le navigateur ne gère pas la dictée, un message me le dit et je peux quand même écrire à la main.

**M3. Créer une fiche en collant un texte**
En tant que membre, je veux coller un texte (une conversation avec l'IA ou la transcription d'une vidéo), pour garder ce que j'ai appris.
C'est réussi si…
- je peux coller un long texte dans le contenu ;
- en mode « Coller » (ou en collant un texte dans une fiche vide), la source est « collé » ;
- pour une vidéo, je renseigne son adresse dans `url_source` : si c'est un lien YouTube, la source devient « vidéo » (dans le MVP, c'est moi qui colle la transcription).

**M4. Modifier une fiche**
En tant que membre, je veux modifier une fiche de mon équipe, pour la tenir à jour.
C'est réussi si…
- je peux modifier toutes les fiches de mon équipe, même celles écrites par quelqu'un d'autre ;
- je ne peux pas modifier une fiche d'une autre équipe.

**M5. Supprimer une fiche**
En tant que membre, je veux supprimer une fiche que j'ai écrite, pour retirer une idée fausse ou inutile.
C'est réussi si…
- je peux supprimer mes propres fiches, après une confirmation ;
- je ne peux pas supprimer la fiche d'un autre membre (le bouton n'apparaît pas et la base refuse) ;
- quand une fiche est supprimée, ses liens disparaissent aussi.

**M6. Relier des fiches à la main**
En tant que membre, je veux relier une fiche à d'autres fiches, pour construire mon réseau d'idées.
C'est réussi si…
- je peux relier une fiche à autant d'autres fiches que je veux, sans limite ;
- un lien n'a pas de sens : « A et B sont liés » se voit depuis A comme depuis B ;
- je ne peux pas relier deux fois les mêmes fiches, ni relier une fiche à elle-même ;
- je ne peux relier que des fiches de la même équipe ;
- je peux supprimer un lien.

**M7. Recevoir des suggestions de liens**
En tant que membre, je veux que PowerBrain me propose des liens, pour découvrir des rapprochements sans tout chercher moi-même.
C'est réussi si…
- en ouvrant une fiche A, je vois des suggestions de fiches B. Une fiche B est suggérée pour A si au moins une de ces règles est vraie :
  - **même tag** : A et B ont au moins un tag en commun ;
  - **titre cité** : le titre de B apparaît dans le contenu de A (ou l'inverse), en mots entiers, sans tenir compte des majuscules ;
  - **même url_source** : A et B ont la même `url_source`, et elle n'est pas vide (= même vidéo ou même page). Ce n'est **pas** le champ source (main / dictée / collé / vidéo) ;
- et dans tous les cas :
  - B est dans la même équipe que A ;
  - B n'est pas déjà reliée à A ;
  - B n'est pas A ;
- chaque suggestion affiche sa raison (« même tag : marketing », « citée dans le contenu », « cite cette fiche », « même vidéo » ou « même page ») ; les suggestions qui ont le plus de raisons passent en premier ;
- je peux masquer une suggestion (✕) : ce choix est gardé dans mon navigateur, pas dans la base ;
- ces suggestions sont calculées à l'affichage, par ces règles simples, sans IA ;
- rien n'est enregistré tant que je ne valide pas : un clic sur « Relier » crée le lien, et la fiche n'est plus suggérée.

**M8. Rechercher dans les fiches**
En tant que membre, je veux rechercher dans mes fiches, pour retrouver vite ce que je sais.
C'est réussi si…
- la recherche porte sur le titre, le contenu et les tags ;
- la recherche ne tient compte ni des majuscules ni des accents (« strategie » trouve « Stratégie ») ;
- je peux filtrer par tag, par source, n'afficher que les fiches isolées (et filtrer par équipe pour l'admin, qui voit plusieurs équipes) ;
- je ne vois dans les résultats que les fiches que j'ai le droit de voir ;
- un message s'affiche quand rien ne correspond.

**M9. Voir mon cerveau en 3D**
En tant que membre, je veux voir mon savoir sous forme de cerveau en 3D, pour le comprendre d'un coup d'œil.
C'est réussi si…
- le cerveau est rendu comme dans la maquette validée ([maquette-dashboard.html](maquette-dashboard.html)) ;
- il a une vraie forme de cerveau : 2 hémisphères séparés par la fissure, un cervelet, le tronc cérébral, des plis (sulci) en filaments, et un contour lumineux type hologramme (les bords brillent plus que le centre) ;
- il est découpé en **8 lobes**, chacun avec **sa couleur fixe**, qu'une équipe y soit ou non : `#22E6FF`, `#B26BFF`, `#3DFFB5`, `#F06BFF`, `#5B8CFF`, `#FF6BC1`, `#9C8BFF`, `#7CFFE4` ;
- la zone d'une équipe = `Id_Equipe` modulo 8. Rien n'est stocké, et chacun peut calculer la zone de son équipe sans connaître les autres équipes ;
- chaque fiche visible est un neurone dans la zone de son équipe, de la couleur du lobe. Chaque lien est une synapse, de la couleur associée au lobe (paires 0↔1, 2↔3, 4↔5, 6↔7). Les liens restent donc à l'intérieur d'une zone ;
- plus une fiche a de liens, plus son neurone est gros ;
- le cerveau est vivant : les neurones respirent, des neurotransmetteurs voyagent sur les synapses, des décharges en étoile se propagent aux voisins, et il tourne lentement tout seul ;
- je peux le tourner à la souris (pas de zoom) ;
- je peux le filtrer par tag (et par équipe pour l'admin), avec des filtres placés à côté du sélecteur de couleurs ;
- un bouton « Agrandir », en haut à droite du cerveau, l'ouvre en plein écran ;
- au survol d'un neurone, je vois son titre ; au clic, une carte de la fiche s'ouvre, avec ses tags, sa source, sa date et ses synapses, et un bouton pour ouvrir la fiche ;
- **pour un membre** : il voit tout le cerveau en couleur. Sa zone est plus lumineuse et contient ses vraies fiches, cliquables. Les 7 autres lobes sont remplis de **neurones décoratifs** générés par le code (forme fixe, **aucune donnée de la base**), colorés, sans titre ni clic. Comme les 8 lobes ont toujours leur couleur, rien ne révèle les autres équipes, pas même leur nombre. La RLS ne change pas ;
- **pour l'admin** : toutes les zones d'équipe contiennent leurs vraies fiches, et les lobes sans équipe sont décoratifs. Si deux équipes tombent dans le même lobe, il est partagé en deux, avant et arrière ;
- le cerveau est au centre du Dashboard (M11) ;
- si le système demande moins d'animations, le cerveau reste affiché sans rotation automatique, sans particules et sans décharges.

**M10. Exporter mon cerveau**
En tant que membre, je veux exporter mon cerveau en Markdown, pour le donner à n'importe quelle IA ou l'ouvrir dans Obsidian.
C'est réussi si…
- je télécharge un fichier .zip qui contient un fichier .md par fiche ;
- l'export contient toutes les fiches que je peux voir (l'admin peut le limiter à une équipe) ;
- chaque fichier contient le titre, le contenu, les tags, la source et l'`url_source` éventuelle ;
- chaque fichier commence par un en-tête YAML (titre, équipe, tags, source, url_source, auteur, date de création), puis le titre, le contenu et une section « Liens » ;
- le .zip contient un `README.md` à la racine (ce que contient l'export, comment l'ouvrir dans Obsidian ou le donner à une IA) et un dossier par équipe ; chaque fichier porte le titre de sa fiche ;
- les noms de dossiers et de fichiers sont rendus sûrs pour Windows, macOS, Linux et Obsidian : les caractères `< > : " / \ | ? * # ^ [ ]` deviennent « - », 100 caractères au plus, pas de nom réservé (CON, NUL…) ; si deux noms se retrouvent identiques, le second prend « (2) » ;
- les liens vers les autres fiches sont écrits au format `[[NomÉquipe/Titre]]` (avec ces noms sûrs), pour rester justes même si deux équipes ont une fiche du même titre ;
- le dossier s'ouvre dans Obsidian, qui y affiche bien les liens entre les fiches.

**M11. Voir mon Dashboard**
En tant que membre, je veux un écran d'accueil qui montre mon cerveau et l'état de mon savoir, pour savoir d'un coup d'œil où j'en suis et quoi faire ensuite.
C'est réussi si…
- après la connexion, j'arrive sur le Dashboard ;
- le cerveau 3D (M9) est au centre, en grand ;
- un panneau gauche affiche :
  - le nom de mon organisation ;
  - le nombre de fiches, de liens et de mots (dans le contenu des fiches) ;
  - le nombre de jours depuis la création de l'organisation ;
  - la santé du cerveau : le pourcentage de fiches reliées à au moins une autre fiche ;
  - la répartition des fiches : par tag pour un membre, par équipe pour l'admin ;
- un panneau droit affiche :
  - le nombre de fiches créées par jour ;
  - ma série de jours consécutifs avec au moins une fiche créée ;
  - une carte d'activité sur 18 semaines ;
  - la répartition des fiches par source (main / dictée / collé / vidéo) ;
  - les dernières fiches créées ;
  - le nombre de fiches isolées (sans aucun lien), avec un bouton « Relier n neurones isolés → » qui ouvre la liste filtrée sur les fiches isolées ;
- tous ces chiffres portent sur les fiches que je peux voir, sont calculés à l'affichage et ne sont jamais stockés ;
- un clic sur une des dernières fiches l'ouvre ;
- des accès rapides m'emmènent directement aux écrans : « + Nouvelle fiche », « Dicter » et la recherche dans l'en-tête, « Exporter » et « Agrandir » au-dessus du cerveau ;
- la recherche de l'en-tête illumine dans le cerveau les fiches trouvées, pendant la frappe ;
- si je n'ai encore aucune fiche, les compteurs sont à zéro et le cerveau affiche « Ton cerveau attend sa première idée » avec un bouton « + Nouvelle fiche ».

**M12. Gérer mon profil**
En tant que membre, je veux renseigner mon prénom et mon nom, pour que les autres me reconnaissent.
C'est réussi si…
- je peux modifier mon prénom et mon nom à tout moment dans « Mon profil » (ils sont facultatifs, à l'inscription comme ensuite) ;
- je vois mon e-mail, mon équipe et mon rôle, sans pouvoir les modifier ;
- partout dans l'application, je suis affiché par mon prénom et mon nom, ou par mon e-mail s'ils sont vides ;
- mon avatar est un rond coloré avec mes initiales (ou la première lettre de mon e-mail si je n'ai ni prénom ni nom).

**M13. Parcourir mes fiches par tag**
En tant que membre, je veux une barre latérale qui range mes fiches par tag, pour passer rapidement d'une fiche à l'autre.
C'est réussi si…
- sur les écrans de fiches (liste, détail, création, modification), une barre latérale montre les fiches que je peux voir, rangées par tag dans des menus dépliables ;
- une fiche qui a plusieurs tags apparaît sous chacun de ses tags, et les fiches sans tag sont rangées sous « Sans tag » ;
- pour l'admin, les fiches sont d'abord rangées par équipe, puis par tag ;
- un clic sur une fiche l'ouvre, et la fiche ouverte est mise en évidence ;
- il n'y a pas de sous-fiches : les fiches liées s'affichent dans le détail de la fiche.

**M14. Choisir les couleurs du cerveau**
En tant que membre, je veux choisir comment le cerveau est colorié, pour repérer les groupes de fiches.
C'est réussi si…
- un sélecteur « Par équipe / Par tag / Unie » est présent à côté du cerveau ;
- en mode « Par équipe » (par défaut), les neurones ont la couleur fixe de leur lobe, et les synapses la couleur associée ;
- en mode « Par tag », les fiches restent dans la zone de leur équipe, mais leurs neurones prennent la couleur de leur premier tag ; une fiche sans tag est gris clair neutre. Un tag a toujours la même couleur : elle se calcule à partir de son nom (modulo 8), sans rien stocker. La coque et les plis gardent la couleur des lobes, pour que les zones restent visibles ;
- en mode « Unie », les neurones sont cyan (`#22E6FF`) et les synapses violettes (`#B26BFF`) ;
- les neurones décoratifs suivent le même mode, sans jamais révéler d'information ;
- mon choix est gardé dans mon navigateur (pas dans la base) : je le retrouve sur le Dashboard comme en plein écran, et quand je reviens sur l'application avec le même navigateur.

### Admin de l'organisation

L'admin peut faire tout ce que fait un membre, plus ce qui suit.

**A1. Gérer les équipes**
En tant qu'admin, je veux créer, renommer et supprimer des équipes, pour organiser le savoir de mon organisation.
C'est réussi si…
- je peux créer une équipe en lui donnant un nom, et la renommer (y compris la première équipe créée à l'inscription) ;
- je peux supprimer une équipe seulement si elle ne contient ni fiche ni membre : sinon, un message m'indique combien de fiches et de membres elle contient ;
- pour vider une équipe de ses membres, je change leur équipe (voir A2) ou je les retire de l'organisation ;
- pour garder des fiches d'une équipe à supprimer, je les duplique d'abord vers une autre équipe (voir A6), puis je supprime les originales ;
- la dernière équipe de l'organisation ne peut pas être supprimée ;
- la suppression d'une équipe vide demande une confirmation ;
- un membre ne voit pas ces actions.

**A2. Gérer les membres**
En tant qu'admin, je veux ajouter des personnes à mon organisation, pour partager le cerveau.
C'est réussi si…
- j'ajoute à mon organisation une personne déjà inscrite grâce à son e-mail, et je choisis son équipe ;
- si aucun compte n'existe avec cet e-mail, un message clair me le dit ;
- je peux changer l'équipe d'un membre, en choisissant une autre équipe de mon organisation ;
- après un changement d'équipe, le membre voit les fiches de sa nouvelle équipe et ne voit plus celles de l'ancienne ; les fiches qu'il a écrites restent dans l'ancienne équipe ;
- je peux retirer un membre de l'organisation ;
- je peux donner le rôle admin à un membre, ou le lui retirer ;
- un membre ne peut pas changer son propre rôle ;
- le dernier admin d'une organisation ne peut ni la quitter, ni perdre son rôle : un message explique qu'il faut d'abord nommer un autre admin.

**A3. Voir toutes les fiches de l'organisation**
En tant qu'admin, je veux voir toutes les fiches de mon organisation, pour avoir une vue d'ensemble.
C'est réussi si…
- je vois les fiches de toutes les équipes de mon organisation ;
- je ne vois jamais les fiches d'une autre organisation.

**A4. Créer une fiche dans n'importe quelle équipe**
En tant qu'admin, je veux créer une fiche dans n'importe quelle équipe de mon organisation, pour alimenter le cerveau de chaque équipe.
C'est réussi si…
- en créant une fiche, je choisis son équipe parmi toutes les équipes de mon organisation ;
- la règle du titre unique dans l'équipe s'applique comme pour un membre.

**A5. Supprimer n'importe quelle fiche**
En tant qu'admin, je veux pouvoir supprimer n'importe quelle fiche de mon organisation, pour faire le ménage.
C'est réussi si…
- je peux supprimer une fiche dont je ne suis pas l'auteur, après une confirmation.

**A6. Dupliquer une fiche vers une autre équipe**
En tant qu'admin, je veux dupliquer une fiche vers une autre équipe, pour la partager sans relier deux équipes.
C'est réussi si…
- la duplication crée une nouvelle fiche dans l'équipe choisie, avec le même titre, le même contenu, les mêmes tags, la même source et la même `url_source` ;
- si l'équipe choisie contient déjà une fiche avec ce titre, la nouvelle fiche s'appelle « Titre (copie) » ; si ce titre est pris aussi, « Titre (copie 2) », puis « Titre (copie 3) », et ainsi de suite ;
- la nouvelle fiche est indépendante : modifier l'une ne change pas l'autre ;
- les liens de la fiche d'origine ne sont pas copiés ;
- la fiche d'origine reste dans son équipe, inchangée ;
- un membre ne voit pas cette action.

## 6. MVP (priorité 1)

1. **Connexion** avec un compte (e-mail + mot de passe). À l'inscription, création de l'organisation et d'une première équipe (renommable), et passage du rôle à « admin ».
2. **Création de fiches** à la main, à l'oral (dictée du navigateur) ou en collant un texte (modes Écrire / Dicter / Coller). Chaque fiche a un titre, un contenu, un ou plusieurs tags, une source (main / dictée / collé / vidéo, **déduite du mode** : vidéo si l'`url_source` est un lien YouTube collé) et une `url_source` éventuelle.
3. **Liens entre fiches** posés à la main, sans limite de nombre, sans sens, uniquement à l'intérieur d'une même équipe. Plus des **suggestions de liens** par des règles simples, sans IA : même tag, titre cité (en mots entiers, sans tenir compte des majuscules), même `url_source` non vide ; toujours dans la même équipe, jamais une fiche déjà reliée ni la fiche elle-même. Chaque suggestion affiche sa raison. Les suggestions sont calculées à l'affichage, et un lien n'est enregistré que si je le valide.
4. **Recherche** dans le titre, le contenu et les tags, avec un filtre par tag (et par équipe pour l'admin).
5. **Cerveau 3D**, rendu comme dans la maquette validée : une vraie forme de cerveau en 8 lobes de couleur fixe (une zone par équipe, `Id_Equipe` modulo 8), un neurone par fiche, une synapse par lien, une taille selon le nombre de liens, des animations vivantes (respiration, neurotransmetteurs, décharges en étoile, rotation lente), la rotation à la souris, un titre au survol et une carte de la fiche au clic. Pour un membre, les 7 autres lobes sont décoratifs (aucune donnée de la base). Les finitions supplémentaires de la coque holographique passent en priorité 2.
6. **Export** du cerveau en .zip de fichiers Markdown (un dossier par équipe), avec les liens au format `[[NomÉquipe/Titre]]`, compatible Obsidian. L'export contient toutes les fiches visibles ; l'admin peut le limiter à une équipe.
7. **Administration** : gestion des équipes et des membres (ajout par e-mail d'une personne déjà inscrite, avec choix de son équipe, puis changement d'équipe possible), création de fiches dans n'importe quelle équipe, duplication d'une fiche vers une autre équipe.
8. **Dashboard** : l'écran d'arrivée après la connexion, avec le cerveau 3D au centre, un panneau de chiffres (fiches, liens, mots, jours depuis la création, santé du cerveau, répartitions), un panneau d'activité (fiches par jour, série, carte sur 18 semaines, sources, dernières fiches, fiches isolées) et des accès rapides. Tous les chiffres sont calculés, jamais stockés.
9. **Mon profil** : prénom et nom facultatifs et modifiables ; avatar affiché sous forme d'initiales dans un rond coloré.
10. **Barre latérale des fiches** : fiches rangées par tag dans des menus dépliables (et par équipe pour l'admin), sans sous-fiches.
11. **Couleurs du cerveau** : sélecteur couleur unie / par équipe / par tag, enregistré dans le navigateur.
12. **Visite guidée** (Lot 7) : à la première arrivée sur le Dashboard, une visite d'environ 6 étapes présente le cerveau, les synapses, le panneau de chiffres, le panneau d'activité et les boutons « + Nouvelle fiche » et « Dicter » (plus une étape « Équipes et Membres » pour l'admin). Un bouton « ? » dans l'en-tête la relance. « Visite déjà vue » est gardé dans le navigateur, pas dans la base.

## 7. Priorité 2 (si le temps le permet)

> **État au rendu : rien de cette liste n'est construit.** Ces fonctions sont prévues pour une V2.

- **Non construit (V2)** — **« Apprendre cette vidéo »** : je colle un lien YouTube, une transcription est récupérée via un service externe, l'IA propose 5 à 8 fiches, et je coche celles que je garde.
- **Non construit (V2)** — **« Découper avec l'IA »** : l'IA propose de découper un long texte collé en plusieurs fiches, et je choisis celles que je garde.
- **Non construit (V2)** — **Vidéo YouTube intégrée** dans la fiche, quand son `url_source` est un lien YouTube.
- **Non construit (V2)** — **Photo de profil** : envoi d'une photo comme avatar (Supabase Storage), à la place des initiales.
- **Non construit (V2)** — **Finitions de la coque holographique du cerveau** : reflets irisés qui changent selon l'angle, bordure arc-en-ciel froid, effets de matière, au-delà du rendu de la maquette. Le MVP reprend exactement le rendu de la maquette validée.

## 8. Hors périmètre

- Import automatique depuis TikTok ou Notion.
- ~~Connexion MCP en ligne à une IA~~ : **faite en bonus** (§ 13, connecteur personnalisé), en plus du serveur MCP local (§ 12).
- Abonnements et paiement.
- Suggestions de liens par l'IA.
- Règles de suggestion configurables.
- Invitations par e-mail (l'admin ajoute une personne déjà inscrite).
- Appartenance d'un membre à plusieurs équipes.
- Liens entre des fiches de deux équipes différentes.
- Déplacement d'une fiche vers une autre équipe (seule la duplication est prévue).
- Interface dans une autre langue que le français.

## 9. Contraintes

- **Stack :** Next.js, Supabase (authentification + RLS), Vercel.
- **Environnements :** une préprod et une prod, chacune avec son projet Supabase et son déploiement Vercel.
  - **Prod :** https://powerbrain-gamma.vercel.app (projet Supabase `powerbrain-prod`, migrations 0001 à 0008, comptes de démonstration et données Studio Nova chargés).
  - **Préprod :** un second projet Supabase et le déploiement de préprod Vercel ; c'est là que tournent les tests E2E.
- **Tests :** tests unitaires (Vitest, `npm test`) et tests E2E (Playwright, `npm run test:e2e`, préprod uniquement).
- **Sécurité :**
  - l'isolement entre organisations, entre équipes et entre rôles est garanti par la RLS de Supabase, pas seulement par l'interface ;
  - le rôle est lu en base, jamais décidé par le front ;
  - les clés d'API d'IA (priorité 2) restent côté serveur et ne sont jamais envoyées au navigateur.
- **Langue :** interface en français uniquement.
- **Méthode :** on suit les étapes du cours (brief → modèle → écrans → design system → prototype → code → sécurité → préprod/prod). Le modèle de données est fait à la main, sans IA.

## 10. Règles décidées

- **Une équipe par membre** : chaque membre appartient à une seule équipe, choisie par l'admin quand il l'ajoute à l'organisation. L'admin peut ensuite changer l'équipe d'un membre ; les fiches restent dans leur équipe.
- **Première équipe** : à l'inscription, une première équipe est créée automatiquement. Elle n'a rien de spécial : l'admin peut la renommer, et elle suit les mêmes règles que les autres.
- **Rôle** : obligatoire, « membre » par défaut. Il passe à « admin » quand la personne crée son organisation à l'inscription.
- **Vocabulaire** : le lien web d'une fiche (vidéo, article…) s'appelle `url_source`, pour ne pas le confondre avec les liens entre fiches.
- **Tags** : une fiche peut avoir plusieurs tags.
- **Titres uniques par équipe** : deux fiches d'une même équipe ne peuvent pas avoir le même titre. Si l'admin duplique une fiche vers une équipe qui a déjà ce titre, la nouvelle fiche s'appelle « Titre (copie) », puis « Titre (copie 2) », « Titre (copie 3) », et ainsi de suite.
- **Pas de déplacement** : on ne déplace jamais une fiche d'une équipe à une autre. Pour partager une fiche avec une autre équipe, l'admin la duplique (« Dupliquer vers une autre équipe ») : cela crée une nouvelle fiche indépendante, sans copier ses liens.
- **Export de plusieurs équipes** : le .zip contient un dossier par équipe. Dans les fichiers, les liens sont écrits `[[NomÉquipe/Titre]]`, pour rester justes même si deux équipes ont une fiche du même titre.
- **Suppression d'une équipe** : impossible tant qu'elle contient des fiches ou des membres. Pour garder certaines fiches, l'admin les duplique d'abord vers une autre équipe, puis supprime les originales. La dernière équipe d'une organisation ne peut pas être supprimée.
- **Dernier admin** : le dernier admin d'une organisation ne peut ni la quitter, ni perdre son rôle.
- **Noms par défaut** : une organisation créée sans nom s'appelle « Mon organisation » ; la première équipe s'appelle « Mon équipe ».
- **Nom affiché** : une personne est affichée par son prénom et son nom, ou par son e-mail s'ils sont vides.
- **Avatar** : dans le MVP, les initiales dans un rond coloré. L'envoi d'une photo est en priorité 2.
- **Chiffres du Dashboard** : toujours calculés à l'affichage, jamais stockés. « Jours depuis la création » se calcule depuis la date de création de l'organisation.
- **Couleurs du cerveau** : une préférence d'affichage gardée dans le navigateur, pas dans la base. En mode « par tag », une fiche prend la couleur de son premier tag ; une fiche sans tag est gris clair neutre.
- **Direction visuelle** : D, « Bioluminescence holographique » (voir design-system.md).
- **Maquette de référence** : [maquette-dashboard.html](maquette-dashboard.html), validée, à ne pas modifier. Elle fixe la mise en page du Dashboard, les styles et le rendu du cerveau. Ses données sont des exemples.
- **Cerveau par zones** : une vraie forme de cerveau, en 8 lobes de couleur fixe. La zone d'une équipe = `Id_Equipe` modulo 8, calculée et jamais stockée. Les lobes sans équipe sont remplis de neurones décoratifs.
- **Confidentialité du cerveau** : un membre voit tout le cerveau en couleur ; sa zone est plus lumineuse et contient ses vraies fiches ; les 7 autres lobes sont décoratifs, générés par le code, sans aucune donnée de la base. Il ne peut rien savoir des autres équipes. La RLS ne change pas.
- **Couleur d'un tag** : calculée à partir du nom du tag, modulo 8 ; un tag a toujours la même couleur.
- **Lobe partagé** : deux équipes dans le même lobe se le partagent en deux, avant et arrière (vue admin).
- **Limites de saisie** : titre 140 caractères ; contenu 100 000 ; 20 tags de 40 caractères au plus ; `url_source` 2 000 ; nom d'équipe 60 ; nom d'organisation 80 ; prénom et nom 60 ; mot de passe 8 caractères au minimum.
- **Navigation** : Dashboard · Fiches · Exporter, plus Équipes · Membres pour l'admin ; Mon profil et Se déconnecter dans le menu de l'avatar. Exporter est aussi en accès rapide sur le Dashboard.
- **Identité** : le logo est un cerveau (un hémisphère à plis, un hémisphère en circuits). Le nom « POWERBRAIN » est en Orbitron, avec « BRAIN » en cyan lumineux, et le sous-titre « SYSTÈME NEURONAL DE SAVOIR ».

## 11. Bonus : extension Chrome « Envoyer à PowerBrain »

> Ajoutée après le MVP, à la demande de Maimunah. Elle sert la promesse du brief : **capturer une idée en quelques secondes**, depuis n'importe quelle page. Installation et fonctionnement : [extension/README.md](../extension/README.md).

**B1. Envoyer une page à PowerBrain**
En tant que membre, je veux envoyer la page que je lis vers une nouvelle fiche, pour garder ce que j'apprends sans tout recopier.
C'est réussi si…
- un clic sur le logo de l'extension reprend le **titre**, l'**adresse** (`url_source`) et le **texte sélectionné**, ou sinon le **contenu principal** de la page, nettoyé (sans menus, en-têtes, pieds de page, publicités ni formulaires) ;
- un **clic droit sur un texte sélectionné** propose « Envoyer à PowerBrain » ;
- sur **YouTube** : le titre de la vidéo, son adresse, sa description et sa **transcription** si elle est disponible sur la page (lue dans mon navigateur). La source est « vidéo ». S'il n'y a pas de transcription, un message le dit et la fiche est préparée sans elle ;
- sur **Notion** (et tout autre site) : le titre de la page et le texte de son contenu ;
- PowerBrain s'ouvre sur **« Nouvelle fiche » pré-remplie** (mode « Coller » : source « collé », ou « vidéo » pour un lien YouTube). Je vérifie, je complète (tags…), et **rien n'est enregistré tant que je ne clique pas sur « Enregistrer la fiche »** ;
- si je ne suis pas connecté·e, je passe par la connexion, puis je reviens sur le formulaire pré-rempli ;
- l'adresse de PowerBrain (prod ou localhost) se règle dans les options de l'extension.

**Règles :**
- l'extension **ne parle jamais à la base** et ne contient **aucune clé** : c'est PowerBrain, avec ma session, qui enregistre la fiche, et la RLS s'applique comme d'habitude ;
- le contenu **ne passe jamais dans l'adresse** de la page : il est déposé dans le formulaire par un message du navigateur ;
- les règles habituelles de la fiche s'appliquent : titre obligatoire et unique dans l'équipe, limites de saisie (un texte trop long est coupé à 100 000 caractères) ;
- hors périmètre : Firefox et Safari, la publication sur le Chrome Web Store, l'enregistrement direct sans passer par le formulaire.

## 12. Bonus : serveur MCP local

> Ajouté après le MVP, à la demande de Maimunah. Il sert la promesse du brief : **donner son savoir à son IA**, directement, sans passer par l'export. Installation : [mcp-server/README.md](../mcp-server/README.md).

**B2. Claude lit et écrit dans mon cerveau**
En tant que membre, je veux que Claude (Claude Desktop ou Claude Code) puisse chercher, lire, créer et relier mes fiches, pour travailler avec mon savoir pendant une conversation.
C'est réussi si…
- je branche le serveur MCP local de PowerBrain (dossier `mcp-server/`) dans Claude Desktop ou Claude Code ;
- Claude dispose de 7 outils, décrits en français :
  - `rechercher_fiches(texte, tag?)` : titre, équipe, tags et extrait des fiches trouvées ;
  - `lire_fiche` (numéro ou titre) : la fiche complète et ses fiches reliées ;
  - `creer_fiche(titre, contenu, tags?, url_source?)` : dans mon équipe (l'admin peut préciser l'équipe), source « collé », titre unique dans l'équipe ;
  - `relier_fiches(fiche A, fiche B)` : même équipe, `fiche_1 < fiche_2`, pas de doublon ;
  - `modifier_fiche` (titre, contenu, tags, url_source) : membres de l'équipe de la fiche et admin ; l'équipe et l'auteur ne changent jamais ;
  - `supprimer_fiche` : **définitif**, l'auteur ou l'admin seulement ; Claude doit d'abord demander confirmation et recopier le titre exact (garde-fou) ;
  - `creer_equipe(nom)` : admin seulement, nom unique dans l'organisation ;
- les erreurs sont des messages clairs (titre déjà pris, fiche introuvable, équipes différentes) ;
- Claude ne voit et ne modifie **que ce que j'ai le droit de voir et de modifier**.

**Règles :**
- le serveur se connecte avec **mon compte PowerBrain** (e-mail + mot de passe) et la clé **publique**, **jamais avec la clé secrète** : la RLS s'applique comme dans l'application ;
- mes identifiants sont dans `mcp-server/.env`, jamais commité ;
- le serveur tourne sur mon ordinateur (transport stdio). Pour les autres IA, le web et le téléphone : le connecteur en ligne (§ 13).

## 13. Bonus : connecteur MCP en ligne (connecteur personnalisé)

> Ajouté après le serveur MCP local (§ 12), à la demande de Maimunah : la même chose **sans rien installer**, pour Claude (web, application, téléphone) et les autres IA compatibles MCP.

**B3. Brancher PowerBrain dans mon IA avec une simple adresse**
En tant que membre, je veux ajouter PowerBrain comme connecteur dans mon IA, pour qu'elle travaille avec mon cerveau où que je sois.
C'est réussi si…
- dans mon IA, j'ajoute un **connecteur personnalisé** avec l'adresse `https://<PowerBrain>/mcp` (par ex. claude.ai → Paramètres → Connecteurs → « Ajouter un connecteur personnalisé ») ;
- mon IA m'envoie sur PowerBrain : je me connecte si besoin, puis une page **« Autoriser <IA> ? »** me dit ce qu'elle pourra faire avec mes droits (chercher, lire, créer, modifier et relier des fiches ; supprimer après confirmation ; créer des équipes si je suis admin) et ce qu'elle ne pourra pas faire (changer l'équipe ou l'auteur d'une fiche, renommer ou supprimer des équipes, gérer les membres) ; je clique sur **Autoriser** ou **Refuser** ;
- après « Autoriser », mon IA a les **mêmes 7 outils** que le serveur local (§ 12) ;
- elle ne voit que ce que **je** peux voir : la RLS s'applique ;
- pour couper l'accès, je supprime le connecteur dans mon IA.

**Règles :**
- la connexion se fait par **OAuth 2.1** avec le serveur d'autorisation de **Supabase Auth** : l'IA ne reçoit **jamais mon mot de passe**, seulement un jeton à mon nom, après mon accord ;
- `/mcp` refuse toute requête sans jeton valide ; aucune clé secrète n'est utilisée ;
- à activer une fois par projet Supabase (préprod puis prod) : Authentication → OAuth Server (voir [mcp-server/README.md](../mcp-server/README.md)) ;
- hors périmètre : la publication dans l'annuaire officiel des connecteurs Claude (démarche de vérification auprès d'Anthropic).
