# CLAUDE.md — Ref de Zinzin

> Lis ce fichier entièrement avant chaque session. C'est la source de vérité du projet.

---

## Vision

**"Ref de Zinzin"** (`refdezinzin.fr`) est la bibliothèque vivante des références internet francophones.
Urban Dictionary × TikTok, en français. Une ref est amorcée par son auteur, complétée par la communauté.
Le contenu est généré par les utilisateurs — pas par des éditeurs.

---

## Stack

| Couche                 | Techno                                                 |
| ---------------------- | ------------------------------------------------------ |
| Framework              | Next.js 14+ App Router                                 |
| Styling                | Tailwind CSS + ShadCN UI                               |
| Data fetching          | TanStack Query                                         |
| Base de données + Auth | Supabase (tout — refs, tags, likes, comments, profils) |
| Déploiement            | Vercel                                                 |

**Règles :**

- App Router uniquement (`app/`), jamais le Pages Router
- Server Components par défaut — `"use client"` seulement si nécessaire
- Supabase côté serveur : `createServerClient` (`@supabase/ssr`)
- Supabase côté client : `createBrowserClient` (`@supabase/ssr`)
- `SUPABASE_SERVICE_ROLE_KEY` jamais exposé côté client

---

## Structure

```
app/
  (auth)/             # login, onboarding
  feed/               # feed principal
  ref/[slug]/         # page détail
  ajouter/            # flow ajout multi-step
  profil/[username]/  # profil utilisateur
  api/
    refs/create/      # POST
    refs/[id]/like/   # POST
    comments/         # POST
components/
  ui/                 # ShadCN — ne pas modifier
  ref/                # RefCard, RefPlayer, MediaEmbed, AddRefForm...
  layout/             # Navbar, Sidebar
lib/
  supabase/           # server.ts + browser.ts
  utils/
    detectMediaType.ts
    generateSlug.ts
    embedUrl.ts
```

---

## Schéma Supabase

```sql
-- Refs
CREATE TABLE refs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          TEXT UNIQUE NOT NULL,
  titre         TEXT NOT NULL CHECK (char_length(titre) <= 60),
  media_url     TEXT NOT NULL,
  media_type    TEXT CHECK (media_type IN ('youtube','tiktok','twitter','instagram','video')),
  thumbnail     TEXT,
  contexte      TEXT CHECK (char_length(contexte) <= 500),
  score_culture TEXT DEFAULT 'inconnu' CHECK (score_culture IN ('inconnu','gen-z','cultissime')),
  status        TEXT DEFAULT 'published' CHECK (status IN ('pending','published','rejected')),
  auteur_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  likes_count   INT DEFAULT 0
);

-- Tags
CREATE TABLE tags (
  id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  type  TEXT CHECK (type IN ('type_ref','origine','vibe')),
  emoji TEXT,
  slug  TEXT UNIQUE NOT NULL
);

-- Relation refs <-> tags
CREATE TABLE refs_tags (
  ref_id UUID REFERENCES refs(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (ref_id, tag_id)
);

-- Dérivés (max 3 par ref)
CREATE TABLE refs_derives (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id     UUID REFERENCES refs(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  media_type TEXT,
  position   INT DEFAULT 0
);

-- Likes (1 par user par ref)
CREATE TABLE likes (
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ref_id     UUID REFERENCES refs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, ref_id)
);

-- Commentaires / thread
CREATE TABLE comments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_id     UUID REFERENCES refs(id) ON DELETE CASCADE,
  auteur_id  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  content    TEXT NOT NULL CHECK (char_length(content) <= 1000),
  parent_id  UUID REFERENCES comments(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profils (table existante dans le projet : `users`, pas `profiles`)
-- NE PAS recréer — cette table existe déjà sous le nom `users`
-- Champs : id, username, profile_picture, email, created_at
```

---

## Taxonomie des tags (seed)

### type_ref — Ce que c'est

