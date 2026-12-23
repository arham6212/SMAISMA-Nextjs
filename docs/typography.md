# Typography

The sizes, headings and spacing for the whole site are in [theme.md](theme.md). This page explains the font choices.

Decision for Compare, Coffee Lab and the product story sections, so they read like the rest of the site and stop looking "too fancy".

## Fonts

| Role | Latin | Arabic |
| --- | --- | --- |
| Page H1 and section titles (H2), as on the rest of the site | Cormorant Garamond (`--display`) | Noto Naskh Arabic |
| Everything else: card titles, drink names, numbers, match %, verdict, body, labels | Manrope (`--body`) | IBM Plex Sans Arabic (400, 600, 700 loaded) |

Why: the home, menu and product pages use the serif for page and section titles, so these pages do too for brand consistency. Inside a data-heavy tool, a display serif for numbers and long sentences reads as decoration and uses old-style figures (the "85%" with dropping digits). Material 3 splits type the same way: a "brand" typeface for large display/headline styles and a "plain" typeface for body and label styles, chosen for readability.

## Numerals

- All three areas set `font-variant-numeric: lining-nums`, so digits sit on the baseline at cap height.
- Values that change or line up (animated counts, the match ring, espresso share, table values, prices, quiz score) also get `tabular-nums`, so digits keep a fixed width and do not jitter while they count.
- Running text keeps proportional figures, which space naturally inside sentences.

## Scale (CSS variables in `app/theme.css`)

| Token | Size | Use |
| --- | --- | --- |
| `--fs-12` | 12px | captions, labels, table row labels, footnotes |
| `--fs-14` | 14px | secondary text, list rows, buttons |
| `--fs-16` | 16px | body and teaching lines (the mobile reading size) |
| `--fs-20` | 20px | card titles, drink names, verdict, key-difference values |
| `--fs-24` | 24px | match % in the ring |
| `--fs-32` | 32px | big figures (espresso share) |
| `--fs-40` | 40px | quiz score only |

Section titles (H2) use the serif in a `--heading-*` size.

Weights: `--fw-regular` 400 (body), `--fw-semibold` 600 (labels, verdict, values), `--fw-bold` 700 (titles, numbers).

Line heights: `--lh-tight` 1.2 (titles, names), `--lh-snug` 1.35 (verdict, table values), `--lh-body` 1.5 (body). Arabic overrides them to 1.4 / 1.55 / 1.75, because Arabic script needs taller lines than Latin. Titles use -0.01em tracking in Latin and none in Arabic.

The scale steps roughly by a Major Second to Perfect Fourth ratio around a 16px base, the same family of scale Material uses (Major Second on a 14 base), trimmed to the sizes these pages need.

## Spacing on Compare and Coffee Lab

Spacing follows an 8px grid (4px for tight label gaps). Sections are 48px apart with no divider lines. Cards share one style: surface background, 16px radius, 16px padding, and a soft hairline border (`--soft-line`, 8% ink on light, 12% cream on dark). Each section is a title plus one short teaching line, then the interactive card.

## Sources

- Material Design 3, Type scale and tokens: brand vs plain typeface, Major Second scale, language height (Arabic about 7% taller): https://m3.material.io/styles/typography/type-scale-tokens
- MDN, `font-variant-numeric` (`lining-nums`, `tabular-nums`, `oldstyle-nums`): https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric
- W3C WCAG 2.1, Understanding 1.4.12 Text Spacing (content must still work at a line height of 1.5 times the font size; we use 1.5 for body text by default): https://www.w3.org/WAI/WCAG21/Understanding/text-spacing.html
