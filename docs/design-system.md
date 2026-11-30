# Design system — PowerBrain

> Étape 4 de la méthode. Ce document propose 3 directions visuelles (A, B, C), puis 3 mélanges (D, E, F).
>
> **Direction retenue : D — « Bioluminescence holographique »** (§ 6), avec un cerveau en forme de vrai cerveau et une zone par équipe. Les autres directions restent ici comme archive du choix. Prochaine étape : détailler D (couleurs, typo, espacements, arrondis, composants) dans ce même fichier.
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

**Décision :** direction **D — « Bioluminescence holographique »** (§ 6), avec un cerveau en forme de vrai cerveau et une zone par équipe. Prochaine étape : la détailler dans ce fichier :
- couleurs (nom, valeur, rôle) ;
- typographie (tailles et graisses) ;
- espacements ;
- arrondis ;
- composants : bouton, badges (source, rôle, tag), carte de fiche, champ, panneau de chiffres, bulle de survol, légende des couleurs.

---

## 6. Trois mélanges

Ces trois directions combinent A, B et C. Chacune reprend les règles communes du § 0 : cerveau vivant, 3 modes de couleur, chiffres calculés et règles de lisibilité.

| Mélange | Recette |
|---|---|
| **D — Bioluminescence holographique** | **A + B** : l'océan et les méduses de A, les reflets irisés et la diffraction de B |
| **E — Abysse glacée** | **A + C** : la profondeur et la douceur de A, le verre givré et les cristaux de C |
| **F — Nexus prismatique** | **A + B + C** : les halos de A, le prisme de B, le verre épais et les cristaux de C |

### D — « Bioluminescence holographique » (A + B) — DIRECTION RETENUE

> *Des créatures de lumière nagent dans un hologramme : chaque idée est une méduse qui diffracte la lumière.*

**Ce qui vient de A :** le fond abyssal, le verre bleuté, le mouvement lent et organique, le cyan comme couleur principale.
**Ce qui vient de B :** la bordure irisée, les reflets arc-en-ciel froids sur les bulles, le halo en étoile pendant les décharges, le violet comme deuxième couleur.

| Nom | Valeur | Rôle |
|---|---|---|
| Abysse | `#050B14` | fond de l'écran |
| Nébuleuse marine | dégradé radial `#0A1A2B` → `#140A2A` | derrière le cerveau : bleu au centre, violet sur les bords |
| Verre | `#0E2233` à 75 % (rendu effectif `#0C1C2B`) | fond des panneaux |
| Bord irisé | dégradé `#22E6FF` → `#B26BFF`, à 35 % | bordure des panneaux |
| Texte / Texte 2 / Discret | `#E6F7FF` / `#9CC3D5` / `#80A6B8` | textes |
| Accent | `#22E6FF` | cyan : neurones en couleur unie, focus |
| Accent 2 | `#C48DFF` | violet clair : liens actifs, deuxième couleur du bouton |
| Succès | `#3DFFB5` | santé du cerveau, série de jours |
| Alerte | `#FF6A8E` | erreurs, suppression |
| Texte sur accent | `#03121A` | texte des boutons pleins |

**8 couleurs d'équipe ou de tag :** `#22E6FF` cyan · `#B26BFF` violet · `#3DFFB5` vert d'eau · `#FF5CC8` magenta · `#7AA2FF` bleu · `#F5E663` jaune pâle · `#FF7A9C` rose · `#B8F35A` lime. Sans tag : `#B6C2CC` gris clair.

**Polices :** Sora (titres) · Inter (texte) · Space Mono (chiffres).

**Composants :**
- **Panneaux :** verre bleuté de A, flou de 22 px, arrondi 20 px, bordure irisée de B. Un reflet irisé immobile en haut du panneau.
- **Bouton principal :** pilule, dégradé `#22E6FF` → `#C48DFF`, texte `#03121A`, halo cyan au survol.
- **Bouton secondaire :** verre, bordure irisée, texte « Texte ».
- **Champs :** fond `#050B14` à 60 %, bordure cyan à 22 %. Au focus, la bordure devient irisée.
- **Chiffres :** Space Mono 32 px. La santé du cerveau est un anneau vert d'eau. La carte d'activité va du bleu nuit au cyan, avec une pointe violette pour les jours les plus actifs.

