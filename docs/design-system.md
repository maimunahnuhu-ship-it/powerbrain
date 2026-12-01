# Design system — PowerBrain

> Étape 4 de la méthode. Ce document propose 3 directions visuelles (A, B, C), puis 3 mélanges (D, E, F).
>
> **Direction retenue : D — « Bioluminescence holographique », version finale au § 7**, fixée par la maquette validée [maquette-dashboard.html](maquette-dashboard.html). **En cas de différence, le § 7 et la maquette l'emportent sur tout le reste de ce fichier.** Les §§ 0 à 6 restent ici comme archive du choix. Le **mode clair**, ajouté après le test du prototype, est au **§ 10**.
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

---

## 7. Direction D finale — maquette validée

> **Référence :** [maquette-dashboard.html](maquette-dashboard.html), faite sur Claude Design et validée par Maimunah. Ce fichier est la source de vérité visuelle : **on ne le modifie pas**. Cette section en relève les valeurs. Le fichier dépend du moteur de Claude Design (`support.js`, balises `x-dc`) : il ne s'ouvre pas tel quel dans un navigateur, et l'application refera ces écrans en Next.js.
>
> Les données de la maquette (« Studio Nova », 6 équipes, 72 fiches, « Créé le 25 juillet 2026 », « 128 jours ») sont des **exemples**. Dans l'application, tout est calculé depuis la base. Le bouton « Vue admin / Vue membre · Marketing » sert seulement à la démonstration : dans l'application, la vue dépend du rôle de la personne connectée.

### 7.1 Identité

- **Logo :** un cerveau vu de face. L'hémisphère gauche est fait de **plis** (contour et sillons violets `#C48DFF`, remplissage `rgba(178,107,255,0.14)`). L'hémisphère droit est fait de **circuits** (contour et pistes cyan `#22E6FF`, remplissage `rgba(34,230,255,0.12)`, terminaisons rondes en `#3DFFB5` et `#22E6FF`). Une lueur cyan entoure le tout (`drop-shadow 0 0 7px rgba(34,230,255,0.55)`). Taille dans l'en-tête : 46 px.
- **Nom :** `POWERBRAIN` en Orbitron 900, 22 px, espacement des lettres 0,14 em. « POWER » en `#E8F6FF` ; « BRAIN » en cyan `#22E6FF`, avec une lueur (`text-shadow 0 0 14px rgba(34,230,255,0.7)`).
- **Sous-titre :** `SYSTÈME NEURONAL DE SAVOIR`, en JetBrains Mono 10 px, espacement 0,32 em, couleur `#9DB6C9`.

### 7.2 Polices (Google Fonts)

| Rôle | Police | Graisses | Exemples d'usage |
|---|---|---|---|
| Titres et identité | **Orbitron** | 500 / 700 / 900 | nom POWERBRAIN, « CERVEAU DE … », initiales de l'avatar |
| Titres de blocs | **Space Grotesk** | 500 / 600 / 700 | « Activité », « Sources », titre de la carte d'un neurone, bulle de survol |
| Texte | **Inter** | 400 / 500 / 600 | tout le texte courant, les boutons, les libellés |
| Chiffres et étiquettes techniques | **JetBrains Mono** | 500 / 700 | compteurs, sous-titre du logo, étiquettes en capitales, raccourci « Ctrl K » |

### 7.3 Couleurs de l'interface

> Valeurs du **mode sombre**. Chaque couleur est un token, avec sa valeur en mode clair : voir le **§ 10**.

| Nom | Valeur | Rôle |
|---|---|---|
| Fond | `#02060D` | fond de l'écran |
| Lueur de fond | dégradé radial `rgba(120,90,255,0.10)`, au centre | lumière violette derrière le cerveau |
| Grille | lignes `rgba(120,200,255,0.035)`, tous les 48 px | grille holographique de fond |
| En-tête | `rgba(3,9,18,0.72)`, flou de 12 px, bordure basse `rgba(110,220,255,0.12)` | barre du haut |
| Panneau | `rgba(5,13,25,0.74)`, flou de 16 px | panneaux gauche et droit (rendu effectif `#040B16`) |
| Bord de panneau | `rgba(110,220,255,0.16)` ; bord haut violet `rgba(196,141,255,0.45)` (gauche) ou cyan `rgba(34,230,255,0.45)` (droit) | contour des panneaux |
| Ombre de panneau | `inset 0 1px 0 rgba(255,255,255,0.05)`, `0 24px 60px rgba(0,0,0,0.5)` | reflet en haut et profondeur |
| Tuile | `rgba(12,28,48,0.6)`, bordure `rgba(110,220,255,0.12)` | cases de chiffres |
| Pastille de verre | `rgba(5,13,25,0.7)`, flou de 10 px | légende, sélecteurs, pastille « Actif » |
| Carte d'un neurone | `rgba(5,13,25,0.84)`, bordure et halo de la couleur du lobe | carte ouverte au clic |
| Texte | `#E8F6FF` | texte principal, chiffres |
| Texte 2 | `#A9C0D1` | libellés, dates |
| Texte 3 | `#CFE0EC` | légendes, étiquettes de tags |
| Étiquette | `#9DB6C9` | sous-titre du logo |
| Aide | `#8FA9BC` | textes d'aide, nom de zone, raccourcis |
| Placeholder | `#7E97AB` | texte d'exemple dans les champs |
| Lien | `#7FF0FF` (survol `#C48DFF`) | liens, nombre de liens, étiquette de vue |
| Cyan (accent) | `#22E6FF` | bouton principal, chiffre du jour, BRAIN |
| Violet | `#C48DFF` | chiffre « Jours », « Ce mois-ci », bouton secondaire |
| Violet clair | `#E3CCFF` | texte des boutons violets |
| Vert | `#3DFFB5` | santé du cerveau, série de jours, pastille « Actif » |
| Vert texte | `#8FE8C4` | texte « n fiches isolées » |
| Texte sur cyan | `#021018` | texte du bouton principal |

### 7.4 Palette des 8 lobes

Chaque lobe a **sa couleur fixe**, qu'une équipe y soit ou non. La zone d'une équipe = `Id_Equipe` modulo 8. À l'intérieur d'une zone, les neurones prennent la couleur du lobe, et les synapses la **couleur associée** : paires 0↔1, 2↔3, 4↔5, 6↔7 (`zone XOR 1`).

