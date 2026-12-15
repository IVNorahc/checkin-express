# Design system — Check-in Express

Direction : SaaS premium, bleu et blanc, minimaliste, formes organiques et sphères en dégradé, animations douces.

## Architecture en 3 couches

```
src/styles/tokens.css      ← 1. Valeurs (variables CSS) — source de vérité
tailwind.config.js         ← 2. Exposition en classes Tailwind (bg-primary, text-h1, rounded-card…)
src/components/ui/*        ← 3. Composants, qui n'utilisent que ces classes
```

`src/design/tokens.ts` est le miroir JavaScript des couleurs. Il sert uniquement là où le CSS ne s'applique pas : le canvas de la caméra, les graphiques Recharts, les attributs SVG et le HTML ouvert dans une autre fenêtre. **Si vous changez une couleur dans `tokens.css`, reportez-la dans `tokens.ts`.**

**Règle :** aucune couleur en hexadécimal dans les pages. Utilisez une classe (`text-muted`), `cssVar('primary')` dans un style inline, ou `palette.primary` en dernier recours.

## Couleurs

| Rôle | Classe | Valeur |
|---|---|---|
| Primaire | `primary` | #1853B5 |
| Primaire foncé (survol) | `primary-dark` | #10418F |
| Primaire clair (dégradés) | `primary-light` | #3679D5 |
| Fond teinté | `primary-soft` | #EAF1FB |
| Fond de page | `canvas` | #F7F8FC |
| Surface (cartes) | `surface` / `surface-muted` | #FFFFFF / #F1F4F9 |
| Bordures | `line` / `line-strong` | #E8EDF5 / #D5DDEA |
| Texte principal | `ink` | #172033 |
| Texte secondaire | `muted` | #5B6680 |
| Placeholder, métadonnées | `subtle` | #8A94A8 |
| Succès | `success` / `success-soft` | #15803D / #E8F5EC |
| Avertissement | `warning` / `warning-soft` | #B45309 / #FEF4E6 |
| Erreur | `danger` / `danger-soft` | #C62828 / #FDECEC |
| Information | `info` / `info-soft` | #0E7490 / #E6F4F8 |
| Désactivé | `disabled` / `disabled-fg` | #EEF1F6 / #A0AABB |

Toutes ces classes acceptent l'opacité : `bg-primary/10`, `border-danger/30`.

## Typographie

- **Textes :** Inter (`font-sans`).
- **Titres :** Plus Jakarta Sans (`font-display`), appliquée automatiquement à `h1` à `h4`.

| Classe | Taille / interligne | Graisse | Usage |
|---|---|---|---|
| `text-display` | 36 → 56 px (fluide) / 1.08 | 800 | Hero de la landing |
| `text-h1` | 30 / 36 px | 700 | Titre de page |
| `text-h2` | 24 / 32 px | 700 | Titre de section |
| `text-h3` | 20 / 28 px | 600 | Titre de modale, de bloc |
| `text-h4` | 17 / 24 px | 600 | Titre de carte |
| `text-body-lg` | 18 / 28 px | 400 | Introduction |
| `text-body` | 16 / 26 px | 400 | Texte courant |
| `text-body-sm` | 14 / 22 px | 400–600 | Interface, champs, boutons |
| `text-caption` | 12 / 18 px | 400–600 | Aide, métadonnées |
| `text-overline` | 11 / 16 px, espacé | 600 | En-têtes de tableau, sur-titres (avec `uppercase`) |

## Formes, ombres, mouvement

- **Rayons :**
  - `rounded-control` (12 px) : boutons, champs, menus ;
  - `rounded-card` (16 px) : cartes, tableaux ;
  - `rounded-modal` (20 px) : modales ;
  - `rounded-full` : badges, avatars.