| slug                | label                   | emoji |
| ------------------- | ----------------------- | ----- |
| scene-culte         | Scène culte             | 🎬    |
| phrase-punchline    | Phrase / Punchline      | 🗣️    |
| reaction            | Réaction / Expression   | 👀    |
| challenge-viral     | Challenge viral         | 🕺    |
| objet-vetement-lieu | Objet / Vêtement / Lieu | 🧢    |
| son-musique         | Son / Musique           | 🔊    |
| format-meme         | Format de meme          | 🤣    |
| evenement           | Événement               | 🌍    |

### origine — D'où ça vient

| slug          | label           | emoji |
| ------------- | --------------- | ----- |
| frenchcore    | FrenchCore      | 🇫🇷    |
| us-anglophone | US / Anglophone | 🇺🇸    |
| jp-anime      | JP / Anime      | 🇯🇵    |
| gaming        | Gaming          | 🎮    |
| sport         | Sport           | 🏀    |
| rap-musique   | Rap / Musique   | 🎵    |
| tv-medias     | Télé / Médias   | 📺    |
| internet-pur  | Internet pur    | 🌐    |
| irl-rue       | IRL / Rue       | 🏙️    |

### vibe — Qui capte

| slug               | label              | emoji |
| ------------------ | ------------------ | ----- |
| ultra-niche        | Ultra-niche        | 🔐    |
| gen-z              | Gen Z              | ⚡    |
| millennial         | Millennial         | 📟    |
| grand-public       | Grand public       | 📡    |
| intergenerationnel | Intergénérationnel | 🌈    |

---

## Flow d'ajout — Specs

### Parcours

```
Clic "Ajouter" → guard auth (/login si non connecté) → /ajouter
  Step 1 : Média    — URL + détection auto + embed preview
  Step 2 : La ref   — titre + type + origine + vibe + contexte
  Step 3 : Dérivés  — optionnel, skippable, max 3 URLs
  Preview           — rendu exact de la RefCard
  Submit            — POST /api/refs/create → redirect /ref/[slug]
```

### Step 1 — Média

- Champ URL unique, autofocus, paste-friendly
- Détection `media_type` via regex sur l'URL (voir `detectMediaType.ts`)
- Badge coloré du réseau détecté : YouTube 🔴 / TikTok 🖤 / Twitter/X ⚫ / Instagram 🟣
- Preview embed instantanée sous le champ
- Erreur fun si URL non reconnue : "On capte pas la ref..."

### Step 2 — La ref

- **Titre** : input, 60 chars max, compteur live
- **Type de ref** : grid de cards emoji, sélection unique, obligatoire
- **Origine** : grid de cards emoji, sélection unique, obligatoire
- **Vibe** : grid de cards emoji, sélection unique, obligatoire
- **Contexte** : textarea optionnel, 500 chars, placeholder engageant
- Le réseau de circulation EST DÉTECTÉ AUTOMATIQUEMENT depuis l'URL step 1 — ne pas le demander

### Step 3 — Dérivés (skip possible)

- Max 3 URLs additionnelles
- Preview thumbnail pour chaque URL valide
- Bouton "Passer" très visible, sans friction

### Preview finale

- Rendu exact de la `RefCard` telle qu'elle apparaît dans le feed
- Récap des 3 tags sélectionnés (pills)
- Bouton "Publier la ref 🚀"

### API POST /api/refs/create

```typescript
// Body
{
  titre: string
  media_url: string
  media_type: 'youtube' | 'tiktok' | 'twitter' | 'instagram' | 'video'
  thumbnail?: string
  contexte?: string
  score_culture?: 'inconnu' | 'gen-z' | 'cultissime'
  tag_ids: string[]      // UUIDs (obligatoire, min 3 — un de chaque axe)
  derives?: string[]     // URLs (max 3, optionnel)
}
// Steps serveur :
// 1. Vérifier session → 401 si absent
// 2. generateSlug(titre) → vérifier unicité → suffix si collision
// 3. INSERT refs → récupérer id
// 4. INSERT refs_tags (boucle tag_ids)
// 5. INSERT refs_derives (boucle derives)
// 6. Return { slug }
```

