---
name: Ref de Zinzin
description: La bibliothèque des références internet francophones, écrite par la communauté.
colors:
  creme: "#edf1e8"
  sauge: "#d7dbd2"
  encre: "#141414"
  corail: "#ed6a5a"
  beurre: "#f4f1bb"
  teal: "#9bc1bc"
  prune: "#5d576b"
  lavande: "#b6a6fe"
  neon: "#6f4bff"
  neon-ocean: "#00b3ff"
  neon-end: "#a855f7"
  or: "#f5a524"
typography:
  display:
    fontFamily: "PPRader, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 10vw, 5rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "PPRader, system-ui, sans-serif"
    fontSize: "clamp(2rem, 8vw, 4rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  subhead:
    fontFamily: "PPRader, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 5vw, 2rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  title:
    fontFamily: "PPRader, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Satoshi, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Supply Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  full: "9999px"
components:
  button-brand:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "44px"
  button-brand-secondary:
    backgroundColor: "#ffffff"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.creme}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  tag-type:
    backgroundColor: "{colors.corail}"
    textColor: "{colors.encre}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  tag-origine:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.encre}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  tag-vibe:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.encre}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 10px"
  input:
    backgroundColor: "transparent"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "4px 12px"
    height: "36px"
---

# Design System: Ref de Zinzin

## Overview

**Creative North Star: "Le carnet de stickers d'internet"**

Une page crème, de l'encre noire, et des pastilles de couleur collées dessus. Le trait est franc, les titres penchent, les ombres sont décalées comme un autocollant qui se soulève. L'app est joueuse et bavarde, mais chaque écran reste lisible d'un coup d'œil.

La home pousse le même langage plus loin : la photo qui arrive petite et penchée, puis remplit l'écran, est la signature du site. La page passe ensuite au noir pour le manifeste et le vortex, où le néon électrique prend le relais. Ce néon appartient aux médias du vortex, pas aux écrans de l'app.

**Key Characteristics:**

- Fond crème, encre presque noire, accents posés en aplats.
- Traits de 2px et ombre dure décalée vers le bas à gauche.
- Titres Rader gras, italiques, en capitales.
- Labels en Supply Mono, texte courant en Satoshi.
- Tutoiement partout, ton de la culture internet.

## Colors

Des aplats doux cernés d'encre dans l'app, du néon saturé réservé au vortex et aux états actifs.

### Primary