- **Ombres :** teintées encre, jamais en noir pur.
  - `shadow-xs` : champs ;
  - `shadow-sm` : cartes ;
  - `shadow-md` : survol ;
  - `shadow-lg` : menus, notifications ;
  - `shadow-xl` : modales ;
  - `shadow-primary` : halo bleu au survol des boutons principaux.
- **Espacements :** échelle Tailwind (4 px).
  - Dans une carte : `p-5 sm:p-6`.
  - Entre deux cartes : `gap-4` à `gap-6`.
  - Page : `PageContainer`.
- **Mouvement :**
  - Courbe `ease-smooth` ; durées `duration-fast` (150 ms), `duration-base` (200 ms), `duration-slow` (320 ms).
  - Côté framer-motion : `motionTokens`.
  - Animations disponibles : `animate-fade-in`, `animate-slide-up`, `animate-scale-in`, `animate-float`, `animate-shimmer`.
  - Quand l'utilisateur active « réduire les animations », les animations décoratives sont coupées.
- **Focus :** anneau primaire visible au clavier sur tous les éléments interactifs (`focusRing`).

## Composants (`import { … } from '../components/ui'`)

| Composant | Props principales |
|---|---|
| `Button` | `variant` primary · secondary · soft · ghost · danger, `size` sm · md · lg, `icon`, `iconRight`, `loading`, `fullWidth` |
| `buttonClasses()` | Applique le style d'un bouton à un lien `<a>` |
| `Input`, `Textarea` | `label`, `hint`, `error`, `leftIcon`, `rightSlot`, `size` |
| `Select` | Sélecteur natif stylé : `options` ou `<option>` en enfants, `placeholder` |
| `Checkbox` | `label`, `description`, `error` |
| `Field` | Libellé, aide et erreur pour envelopper un champ sur mesure |
| `Dropdown` | Menu d'actions accessible au clavier : `trigger`, `items` (avec `separator`, `danger`) |
| `Card` | `title`, `description`, `icon`, `action`, `footer`, `variant` default · elevated · muted · outline, `padding`, `hoverable` |
| `StatCard` | `label`, `value`, `icon`, `tone`, `trend`, `loading` |
| `Badge` | `tone` neutral · primary · success · warning · danger · info, `variant` soft · solid · outline, `dot`, `icon` |
| `Table`, `THead`, `TBody`, `TR`, `TH`, `TD` | Défilement horizontal sur mobile, survol des lignes, `align` |
| `Modal` | `open`, `onClose`, `title`, `description`, `footer`, `size`, `dismissible`. S'ouvre depuis le bas sur mobile. |
| `useToast()` | `toast.success()`, `error()`, `warning()`, `info()`. Fournisseur déjà monté dans `main.tsx`. |
| `Tooltip` | `content`, `side` (survol et focus clavier) |
| `Pagination` | `page`, `pageCount`, `onPageChange`, `pageSize` + `total` facultatifs |
| `Spinner`, `Skeleton`, `LoadingState` | États de chargement |
| `EmptyState` | `title`, `description`, `illustration`, `action` |
| `PageHeader`, `PageContainer` | En-tête de page (`eyebrow`, `actions`) et conteneur standard |
| `Sphere`, `Blob` | Décors de l'identité (sphère en dégradé, forme organique). Purement décoratifs. |

Les variantes communes sont définies une seule fois dans `components/ui/styles.ts` : boutons, champs, tons, surfaces et focus.

## Faire évoluer le système

- **Changer une couleur, un rayon ou une ombre :** modifiez `tokens.css` et, pour une couleur, `tokens.ts`.
- **Ajouter un ton :** ajoutez la variable dans `tokens.css`, la couleur dans `tailwind.config.js`, puis une entrée dans `toneSoft`, `toneSolid`, `toneOutline` et `toneDot`.
- **Ajouter un composant :** n'utilisez que des classes de tokens et réutilisez les recettes de `styles.ts`, puis exportez-le dans `components/ui/index.ts`.

## Univers graphique (`components/ui/Decor.tsx`)