**Cerveau :**
- **Neurones :** bulles de méduse transparentes (A), avec des reflets irisés qui changent selon l'angle (B).
- **Synapses :** filaments ondulants (A), avec un dégradé entre les deux couleurs des neurones (B).
- **Neurotransmetteurs :** plancton lumineux qui dérive (A).
- **Décharges :** toutes les 3 à 5 secondes. Un halo en étoile (B), puis une vague lente (A, environ 250 ms par saut).
- **Naissance :** une goutte de lumière, avec une onde circulaire (A) qui se colore en arc-en-ciel froid (B).
- **Ambiance :** neige marine en profondeur (A), et quelques étoiles très lointaines (B).

**Forme du cerveau et zones (décidé pour la direction retenue) :**
- **Silhouette :** un vrai cerveau, avec deux hémisphères et des lobes, généré par le code (ellipsoïdes déformés), sans modèle 3D externe. Il est dessiné par une coque translucide : contour lumineux cyan à 25 %, intérieur presque transparent.
- **8 zones :** le cerveau est découpé en 8 lobes, numérotés de 0 à 7. Une équipe occupe la zone `Id_Equipe` modulo 8. Deux équipes sur la même zone se partagent le lobe en deux, avec une fine ligne de séparation (vue admin).
- **Zone allumée :** neurones, synapses, particules et décharges ; le contour du lobe brille dans sa couleur.
- **Zone éteinte (vue membre) :** seulement le contour du lobe, en `#80A6B8` à 15 %, sans neurone, sans nom et sans chiffre. Les 8 lobes sont toujours dessinés, pour ne rien laisser deviner du nombre d'équipes.
- **Couleur par équipe :** la zone n prend la couleur n + 1 de la palette des 8.
- **Couleur unie ou par tag :** les neurones changent de couleur, mais chaque lobe garde un léger contour coloré, pour que les zones restent lisibles.
- **Une seule équipe dans l'organisation :** pas de découpage, les neurones occupent tout le cerveau.
- **Décharges :** l'influx reste dans sa zone, puisque les liens ne relient que des fiches d'une même équipe.
- **MVP / priorité 2 :** dans le MVP, la coque est simple (contour et transparence). En priorité 2 viennent les finitions holographiques : reflets irisés selon l'angle, bordure arc-en-ciel froid, effets de matière.

### E — « Abysse glacée » (A + C)

> *Un océan polaire sous la banquise : les idées sont des cristaux vivants qui respirent dans l'eau froide.*

**Ce qui vient de A :** la profondeur bleue, le mouvement lent, les halos doux, le vert d'eau.
**Ce qui vient de C :** le verre givré épais avec sa texture, le cœur en cristal des neurones, les synapses en fibre optique, le bleu glacier.

| Nom | Valeur | Rôle |
|---|---|---|
| Fond polaire | `#07121C` | fond de l'écran |
| Brume | dégradé radial `#0F2233` → `#07121C` | derrière le cerveau |
| Verre givré | `#101A24` à 72 %, plus un voile blanc de 6 % et un givre à 3 % (rendu effectif `#0D1822`) | fond des panneaux |
| Bord de givre | `#FFFFFF` à 14 % | bordure des panneaux |
| Texte / Texte 2 / Discret | `#F4FAFF` / `#B4C7D6` / `#8AA0B2` | textes |
| Accent | `#8FD8FF` | bleu glacier : bouton principal, couleur unie, focus |
| Accent 2 | `#3DFFB5` | vert d'eau : succès, santé du cerveau, série de jours |
| Alerte | `#FF6B8B` | erreurs, suppression |
| Texte sur accent | `#06131C` | texte des boutons pleins |

**8 couleurs d'équipe ou de tag :** `#8FD8FF` glacier · `#3DFFB5` vert d'eau · `#A99BFF` lavande · `#FF8FC8` rose · `#FFE45C` jaune · `#6FB3FF` bleu · `#E2A8FF` lilas · `#C8FF5A` lime. Sans tag : `#C7CDD3` gris clair.

