# Design system — PowerBrain

> Étape 4 de la méthode. Ce document propose **3 directions visuelles**. Maimunah en choisit une, puis on la détaille (couleurs, typo, espacements, arrondis, composants) dans ce même fichier.
> Il s'appuie sur [brief.md](brief.md), [ecrans.md](ecrans.md) et [modele.md](modele.md). Aucun code de l'application n'est écrit à cette étape.

## 0. Ce qui est commun aux 3 directions

### Intention

PowerBrain doit faire **science-fiction, futuriste, transparent et impressionnant** : un vrai réseau neuronal, vivant et dynamique. Le style repose sur la transparence, l'effet bulle et verre, et la profondeur. Pas de style chaud orange ou brun.

### Le Dashboard (rappel de ecrans.md, E4)

```
┌───────────────────────────────────────────────────────────────────────────┐
│  Barre de navigation (verre)                                              │
├──────────────┬──────────────────────────────────────────┬─────────────────┤
│ PANNEAU      │                                          │ PANNEAU         │
│ GAUCHE       │          CERVEAU 3D (fond vivant)        │ DROIT           │
│ chiffres     │                                          │ activité        │
│ (verre)      │   [filtres] [couleurs]       [Agrandir]  │ (verre)         │
├──────────────┴──────────────────────────────────────────┴─────────────────┤
│  Accès rapides : + Nouvelle fiche · Rechercher · Exporter                 │
└───────────────────────────────────────────────────────────────────────────┘
```

Le cerveau occupe tout le fond de l'écran, et les panneaux de verre flottent par-dessus, sur les côtés. On devine donc le réseau à travers le verre.

**Chiffres affichés : seulement ce qu'on peut calculer depuis le modèle.**

| Chiffre | Calcul |
|---|---|
| Fiches | nombre de lignes `Fiches` visibles |
| Liens | nombre de lignes `Liens` entre fiches visibles |
| Mots | somme des mots de `Fiches.Contenu` |
| Jours | aujourd'hui − `Organisations.created_at` |
| Santé du cerveau | % de fiches visibles présentes au moins une fois dans `Liens` |
| Répartition par tag | nombre de fiches par valeur de `Fiches.Tags` |
| Répartition par équipe (admin) | nombre de fiches par `Fiches.ID_Equipe` → `Equipes.Nom` |
| Fiches créées par jour | nombre de fiches par jour de `Fiches.created_at` |
| Série de jours | jours consécutifs, jusqu'à aujourd'hui, avec au moins une fiche créée |
| Carte d'activité 18 semaines | nombre de fiches par jour sur les 126 derniers jours |
| Répartition par source | nombre de fiches par `Fiches.Source` (main / dictée / collé / vidéo) |
| Dernières fiches | les fiches visibles triées par `created_at` décroissant |
| Fiches isolées | les fiches visibles absentes de `Liens` |

Aucun autre chiffre : pas de « temps passé », pas de « vues », pas de « score IA ». Rien de tout ça n'existe dans le modèle.

### Le cerveau vivant (même comportement, rendu propre à chaque direction)

