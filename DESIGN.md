# Sufra design system

This file is the source of truth for how Sufra looks and moves. Code takes its values from
`src/theme.ts`, which mirrors this file. If a value isn't here, don't use it: add it here first.
If a skill, a library default or a reference app disagrees with this file, this file wins.

Reference: the product pattern of ranked, friend-first food apps (a list you rank, a score that
reads like a grade, friends before strangers). The look is our own, built from the pitch deck:
warm paper, one maroon accent, a serif for moments that matter.

## 1. Spacing: 4px base, 8px rhythm

| Token | px | Use |
|---|---|---|
| `space.xs` | 4 | Icon to label, stacked text lines, tag padding |
| `space.sm` | 8 | Gaps inside a row, chip groups |
| `space.md` | 12 | Gaps between related blocks, input padding |
| `space.lg` | 16 | Card padding, list row padding |
| `space.xl` | 20 | Screen side margin (the one 4px step off the 8 rhythm, kept for iOS parity) |
| `space.xxl` | 24 | Space between sections inside a screen |
| `space.xxxl` | 32 | Space above a screen title, between major sections |
| `space.huge` | 48 | Empty states, bottom breathing room |

Rules:
- Every padding, margin and gap is a token or a multiple of 4. No 2, 3, 5, 6, 7, 13 or 14.
- Fixed control heights are multiples of 4: chips 36, inputs 44, buttons 48, tab bar 56 + inset.
- Touch targets are at least 44×44. Smaller visuals get `hitSlop`, not a bigger visual.

## 2. Type: six sizes, each one a job

Sizes step 12 / 14 / 16 / 18 / 24 / 32, so no two levels are within 2px of each other.
Line heights sit on the 4px grid.

| Variant | Font | Size / line | Use |
|---|---|---|---|
| `display` | Fraunces SemiBold | 32 / 36, −0.6 | Screen titles, restaurant name on its page |
| `title` | Fraunces SemiBold | 24 / 28, −0.3 | Section titles |
| `heading` | Inter SemiBold | 18 / 24, −0.2 | Row titles, card titles, sheet headers |
| `body` / `bodyStrong` | Inter Regular / SemiBold | 16 / 24 | Reading text, buttons, inputs |
| `small` / `smallStrong` | Inter Regular / SemiBold | 14 / 20 | Facts lines, secondary text |
| `caption` | Inter Medium | 12 / 16 | Timestamps, counts, footnotes |
| `eyebrow` | Inter SemiBold, caps, +1.2 tracking | 12 / 16 | Labels above a title |
| `quote` | Fraunces Medium Italic | 18 / 24 | A friend's one-line review |

Rules:
- Fraunces only for titles, scores and rank numbers. Inter for everything else.
- Sentence case everywhere. No all-caps except `eyebrow`.
- Body text never below 14. Nothing below 12, ever.

## 3. Colour and contrast

Every text colour must reach **4.5:1** on every surface it sits on. Measured values:

| Text colour | paper `#FBF7F1` | card `#FFFFFF` | sunken `#F3ECE2` | maroon tint `#F4E4DE` |
|---|---|---|---|---|
| ink `#231713` | 16.4 | 17.5 | 14.9 | 14.1 |
| inkSoft `#5B4A40` | 7.9 | 8.4 | 7.2 | 6.8 |
| muted `#736256` | 5.5 | 5.8 | 5.0 | 4.7 |
| maroon `#7C2D1E` | 8.7 | 9.3 | 8.0 | 7.6 |
| olive `#5F6B3A` | 5.4 | 5.8 | 4.9 | 4.7 |
| ochreDeep `#7A5716` (text on ochre tint) | — | — | — | 6.1 on `#F6EBD6` |
| white on maroon | 9.3 | | | |

Not text colours (fail 4.5:1, so they are for strokes, fills and placeholders only):
- `faint #B5A698` (2.2): empty score rings, dashed outlines.
- `ochre #B9852B` (3.1): the score ring for mid scores, the Arabic wordmark (decorative, 32px+).
- `line` / `lineStrong`: hairlines and borders.