---

## Utilitaires

### `lib/utils/detectMediaType.ts`

```typescript
const patterns: Record<string, RegExp> = {
  youtube: /youtube\.com\/watch|youtu\.be\//,
  tiktok: /tiktok\.com\/@.+\/video/,
  twitter: /twitter\.com\/.+\/status|x\.com\/.+\/status/,
  instagram: /instagram\.com\/(p|reel|tv)\//,
}
export function detectMediaType(url: string): string | null
```

### `lib/utils/embedUrl.ts`

```
youtube   → https://www.youtube.com/embed/{videoId}
tiktok    → oEmbed API officielle
twitter   → <blockquote class="twitter-tweet"> + widget.js async (une seule fois)
instagram → oEmbed API
fallback  → lien externe + thumbnail générique
```

### `lib/utils/generateSlug.ts`

```
"OH PTN LAURENT" → "oh-ptn-laurent"
Translittérer accents, lowercase, tirets
Vérifier unicité en DB → ajouter suffix -2, -3... si collision
```

---

## Design system

Voir `DESIGN.md` (règles visuelles) et `app/globals.css` (tokens).

- Fonts : Rader Italic Bold (titres) / Supply Mono (labels) / Satoshi (corps)
- Mobile-first systématiquement
- États loading / error / empty toujours gérés
- Micro-animations Tailwind (`transition`, `hover:scale-*`)
- Le formulaire multi-step ne reload jamais la page

---

## Règles de code

1. Pas de `any` TypeScript
2. Logique métier dans `lib/`, pas dans les composants
3. Toujours gérer loading / error / empty
4. Mobile-first
5. Jamais de secrets côté client
6. Commits : `feat:` `fix:` `refactor:` `chore:`

---

## Env vars (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## Ordre de dev

- [ ] Session 1 — Migrations SQL + seed tags
- [ ] Session 2 — `detectMediaType` + `embedUrl` + composant `MediaEmbed`
- [ ] Session 3 — Flow `/ajouter` multi-step (Step 1 → 2 → 3 → Preview)
- [ ] Session 4 — Route API `POST /api/refs/create`
- [ ] Session 5 — Feed connecté Supabase
- [ ] Session 6 — Page `/ref/[slug]` (embed + likes + comments)

---

---

## Figma MCP — Règles d'intégration

### Flow obligatoire (ne pas sauter d'étape)

1. `get_design_context` en premier — récupérer la représentation structurée du nœud ciblé
2. Si la réponse est trop large, utiliser `get_metadata` pour la carte haut niveau, puis re-fetcher seulement les nœuds nécessaires
3. `get_screenshot` pour la référence visuelle
4. Une fois les deux en main, télécharger les assets si besoin et démarrer l'implémentation
5. Traduire l'output Figma (React + Tailwind) dans les conventions du projet
6. Valider visuellement contre le screenshot avant de considérer la tâche terminée

### Composants

- **IMPORTANT** : Toujours chercher d'abord dans `components/ref/` et `components/ui/` avant de créer un nouveau composant
- Les composants ShadCN sont dans `components/ui/` — **ne jamais les modifier**
- Les nouveaux composants liés aux refs vont dans `components/ref/`
- Les composants de layout vont dans `components/layout/`
- Nommage : PascalCase, export nommé

### Tokens de couleur

Les couleurs sont définies comme variables CSS dans `app/globals.css`. **Ne jamais hardcoder de hex.**