| Élément | Rôle |
|---|---|
| `Sphere` | Sphère en volume : dégradé radial, ombre propre, reflet, lumière réfléchie. Tons `primary`, `light`, `glass`, `deep`. Options `float` et `groundShadow`. |
| `Ring` / `Disc` | Cercles partiellement visibles : anneau fin ou halo dégradé. |
| `Blob` | Forme organique en dégradé. |
| `CurveEdge` | Bord en vague asymétrique pour découper un panneau, sur le côté (`right`) ou en bas (`bottom`). |
| `BrandPanel` | Grande surface bleue en dégradé, angles asymétriques, décor selon `intensity`. |
| `Backdrop` | Calque décoratif de section sur fond clair, selon `intensity`. |

**Intensité par type de page**

| Pages | Intensité | Mise en œuvre |
|---|---|---|
| Authentification (connexion, inscription, configuration, confirmation) | `expressive` | `AuthShell` : panneau bleu plein écran à gauche sur desktop, bandeau compact sur mobile |
| Landing | `visible` | `Backdrop` sur le hero, sphères autour de l'illustration, `BrandPanel` pour l'appel à l'action final |
| Tableau de bord | `subtle` | Bandeau hôtel en `BrandPanel` (un anneau, une petite sphère hors des boutons) |
| Gestion (historique, fiches, paramètres, support, aide, admin) | aucune | Priorité à la lisibilité |
| Graphiques | — | `design/chartTheme.tsx` : grille horizontale, axes sans trait, dégradé de marque, infobulle unifiée. Aucun décor dans les graphiques. |
| Barre latérale | minimale | Halo et anneau partiel très atténués |

**Règles**

- Un décor ne masque jamais le contenu : il est placé dans un parent `relative isolate`, en `-z-10`.
- Un décor n'est jamais cliquable (`pointer-events-none`) et reste invisible pour les lecteurs d'écran (`aria-hidden`).
- Uniquement du CSS et du SVG : aucune image, aucun moteur 3D. Seules des transformations sont animées, et elles s'arrêtent si l'utilisateur active « réduire les animations ».
- Sur mobile, les grands éléments sont masqués (`hidden sm:block`, `lg:block`) ; le bandeau d'authentification mesure environ 9 rem.

## Animations et micro-interactions

Principes : `transform` et `opacity` uniquement, aucune animation qui décale la mise en page,
rien d'animé « pour animer ». Durées : `motionTokens` (JS) / `duration-fast|base|slow` (CSS),
courbe `ease-smooth`.

| Besoin | Outil |
| --- | --- |
| Transition de page | `App.tsx` (fondu global, `Routes location` figée pendant la sortie) et `Layout.tsx` (fondu + léger glissement du contenu) |
| Grille d'indicateurs qui entre progressivement | classe CSS `stagger` sur le conteneur |
| Chiffre qui compte / se met à jour | `<AnimatedNumber value={n} />` (intégré à `StatCard`) |
| Graphiques | `chartTheme.bar` / `chartTheme.area` portent la durée et la courbe d'entrée |
| Modale, menu, notification, tiroir | déjà animés dans `Modal`, `Dropdown`, `Toast`, `Layout` |
| Survol | boutons primaires (−1 px), cartes `hoverable` ; `hover:` n'existe que sur les appareils qui survolent (`hoverOnlyWhenSupported`) |
| Décor | sphères `float`, blobs `drift` (28 s), halo `glow`, reflet `sheen` des panneaux de marque |

Garde-fous :
- `MotionConfig reducedMotion="user"` (main.tsx) : framer-motion coupe les déplacements si l'OS le demande ;
  `index.css` arrête toutes les animations CSS décoratives dans ce cas.
- Mobile et écrans tactiles : aucune animation décorative permanente (`index.css`).
- `.stagger` utilise `animation-fill-mode: backwards` pour ne pas bloquer les effets de survol après l'entrée.
