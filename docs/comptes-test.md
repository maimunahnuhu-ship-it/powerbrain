# PowerBrain — Comptes de test

> **Comptes de démonstration.** Ils ne contiennent que des données fictives (l'organisation « Studio Nova », créée par [supabase/seed.sql](../supabase/seed.sql)). Ce ne sont pas de vrais utilisateurs. Ne mets jamais de vraies données dans ces comptes.

Application (prod) : https://powerbrain-gamma.vercel.app — les 3 comptes et les données Studio Nova existent en prod et en préprod.

**Mot de passe :** communiqué avec le rendu (il n'est pas écrit dans ce dépôt, qui est public). Les 3 comptes ont le même mot de passe.

| Compte | Rôle | Équipe | En résumé |
|---|---|---|---|
| `admin@studionova.test` | **Admin** de Studio Nova | Produit | Voit et gère toute l'organisation (6 équipes) |
| `lea@studionova.test` | **Membre** | Marketing | Ne voit que l'équipe Marketing |
| `tom@studionova.test` | **Membre** | Produit | Ne voit que l'équipe Produit |

Studio Nova contient 6 équipes (Produit, Marketing, Ventes, Contenu, Finance, Opérations), avec 12 fiches et 16 liens par équipe au départ.

## Ce qu'on peut tester avec chaque compte

### admin@studionova.test (admin)

- **Dashboard** : le cerveau avec les 6 équipes dans leurs lobes, les chiffres et l'activité de toute l'organisation ; filtre par équipe et couleurs (unie, par équipe, par tag).
- **Fiches** : voir, rechercher et filtrer les fiches de toutes les équipes (filtre par équipe) ; en créer dans n'importe quelle équipe ; modifier et supprimer n'importe quelle fiche.
- **Dupliquer** une fiche vers une autre équipe (le titre devient « (copie) » s'il est déjà pris).
- **Équipes** : créer, renommer, supprimer une équipe (refusé si elle contient des fiches ou des membres, ou si c'est la dernière).
- **Membres** : ajouter une personne déjà inscrite par son e-mail, changer son équipe ou son rôle, la retirer (refusé pour le dernier admin, et sur son propre rôle).
- **Export** : toute l'organisation, ou une seule équipe.

### lea@studionova.test (membre, Marketing)

- **Dashboard** : sa zone (Marketing) avec ses vraies fiches ; les 7 autres lobes sont un décor, sans aucune donnée des autres équipes.
- **Fiches** : seulement celles de Marketing ; créer une fiche (à la main, en dictant ou en collant un texte), la modifier.
- **Liens** : relier deux fiches de Marketing, accepter ou masquer une suggestion, retirer un lien.
- **Droits limités** : supprimer ses propres fiches seulement ; pas de bouton Dupliquer, pas d'accès à Équipes ni à Membres (renvoyée au Dashboard).
- **Export** : seulement l'équipe Marketing.
- **Mon profil** : modifier son prénom et son nom.

### tom@studionova.test (membre, Produit)

- Les mêmes possibilités que Léa, dans l'équipe **Produit**.
- Utile pour tester l'**isolement entre équipes** : Tom ne voit aucune fiche de Marketing, et Léa aucune fiche de Produit (par exemple en ouvrant l'adresse `/fiches/{id}` d'une fiche de l'autre équipe : « Fiche introuvable »).
- Dans Produit, certaines fiches ont été créées par l'admin : Tom peut les modifier mais pas les supprimer.

## Pour aller plus loin

- **Un compte sans organisation** : crée un compte depuis « Créer un compte » : tu arrives sur l'écran Bienvenue, où tu peux créer ta propre organisation. Elle ne voit rien de Studio Nova.
- **Les règles de sécurité** testées avec ces comptes sont décrites dans [securite.md](securite.md) (tests manuels et attaques automatisées).
- **Les tests E2E** (`npm run test:e2e`) utilisent ces 3 comptes sur la préprod ; le mot de passe y est lu dans le `.env` (`E2E_PASSWORD`).