| Variable         | Valeur    | Usage                           |
| ---------------- | --------- | ------------------------------- |
| `var(--bg)`      | `#edf1e8` | Background principal            |
| `var(--bg2)`     | `#d7dbd2` | Background secondaire           |
| `var(--fg)`      | `#141414` | Texte principal                 |
| `var(--accent1)` | `#ed6a5a` | Rouge/corail — CTA, alertes     |
| `var(--accent2)` | `#f4f1bb` | Jaune crème — highlights        |
| `var(--accent3)` | `#9bc1bc` | Teal — éléments secondaires     |
| `var(--accent4)` | `#5d576b` | Violet sombre                   |
| `var(--accent5)` | `#b6a6fe` | Violet clair — accent principal |

Ces couleurs sont déclarées dans `@theme inline` : écrire `bg-bg2`, `text-fg/70`, `border-fg`, `hover:bg-accent5`, jamais `bg-[var(--bg2)]`.

Les rôles shadcn (`--background`, `--primary`, `--border`, `--ring`…) pointent sur cette palette dans `:root` : un composant de `components/ui/` est aux couleurs du site sans modification.

### Typographie

- **Titres** : `font-family: 'PPRader'` → automatique sur `h1`–`h3` (gras, italique, capitales, 0.95). Hors titre : `font-rader font-bold italic uppercase`
- **Labels / mono** : `font-family: 'Supply Mono'` → classe `.font-supplymono`
- **Corps** : `font-family: 'Satoshi'`
- **IMPORTANT** : Ne jamais installer de nouvelles polices — les trois sont déjà chargées via `@font-face` dans `globals.css`

### Styling

- Tailwind CSS utility classes en priorité
- Variables CSS pour les couleurs du design system (pas de classes Tailwind `text-red-500` pour les couleurs projet)
- Ombre décalée : `shadow-badge` (8px) et `shadow-badge-sm` (4px)
- Bouton de marque : `.cta-btn` + `.cta-btn--primary` (lavande) ou `.cta-btn--secondary` (blanc)
- Tags et pastilles : `RefTag` et `Pill` (`components/ref/RefTag.tsx`)
- Mobile-first systématiquement (`sm:`, `md:`, `lg:`)
- Micro-animations : `transition`, `hover:scale-*` Tailwind

### Assets

- **IMPORTANT** : Si le Figma MCP retourne une URL `localhost` pour une image ou SVG, l'utiliser directement
- **IMPORTANT** : Ne pas installer de nouvelles librairies d'icônes
- Assets statiques dans `public/`

### Règles de traduction Figma → code

- L'output Figma (React + Tailwind) est une **référence**, pas du code final
- Remplacer les classes Tailwind de couleur par les variables CSS du projet
- Remplacer les `font-family` inline par les classes utilitaires (`.font-rader`, `.font-supplymono`)
- S'assurer que le composant est un Server Component si possible, `"use client"` seulement si nécessaire
- Pas de `any` TypeScript

## Décisions techniques majeures

### Feed — Swiper + react-player v3

- Feed utilise Swiper (vertical, mousewheel + keyboard modules)
- Pas de CSS snap scroll (double scrollbar), pas d'IntersectionObserver
- Pattern isActive → mount dans RefCard pour éviter les CSP violations
- react-player v3 : prop `src` (pas `url`), web components à importer
  explicitement (`youtube-video-element`, `tiktok-video-element`...)
### Feed — la vidéo est une image, pas une surface de contrôle

**La règle qui prime sur toutes les autres, et elle ne concerne que la vidéo.**
Un iframe cross-origin avale tous les gestes qui démarrent au-dessus de lui. On
ne peut donc pas à la fois le recouvrir (pour que Swiper voie le swipe) et le
laisser atteignable (pour que ses contrôles marchent). Dix commits ont oscillé
entre les deux ; c'est tranché pour `youtube`, `tiktok` et `video` — la liste
`MEDIAS_VIDEO` de `lib/utils/detectMediaType.ts`, qui décide du gabarit dans
`RefCard` :

- Dans le feed, l'embed vidéo est recouvert **à 100 %, sur tous les breakpoints**, et
  ses contrôles natifs sont coupés (`controls={false}`). Les deux web components
  traduisent l'absence d'attribut `controls` par `controls=0` dans l'URL de
  l'iframe : la barre n'existe même plus.