| Élément | Correspond à | Comportement |
|---|---|---|
| **Neurone** | une fiche | bulle translucide avec un cœur lumineux et un halo ; taille selon le nombre de liens (calculé depuis `Liens`) ; un neurone isolé reste petit et pulse doucement |
| **Synapse** | un lien | filament de lumière fin entre deux neurones |
| **Neurotransmetteurs** | — (effet visuel) | petites particules qui voyagent en continu le long des synapses, dans les deux sens (un lien n'a pas de sens) |
| **Décharge** | — (effet visuel) | de temps en temps, un neurone au hasard s'allume ; l'influx se propage à ses voisins directs, puis à leurs voisins, en s'affaiblissant |
| **Naissance** | une fiche qui vient d'être créée | flash à l'apparition du neurone, onde de choc, puis la simulation physique réorganise le réseau |
| **Survol** | — | le neurone grossit légèrement, ses synapses s'éclairent, et une bulle de verre affiche le `Titre` |
| **Clic** | — | ouvre la fiche (E8) |

**Couleurs des neurones (préférence enregistrée dans le navigateur, pas dans la base) :**
- **couleur unie** : la couleur d'accent de la direction ;
- **une couleur par équipe** : une couleur de la palette de 8 par équipe ;
- **une couleur par tag** : la couleur du **premier tag** de la fiche ; **gris clair neutre** si elle n'a aucun tag.

Au-delà de 8 équipes ou 8 tags, la palette recommence à la première couleur. La légende indique toujours quelle couleur correspond à quel tag ou à quelle équipe.

Les synapses prennent un mélange des couleurs de leurs deux neurones. Les particules prennent la couleur du neurone d'où elles partent.

### Règles de lisibilité (valables pour les 3 directions)

Le verre est transparent, mais le texte doit rester lisible. Le risque, c'est un panneau posé juste au-dessus d'un halo très lumineux du cerveau. Les contrastes ci-dessous ont donc été **calculés** (formule WCAG) dans deux cas :
- **panneau** : le verre posé sur le fond de l'écran ;
- **pire cas** : le verre posé sur un halo lumineux (couleur d'accent à 40 % sur le fond).

Les règles :
1. **Les panneaux ont une opacité minimale** (indiquée pour chaque direction) et un flou d'arrière-plan (`backdrop-filter: blur`) qui adoucit les lumières derrière eux. L'effet verre vient de la bordure, du reflet et du flou, pas d'un fond presque invisible.
2. **Tout texte fait au moins 4,5:1** de contraste, même dans le pire cas. C'est le seuil WCAG AA pour le texte normal.
3. **Pas de texte directement sur le cerveau** : les titres au survol, les filtres et la légende sont dans de petites bulles de verre qui suivent les mêmes règles.
4. **La lueur (glow) est un décor** : elle ne remplace jamais le contraste du texte lui-même.
5. **Mouvement réduit** : si le système demande moins d'animations (`prefers-reduced-motion`), les décharges, les particules et les flashs sont coupés. Le cerveau reste affiché, avec une simulation qui se stabilise.
6. **La couleur n'est jamais le seul repère** : la légende des couleurs donne le nom du tag ou de l'équipe, et les états (erreur, succès) ont aussi un texte ou une icône.

### Polices

Toutes viennent de Google Fonts (gratuites, utilisables avec Next.js via `next/font`). Chaque direction utilise trois rôles :
- **titres** : le caractère futuriste ;
- **texte** : la lisibilité ;
- **chiffres** : une police à chasse fixe, pour que les compteurs ne « sautent » pas quand ils changent.

---

## 1. Direction A — « Abysse bioluminescente »

> *Le savoir de l'équipe flotte dans un océan profond, et chaque idée s'allume comme une créature des abysses.*

### Palette

| Nom | Valeur | Rôle |
|---|---|---|
| Abysse | `#050B14` | fond de l'écran |
| Fosse | `#0A1A2B` | dégradé radial derrière le cerveau (centre plus clair) |
| Verre | `#0E2233` à 75 % d'opacité | fond des panneaux (rendu effectif `#0C1C2B`) |
| Bord de verre | `#22E6FF` à 22 % | bordure des panneaux et des champs |
| Texte | `#E6F7FF` | texte principal, chiffres |
| Texte 2 | `#9CC3D5` | libellés, texte secondaire |
| Discret | `#80A6B8` | aides, dates, placeholders |
| Accent | `#22E6FF` | cyan bioluminescent : bouton principal, neurones en couleur unie, focus |
| Accent 2 | `#3DFFB5` | vert d'eau : succès, santé du cerveau, série de jours |
| Alerte | `#FF6A8E` | erreurs, suppression |
| Texte sur accent | `#03121A` | texte des boutons pleins |

**Palette des 8 équipes ou tags :**

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Sans tag |
|---|---|---|---|---|---|---|---|---|
| `#22E6FF` cyan | `#3DFFB5` vert d'eau | `#7AA2FF` bleu | `#C77DFF` violet | `#FF5FA2` rose | `#F5E663` jaune pâle | `#4DD8C0` turquoise | `#B8F35A` vert lime | `#B6C2CC` gris clair |

### Polices

- **Titres :** Sora (600), légèrement espacée (+2 %).
- **Texte :** Inter (400 / 500).
- **Chiffres :** JetBrains Mono (500).

### Composants

- **Panneaux de verre :** fond « Verre », flou de 20 px, bordure 1 px « Bord de verre », arrondi 20 px. En haut, un reflet : un dégradé blanc de 6 % à 0 %. Une ombre bleue très diffuse donne l'impression que le panneau flotte.
- **Bouton principal :** fond « Accent » plein, texte « Texte sur accent », arrondi 999 px (pilule). Au survol, un halo cyan de 16 px. Au clic, le bouton s'enfonce de 2 %.
- **Bouton secondaire :** fond transparent, bordure « Accent » à 50 %, texte « Accent ». Au survol, le fond prend « Accent » à 10 %.
- **Bouton danger :** même forme que le secondaire, couleur « Alerte ».
- **Champs :** fond `#050B14` à 60 %, bordure « Bord de verre », arrondi 12 px, texte « Texte », placeholder « Discret ». Au focus : bordure « Accent » et halo cyan de 3 px.
- **Chiffres :** grands (32 px, JetBrains Mono), couleur « Texte ». Le libellé est en petites capitales « Texte 2 », au-dessus du chiffre. La santé du cerveau est un anneau de progression vert d'eau. La carte d'activité utilise 5 intensités de cyan, de 8 % à 100 %.
- **Tags :** petites pilules de verre, avec un point de la couleur du tag devant le nom.

### Cerveau

- **Neurones :** bulles sphériques presque transparentes (10 % d'opacité), avec un liseré clair sur le bord (effet Fresnel). Le cœur est un point brillant de la couleur de la fiche, entouré d'un halo doux et large, comme une méduse.
- **Synapses :** filaments très fins, à 35 % d'opacité, légèrement ondulants, comme des tentacules.
- **Neurotransmetteurs :** petites particules qui dérivent lentement le long des filaments. Leur vitesse varie un peu, comme du plancton.
- **Décharges :** toutes les 3 à 6 secondes. Le neurone devient blanc-cyan, puis la lumière se propage en vague lente (environ 300 ms par saut).
- **Naissance :** une bulle qui grossit depuis zéro avec un flash cyan, puis une onde circulaire, comme une goutte dans l'eau.
- **Ambiance :** quelques particules de « neige marine » flottent en profondeur. Le fond s'assombrit vers les bords.

---

## 2. Direction B — « Prisme holographique »

> *Le cerveau est un hologramme projeté dans le noir : chaque idée diffracte la lumière en arc-en-ciel froid.*

### Palette

| Nom | Valeur | Rôle |
|---|---|---|
| Vide | `#07040F` | fond de l'écran |
| Nébuleuse | `#140A2A` | dégradé radial derrière le cerveau |
| Verre | `#1A1030` à 80 % d'opacité | fond des panneaux (rendu effectif `#160E29`) |
| Bord irisé | dégradé `#B26BFF` → `#3DE3FF` → `#FF5CC8`, à 40 % | bordure des panneaux |
| Texte | `#F3EEFF` | texte principal, chiffres |
| Texte 2 | `#B9A9DC` | libellés, texte secondaire |
| Discret | `#8E7DB5` | aides, dates, placeholders |
| Accent | `#B26BFF` | violet électrique : neurones en couleur unie, focus |
| Accent 2 | `#3DE3FF` | cyan : succès, santé du cerveau, deuxième couleur du dégradé |
| Alerte | `#FF4F7B` | erreurs, suppression |
| Texte sur accent | `#0B0616` | texte des boutons pleins |

**Palette des 8 équipes ou tags :**

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Sans tag |
|---|---|---|---|---|---|---|---|---|
| `#B26BFF` violet | `#3DE3FF` cyan | `#FF5CC8` magenta | `#6E8BFF` bleu | `#5CFFB0` menthe | `#F0F06A` jaune pâle | `#FF7A9C` rose | `#9AF0FF` bleu glace | `#C3BED0` gris clair |

### Polices

- **Titres :** Orbitron (600), uniquement pour les titres et le logo : elle est très futuriste mais peu lisible en petit.
- **Texte :** Exo 2 (400 / 500).
- **Chiffres :** Space Mono (700).

### Composants

- **Panneaux de verre :** fond « Verre », flou de 24 px, bordure 1 px « Bord irisé », arrondi 24 px. Un reflet irisé (violet → cyan → magenta) traverse le haut du panneau et glisse très lentement (20 s par cycle ; coupé en mouvement réduit).
- **Bouton principal :** fond en dégradé `#B26BFF` → `#3DE3FF`, texte « Texte sur accent », arrondi 14 px. Au survol, le dégradé se décale et un halo violet apparaît.
- **Bouton secondaire :** fond « Verre », bordure irisée, texte « Texte ».
- **Bouton danger :** bordure et texte « Alerte », fond transparent.
- **Champs :** fond `#07040F` à 70 %, bordure `#B26BFF` à 30 %, arrondi 12 px. Au focus, la bordure devient irisée.
- **Chiffres :** grands (34 px, Space Mono), couleur « Texte ». Une fine ligne de balayage (effet hologramme) passe parfois sur un chiffre quand il change. La santé du cerveau est un anneau en dégradé violet → cyan. La carte d'activité va du violet très sombre au cyan.
- **Tags :** pilules à bordure de la couleur du tag, avec un fond à 12 %.

### Cerveau

- **Neurones :** bulles de verre aux reflets irisés, dont la couleur change selon l'angle de vue. Le cœur est très lumineux, avec un halo en étoile à 4 branches (effet de diffraction).
- **Synapses :** filaments fins et nets, avec un léger dégradé entre les deux couleurs des neurones. Quand un influx passe, ils scintillent.
- **Neurotransmetteurs :** points de lumière rapides, avec une petite traînée colorée.
- **Décharges :** toutes les 2 à 5 secondes. Un flash blanc, puis la propagation rapide (environ 150 ms par saut) en arc-en-ciel froid.
- **Naissance :** le neurone apparaît comme un hologramme qui se matérialise : des lignes de balayage, un léger scintillement, puis il se stabilise.
- **Ambiance :** une grille holographique très légère en perspective, sous le cerveau, à 6 % d'opacité, et un champ d'étoiles lointaines.

---

## 3. Direction C — « Cryo-verre »

> *Un laboratoire de recherche gelé : le savoir est conservé dans du verre givré, et chaque idée brille comme un cristal sous la lumière froide.*

### Palette

| Nom | Valeur | Rôle |
|---|---|---|
| Ardoise | `#0A1016` | fond de l'écran |
| Brume | `#142230` | dégradé radial derrière le cerveau |
| Verre givré | `#101A24` à 70 % d'opacité, plus un voile blanc de 6 % | fond des panneaux (rendu effectif `#0E1720`) |
| Bord de givre | `#FFFFFF` à 14 % | bordure des panneaux |
| Texte | `#F4FAFF` | texte principal, chiffres |
| Texte 2 | `#B4C7D6` | libellés, texte secondaire |
| Discret | `#8AA0B2` | aides, dates, placeholders |
| Accent | `#8FD8FF` | bleu glacier : bouton principal, neurones en couleur unie, focus |
| Accent 2 | `#C8FF5A` | vert lime électrique : succès, santé du cerveau, série de jours |
| Alerte | `#FF6B8B` | erreurs, suppression |
| Texte sur accent | `#06131C` | texte des boutons pleins |

**Palette des 8 équipes ou tags :**

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Sans tag |
|---|---|---|---|---|---|---|---|---|
| `#8FD8FF` glacier | `#C8FF5A` lime | `#A99BFF` lavande | `#5EF2D6` menthe | `#FF8FC8` rose | `#FFE45C` jaune | `#6FB3FF` bleu | `#E2A8FF` lilas | `#C7CDD3` gris clair |

### Polices

- **Titres :** Space Grotesk (600).
- **Texte :** Manrope (400 / 500).
- **Chiffres :** IBM Plex Mono (500).

### Composants

- **Panneaux de verre :** fond « Verre givré », flou fort (28 px) et une texture de givre très fine (bruit à 3 %). Bordure 1 px « Bord de givre », arrondi 16 px. Les panneaux ont une épaisseur visible : un liseré clair en haut et un liseré sombre en bas, comme une plaque de verre.
- **Bouton principal :** fond « Accent » plein, texte « Texte sur accent », arrondi 10 px. Au survol, un reflet de lumière balaie le bouton de gauche à droite.
- **Bouton secondaire :** fond blanc à 8 %, bordure « Bord de givre », texte « Texte ».
- **Bouton danger :** texte et bordure « Alerte ».
- **Champs :** fond `#0A1016` à 70 %, bordure blanche à 12 %, arrondi 10 px. Au focus : bordure « Accent » et léger givre lumineux.
- **Chiffres :** grands (32 px, IBM Plex Mono, chiffres tabulaires), couleur « Texte ». Le libellé est en « Texte 2 ». La santé du cerveau est une jauge horizontale fine qui se remplit de lime. La carte d'activité utilise 5 intensités de bleu glacier.
- **Tags :** pilules de verre givré, avec un petit cristal (losange) de la couleur du tag.

### Cerveau

- **Neurones :** bulles de verre épais, avec réfraction (l'arrière-plan est légèrement déformé à travers) et des arêtes claires. Le cœur ressemble à un cristal à facettes. Le halo est net et froid.
- **Synapses :** fils de lumière très fins et droits, comme des fibres optiques, à 40 % d'opacité.
- **Neurotransmetteurs :** petites étincelles nettes, à vitesse régulière, comme des données dans une fibre.
- **Décharges :** toutes les 4 à 7 secondes. Le neurone s'éclaire de l'intérieur (le cristal s'illumine), puis l'influx parcourt les fibres (environ 200 ms par saut).
- **Naissance :** un cristal qui se forme (les facettes apparaissent), un éclat blanc, puis un léger givre qui se dissipe autour.
- **Ambiance :** une brume froide en profondeur (fog), et quelques cristaux de glace qui tombent très lentement.

---

## 4. Lisibilité calculée

Ratios de contraste WCAG (texte / fond). Le seuil est de **4,5:1** pour le texte normal et de **3:1** pour les éléments graphiques.
Panneau = verre posé sur le fond ; pire cas = verre posé sur un halo lumineux (accent à 40 %).

| Couleur | A — fond / panneau / pire | B — fond / panneau / pire | C — fond / panneau / pire |
|---|---|---|---|
| Texte | 18,0 / 15,7 / 12,3 | 17,9 / 16,4 / 14,7 | 18,2 / 17,2 / 13,1 |
| Texte 2 | 10,5 / 9,2 / 7,2 | 9,5 / 8,7 / 7,8 | 11,0 / 10,4 / 7,9 |
| Discret | 7,6 / 6,6 / 5,2 | 5,6 / 5,1 / 4,6 | 7,1 / 6,7 / 5,1 |
| Accent | 13,0 / 11,3 / 8,9 | 6,2 / 5,7 / 5,1 | 12,2 / 11,6 / 8,8 |
| Accent 2 | 15,2 / 13,3 / 10,4 | 13,2 / 12,1 / 10,9 | 16,3 / 15,4 / 11,7 |
| Alerte | 7,2 / 6,3 / 4,9 | 6,4 / 5,9 / 5,3 | 7,0 / 6,6 / 5,1 |
| Texte sur bouton principal | 12,5 | 6,1 (violet) à 13,0 (cyan) | 12,0 |
| Couleurs d'équipe / tag sur le fond | 7,0 au minimum | 6,2 au minimum | 8,0 au minimum |

**Conclusion :** dans les 3 directions, tous les textes dépassent 4,5:1, même dans le pire cas. Toutes les couleurs d'équipe ou de tag dépassent largement 3:1 sur le fond.

**Ce que ces calculs ont changé :**
- Un verre très transparent, de type « vitre blanche » à 10 % d'opacité, a été testé pour la direction C. Il **échouait** : le texte descendait à 2:1 au-dessus d'un halo. Le verre givré de C repose donc sur un fond sombre à 70 %, et le givre blanc n'est qu'un voile de 6 %.
- La couleur « Discret » de A a été éclaircie (`#80A6B8`), et l'opacité des panneaux fixée à 75 % (80 % pour B), pour rester au-dessus de 4,5:1 dans le pire cas.

**Limite :** ces calculs supposent un halo à 40 % de l'accent. Un empilement de plusieurs halos très lumineux juste derrière un panneau pourrait être plus clair encore. C'est pour ça que le flou d'arrière-plan est obligatoire, et qu'il faudra vérifier sur le prototype avec un vrai cerveau rempli de fiches.

---

## 5. Comparer et choisir

| | A — Abysse bioluminescente | B — Prisme holographique | C — Cryo-verre |
|---|---|---|---|
| Ambiance | organique, océan profond, calme | spectaculaire, hologramme, très « sci-fi » | précise, laboratoire, cristallin |
| Couleur dominante | cyan et vert d'eau | violet et cyan, reflets irisés | bleu glacier et lime |
| Verre | sombre et bleuté, reflet doux | sombre et violet, bordure arc-en-ciel | givré, épais, texturé |
| Cerveau | méduses, mouvements lents et fluides | diffraction, décharges rapides | cristaux et fibres optiques, net |
| Impression « waouh » | forte | la plus forte | forte, plus sobre |
| Lisibilité au quotidien | très bonne | bonne (Orbitron réservée aux titres) | très bonne |
| Risque | peut sembler « aquatique » plutôt que « cerveau » | peut fatiguer si les effets sont trop présents | peut sembler froid ou clinique |

**Ta décision :** choisis A, B ou C, ou un mélange précis (par exemple « le cerveau de B avec les panneaux de C »). Ensuite, je détaillerai la direction choisie dans ce fichier :
- couleurs (nom, valeur, rôle) ;
- typographie (tailles et graisses) ;
- espacements ;
- arrondis ;
- composants : bouton, badges (source, rôle, tag), carte de fiche, champ, panneau de chiffres, bulle de survol, légende des couleurs.
