# CapStage.OS — Design System (`DESIGN.md`)

## Direction artistique
**Rétro OS / Windows 95 & Y2K Webcore** : interface « bureau de fenêtres » brutaliste, nostalgique et ultra-lisible, pensée en mode **Operate** (trouver et filtrer un stage international rapidement, sans friction).

## Tokens de couleur (`:root` dans `style.css`)
- **Surfaces :** `--bg-desktop` (`#ccd6e4`), `--bg-window` (`#f4f4f0`), `--bg-panel` (`#e8e8e2`), `--bg-card` / `--surface-white` (`#ffffff`), `--surface-subtle` (`#fafaf7`).
- **Barres de titre :** `--win-blue` (`#000080`) → `--win-blue-accent` (`#1047b5`), secondaire `--win-secondary-start` (`#1f2937`) → `--win-secondary-end` (`#3b4963`).
- **Textes :** `--ink` (`#111111`), `--ink-title` (`#0b0d12`), `--ink-secondary` (`#2d3139`), `--ink-muted` (`#525866`).
- **Accents & badges :** `--accent-electric` (`#0038ff`), `--badge-yellow` (`#fff08a`), `--badge-acid-green` (`#b8f7c4`), `--badge-cyan` (`#9ef0ff`), `--badge-lavender` (`#e0d4ff`), `--badge-peach` (`#ffe4b5`), `--danger-strong` (`#b91c1c`).
- **Bordures & ombres :** `--border-strong` (`2px solid #111111`), `--border-thin` (`1.5px solid #111111`), `--shadow-window` (`5px 5px 0 #111111`), `--shadow-card` (`4px 4px 0 #111111`), `--shadow-btn` (`3px 3px 0 #111111`).

## Typographie
- **Titres & cartes :** `Syne` (700/800)
- **Corps, filtres & boutons :** `Space Mono` (400/700)
- **Barres de titre OS & compteurs :** `VT323`

## Responsive & pagination adaptative
- `< 768px` : 1 colonne, **10 offres/page**, filtres secondaires repliables, rails horizontaux tactiles avec fondu de scroll.
- `768px – 1023px` : 2 colonnes, **12 offres/page**.
- `1024px – 1199px` : 3 colonnes pleine largeur, **18 offres/page**.
- `1200px – 1379px` : layout 2 colonnes (`max-width: 1440px`), filtres sticky à gauche (`320px`) + 2 colonnes d'offres à droite, **12 offres/page**.
- `>= 1380px` : layout 2 colonnes (`max-width: 1440px`), filtres sticky à gauche (`320px`) + 3 colonnes d'offres à droite, **18 offres/page**.

## Exceptions intentionnelles de la DA (Impeccable)
Les motifs suivants sont **voulus et constitutifs** de la DA Windows 95 / Y2K de CapStage.OS :
- `hard-offset-shadow` : ombres décalées franches sans flou (`4px`/`5px 0 #111111`) sur les fenêtres et cartes.
- `repeating-stripes-gradient` : rayures horizontales sur l'en-tête `.offer-card::before` et barre de progression segmentée `.retro-progress-bar`.
- `codex-grid-background` : motif quadrillé discret du papier peint de bureau sur `body`.
