# Serveur MCP local de PowerBrain (bonus)

Ce petit serveur permet à **Claude** (Claude Desktop ou Claude Code) de **lire et d'écrire dans ton cerveau PowerBrain** : chercher des fiches, en lire une, en créer une, relier deux fiches.

Il tourne **sur ton ordinateur** (MCP « local », transport stdio). Le connecteur MCP en ligne, utilisable depuis claude.ai sans rien installer, est prévu en V2.

## Sécurité : il utilise TON compte, pas une clé secrète

- Le serveur se connecte avec **ton compte PowerBrain** (e-mail + mot de passe, Supabase Auth) et la **clé publique** de Supabase.
- Il **refuse de démarrer avec une clé secrète** (`sb_secret_…` ou un jeton `service_role`), qui contournerait la RLS.
- Claude ne voit donc **que ce que tu as le droit de voir**, et n'écrit que là où tu as le droit d'écrire. La RLS s'applique comme dans l'application : un membre voit son équipe, l'admin toute son organisation.
- Tes identifiants sont dans `mcp-server/.env`, **jamais commité** (ignoré par git). Ils ne vont jamais dans le code.

Détails dans [docs/securite.md](../docs/securite.md) (§ 12).

## Les 4 outils

| Outil | Ce qu'il fait |
|---|---|
| `rechercher_fiches(texte, tag?)` | Cherche dans le titre, le contenu et les tags, sans tenir compte des majuscules ni des accents. Renvoie le numéro, le titre, l'équipe, les tags et un extrait de chaque fiche (25 au plus). |
| `lire_fiche(fiche)` | La fiche complète (par numéro ou titre exact) et ses fiches reliées. |
| `creer_fiche(titre, contenu, tags?, url_source?, equipe?)` | Crée une fiche dans **ton** équipe, avec la source « collé ». Seul un admin peut préciser une autre équipe. Mêmes règles que l'application : titre obligatoire et **unique dans l'équipe**, limites de saisie, `url_source` en http(s). |
| `relier_fiches(fiche_a, fiche_b)` | Relie deux fiches de la **même équipe** (`fiche_1 < fiche_2`), sans doublon. |

Les erreurs sont des messages clairs, que Claude te répète : « Titre déjà pris… », « Fiche introuvable… », « Équipes différentes… », « Seul un admin… », « … sont déjà reliées ».

## Installer

Il faut **Node.js 22.18 ou plus** : le serveur est écrit en TypeScript et Node le lance directement, sans étape de compilation.

```bash
cd mcp-server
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

3. **Quitte complètement** Claude Desktop, puis relance-le. Les 4 outils PowerBrain apparaissent dans le menu des outils de la conversation.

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
| `src/index.ts` | Le serveur MCP : lecture du `.env`, déclaration des 4 outils et de leurs descriptions, transport stdio |
| `src/powerbrain.ts` | Connexion avec le compte de la personne et accès aux fiches (RLS) |
| `src/regles.ts` | Règles pures (recherche, extrait, titres, tags, liens, refus des clés secrètes), testées dans `tests/mcp-regles.test.ts` |
| `.env.example` | Les noms des variables, sans valeur |

Tests : `tests/mcp-regles.test.ts` (unitaires) et `e2e/mcp.spec.ts`. Ce dernier lance le vrai serveur avec le compte de Léa et vérifie notamment qu'**elle ne peut pas lire une fiche Produit**.
