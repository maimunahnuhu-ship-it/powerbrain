# Extension Chrome « Envoyer à PowerBrain » (bonus)

Envoie la page que tu lis vers une **nouvelle fiche PowerBrain** : un article, une page Notion, une vidéo YouTube (avec sa transcription si elle existe) ou juste un texte sélectionné.

**L'extension n'enregistre rien elle-même.** Elle ouvre PowerBrain sur « Nouvelle fiche », déjà remplie. Tu vérifies, tu ajustes (titre, tags…), puis tu cliques sur **« Enregistrer la fiche »**.

## Installer l'extension dans Chrome

1. Ouvre Chrome et va à l'adresse `chrome://extensions`.
2. En haut à droite, active le **Mode développeur**.
3. Clique sur **« Charger l'extension non empaquetée »**.
4. Choisis le dossier **`extension/`** de ce projet (celui qui contient `manifest.json`).
5. L'extension « Envoyer à PowerBrain » apparaît. Clique sur l'icône **puzzle** de la barre de Chrome, puis sur l'**épingle** à côté de « Envoyer à PowerBrain » pour garder le logo visible.

Après une modification des fichiers, clique sur la flèche **↻ (Actualiser)** de l'extension dans `chrome://extensions`.

## Régler l'adresse de PowerBrain

Par défaut, l'extension envoie vers la prod : `https://powerbrain-gamma.vercel.app`.

Pour une autre adresse (par exemple en local, `http://localhost:3000`) :
1. Dans `chrome://extensions`, sur « Envoyer à PowerBrain », clique sur **Détails**, puis **Options de l'extension**.
2. Saisis l'adresse et clique sur **Enregistrer**.

La prod et `localhost` sont autorisés d'office. Pour une autre adresse (la préprod par exemple), Chrome te demande ton accord.

## L'utiliser

- **Toute la page :** clique sur le logo PowerBrain dans la barre de Chrome. L'extension reprend le titre, l'adresse et le contenu principal de la page, nettoyé : sans menus, en-têtes, pieds de page, publicités ni formulaires.
- **Un texte précis :** sélectionne-le, fais un **clic droit**, puis **« Envoyer à PowerBrain »**. Seul le texte sélectionné va dans le contenu. Avec le logo, une sélection est aussi prise en priorité.
- **YouTube :** le titre de la vidéo, son adresse, sa description et sa **transcription**, si elle est disponible sur la page. L'extension ouvre le panneau « Transcription » de YouTube et le lit dans ton navigateur. La source de la fiche est alors « Vidéo ». S'il n'y a pas de transcription, un message le dit, et la fiche est préparée sans elle.
- **Notion :** le titre de la page et le texte de son contenu.

Ensuite, PowerBrain s'ouvre dans un nouvel onglet :
- **si tu es connecté·e** : le formulaire « Nouvelle fiche » est rempli ;
- **sinon** : la page de connexion s'affiche, puis tu reviens sur le formulaire rempli.

Rien n'est enregistré tant que tu ne cliques pas sur « Enregistrer la fiche ». Un membre crée la fiche dans son équipe ; l'admin choisit l'équipe.

## YouTube : comment la transcription est lue

L'extension essaie, dans l'ordre :

1. **Le panneau « Transcription » de la page** (la méthode la plus fiable) :
   - elle clique sur « Afficher la transcription » sous la vidéo ;
   - elle attend que les segments s'affichent (12 s au plus) et lit leur texte, sans les horodatages ;
   - elle referme le panneau.
   
   Elle prend toujours la vidéo affichée, même après une navigation dans YouTube sans rechargement : si un panneau de la vidéo précédente était ouvert, elle attend les segments de la nouvelle.
2. **En secours, les sous-titres du lecteur**, lus dans le monde de la page (le script normal de l'extension ne voit pas les variables de YouTube), seulement si c'est bien la même vidéo. YouTube renvoie souvent une réponse vide sans son jeton interne : c'est donc un secours.
3. **Sinon**, le message « Pas de transcription disponible… », et la fiche est préparée sans transcription.

### Voir le journal (pour déboguer)

1. Ouvre `chrome://extensions`.
2. Sur « Envoyer à PowerBrain », clique sur le lien **« service worker »**. La console s'ouvre.
3. Envoie une vidéo. Chaque tentative s'affiche, par exemple :

```
[PowerBrain] YouTube — vidéo UF8uR6Z6KLc : « Steve Jobs' 2005 Stanford Commencement Address »
[PowerBrain] YouTube — méthode 1 (panneau Transcription) : clic sur « Afficher la transcription »
[PowerBrain] YouTube — méthode 1 (panneau Transcription) : 110 segments lus, 12131 caractères
[PowerBrain] YouTube — méthode 1 (panneau Transcription) : panneau refermé
[PowerBrain] YouTube — résultat : transcription trouvée (12131 caractères)
```

## Comment ça marche (et pourquoi c'est sûr)

| Étape | Ce qui se passe |
|---|---|
| 1. Lecture | Au clic, l'extension lit la page **dans ton navigateur** (droit `activeTab` : seulement l'onglet où tu cliques, seulement à ce moment). |
| 2. Ouverture | Elle ouvre `…/fiches/nouvelle?depuis=extension`. **Le texte n'est jamais dans l'adresse**, qui ne contient que `depuis=extension`. |
| 3. Attente | Le contenu attend dans la mémoire de session de l'extension (`chrome.storage.session`, effacée à la fermeture de Chrome), liée à l'onglet ouvert. Si tu dois te connecter, il attend la fin de la connexion. |
| 4. Dépôt | Sur le formulaire PowerBrain (et seulement à l'adresse réglée), l'extension envoie le contenu avec `window.postMessage`. La page n'accepte que les messages de sa propre fenêtre et de sa propre origine, ne garde que les champs attendus (titre, contenu, url_source), les coupe aux limites de saisie, et ne prend que le premier envoi. Ensuite, l'extension efface le contenu de sa mémoire. |
| 5. Enregistrement | Seulement quand tu cliques sur « Enregistrer la fiche ». C'est PowerBrain, avec ta session, qui écrit dans la base : la RLS s'applique comme d'habitude. |

**Aucune clé, aucun mot de passe** dans l'extension : elle ne contacte ni Supabase ni aucun serveur. Détails dans [docs/securite.md](../docs/securite.md) (§ 11).

## Fichiers

| Fichier | Rôle |
|---|---|
| `manifest.json` | Déclaration de l'extension (Manifest V3) et de ses droits |
| `background.js` | Bouton, menu du clic droit, lecture de la page, ouverture de PowerBrain et dépôt du contenu |
| `options.html`, `options.js` | Réglage de l'adresse de PowerBrain |
| `icones/` | Logo PowerBrain (`logo.svg`) et ses versions PNG 16, 32, 48 et 128 px |

Côté PowerBrain : `components/fiches/formulaire-fiche.tsx` (réception du contenu), `lib/extension.ts` (règles, testées dans `tests/extension.test.ts`), `proxy.ts` et la page de connexion (retour au formulaire après la connexion).