Roles:
- **Paper** is the background everywhere. Cards are white with a 1px `line` border. No shadows.
- **Maroon** is the only accent: primary buttons, active states, top scores.
- **Olive** marks team-verified, **maroon tint** marks certified.
- No gradients, no drop shadows, no emoji in UI.

## 4. Shape

| Token | px | Use |
|---|---|---|
| `radius.sm` | 8 | Tags, small thumbnails |
| `radius.md` | 12 | Buttons, inputs, cards |
| `radius.lg` | 16 | Large cards, sheets, map |
| `radius.pill` | 999 | Chips, avatars, score badges |

One border weight: 1px (`line` for cards, `lineStrong` for controls). Dividers are hairlines.

## 5. Motion

Built with Reanimated 4, following Emil Kowalski's `animate-expo` rules. Motion exists to give
feedback or explain a change. If it can't name one of those, it doesn't ship.

| Moment | How often | Motion |
|---|---|---|
| Tab switch | 100+ a day | **None.** Tabs are peers. |
| Scrolling, typing | constant | None. |
| Any press (rows, buttons, chips) | tens a day | Scale to 0.97 in 120ms, `EASE_OUT`. Feedback on press-in. |
| Chip / segment / score step selected | tens a day | Colour crossfade, 160ms, `EASE_OUT`. Selection haptic. |
| Like, save to want-to-try | tens a day | Icon swaps and settles from 0.85 → 1 in 160ms, `EASE_OUT`. Selection haptic. |
| Rating saved | a few a week | "You" score enters: opacity 0 → 1, scale 0.92 → 1, 240ms, `EASE_OUT`. Success haptic. |
| Screen push, modal | — | Native stack defaults. Never rebuilt in JS. |

Curves (from `src/motion.ts`):
- `EASE_OUT = cubic-bezier(0.23, 1, 0.32, 1)` for anything entering or responding.
- `EASE_IN_OUT = cubic-bezier(0.77, 0, 0.175, 1)` for things moving on screen.
- Never `ease-in`. Never `scale(0)`. Nothing over 300ms.

Rules:
- Only `transform`, `opacity` and colours animate. Never width, height, margin or padding.
- **Reduced motion:** when the system setting is on, scale and translation are dropped; colour
  and opacity changes stay so state changes still read.
- Haptics fire in the same frame as the visual, once per event, and are never the only feedback.

## 6. Layout

Sufra is one codebase for the phone app and the web app. The web app has three layouts.

| Width | Layout |
|---|---|
| under 1024 | **Phone.** One column, bottom tab bar with the Rate button in the middle. On tablets the column is capped at 560 and centred. |
| 1024 to 1279 | **Laptop.** A 240 sidebar on the left (wordmark, Feed / Explore / Lists / You, a full-width Rate button) and a 640 content column. No bottom bar. |
| 1280 and up | **Desktop.** The laptop layout plus a 320 right rail: your monthly recap, friends this week, your want-to-try list. |

Rules:
- The content column never stretches. Text lines stay under about 70 characters.
- The sidebar and rail stay put while the column scrolls, and both are separated by 1px `line`
  borders, not shadows.
- Sidebar items are 48 tall rows: 24 icon, 16 label, maroon when current, with a `maroonTint`
  pill behind the current item. Hover (web only) darkens the label to `ink`.
- The rail repeats nothing that's already in the column on the same screen.
- Phone content is 20px from each edge; the laptop column uses 24.
- Lists: rank number, name, one line of facts, friends who've been, score on the right.
  Hairline dividers inset to the text.

## 7. Patterns

- **Score badge** is the hero of any rating: filled maroon for 4.5+, outlined for 3.8+, ochre ring
  for 3+. Never stars.
- **Friends first**: wherever there are ratings, friends come before everyone.
- **Halal facts** are quiet text, never coloured icon soup. Unknown facts read "Not confirmed yet"
  in `muted`, never guessed.
- Icons come from `components/Icon.tsx`: 24 grid, 1.75 stroke, round caps.
- `PlateArt` stands in for photos until real ones exist.

## 8. Copy

- Talk like a friend: "Notes for your friends", "Go now. Bring people."
- Halal status is facts only: who certified it and when. No religious rulings.