**Polices :** Space Grotesk (titres) · Inter (texte) · IBM Plex Mono (chiffres).

**Composants :**
- **Panneaux :** plaque de verre givré épaisse (C : liseré clair en haut, sombre en bas), flou de 26 px, arrondi 18 px, avec une très légère teinte bleu océan (A).
- **Bouton principal :** fond glacier plein, texte `#06131C`, arrondi 12 px. Au survol, un reflet balaie le bouton (C) et un halo doux apparaît (A).
- **Bouton secondaire :** fond blanc à 8 %, bordure de givre.
- **Champs :** fond `#07121C` à 70 %, bordure blanche à 12 %. Au focus, bordure glacier et halo de 3 px.
- **Chiffres :** IBM Plex Mono 32 px. La santé du cerveau est une jauge fine qui se remplit de vert d'eau. La carte d'activité utilise 5 intensités de glacier.

**Cerveau :**
- **Neurones :** bulles transparentes et douces (A), avec un cœur en cristal à facettes (C) et un halo large.
- **Synapses :** fibres optiques fines (C), qui ondulent très lentement comme dans un courant (A).
- **Neurotransmetteurs :** étincelles nettes (C), à vitesse un peu variable (A).
- **Décharges :** toutes les 4 à 6 secondes. Le cristal s'illumine de l'intérieur (C), puis la lumière se propage en vague douce (A, environ 250 ms par saut).
- **Naissance :** un cristal se forme (C) au centre d'une onde circulaire (A), puis un givre se dissipe.
- **Ambiance :** brume froide en profondeur et neige marine qui tombe très lentement.

### F — « Nexus prismatique » (A + B + C)

> *Le noyau d'un vaisseau : un cerveau de cristal vivant, traversé de lumière prismatique, flotte au cœur de la machine.*

**Ce qui vient de A :** les halos bioluminescents des neurones, le vert menthe du succès, le plancton lumineux.
**Ce qui vient de B :** le fond spatial bleu-violet, la diffraction pendant les décharges, la police Orbitron pour les titres, le violet.
**Ce qui vient de C :** le verre épais et givré des panneaux, le cœur en cristal, les fibres optiques, la précision des chiffres.

| Nom | Valeur | Rôle |
|---|---|---|
| Noyau | `#080716` | fond de l'écran |
| Champ prismatique | dégradé radial `#101B33` → `#160C2C` | derrière le cerveau : bleu au centre, violet sur les bords |
| Verre | `#15132A` à 78 %, plus un givre à 3 % (rendu effectif `#121026`) | fond des panneaux |
| Bord prismatique | dégradé `#7FE3FF` → `#B26BFF` → `#5CFFB0`, à 30 % | bordure des panneaux |
| Texte / Texte 2 / Discret | `#F2F0FF` / `#B7B2DA` / `#8F89B8` | textes |
| Accent | `#7FE3FF` | cyan glace : couleur unie, focus |
| Accent 2 | `#B26BFF` | violet : deuxième couleur du bouton, liens actifs |
| Succès | `#5CFFB0` | santé du cerveau, série de jours |
| Alerte | `#FF5C84` | erreurs, suppression |
| Texte sur accent | `#08061A` | texte des boutons pleins |

**8 couleurs d'équipe ou de tag :** `#7FE3FF` cyan glace · `#B26BFF` violet · `#5CFFB0` menthe · `#FF5CC8` magenta · `#6E8BFF` bleu · `#F0F06A` jaune pâle · `#C8FF5A` lime · `#FFA3C4` rose pâle. Sans tag : `#C3BED0` gris clair.

**Polices :** Orbitron (titres et logo seulement) · Manrope (texte) · JetBrains Mono (chiffres).