- La carte fournit toutes les commandes : tap plein cadre pour play/pause,
  bouton son dans la barre d'actions **visible aussi sur desktop**, et la barre
  de progression (`components/ref/VideoProgress.tsx`). Ne jamais remettre le
  bouton son en `sm:hidden` : `VideoPlayer` réaffirme `muted` à chaque rendu,
  donc sans notre bouton le son est structurellement impossible.
- Le plein écran vit sur `/ref/[slug]`, où l'embed garde ses contrôles natifs
  (aucun appelant hors du feed ne passe `controls`).
- Ne jamais rouvrir une bande **au lecteur** en bas de l'écran : c'est là que
  les pouces démarrent un swipe, et c'est là que le bouton unmute de TikTok
  redirige vers tiktok.com. La seule zone du bas qui n'accepte pas le swipe
  vertical est notre barre de progression — 20px, en `swiper-no-swiping`, sans
  quoi un scrub horizontal part en changement de ref dès que le doigt dévie.

### Feed — l'embed autonome, lui, reste cliquable

Tout ce qui n'est pas vidéo — Spotify, SoundCloud, un tweet, une carte — apporte
son propre lecteur. Le recouvrir ne protège aucun geste, ça rend juste le bouton
play inatteignable : c'est exactement ce qui est arrivé aux refs audio, dont le
lecteur était couvert par la couche de tap et dont le cadre `w-full` s'étirait
sur toute la largeur en desktop.

`RefCard` aiguille donc vers `CarteStatique` :

- **L'embed garde ses commandes** : ni couche de tap, ni `pointer-events-none`,
  ni `controls={false}`. Il est cliquable, et un geste qui démarre dessus lui
  appartient — Swiper ne le voit pas, et c'est assumé.
- **La mise en page ménage le swipe** au lieu de le capter : colonne encadrée et
  centrée, embed contraint en largeur, gouttière de 76px à droite. Au-dessus, en
  dessous et sur le côté, il reste largement de quoi swiper. C'est possible ici
  parce que l'embed fait 152 à 352px de haut, là où une vidéo occupe l'écran.
- **Pas de chrome vidéo** : ni bouton son, ni `VideoProgress`, ni overlay play —
  ils ne piloteraient rien, `playerRef` n'existe pas pour ces embeds.
- **La barre d'actions passe en `solide`** : le verre dépoli est pensé pour une
  vidéo sombre, il donne des icônes blanches sur fond clair.
- L'embed n'est monté que pour la ref active, avec une hauteur minimale
  réservée : sinon le son d'une ref quittée continue, et la colonne des slides
  voisines se recompose pendant le swipe.

### Feed mobile — geste et lecture

Pièges vérifiés au navigateur tactile (CDP, vrais pointer events). Ne pas les
réintroduire :

- **`pointer-events-none` sur l'embed**, en plus de la couche de tap. Ne pas
  remplacer ça par une couche qui remesure le swipe à la main : sur un vrai
  téléphone le geste est régulièrement interrompu (`touchcancel`) et un
  recognizer maison le perd en silence.
- **Les seuils par défaut de Swiper sont ceux d'un carrousel.** Au-delà de
  `longSwipesMs` (300 ms), il faut parcourir `longSwipesRatio` (50 %) de la
  hauteur pour changer de slide. Mesuré : un swipe de 300px en ~450 ms sur un
  écran de 664px suit le doigt puis **revient en arrière**. C'est ça qu'on
  ressent comme « le swipe ne marche pas ». Le feed est à
  `longSwipesRatio={0.15}`, `longSwipesMs={200}`, `threshold={5}`.
- **`focusableElements` de Swiper contient `button` par défaut.** Swiper
  abandonne tout drag qui démarre sur l'élément déjà focus s'il est dans cette
  liste. Un seul tap sur la couche de tap suffisait donc à tuer tous les
  swipes suivants. Le feed retire `button` de la liste.
