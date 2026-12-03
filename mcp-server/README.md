# PowerBrain pour les IA : serveur MCP local et connecteur en ligne (bonus)

Ton IA peut **lire et écrire dans ton cerveau PowerBrain** : chercher des fiches, en lire une, en créer une, relier deux fiches.

Deux façons de brancher PowerBrain dans une IA, avec **les mêmes 7 outils** :

| | Connecteur en ligne (recommandé) | Serveur MCP local |
|---|---|---|
| Où | Claude sur le web, l'application, le téléphone ; ChatGPT et autres IA compatibles MCP | Claude Desktop et Claude Code, sur ton ordinateur |
| Installation | Aucune : une adresse `…/mcp` | Node, ce dossier et un fichier `.env` |
| Connexion | OAuth : tu cliques sur « Autoriser » dans PowerBrain | E-mail + mot de passe dans `mcp-server/.env` |
| Sécurité | Jeton à ton nom, la RLS s'applique | Ton compte, la RLS s'applique |

## Connecteur en ligne (connecteur personnalisé)

### 1. Activer l'OAuth dans Supabase (une fois par projet : préprod, puis prod)

1. Supabase → ton projet → **Authentication → OAuth Server** : **activer** le serveur OAuth 2.1 (en bêta, gratuit).
2. **Authorization Path** : `/oauth/consent`.
3. Activer **Dynamic client registration**, pour que Claude, ChatGPT… s'inscrivent tout seuls. Une IA inscrite n'a accès à rien sans ton clic « Autoriser ».
4. **Authentication → URL Configuration** : le **Site URL** doit être l'adresse de PowerBrain (préprod ou prod), puisque c'est là que s'affiche la page « Autoriser ».

### 2. Ajouter le connecteur dans ton IA