**Composants :**
- **Panneaux :** plaque de verre épaisse (C), flou de 24 px, arrondi 20 px. La bordure est prismatique (B), et un liseré clair en haut donne l'épaisseur.
- **Bouton principal :** dégradé `#7FE3FF` → `#B26BFF`, texte `#08061A`, arrondi 14 px. Au survol, un reflet balaie le bouton (C) et un halo apparaît (A).
- **Bouton secondaire :** verre, bordure prismatique, texte « Texte ».
- **Champs :** fond `#080716` à 70 %, bordure violette à 25 %. Au focus, la bordure devient prismatique.
- **Chiffres :** JetBrains Mono 32 px. La santé du cerveau est un anneau menthe. La carte d'activité va du violet sombre au cyan glace.

**Cerveau :**
- **Neurones :** bulles de verre (C), avec un cœur en cristal et un halo bioluminescent large (A). Les reflets sont légèrement irisés (B).
- **Synapses :** fibres optiques nettes (C), avec un dégradé entre les deux couleurs des neurones (B).
- **Neurotransmetteurs :** plancton lumineux (A), qui accélère un peu quand une décharge passe.
- **Décharges :** toutes les 3 à 5 secondes. Le cristal s'illumine (C) avec un halo en étoile (B), puis l'influx se propage (environ 200 ms par saut).
- **Naissance :** un cristal se forme (C) dans un éclat prismatique (B), puis une onde douce (A) réorganise le réseau.
- **Ambiance :** champ d'étoiles lointaines et brume légère en profondeur.

### Lisibilité calculée des mélanges

Mêmes calculs qu'au § 4. Le pire cas teste ici le halo le plus défavorable parmi les deux couleurs d'accent de chaque mélange.

| Couleur | D — fond / panneau / pire | E — fond / panneau / pire | F — fond / panneau / pire |
|---|---|---|---|
| Texte | 18,0 / 15,7 / 12,3 | 17,9 / 17,1 / 13,0 | 17,8 / 16,5 / 13,7 |
| Texte 2 | 10,5 / 9,2 / 7,2 | 10,9 / 10,3 / 7,9 | 9,9 / 9,2 / 7,6 |
| Discret | 7,6 / 6,6 / 5,2 | 7,0 / 6,6 / 5,0 | 6,1 / 5,7 / 4,7 |
| Accent | 13,0 / 11,3 / 8,9 | 12,1 / 11,5 / 8,7 | 13,6 / 12,7 / 10,5 |
| Accent 2 | 8,1 / 7,1 / 5,5 | 14,5 / 13,8 / 10,5 | 6,1 / 5,7 / 4,7 |
| Succès | 15,2 / 13,3 / 10,4 | (= accent 2) | 15,6 / 14,5 / 12,0 |
| Alerte | 7,2 / 6,3 / 4,9 | 6,9 / 6,6 / 5,0 | 6,8 / 6,3 / 5,2 |
| Texte sur bouton principal | 12,5 (cyan) à 7,8 (violet) | 12,0 | 13,6 (cyan) à 6,1 (violet) |
| Couleurs d'équipe / tag sur le fond | 6,1 au minimum | 7,9 au minimum | 6,1 au minimum |

**Conclusion :** dans les 3 mélanges, tous les textes dépassent 4,5:1, même dans le pire cas. Les couleurs d'équipe et de tag dépassent largement 3:1.

**Ce que ces calculs ont changé :** dans D, le violet `#B26BFF` descendait à 4,1:1 dans le pire cas. Pour le texte et le bouton, il est remplacé par un violet plus clair, `#C48DFF`. Le violet `#B26BFF` reste dans la palette des 8 couleurs, où il colore seulement des neurones (le seuil y est de 3:1).

### Comparer les mélanges

| | D — Bioluminescence holographique | E — Abysse glacée | F — Nexus prismatique |
|---|---|---|---|
| Recette | A + B | A + C | A + B + C |
| Ambiance | vivante et spectaculaire | calme, profonde, élégante | technologique, « cœur de vaisseau » |
| Couleurs | cyan + violet | glacier + vert d'eau | cyan glace + violet + menthe |
| Cerveau | méduses irisées | cristaux vivants dans l'eau | cristaux bioluminescents et prismatiques |
| Impression « waouh » | très forte | forte, plus sobre | très forte |
| Risque | beaucoup d'effets à doser | moins de couleurs vives | la plus riche, donc la plus longue à réaliser |