- **Ne jamais mettre le loader de pagination en `SwiperSlide`** : il ajoute et
  retire une slide pendant que l'utilisateur swipe (le préchargement part à
  trois refs de la fin) et Swiper recompte en plein geste. Il est en
  surimpression, hors de `<Swiper>`.
- **Ne pas appeler `swiper.update()` sur `activeIndex`** : il tourne alors
  pendant la transition et peut la faire revenir en arrière. Uniquement quand
  le nombre de refs change.
- **L'autoplay se joue dans l'URL de l'iframe, au montage.** Il faut `mute=1`
  ET `autoplay=1` dedans : `react-player` applique `playing` depuis un effet,
  qui n'est pas un geste utilisateur, et la lecture est refusée.
- **Commander le son ne suffit pas : il faut vérifier qu'il a suivi.** Un
  ordre parti avant que le lecteur ne soit prêt est perdu sans bruit — c'est
  ça, le son « irrégulier ». `VideoPlayer` redemande toutes les 200 ms jusqu'à
  ce que le lecteur **rapporte** le bon état (`sonObserve`), puis s'arrête.
  Lire cet état demande des précautions : YouTube ne renvoie `api.isMuted()`
  qu'une fois `isLoaded`, sinon il rend l'attribut, c'est-à-dire notre propre
  écho ; TikTok initialise son `muted` interne à `false` et ne le corrige qu'au
  premier message `onMute`, donc avant ça il annonce « son actif » alors que
  l'iframe démarre muette (d'où l'attente d'un `volumechange`).
- **TikTok ignore parfois `unMute` venu de la page.** Dernier recours, et
  seulement après 1,5 s sans convergence : remonter l'élément (`key`) avec
  `autoplay=1&muted=0`, dans la foulée du clic — l'activation utilisateur est
  encore valide. La vidéo repart du début. Ne jamais le faire
  systématiquement : la version précédente remontait l'iframe dès qu'une ref
  TikTok s'affichait avec le son actif, soit un rechargement visible à chaque
  swipe. Voir `PLATEFORMES_SANS_API_SON` dans `lib/utils/playerSound.ts`.

### Feed — barre de progression

`components/ref/VideoProgress.tsx`. Elle n'existe que parce que le feed coupe
les contrôles natifs : sans elle, aucun moyen d'avancer dans une vidéo.

- 2px au repos, 5px sous le doigt, encre `var(--accent5)` avec son halo néon,
  piste en `bg-white/20`. Le halo est en style inline : Tailwind ne compose pas
  une ombre à partir d'une variable CSS sans la figer dans la config.
- Le temps est lu à intervalle fixe (250 ms) sur `currentTime` / `duration`,
  qui sont des getters synchrones sur les deux web components. La transition
  CSS est `linear` et calée sur la même durée — la barre glisse au lieu de
  sauter. Ne pas s'en remettre à `timeupdate` seul : les deux lecteurs
  l'émettent à leur propre rythme.
- Le `seek` ne part qu'au relâcher. Un `seekTo` à chaque mouvement rebufferise
  YouTube en continu.
- Rien ne s'affiche tant que la durée est inconnue, plutôt qu'une barre morte
  à zéro.

### Feed — plein écran

Le feed est la seule route sans en-tête mobile (voir `components/layout/MainShell.tsx`) :
il occupe `h-dvh`, et le menu revient en surimpression dans la page. Une mesure
de moins à tenir juste pour Swiper.

### Feed — diagnostic

`/feed?debug=1` affiche un panneau qui lit, sur un vrai téléphone, ce
qu'aucune émulation ne dit : l'élément réellement sous le doigt et son
`touch-action`, les paramètres de l'URL de l'iframe, l'état du son renvoyé par
le lecteur, et l'état interne de Swiper. À retirer une fois le feed stabilisé.

_Septembre 2026_
