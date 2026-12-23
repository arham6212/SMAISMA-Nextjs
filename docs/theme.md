# Theme

Every colour, text size, space and corner lives in `app/theme.css`. Use the tokens below in all new styles. Do not write raw sizes such as `font-size: 15px` or `gap: 10px`.

## Headings

| Token | Phone to desktop | Use |
| --- | --- | --- |
| `--heading-hero` | 44 to 88px | One big title on a landing page |
| `--heading-1` | 42 to 80px | Page title |
| `--heading-2` | 32 to 52px | Section title |
| `--heading-3` | 26 to 36px | Subsection, dialog title |
| `--heading-4` | 20 to 24px | Card title in the serif font |

## Text

| Token | Use |
| --- | --- |
| `--fs-12` | Captions, labels, footnotes |
| `--fs-14` | Secondary text, list rows, buttons |
| `--fs-16` | Body text and form fields |
| `--fs-20` | Card titles, drink names |
| `--fs-24`, `--fs-32`, `--fs-40` | Figures and scores |

Weights: `--fw-regular`, `--fw-medium`, `--fw-semibold`, `--fw-bold`. Line heights: `--lh-tight` for titles, `--lh-snug` for short text, `--lh-body` for reading. Arabic gets taller lines automatically. Fonts and numerals are in `typography.md`.

## Spacing

`--space-4`, `8`, `12`, `16`, `20`, `24`, `32`, `40`, `48`, `64`. The number is the size in px. Inside a control use 8, between related items 12 or 16, inside a card 16 to 24, between groups 32 or more. `--chapter` separates page sections and `--gutter` is the page edge.

## Corners and controls

- `--radius-4` buttons, fields and admin cards; `--radius-8` and `--radius-12` larger cards; `--radius-pill` chips.
- `--control` (44px) is the smallest touch target. Main buttons are 48px high.

## Exceptions

Illustrations and one-off hero titles keep their own sizes, because they scale with the artwork. If a token is close, use the token. If a new size is really needed in more than one place, add it to `app/theme.css` and this page.
