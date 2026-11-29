# Keyframe design system

Extracted from the partner site's public stylesheet and applied here. Brand marks, logo and
imagery stay Keyframe's own; the system below is the look and feel.

## Type
- Display: Bricolage Grotesque (600-800, optical size and width axes). Headings, wordmark, titles.
- Body: Manrope (400-800). Tight tracking on display text (-0.02em).

## Colour (dark)
| Token | Value | Use |
| --- | --- | --- |
| canvas / `--bg` | `#08080b` | page |
| surface | `#101015` | panels |
| card | `#121218` | cards |
| fg | `#f6f5f3` | text (warm off-white) |
| muted | `#aaa8b2` | secondary text |
| line / line-2 | `#ffffff14` / `#ffffff26` | hairlines |
| accent | Keyframe red `#fc1c04` | links, progress, focus ring |

## Surfaces
Glass in three weights: chip (`#ffffff12`, blur 14), panel (`#10101675`, blur 24), strong
(`#0f0f15d1`, blur 40). All use a 1px hairline border and an inset top highlight
`inset 0 1px 0 #ffffff1c`. Deep, soft shadows: `0 30px 80px #0009` for sheets.

## Controls
- Primary: white pill, near-black text, hover `#e6e6eb`.
- Secondary: glass chip pill.
- Selected pills and tabs: white fill.
- Focus ring: 2px canvas gap then 2px accent.

## Shape and layout
Radii 12 / 16 / 24-28px, pills for controls. Content max width 1640px, 16px mobile gutter.
Phones use a floating glass bottom dock (4.5rem) with icons and labels instead of a top nav row.

## Motion
One easing: `cubic-bezier(.25, 1, .5, 1)`. Page enter 0.4s rise of 8px, hero copy rise 0.7s,
menus and dialogs pop 0.22-0.3s, skeletons shimmer 1.6s linear. All of it off under
`prefers-reduced-motion`.