- **Claude** (claude.ai, application, téléphone) : **Paramètres → Connecteurs → Ajouter un connecteur personnalisé**. Nom : `PowerBrain`. Adresse : `https://<adresse-de-PowerBrain>/mcp` (prod : `https://powerbrain-gamma.vercel.app/mcp`).
- **Autres IA compatibles MCP** (ChatGPT selon l'offre et les réglages, Cursor…) : ajoute un serveur MCP distant avec la même adresse.

L'IA t'envoie sur PowerBrain. Connecte-toi si besoin, lis ce qu'elle pourra faire, puis clique sur **Autoriser**. Les outils PowerBrain apparaissent ensuite dans ton IA. Pour couper l'accès, supprime le connecteur dans ton IA.

> L'adresse doit être joignable depuis Internet : ça marche avec la préprod ou la prod déployées sur Vercel, pas avec `localhost`.

# Serveur MCP local

## Sécurité : il utilise TON compte, pas une clé secrète

- Le serveur se connecte avec **ton compte PowerBrain** (e-mail + mot de passe, Supabase Auth) et la **clé publique** de Supabase.
- Il **refuse de démarrer avec une clé secrète** (`sb_secret_…` ou un jeton `service_role`), qui contournerait la RLS.
- Claude ne voit donc **que ce que tu as le droit de voir**, et n'écrit que là où tu as le droit d'écrire. La RLS s'applique comme dans l'application : un membre voit son équipe, l'admin toute son organisation.
- Tes identifiants sont dans `mcp-server/.env`, **jamais commité** (ignoré par git). Ils ne vont jamais dans le code.

Détails dans [docs/securite.md](../docs/securite.md) (§ 12).

## Les 7 outils

| Outil | Ce qu'il fait |
|---|---|
| `rechercher_fiches(texte, tag?)` | Cherche dans le titre, le contenu et les tags, sans tenir compte des majuscules ni des accents. Renvoie le numéro, le titre, l'équipe, les tags et un extrait de chaque fiche (25 au plus). |
| `lire_fiche(fiche)` | La fiche complète (par numéro ou titre exact) et ses fiches reliées. |
| `creer_fiche(titre, contenu, tags?, url_source?, equipe?)` | Crée une fiche dans **ton** équipe, avec la source « collé ». Seul un admin peut préciser une autre équipe. Mêmes règles que l'application : titre obligatoire et **unique dans l'équipe**, limites de saisie, `url_source` en http(s). |
| `relier_fiches(fiche_a, fiche_b)` | Relie deux fiches de la **même équipe** (`fiche_1 < fiche_2`), sans doublon. |
| `modifier_fiche(fiche, titre?, contenu?, tags?, url_source?)` | Modifie une fiche : seuls les champs donnés changent (les tags donnés remplacent les anciens). Membres de l'équipe de la fiche et admin. L'équipe et l'auteur ne changent jamais. |
| `supprimer_fiche(fiche, confirmer_titre)` | Supprime **définitivement** une fiche et ses liens. L'auteur ou l'admin seulement. Garde-fou : Claude doit te demander confirmation et recopier le titre exact. |
| `creer_equipe(nom)` | Crée une équipe dans ton organisation. **Admin seulement**. Nom unique dans l'organisation, 60 caractères au plus. |

Les erreurs sont des messages clairs, que Claude te répète : « Titre déjà pris… », « Fiche introuvable… », « Équipes différentes… », « Seul un admin… », « … sont déjà reliées », « Réservé aux admins… », « Suppression non confirmée… ».

## Installer

Il faut **Node.js 22.18 ou plus** : le serveur est écrit en TypeScript et Node le lance directement, sans étape de compilation.

Les dépendances sont celles du projet principal. À la racine du projet :

```bash
npm install
```

Crée le fichier `mcp-server/.env` à partir de [.env.example](.env.example) :

```
SUPABASE_URL=https://<ton-projet>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_…   (la clé PUBLIQUE, jamais la clé secrète)
POWERBRAIN_EMAIL=ton.email@exemple.fr
POWERBRAIN_PASSWORD=ton mot de passe PowerBrain
```

Pour la prod, prends l'URL et la clé publique du projet Supabase `powerbrain-prod`. Pour la préprod, celles du `.env` de l'application.

Vérifier le code TypeScript : `npm run verifier` (dans `mcp-server/`).

## Brancher dans Claude Desktop

1. Ouvre Claude Desktop, puis **Paramètres → Développeur → Modifier la configuration**. Cela ouvre `claude_desktop_config.json` :
   - Windows : `%APPDATA%\Claude\claude_desktop_config.json` ;
   - macOS : `~/Library/Application Support/Claude/claude_desktop_config.json`.
2. Ajoute le serveur, avec le **chemin complet** de `mcp-server/src/index.ts` sur ton ordinateur :

```json
{
  "mcpServers": {
    "powerbrain": {
      "command": "node",
      "args": ["C:\\Users\\<toi>\\PowerBrain\\mcp-server\\src\\index.ts"]
    }
  }
}
```

3. **Quitte complètement** Claude Desktop, puis relance-le. Les outils PowerBrain apparaissent dans le menu des outils de la conversation.

Les identifiants sont lus dans `mcp-server/.env`. Tu peux aussi les mettre dans un bloc `"env": { … }` de la configuration, mais le `.env` évite de les recopier.

## Brancher dans Claude Code

Depuis la racine du projet :

```bash
claude mcp add powerbrain -- node mcp-server/src/index.ts
```

Pour l'avoir dans tous tes projets, ajoute `--scope user` et le chemin complet :

```bash
claude mcp add powerbrain --scope user -- node C:/Users/<toi>/PowerBrain/mcp-server/src/index.ts
```

Vérifie avec `claude mcp list` : `powerbrain` doit être « Connected ». Dans Claude Code, la commande `/mcp` montre aussi ses outils.

## Exemples de demandes à Claude

- « Cherche dans PowerBrain mes fiches sur les Reels. »
- « Lis la fiche Roadmap T1 et résume-la. »
- « Crée une fiche PowerBrain "Idées de vidéos" avec ces 5 idées, tags vidéo et idées. »
- « Relie la fiche Idées de vidéos à la fiche Calendrier éditorial. »

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/index.ts` | Le serveur MCP : lecture du `.env`, connexion avec le compte de la personne, transport stdio |
| `../lib/mcp/outils.ts` | Les 7 outils et leurs descriptions, **partagés** avec le connecteur en ligne |
| `../lib/mcp/powerbrain.ts` | Connexion avec le compte de la personne (mot de passe, ou jeton OAuth) et accès aux fiches (RLS) |
| `../lib/mcp/connecteur.ts` | Connecteur en ligne : vérification du jeton, fiche `.well-known`, transport HTTP |
| `../lib/mcp/regles.ts` | Règles pures (recherche, extrait, titres, tags, liens, refus des clés secrètes), testées dans `tests/mcp-regles.test.ts` |
| `.env.example` | Les noms des variables, sans valeur |

Tests : `tests/mcp-regles.test.ts` (unitaires) et `e2e/mcp.spec.ts`. Ce dernier lance le vrai serveur avec le compte de Léa et vérifie notamment qu'**elle ne peut pas lire une fiche Produit**.