| Zone | Nom du lobe | Couleur des neurones | Couleur des synapses |
|---|---|---|---|
| 0 | Frontal gauche | `#22E6FF` | `#B26BFF` |
| 1 | Frontal droit | `#B26BFF` | `#22E6FF` |
| 2 | Pariétal gauche | `#3DFFB5` | `#F06BFF` |
| 3 | Pariétal droit | `#F06BFF` | `#3DFFB5` |
| 4 | Temporal gauche | `#5B8CFF` | `#FF6BC1` |
| 5 | Temporal droit | `#FF6BC1` | `#5B8CFF` |
| 6 | Occipital gauche (et moitié gauche du cervelet) | `#9C8BFF` | `#7CFFE4` |
| 7 | Occipital droit (et moitié droite du cervelet) | `#7CFFE4` | `#9C8BFF` |
| — | Tronc cérébral (n'appartient à aucune zone) | `#9FB8CC` | — |

**Couleurs des sources** (panneau Sources) : main (« Écrite ») `#22E6FF`, dictée `#B26BFF`, collé (« Collée ») `#3DFFB5`, vidéo `#F06BFF`.

**Carte d'activité, 5 niveaux :** 0 fiche `rgba(120,180,220,0.08)`, 1 fiche `rgba(178,107,255,0.35)`, 2 fiches `rgba(140,140,255,0.55)`, 3 fiches `rgba(34,230,255,0.75)`, 4 fiches ou plus `#22E6FF`.

### 7.5 Espacements et arrondis

| Élément | Valeur |
|---|---|
| Marges de la page | 20 px en haut, 24 px sur les côtés et en bas |
| Espace entre panneaux | 20 px |
| Intérieur d'un panneau | 20 px de marge, 16 px entre les blocs |
| Espace entre tuiles | 10 px |
| Arrondis | panneau 20 px · carte d'un neurone 18 px · tuile 14 px · bouton et champ 12 px · petit bouton et ligne de liste 10 px · pastille 999 px |
| Largeurs | panneau gauche 300 px (minimum 260), panneau droit 320 px (minimum 260), carte d'un neurone 420 px au maximum |
| Zones cliquables | 44 px de haut au minimum pour les boutons principaux, 36 à 40 px pour les boutons de pastille et les lignes de liste |

### 7.6 Composants

- **En-tête :** logo, nom et sous-titre ; nom de l'organisation dans une pastille (bordure `rgba(110,220,255,0.22)`, texte `#B9CEDD`) ; champ de recherche ; bouton **Dicter** ; bouton **+ Nouvelle fiche** ; avatar.
- **Champ de recherche :** fond `rgba(8,20,36,0.7)`, bordure `rgba(110,220,255,0.2)`, arrondi 12 px, loupe `#7FF0FF`. Placeholder : « Rechercher une fiche, un tag, un contenu… ». Raccourci affiché : « Ctrl K ».
- **Bouton principal :** fond `#22E6FF`, texte `#021018` en 700, arrondi 12 px, halo `0 0 24px rgba(34,230,255,0.45)`.
- **Bouton secondaire (violet) :** fond `rgba(178,107,255,0.12)`, bordure `rgba(196,141,255,0.5)`, texte `#E3CCFF` en 600 (exemples : « Dicter », « Relier à… »).
- **Avatar :** rond de 40 px, fond `#1A0F33`, bordure 2 px `#B26BFF`, initiales en Orbitron 700 12 px `#E3CCFF`.
- **Tuile de chiffre :** valeur en JetBrains Mono 700 24 px, libellé en Inter 12 px `#A9C0D1`.
- **Santé du cerveau :** anneau de 64 px (piste `rgba(61,255,181,0.15)`, arc `#3DFFB5`, épaisseur 6), pourcentage au centre. À côté : « x % des fiches sont reliées » et « n fiches isolées » (`#8FE8C4`). Le tout dans un bloc `rgba(61,255,181,0.06)`, bordure `rgba(61,255,181,0.22)`.
- **Barre de répartition :** une barre de 8 px coupée en segments de la couleur de chaque élément (lueur de 10 px), puis une liste en 2 colonnes : point de couleur, nom, nombre.
- **Sélecteurs en pastille :** un groupe de boutons dans une pastille de verre ; le bouton actif est plein cyan avec un texte `#021018`.
- **Pastille « Actif » :** point vert lumineux, puis « Actif · N neurones · K lobes » (admin) ou « Actif · N neurones · ta zone » (membre).
- **Légende :** une pastille par équipe : point de couleur, nom de l'équipe, nom du lobe en `#8FA9BC`.
- **Bulle de survol** (dessinée sur le cerveau) : fond `rgba(5,13,25,0.9)`, bordure de la couleur du lobe, arrondi 10 px ; titre en Space Grotesk 600 13 px, puis « Équipe · n synapses » en Inter 12 px.
- **Carte d'un neurone** (au clic) : « NEURONE · Équipe » en capitales, couleur du lobe ; titre en Space Grotesk 700 20 px ; étiquettes (#tags, source, nombre de mots, date) ; « n synapses vers : » et la liste des fiches reliées (5 au maximum), chacune précédée d'un petit trait de la couleur des synapses ; boutons **Ouvrir la fiche** (principal) et **Relier à…** (secondaire) ; bouton ✕ de 44 px pour fermer. Pour une fiche sans lien : « Neurone isolé : aucune synapse pour l'instant ».
- **Bloc « Aujourd'hui » :** chiffre du jour en cyan, 34 px, et un mini-histogramme des 14 derniers jours (barres de 7 px ; la barre d'aujourd'hui en cyan plein).
- **Lien d'action en pointillés :** bordure `1px dashed rgba(196,141,255,0.55)`, texte `#E3CCFF`. Exemple : « Relier n neurones isolés → ».

### 7.7 Rendu du cerveau

**Technique.** La maquette dessine le cerveau en **Canvas 2D**, avec sa propre projection 3D en perspective et un mélange additif des couleurs (`lighter`). Elle n'utilise pas de bibliothèque 3D. Toutes les formes sont générées par le code, à partir d'un générateur aléatoire à graine fixe : le cerveau a donc **toujours la même forme**.

**Forme :**
- **2 hémisphères :** deux ellipsoïdes, avec une **fissure** au milieu (pas de point près de x = 0).
- **Coque :** environ 2 000 points par hémisphère, déformés par des ondulations pour imiter les circonvolutions. **Contour hologramme :** chaque point brille d'autant plus qu'il est vu de profil (effet de bord) ; les bords sont donc plus lumineux que le centre. Chaque point prend la couleur de son lobe.
- **Plis (sulci) :** 30 filaments par hémisphère qui serpentent sur la surface, de la couleur du lobe, à 16 % d'opacité.
- **Cervelet :** deux petits ellipsoïdes à l'arrière et en bas, rattachés aux zones 6 et 7.
- **Tronc cérébral :** un cylindre sous le cerveau, en `#9FB8CC`, hors zone.
- **8 lobes :** chaque hémisphère est découpé en frontal, pariétal, temporal et occipital ; zone = lobe × 2 + côté (0 = gauche, 1 = droit).
- **Lobe partagé (vue admin) :** si deux équipes tombent dans la même zone, l'équipe au plus petit id occupe la moitié **avant** du lobe, et l'autre la moitié **arrière**. Un membre voit toujours son lobe entier.

**Neurones :**
- **Vraies fiches :** un halo de la couleur du lobe, un anneau fin et un cœur blanc. Taille : `2,8 + √(nombre de liens) × 1,7` (× la perspective). Ils **respirent** (±8 %).
- **Neurones décoratifs :** 13 par lobe, reliés entre eux par des synapses décoratives, plus petits et plus discrets (42 % d'opacité). Ils sont générés par le code, **sans aucune donnée de la base**, et ne sont ni survolables ni cliquables.
- **Vue admin :** les zones des équipes contiennent les vraies fiches ; les lobes sans équipe contiennent les neurones décoratifs.
- **Vue membre :** tout le cerveau est en couleur. Sa zone est **plus lumineuse** (coque à 125 % contre 55 % pour les autres) et contient ses vraies fiches, cliquables. Les 7 autres lobes sont **décoratifs**. Les 8 lobes ont toujours leur couleur et des neurones : rien ne révèle les autres équipes, pas même leur nombre.

**Couleurs selon le mode (sélecteur « Par équipe / Par tag / Unie ») :**

| Mode | Neurones | Synapses | Coque et plis |
|---|---|---|---|
| Par équipe | couleur du lobe | couleur associée (paire) | couleur du lobe |
| Par tag | couleur du premier tag : palette[(somme des codes des lettres du nom du tag) modulo 8] ; sans tag : `#C3CDD6` | `#CFE9FF` | couleur du lobe (les zones restent visibles) |
| Unie | `#22E6FF` | `#B26BFF` | `#22E6FF` |

**Animations :**
- **Rotation lente automatique** (un tour en 45 s environ). Elle s'arrête 2,5 s après chaque interaction, puis reprend.
- **Tourner à la souris :** glisser pour tourner (horizontal libre, vertical limité à ±69°).
- **Neurotransmetteurs :** une particule lumineuse voyage en continu sur chaque synapse, à vitesse variable.
- **Décharges en étoile :** un neurone relié s'allume au hasard (toutes les 0,24 à 0,72 s) : flash et étoile à 6 branches. L'influx se propage aux voisins sur 2 sauts (environ 0,5 s par saut). 70 influx au maximum en même temps.
- **Décharges décoratives :** dans les lobes décoratifs, un neurone s'allume au hasard toutes les 0,18 à 0,54 s.
- **Survol :** anneau pulsant autour du neurone, et bulle avec le titre.
- **Clic :** le neurone s'allume, son influx part sur 3 sauts, et la carte de la fiche s'ouvre.
- **Mouvement réduit** (`prefers-reduced-motion`) : pas de rotation automatique, pas de particules, pas de respiration ni de décharges. Le cerveau reste affiché et on peut toujours le tourner à la main.

**Commandes autour du cerveau** (ajoutées après la maquette) :
- à côté du sélecteur de couleurs : un filtre **Tag** et, pour l'admin, un filtre **Équipe** (menus déroulants en pastille de verre). Une fiche filtrée disparaît avec ses synapses ; les neurones décoratifs restent ;
- en haut à droite du cerveau : les boutons **Exporter** (accès rapide) et **Agrandir** (plein écran), en pastilles de verre ;
- la phrase d'aide est posée dans une pastille de verre (voir § 7.8).

### 7.8 Lisibilité calculée (valeurs de la maquette)

Ratios WCAG. Le pire cas place le verre sur un halo lumineux (couleur de lobe à 40 % sur le fond), avec la couleur de halo la plus défavorable.

| Texte | Valeur | Panneau | Panneau, pire cas | Tuile | Pastille, pire cas | Carte, pire cas |
|---|---|---|---|---|---|---|
| Texte | `#E8F6FF` | 17,9 | 14,4 | 16,6 | 13,8 | 15,8 |
| Texte 2 | `#A9C0D1` | 10,5 | 8,4 | 9,7 | 8,1 | 9,2 |
| Aide | `#8FA9BC` | 8,0 | 6,5 | 7,5 | 6,2 | 7,1 |
| Placeholder | `#7E97AB` | 6,5 | 5,2 | 6,0 | 5,0 | 5,7 |
| Lien | `#7FF0FF` | 14,8 | 11,9 | 13,8 | 11,4 | 13,1 |
| Violet | `#C48DFF` | 8,1 | 6,5 | 7,5 | 6,2 | 7,1 |
| Vert | `#3DFFB5` | 15,2 | 12,2 | 14,1 | 11,7 | 13,4 |

- Bouton principal (`#021018` sur `#22E6FF`) : 12,7. Bouton violet (`#E3CCFF`) : 11,9.
- Couleurs des lobes sur le fond : de 6,2 (`#B26BFF`) à 16,7 (`#7CFFE4`), toutes au-dessus de 3:1.
- **Point à corriger dans l'application** (la maquette n'est pas modifiée) : la phrase d'aide « Glisse pour tourner autour du cerveau… » est posée directement sur le cerveau, sans fond. Au-dessus d'un halo cyan, son contraste tombe à 3,0:1 (sous le seuil de 4,5:1). Dans l'application, elle aura une pastille de verre, comme la légende.

### 7.9 Ce que la maquette change par rapport au § 6

- Le fond passe de `#050B14` à `#02060D`, avec une grille de 48 px.
- La palette des 8 couleurs devient celle des lobes (§ 7.4) : une couleur fixe par lobe, avec des synapses de la couleur associée.
- Les polices deviennent Orbitron, Space Grotesk, Inter et JetBrains Mono (Sora et Space Mono sont abandonnées).
- Les décharges sont plus fréquentes et en étoile à 6 branches.
- Vue membre : tout le cerveau est coloré, et les 7 autres lobes sont décoratifs (il n'y a plus de silhouette éteinte).

---

## 8. Composants des autres écrans (prototype)

> Ajoutés avec le prototype ([prototype/](../prototype/)). Ils suivent les valeurs du § 7. Source : `prototype/assets/style.css`, repris dans l'application dans `app/globals.css`. Page visuelle : [prototype/design-system.html](../prototype/design-system.html).

### 8.1 Formulaires

| Élément | Style |
|---|---|
| Libellé | Inter 600, 13 px, `#CFE0EC` ; astérisque d'obligation en cyan `#22E6FF` ; « — facultatif » en texte d'aide |
| Champ texte, zone de texte, liste | fond `rgba(8,20,36,0.7)`, bordure `rgba(110,220,255,0.2)`, arrondi 12 px, marge intérieure 11 × 14 px, texte `#E8F6FF`, placeholder `#7E97AB` |
| Focus | bordure `#22E6FF` et halo `0 0 0 3px rgba(34,230,255,0.18)` |
| Erreur | bordure `#FF6A8E`, halo rouge léger ; message sous le champ en `#FF6A8E` 13 px, précédé de « ! » ; `aria-invalid="true"` |
| Lecture seule | texte `#A9C0D1`, fond plus transparent `rgba(8,20,36,0.35)` |
| Aide | `#8FA9BC`, 12 px, sous le champ |
| Saisie de tags | une boîte comme un champ ; chaque tag est une pastille (point de la couleur du tag + nom + ×) ; Entrée ou virgule ajoute, Retour arrière retire le dernier |
| Façon d'écrire (source) | contrôle segmenté **« Écrire / Dicter / Coller »** au-dessus du contenu (bouton choisi = bordure cyan et fond cyan léger, `aria-pressed`). La source n'est pas choisie à la main : elle est **déduite du mode** (vidéo si l'`url_source` est un lien YouTube) et affichée sous le contenu, « Source enregistrée : » suivi du **badge de source** (§ 8.6) |
| Bouton « Dicter » | en mode Dicter, un bouton violet à côté du sélecteur ; pendant la dictée, il devient « Arrêter la dictée » avec un halo violet (« Reprendre la dictée » ensuite) |

### 8.2 Liste de fiches

- **Ligne de fiche :** une tuile (`rgba(12,28,48,0.6)`, arrondi 14 px) avec, à gauche, une barre verticale de 4 px de la couleur du lobe de l'équipe (avec lueur).
- Au centre : le titre (Space Grotesk 600, 16 px), le début du contenu (2 lignes au maximum, `#A9C0D1`) et les tags.
- À droite : le badge de source, l'équipe (vue admin), la date relative, puis le nombre de liens ou le badge « Isolée ».
- **Survol :** bordure cyan à 45 %.
- **Filtres :** recherche, tag, **source**, « Isolées » (case à cocher) et équipe (admin), avec « Effacer les filtres ».
- **Liste vide** et **aucun résultat :** un bloc centré à bordure pointillée `rgba(110,220,255,0.25)`, avec un titre, une phrase d'aide et une action (« Créer ma première fiche » ou « Effacer les filtres »).

### 8.3 Barre latérale des fiches

- Un panneau de verre (bord haut violet), collé en haut à l'écran (`position: sticky`), qui défile tout seul si la liste est longue.
- Chaque tag est un menu dépliable : flèche ▸, point de la couleur du tag, nom, et nombre de fiches en JetBrains Mono `#8FA9BC`.
- Vue admin : un premier niveau par équipe (point de la couleur du lobe, nom en Space Grotesk 14 px).
- La fiche ouverte est mise en évidence : fond `rgba(34,230,255,0.12)` et trait cyan à gauche. Son menu est ouvert automatiquement.

### 8.4 Fenêtres de confirmation

- **Fond :** `rgba(1,4,9,0.72)` avec un flou de 6 px.
- **Fenêtre :** 460 px au maximum, fond `rgba(5,13,25,0.84)`, arrondi 18 px. Bord haut violet, ou **rouge `#FF6A8E` pour une action destructive**.
- **Contenu :** un titre en Space Grotesk 20 px qui est une question (« Supprimer cette fiche ? »), une explication des conséquences (liens supprimés, action définitive), puis les boutons à droite : **Annuler** (fantôme) et l'action (plein cyan, ou plein rouge si elle est destructive).
- **Comportement :** Échap ou un clic sur le fond ferme la fenêtre. Le focus va au premier champ ou au bouton d'action, puis revient au bouton d'origine à la fermeture.
- **Refus** (« Suppression impossible », « Action impossible ») : la même fenêtre, avec un message d'erreur et un seul bouton, « Compris ».

### 8.5 Messages

| Type | Couleurs | Usage |
|---|---|---|
| Erreur | texte `#FFD0DC`, fond `rgba(255,106,142,0.10)`, bordure `rgba(255,106,142,0.5)`, icône « ! » `#FF6A8E` | e-mail inconnu, titre déjà pris, refus |
| Succès | texte `#C9FFEA`, fond `rgba(61,255,181,0.08)`, bordure `rgba(61,255,181,0.45)`, icône « ✓ » `#3DFFB5` | fiche créée, lien créé |
| Info | texte `#CFE0EC`, fond `rgba(34,230,255,0.06)`, bordure `rgba(34,230,255,0.35)`, icône « i » `#22E6FF` | neurone isolé, dictée simulée |

- **Notification (toast) :** le même message, en bas à droite, disparaît après environ 4 s. Il est annoncé aux lecteurs d'écran (`aria-live="polite"`).
- Les messages ne reposent jamais sur la couleur seule : il y a toujours une icône et un texte.

### 8.6 Badges

Police JetBrains Mono 700, 11 px, en capitales, espacée, en pastille avec bordure.

| Badge | Texte | Bordure / fond |
|---|---|---|
| Rôle admin | `#E3CCFF` | `rgba(196,141,255,0.6)` / `rgba(178,107,255,0.14)` |
| Rôle membre | `#CFE0EC` | `rgba(110,220,255,0.3)` / `rgba(110,220,255,0.06)` |
| Source Écrite (main) | `#9FF4FF` | cyan à 50 % / 8 % |
| Source Dictée | `#DCC0FF` | violet `#B26BFF` à 60 % / 10 % |
| Source Collée | `#A6FFDC` | vert `#3DFFB5` à 50 % / 8 % |
| Source Vidéo | `#F8C2FF` | rose `#F06BFF` à 55 % / 8 % |
| Isolée | `#8FE8C4` | vert à 40 % / 6 % |

**Tag :** pastille Inter 12 px, fond `rgba(120,200,255,0.08)`, avec un point de la couleur du tag (calculée depuis son nom, § 7.4).

### 8.7 En-tête, menu de l'avatar, barre de démonstration

- **Navigation :** liens Inter 500 en `#CFE0EC`. Le lien actif est en cyan, avec un fond `rgba(34,230,255,0.10)` et un trait cyan en bas. Les liens admin (Équipes, Membres) sont en violet clair.
- **Menu de l'avatar :** une carte de verre sous l'avatar (nom, e-mail, badge de rôle), puis « Mon profil » et « Se déconnecter ».
- **Barre « PROTOTYPE »** (prototype seulement, pas dans l'application) : une pastille à bordure violette pointillée, en bas à gauche, pour passer de la vue admin à la vue membre et réinitialiser les données.
- **Bouton « ? »** (visite guidée) : le même rond que le bouton soleil/lune (40 px, 44 px sur mobile), avec un « ? » en Space Grotesk cyan, juste à sa gauche. Sur tablette (768 à 1023 px), il passe sur la 2e ligne, avant « Dicter une fiche » ; sur mobile, il devient la ligne « Revoir la visite guidée » du menu burger.

### 8.8 Autres éléments de l'application

- **Écran de chargement :** pendant le chargement d'une page, le texte « Chargement… » (style `muted`, `role="status"`) s'affiche tout de suite dans la zone de la page (`app/(app)/loading.tsx`).
- **Suggestions de liens :** chaque suggestion a deux petits boutons ronds : **✓** (principal cyan, « Relier ») et **✕** (fantôme, « Masquer la suggestion »). La raison s'affiche dessous (point de la couleur du tag, ou « ↳ »).
- **Retirer un lien :** le ✕ d'une fiche reliée ouvre une confirmation légère en ligne : « Retirer ? » avec **Oui** (rouge) et **Non** (fantôme).
- **Recherche dans le cerveau :** sur le Dashboard, une pastille de verre en haut du cerveau indique le nombre de fiches trouvées, avec un ✕ pour effacer ; les neurones trouvés s'illuminent.
- **Mise en valeur d'une équipe (vue admin) :** un clic sur une équipe de la légende rend sa zone plus lumineuse ; l'étiquette du panneau de chiffres devient « Vue admin · département X ».

### 8.9 Visite guidée (Lot 7)

- **Voile :** le reste de l'écran est légèrement assombri avec le token `--backdrop` (à 80 %), dans les deux modes.
- **Zone mise en valeur :** un cadre arrondi (16 px) autour de la zone, contour `--cyan-line` qui pulse doucement vers `--cyan`, et un halo cyan (réglé par `--glow` : fort en sombre, discret en clair). Le cadre glisse d'une zone à l'autre (0,35 s).
- **Bulle :** la même matière que la carte de neurone : fond `--card` en verre (flou 16 px), bordure `--cyan-line`, arrondi 18 px, ombre `--shadow-pop`. En haut, « VISITE GUIDÉE » en JetBrains Mono (style `eyebrow`) et le compteur « 2/6 » ; puis le titre en Space Grotesk 19 px, le texte en Inter 14 px (`--text-2`) ; en bas, « Passer » à gauche (bouton fantôme), « Précédent » et « Suivant » à droite (fantôme, puis principal cyan). Elle apparaît en fondu en remontant de 8 px (0,3 s).
- **Placement :** sur ordinateur et tablette, la bulle (380 px de large) se met sous la zone, sinon au-dessus, sinon à côté ; pour une zone plus grande que l'écran (le cerveau), en bas de la zone. **Sur mobile**, elle prend toute la largeur (12 px de marge) et se place sous la zone visée, sans sortir de l'écran ; ses boutons font 44 px de haut.
- **Moins d'animations** (`prefers-reduced-motion`) : pas de glissement du cadre, pas de pulsation, pas de fondu, et la page défile sans animation.

---

## 9. Responsive : mobile, tablette, ordinateur

L'application fonctionne sur les trois tailles. On la vérifie à **375 px** (mobile), **768 px** (tablette) et **1440 px** (ordinateur).

### 9.1 Les trois tailles

| Taille | Largeur | Dashboard | Navigation | Barre latérale des fiches |
|---|---|---|---|---|
| **Mobile** | moins de 768 px | **une colonne** : le cerveau en haut, sur toute la largeur (environ **55 % de la hauteur de l'écran**), puis le panneau de chiffres, puis le panneau d'activité, l'un sous l'autre | **menu burger** (☰) : la navigation, la recherche, Dicter et + Nouvelle fiche s'ouvrent dans un panneau sous l'en-tête | repliée par défaut, au-dessus de la liste |
| **Tablette** | de 768 à 1199 px | le **cerveau en grand en haut** (environ 60 % de la hauteur), puis les **deux panneaux côte à côte** en dessous | en-tête complet sur deux lignes si besoin | **repliable** (un bouton l'ouvre ou la ferme), repliée par défaut |
| **Ordinateur** | 1200 px et plus | la mise en page de la maquette : chiffres à gauche, cerveau au centre, activité à droite | en-tête complet sur une ligne | toujours ouverte, à gauche |

### 9.2 Règles communes

- **Zones cliquables :** au moins **44 × 44 px** sur mobile (boutons, liens de navigation, cases à cocher, lignes de liste, bouton ✕ des fenêtres).
- **Le cerveau au doigt :**
  - glisser pour tourner ;
  - toucher un neurone pour ouvrir sa carte, puis « Ouvrir la fiche » ;
  - **pas de survol sur mobile** : le titre apparaît dans la carte, pas dans une bulle ;
  - la zone de toucher d'un neurone est plus large au doigt qu'à la souris (environ 26 px au lieu de 16) ;
  - sur le cerveau, le glissement tourne le cerveau. Pour faire défiler la page, on glisse en dehors du cerveau (sur les panneaux).
- **Pas de défilement horizontal de la page :** les tableaux et les listes larges (tableaux Équipes et Membres, arborescence de l'export) défilent **dans leur boîte**, jamais la page entière en largeur. Les textes longs (titres, URL) passent à la ligne ou sont coupés avec « … ».
- **Fenêtres** (confirmation, duplication, refus) : sur mobile, elles prennent **toute la largeur** de l'écran (avec 12 px de marge), et leurs boutons passent l'un sous l'autre si besoin.
- **Formulaires :** sur mobile, les champs sont empilés (un par ligne) et occupent toute la largeur. Les boutons d'action principale prennent toute la largeur.
- **Textes :** pas plus petits que 12 px. Les contrastes du § 7.8 (et du § 10.5 en mode clair) restent valables.
- **Barre « PROTOTYPE »** (prototype seulement) : plus compacte sur mobile.

### 9.3 Points de rupture (CSS)

| Nom | Règle |
|---|---|
| Mobile | `@media (max-width: 767px)` |
| Tablette | `@media (min-width: 768px) and (max-width: 1199px)` |
| Ordinateur | `@media (min-width: 1200px)` |

Dans l'application, ces règles sont écrites en **CSS à classes** dans `app/globals.css` (et non avec les préfixes `md:` / `xl:` de Tailwind).

**Points de rupture secondaires** (ajustements d'un composant, en plus des trois tailles) :

| Largeur | Ce qui change |
|---|---|
| jusqu'à 900 px | l'export passe sur une colonne ; la mise en page avec barre latérale passe sur une colonne |
| jusqu'à 1100 px | sur une fiche, « Connexions » et « Suggestions » passent l'une sous l'autre |
| de 768 à 1023 px | en-tête de tablette : le sous-titre du logo est masqué, la pastille de l'organisation passe sur la 2e ligne |
| jusqu'à 1520 px, et de 1520 à 1919 px | le champ de recherche de l'en-tête se réduit et le raccourci « Ctrl K » est masqué |
| 1920 px et plus | grands écrans : le Dashboard est centré (2 400 px au maximum) avec des marges plus larges |

---

## 10. Mode clair

Le mode sombre (§ 7) reste la direction principale. Le **mode clair** est ajouté après le test du prototype (voir [ecrans.md](ecrans.md), § 6) : même mise en page, mêmes composants, mêmes animations ; seules les couleurs changent.

### 10.1 Les tokens : une couleur = une variable

- **Toutes les couleurs de l'interface sont des variables CSS (tokens)**, définies **une seule fois** : dans `prototype/assets/style.css` pour le prototype, et dans **`app/globals.css`** pour l'application :
  - `:root { … }` : valeurs du **mode sombre** (par défaut) ;
  - `:root[data-theme="light"] { … }` : valeurs du **mode clair**.
- **Aucune couleur n'est écrite en dur dans un composant** : ni dans le CSS, ni dans le HTML, ni dans le JavaScript. Un composant écrit `var(--text)`, `var(--lobe-3)`… jamais `#E8F6FF`.
- Pour une couleur avec de la transparence, on mélange un token avec du transparent : `color-mix(in srgb, var(--cyan) 45%, transparent)`. La transparence suit donc le mode tout seul.
- Les halos colorés (points de tag, barres de répartition, carte d'un neurone) passent par le token `--glow` : 100 % en sombre, 30 % en clair.
- Le cerveau (Canvas 2D) ne lit pas le CSS directement : le code lit la valeur des tokens au démarrage (`getComputedStyle`), et les relit quand on change de mode.
- **Autres tokens de l'application** (`app/globals.css`, hors couleurs) :
  - arrondis : `--r-panel` (20 px), `--r-card` (18 px), `--r-tile` (14 px), `--r-btn` (12 px), `--r-small` (10 px) ;
  - polices : `--font-title` (Orbitron), `--font-head` (Space Grotesk), `--font-text` (Inter), `--font-mono` (JetBrains Mono) ;
  - `--h-entete` : hauteur de l'en-tête (61 px sur mobile, 122 px à partir de 768 px), pour placer les éléments collés en haut ;
  - le **pont shadcn/ui** : `--color-background`, `--color-primary`, `--color-border`… et `--radius-*` renvoient vers les tokens ci-dessus, pour que les composants shadcn suivent les deux modes.
- La carte d'activité utilise `--heat-0` à `--heat-4`, calculés à partir des tokens (`--line-base`, `--violet-deep`, `--lobe-6`, `--cyan`) : elle suit le mode sans valeur à part.

### 10.2 Choisir le mode

- **Par défaut**, l'application suit le **réglage de l'ordinateur ou du téléphone** (`prefers-color-scheme`). Si ce réglage change pendant la visite, l'écran suit.
- Un **bouton soleil/lune** dans l'en-tête, à gauche de l'avatar, permet de choisir. En mode sombre, il montre un **soleil** (« Passer en mode clair ») ; en mode clair, une **lune** (« Passer en mode sombre »). Il fait 40 px (44 px sur mobile) et reste visible sur mobile, hors du menu burger.
- Sur les écrans sans en-tête (Connexion, Inscription, Bienvenue), le bouton flotte en haut à droite. Sur le cerveau plein écran, il est à côté de « Réduire ».
- **Le choix est gardé dans le navigateur** (`localStorage`, clé `pb-theme`). Il n'est pas enregistré en base : rien ne change dans le modèle.
- Pour éviter un éclair de la mauvaise couleur au chargement, un petit script placé dans le `<head>` pose `data-theme` sur `<html>` **avant** l'affichage (`prototype/assets/theme.js`). Dans l'application Next.js, on fera pareil : un script dans le `<head>` du layout racine, et `suppressHydrationWarning` sur `<html>`.

### 10.3 Palette claire

Fond clair légèrement bleuté (`#EEF3FA`), panneaux en verre blanc, et une **version plus foncée de chaque couleur néon** pour rester lisible sur fond clair. Les 8 couleurs de lobes gardent leur teinte ; seule leur luminosité baisse, jusqu'à dépasser 4,5:1 sur le fond.

**Surfaces**

| Token | Rôle | Sombre | Clair |
|---|---|---|---|
| `--bg` | fond de l'écran | `#02060D` | `#EEF3FA` |
| `--bg-glow` | lueur derrière le cerveau | `rgba(120, 90, 255, 0.10)` | `rgba(120, 90, 255, 0.07)` |
| `--grid-line` | grille de 48 px | `rgba(120, 200, 255, 0.035)` | `rgba(20, 60, 110, 0.05)` |
| `--header` | en-tête (verre, flou 12 px) | `rgba(3, 9, 18, 0.72)` | `rgba(255, 255, 255, 0.8)` |
| `--header-border` | bordure basse de l'en-tête | `rgba(110, 220, 255, 0.12)` | `rgba(20, 60, 110, 0.12)` |
| `--panel` | panneau de verre (flou 16 px) | `rgba(5, 13, 25, 0.74)` | `rgba(255, 255, 255, 0.74)` |
| `--panel-border` | bord de panneau | `rgba(110, 220, 255, 0.16)` | `rgba(20, 60, 110, 0.12)` |
| `--panel-top` | bord haut cyan | `rgba(34, 230, 255, 0.45)` | `rgba(0, 112, 126, 0.5)` |
| `--panel-top-violet` | bord haut violet | `rgba(196, 141, 255, 0.45)` | `rgba(136, 25, 255, 0.4)` |
| `--panel-inset` | reflet en haut du panneau | `rgba(255, 255, 255, 0.05)` | `rgba(255, 255, 255, 0.9)` |
| `--shadow` | ombre des panneaux | `0 24px 60px rgba(0, 0, 0, 0.5)` | `0 16px 40px rgba(30, 60, 110, 0.10)` |
| `--shadow-pop` | ombre des menus, fenêtres, notifications | `0 30px 80px rgba(0, 0, 0, 0.6)` | `0 24px 60px rgba(30, 60, 110, 0.20)` |
| `--tile` | tuile (cases de chiffres, lignes de liste) | `rgba(12, 28, 48, 0.6)` | `rgba(232, 239, 248, 0.8)` |
| `--tile-border` | bord de tuile | `rgba(110, 220, 255, 0.12)` | `rgba(20, 60, 110, 0.10)` |
| `--tile-hover` | tuile au survol | `rgba(12, 28, 48, 0.85)` | `rgba(222, 232, 246, 1)` |
| `--glass` | pastille de verre | `rgba(5, 13, 25, 0.7)` | `rgba(255, 255, 255, 0.78)` |
| `--glass-border` | bord de pastille | `rgba(110, 220, 255, 0.18)` | `rgba(20, 60, 110, 0.14)` |
| `--card` | carte d'un neurone, menu, fenêtre | `rgba(5, 13, 25, 0.84)` | `rgba(255, 255, 255, 0.94)` |
| `--field` | champ de saisie | `rgba(8, 20, 36, 0.7)` | `rgba(255, 255, 255, 0.92)` |
| `--field-border` | bord de champ | `rgba(110, 220, 255, 0.2)` | `rgba(20, 60, 110, 0.24)` |
| `--field-readonly` | champ en lecture seule | `rgba(8, 20, 36, 0.35)` | `rgba(226, 234, 244, 0.8)` |
| `--code-bg` | arborescence de l'export | `rgba(2, 6, 13, 0.6)` | `rgba(232, 239, 248, 0.9)` |
| `--option-bg` | options des menus déroulants | `#06101C` | `#FFFFFF` |
| `--line-base` | couleur de base des traits fins (mélangée avec de la transparence) | `#6EDCFF` | `#143C6E` |
| `--line` | bordure des boutons fantômes et du bouton soleil/lune | `rgba(110, 220, 255, 0.22)` | `rgba(20, 60, 110, 0.24)` |
| `--hover` | fond au survol | `rgba(110, 220, 255, 0.08)` | `rgba(0, 112, 126, 0.07)` |
| `--backdrop` | voile derrière une fenêtre | `rgba(1, 4, 9, 0.72)` | `rgba(20, 35, 60, 0.35)` |
| `--demo-bg` | barre PROTOTYPE | `rgba(5, 13, 25, 0.9)` | `rgba(255, 255, 255, 0.94)` |
| `--avatar-bg` | fond de l'avatar | `#1A0F33` | `#F1E6FF` |

**Textes**

| Token | Rôle | Sombre | Clair |
|---|---|---|---|
| `--text` | texte principal, chiffres | `#E8F6FF` | `#0A1828` |
| `--text-2` | libellés, dates | `#A9C0D1` | `#3B5167` |
| `--text-3` | légendes, étiquettes de tags, navigation | `#CFE0EC` | `#1E3449` |
| `--label` | sous-titre du logo | `#9DB6C9` | `#425B73` |
| `--help` | aides, nom de zone, raccourcis | `#8FA9BC` | `#465D74` |
| `--placeholder` | texte d'exemple dans les champs | `#7E97AB` | `#566C82` |
| `--link` | liens, loupe, « Agrandir » | `#7FF0FF` | `#00677A` |
| `--org-text` | nom de l'organisation | `#B9CEDD` | `#2E4760` |

**Accents et messages**

| Token | Rôle | Sombre | Clair |
|---|---|---|---|
| `--cyan` | bouton principal, focus, chiffre du jour, BRAIN | `#22E6FF` | `#00707E` |
| `--on-cyan` | texte sur le bouton principal | `#021018` | `#FFFFFF` |
| `--cyan-soft` | fond du lien de navigation actif | `rgba(34, 230, 255, 0.10)` | `rgba(0, 112, 126, 0.10)` |
| `--cyan-line` | bordure cyan (survol) | `rgba(34, 230, 255, 0.45)` | `rgba(0, 112, 126, 0.45)` |
| `--focus-ring` | halo de focus des champs | `rgba(34, 230, 255, 0.18)` | `rgba(0, 112, 126, 0.22)` |
| `--glow-primary` | halo du bouton principal | `0 0 24px rgba(34, 230, 255, 0.45)` | `0 4px 14px rgba(0, 112, 126, 0.25)` |
| `--glow-primary-hover` | halo du bouton principal au survol | `0 0 32px rgba(34, 230, 255, 0.7)` | `0 6px 20px rgba(0, 112, 126, 0.35)` |
| `--violet` | chiffres « Jours », « Ce mois-ci », survol des liens | `#C48DFF` | `#7A22E6` |
| `--violet-light` | texte des boutons violets, liens admin | `#E3CCFF` | `#6A1FC9` |
| `--violet-deep` | bordure de l'avatar | `#B26BFF` | `#8819FF` |
| `--violet-soft` | fond violet léger | `rgba(178, 107, 255, 0.12)` | `rgba(136, 25, 255, 0.08)` |
| `--violet-line` | bordure violette | `rgba(196, 141, 255, 0.5)` | `rgba(136, 25, 255, 0.45)` |
| `--green` | santé du cerveau, série, pastille « Actif » | `#3DFFB5` | `#007548` |
| `--green-text` | texte « n fiches isolées » | `#8FE8C4` | `#00663F` |
| `--green-soft` | fond du bloc Santé | `rgba(61, 255, 181, 0.07)` | `rgba(0, 117, 72, 0.07)` |
| `--green-line` | bordure verte | `rgba(61, 255, 181, 0.4)` | `rgba(0, 117, 72, 0.4)` |
| `--success-text` | texte d'un message de succès | `#C9FFEA` | `#005C38` |
| `--danger` | alerte, bouton Supprimer | `#FF6A8E` | `#C0003E` |
| `--danger-text` | texte d'un message d'erreur | `#FFD0DC` | `#8A002C` |
| `--on-danger` | texte sur le bouton rouge plein | `#1A0309` | `#FFFFFF` |
| `--danger-bg` | fond d'un message d'erreur | `rgba(255, 106, 142, 0.10)` | `rgba(192, 0, 62, 0.07)` |
| `--danger-line` | bordure rouge | `rgba(255, 106, 142, 0.55)` | `rgba(192, 0, 62, 0.5)` |

**Lobes et sources**

| Token | Rôle | Sombre | Clair |
|---|---|---|---|
| `--lobe-0` | Frontal gauche · source Écrite | `#22E6FF` | `#00707E` |
| `--lobe-1` | Frontal droit · source Dictée | `#B26BFF` | `#8819FF` |
| `--lobe-2` | Pariétal gauche · source Collée | `#3DFFB5` | `#007548` |
| `--lobe-3` | Pariétal droit · source Vidéo | `#F06BFF` | `#AE00C2` |
| `--lobe-4` | Temporal gauche | `#5B8CFF` | `#0751FF` |
| `--lobe-5` | Temporal droit | `#FF6BC1` | `#C40072` |
| `--lobe-6` | Occipital gauche | `#9C8BFF` | `#5B3EFF` |
| `--lobe-7` | Occipital droit | `#7CFFE4` | `#00725A` |
| `--lobe-text-0` | texte du badge source Écrite | `#9FF4FF` | `#00616D` |
| `--lobe-text-1` | texte du badge source Dictée | `#DCC0FF` | `#7414E0` |
| `--lobe-text-2` | texte du badge source Collée | `#A6FFDC` | `#00663F` |
| `--lobe-text-3` | texte du badge source Vidéo | `#F8C2FF` | `#9A00AC` |
| `--no-tag` | fiches sans tag | `#C3CDD6` | `#66778A` |
| `--off-zone` | point « 7 autres lobes » (vue membre) | `#6F86A0` | `#8A9BAE` |

**Cerveau 3D**

| Token | Rôle | Sombre | Clair |
|---|---|---|---|
| `--brain-stem` | tronc cérébral | `#9FB8CC` | `#6E8396` |
| `--brain-tag-syn` | synapses en mode « Par tag » | `#CFE9FF` | `#4A6580` |
| `--brain-core` | cœur des neurones, décharges | `#FFFFFF` | `#FFFFFF` |
| `--brain-halo` | lueur violette derrière le cerveau | `#785AFF` | `#785AFF` |
| `--brain-tip` | fond de la bulle de survol | `#050D19` | `#FFFFFF` |
| `--brain-blend` | mélange des couleurs : additif en sombre, normal en clair | `lighter` | `source-over` |
| `--brain-glow` | force des halos | `1` | `0.5` |
| `--brain-shell-size` | taille des points de la coque | `1` | `0.7` |
| `--brain-shell-alpha` | opacité de la coque et des plis | `1` | `1.7` |
| `--brain-shadow` | ombre sous le cerveau et sous chaque neurone | `transparent` | `rgba(20, 40, 80, 0.12)` |
| `--glow` | force des halos autour des points de couleur (CSS) | `100%` | `30%` |
| `--text-glow` | lueur de « BRAIN » | `0 0 14px rgba(34, 230, 255, 0.7)` | `none` |
| `--logo-glow` | lueur du logo | `drop-shadow(0 0 7px rgba(34, 230, 255, 0.55))` | `none` |

### 10.4 Le cerveau 3D en mode clair

Même forme, mêmes neurones, mêmes animations (rotation, neurotransmetteurs, décharges, respiration, mouvement réduit). Ce qui change :

| | Mode sombre | Mode clair |
|---|---|---|
| Mélange des couleurs | **additif** (`lighter`) : la lumière s'ajoute | **normal** (`source-over`) : pas d'effet additif |
| Couleurs | néons (§ 7.4) | **couleurs profondes** (`--lobe-0` à `--lobe-7` en clair) |
| Halos des neurones et des particules | pleine force | **plus doux** (`--brain-glow` : 50 %) |
| Coque et plis | points lumineux | **coque fine et foncée** : points 30 % plus petits, plus opaques (`--brain-shell-size`, `--brain-shell-alpha`) |
| Ombres | aucune | **ombres légères** : une ombre au sol sous le cerveau et une petite ombre sous chaque neurone (`--brain-shadow`) |
| Bulle de survol | fond sombre, texte clair | fond blanc, texte `--text` |

### 10.5 Lisibilité calculée

Ratios WCAG, recalculés à partir des tokens. « Fond » : sur `--bg`. « Pire » : la surface la plus défavorable parmi le fond, le panneau et la tuile (pour l'indication de champ : sur le champ). **Seuil : 4,5:1. Tous les textes le dépassent dans les deux modes** (le plus faible : 5,1:1 en clair, 5,6:1 en sombre).

| Rôle | Token | Sombre | Contraste (fond / pire) | Clair | Contraste (fond / pire) |
|---|---|---|---|---|---|
| Texte | `--text` | `#E8F6FF` | 18,4 / 16,6 | `#0A1828` | 16,0 / 15,8 |
| Texte 2 | `--text-2` | `#A9C0D1` | 10,8 / 9,7 | `#3B5167` | 7,4 / 7,3 |
| Texte 3 | `--text-3` | `#CFE0EC` | 15,0 / 13,5 | `#1E3449` | 11,5 / 11,3 |
| Libellé | `--label` | `#9DB6C9` | 9,6 / 8,7 | `#425B73` | 6,3 / 6,2 |
| Aide | `--help` | `#8FA9BC` | 8,3 / 7,5 | `#465D74` | 6,1 / 6,0 |
| Indication de champ | `--placeholder` | `#7E97AB` | 6,7 / 6,2 | `#566C82` | 4,9 / 5,4 |
| Lien | `--link` | `#7FF0FF` | 15,3 / 13,8 | `#00677A` | 5,8 / 5,8 |
| Cyan (texte accent) | `--cyan` | `#22E6FF` | 13,4 / 12,0 | `#00707E` | 5,2 / 5,1 |
| Violet | `--violet` | `#C48DFF` | 8,3 / 7,5 | `#7A22E6` | 5,9 / 5,8 |
| Violet clair | `--violet-light` | `#E3CCFF` | 13,9 / 12,5 | `#6A1FC9` | 7,1 / 7,0 |
| Vert texte | `--green-text` | `#8FE8C4` | 14,0 / 12,6 | `#00663F` | 6,3 / 6,2 |
| Alerte | `--danger` | `#FF6A8E` | 7,4 / 6,7 | `#C0003E` | 5,7 / 5,6 |
| Texte d'erreur | `--danger-text` | `#FFD0DC` | 14,8 / 13,3 | `#8A002C` | 8,9 / 8,8 |
| Texte de succès | `--success-text` | `#C9FFEA` | 18,3 / 16,5 | `#005C38` | 7,3 / 7,2 |
| Nom de l'organisation | `--org-text` | `#B9CEDD` | 12,5 / 11,3 | `#2E4760` | 8,6 / 8,5 |
| Lobe 0 | `--lobe-0` | `#22E6FF` | 13,4 / 12,0 | `#00707E` | 5,2 / 5,1 |
| Lobe 1 | `--lobe-1` | `#B26BFF` | 6,2 / 5,6 | `#8819FF` | 5,2 / 5,1 |
| Lobe 2 | `--lobe-2` | `#3DFFB5` | 15,6 / 14,1 | `#007548` | 5,2 / 5,1 |
| Lobe 3 | `--lobe-3` | `#F06BFF` | 8,0 / 7,2 | `#AE00C2` | 5,3 / 5,2 |
| Lobe 4 | `--lobe-4` | `#5B8CFF` | 6,4 / 5,8 | `#0751FF` | 5,2 / 5,1 |
| Lobe 5 | `--lobe-5` | `#FF6BC1` | 7,9 / 7,1 | `#C40072` | 5,2 / 5,2 |
| Lobe 6 | `--lobe-6` | `#9C8BFF` | 7,3 / 6,6 | `#5B3EFF` | 5,3 / 5,2 |
| Lobe 7 | `--lobe-7` | `#7CFFE4` | 16,7 / 15,1 | `#00725A` | 5,3 / 5,2 |
| Badge source 0 | `--lobe-text-0` | `#9FF4FF` | 16,3 / 14,7 | `#00616D` | 6,4 / 6,3 |
| Badge source 1 | `--lobe-text-1` | `#DCC0FF` | 12,6 / 11,3 | `#7414E0` | 6,5 / 6,4 |
| Badge source 2 | `--lobe-text-2` | `#A6FFDC` | 17,4 / 15,6 | `#00663F` | 6,3 / 6,2 |
| Badge source 3 | `--lobe-text-3` | `#F8C2FF` | 13,7 / 12,3 | `#9A00AC` | 6,3 / 6,3 |

- Bouton principal : 12,7:1 en sombre (`#021018` sur `#22E6FF`), 5,8:1 en clair (`#FFFFFF` sur `#00707E`).
- Bouton rouge plein : 7,3:1 en sombre, 6,3:1 en clair.
- **Vérifié aussi dans le prototype :** un script a mesuré le contraste de **chaque texte affiché** sur son vrai fond, sur les 15 écrans, dans les deux modes : aucun sous 4,5:1.