- **Lavande** (#b6a6fe) : l'accent principal. Bouton de marque, étape en cours, tag choisi, sticker « DE », tags d'origine.
- **Néon** (#6f4bff) : l'état actif. Anneau de focus, jauge d'importance, palier « Notable ».

### Secondary

- **Corail** (#ed6a5a) : tags de type, jauge « drôle », cœur aimé. Jamais en couleur de texte (2,7:1 sur la crème).
- **Beurre** (#f4f1bb) : score culture, invitation à débattre, palier « Culte ».
- **Teal** (#9bc1bc) : tags de vibe.
- **Prune** (#5d576b) : labels du manifeste sur fond clair.

### Tertiary

- **Néon océan** (#00b3ff), **fin de néon** (#a855f7) et **or** (#f5a524) : paliers du baromètre et dégradé des avatars.

### Neutral

- **Crème** (#edf1e8) : fond de page, cartes, dialogues.
- **Sauge** (#d7dbd2) : fond du feed, panneaux, survols.
- **Encre** (#141414) : texte, traits, ombres, boutons pleins. À 70 % pour le texte secondaire.

### Named Rules

**The Ink On Colour Rule.** Sur un aplat d'accent, le texte est à l'encre. Seul le Néon (#6f4bff) porte du texte blanc.

**The Vortex Rule.** Bordures et halos électriques restent sur les médias du vortex.

## Typography

**Display Font:** PPRader (repli system-ui)
**Body Font:** Satoshi (repli ui-sans-serif)
**Label/Mono Font:** Supply Mono (repli monospace)

Rader crie, Satoshi explique, Supply Mono étiquette.

### Hierarchy

- **Display** (700 italique, clamp(2.5rem, 10vw, 5rem), 0.95) : titres de page. La hero monte à 18vw, bornée par la hauteur d'écran.
- **Headline** (700 italique, clamp(2rem, 8vw, 4rem), 0.95) : `h2` par défaut.
- **Subhead** (700 italique, clamp(1.5rem, 5vw, 2rem), 0.95) : `h3` par défaut.
- **Title** (700 italique, 1.25rem à 3rem, 0.95) : titres de ref et de section.
- **Body** (400, 0.875rem à 1rem, 1.5) : contexte, aide, commentaires.
- **Label** (400, 0.75rem, Supply Mono) : tags, compteurs, dates, boutons de marque.

### Named Rules

**The Leaning Title Rule.** Tout `h1`, `h2`, `h3` est Rader gras, italique, en capitales. Le style vient de la base CSS : un composant ne règle que la taille.

## Layout

Mobile d'abord, points de rupture Tailwind (640, 768, 1024, 1280px). La page ref tient dans une colonne de 672px ; le formulaire d'ajout passe à deux colonnes à 1024px. Le feed occupe tout l'écran, une ref par vue. La home bascule à 1000px. Les groupes serrés sont à 8px, les blocs à 24 ou 32px.

## Elevation & Depth

Pas d'ombre floue sur les surfaces de marque : la profondeur vient du trait et d'une ombre dure décalée.

### Shadow Vocabulary

- **badge** (`-8px 8px 0 #141414`) : logo de la home en desktop.
- **badge-sm** (`-4px 4px 0 #141414`) : boutons de marque, petits logos.
- **glass** (flou 20px, liseré clair) : barre d'actions posée sur une vidéo, nulle part ailleurs.

### Named Rules

**The Down-Left Rule.** L'ombre tombe toujours en bas à gauche, à l'encre, sans flou.

## Shapes

Traits de 2px à l'encre sur les cartes, tags et boutons de marque ; 4px sur le logo de la home. Coins de 10px pour les panneaux, 8px pour les boutons et les champs, 16px pour les cartes de média, pastille complète pour les tags et les actions rondes.

## Components

### Buttons

- **Marque** (`.cta-btn--primary`, `.cta-btn--secondary`) : collé comme un sticker. 44px de haut, trait 2px, ombre de 4px. Il se soulève de 2px au survol et se repose au clic.
- **Action** (`Button` shadcn) : aplat d'encre, texte crème, 36px, pour les formulaires et les cartes.
- **Focus** : anneau néon de 2px, décalé de 2px.

### Chips

- **RefTag** : une couleur par axe (corail, lavande, teal), trait 2px, emoji puis label mono.
- **Choix de tag** : trait à 25 % au repos, encre au survol, aplat lavande une fois choisi, état annoncé par `aria-pressed`.

### Cards / Containers

Fond crème ou sauge, trait 2px, 16 à 24px de marge interne, sans ombre.

### Inputs / Fields

Trait d'encre de 1px, fond transparent, 36px. Le focus passe au néon. Les erreurs sont en rouge sombre, reliées au champ et annoncées.

### Navigation

Barre latérale crème, entrée active en aplat sauge. Sur mobile, un en-tête crème translucide ; le feed s'en passe.

### Baromètre (signature)

Jauge à 5 crans, emoji pour le drôle, monument pour l'importance, pastille de palier. « Légendaire » a un dégradé lavande vers or qui défile, figé si l'utilisateur réduit les animations.

## Do's and Don'ts

### Do:

- **Do** écrire `bg-bg2`, `text-fg/70`, `border-fg` : toute la palette est déclarée dans `@theme`.
- **Do** passer par `RefTag` et `Pill` pour toute pastille de ref.
- **Do** tutoyer, et dire dans une erreur ce qui a raté et quoi faire.
- **Do** couper ou figer les animations sous « réduire les animations ».

### Don't:

- **Don't** retirer ni affaiblir l'arrivée de la photo dans la hero : c'est la marque.
- **Don't** poser de texte blanc sur Néon océan, or ou lavande.
- **Don't** modifier `components/ui/` : changer le token dans `globals.css`.
- **Don't** ajouter de néon au terminal du vortex ni aux écrans de l'app, ni de stickers pastel au vortex.
- **Don't** ajouter un violet : lavande et néon couvrent les deux rôles.
