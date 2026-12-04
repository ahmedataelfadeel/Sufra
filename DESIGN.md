# Sufra design system

This file is the source of truth for how Sufra looks and moves. The web app takes its values from
`web/src/app/globals.css` (Tailwind tokens, defaults switched off) and the phone app from
`src/theme.ts`; both mirror this file. If a value isn't here, don't use it: add it here first.
If a skill, a library default or a reference app disagrees with this file, this file wins.

Look: "D — Everyday" (restyle of 29 Nov 2026). A white page, warm-grey surfaces, one brand rust,
and a score you read like a grade. Food photos are the only other colour on screen. Ranked,
friend-first: a list you rank, a score that reads like a grade, friends before strangers.

## 1. Spacing: 4px base, 8px rhythm

| Token | px | Tailwind | Use |
|---|---|---|---|
| `space.xs` | 4 | `1` | Icon to label, stacked text lines |
| `space.sm` | 8 | `2` | Gaps inside a row, chip groups |
| `space.md` | 12 | `3` | Gaps between related blocks, input and tag padding |
| `space.lg` | 16 | `4` | Card padding, list row padding |
| `space.xl` | 20 | `5` | Phone screen side margin (the one 4px step off the 8 rhythm) |
| `space.xxl` | 24 | `6` | Laptop column margin, space between sections |
| `space.xxxl` | 32 | `8` | Above a screen title, between major sections |
| `space.huge` | 48 | `12` | Empty states, bottom breathing room |

Rules:
- Every padding, margin and gap is a token or a multiple of 4. No 2, 6, 10 or 14
  (in Tailwind: no `*-0.5`, `*-1.5`, `*-2.5`, `*-3.5`).
- Fixed control heights are multiples of 4: tags 28, chips 36, inputs and icon buttons 44,
  buttons 48, sidebar rows 48, tab bar 56 + safe-area inset.
- Touch targets are at least 44×44 on phone. A smaller visual sits inside a 44 hit area
  (`min-h-11`, `size-11`), never a bigger visual. The one exception is the nine-step score
  picker, whose segments are 44 tall and share the row width (about 37 wide at 375).

## 2. Type: six sizes, each one a job

Sizes step 12 / 14 / 16 / 18 / 24 / 32, so no two levels are within 2px of each other.
Line heights sit on the 4px grid. One family: **Hanken Grotesk** on web (400–800).

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `text-display` | 32 / 36, −0.6 | 600 | Screen titles, restaurant name on its page |
| `text-title` | 24 / 28, −0.3 | 600–800 | Section titles in a page, sheet titles, large score |
| `text-heading` | 18 / 24 | 600–700 | Row and card titles, rail section titles (`section-title`) |
| `text-body` | 16 / 24 | 400 / 600–700 | Reading text, feed posts, names, buttons, inputs, tabs |
| `text-small` | 14 / 20 | 400–600 | Facts lines, meta lines, tags, chips, score in a 44 badge |
| `text-caption` | 12 / 16 | 500–700 | Timestamps, counts, tab bar labels, footnotes, labels above a field (`eyebrow`), score in a 32 badge |

Story sizes, recap only: `text-poster` 56 / 60 and `text-giant` 96 / 96.
The wordmark is a logo, not type: "sufra" 28/32 800 and سفرة in Reem Kufi 19/24. It is exempt
from the scale and never reused as text.

Rules:
- Sentence case everywhere. No all-caps labels (`eyebrow` is 12/16 600, sentence case).
- Body text never below 14. Nothing below 12, ever.
- No `text-[Npx]` in code. If a size isn't a token, it isn't allowed.

## 3. Colour and contrast

Every text colour must reach **4.5:1** on every surface it sits on (3:1 for 24px+ or 18.66px+
bold). Measured values:

| Text colour | paper `#FFFFFF` | sunken `#F5F4F2` | photo `#ECEAE6` |
|---|---|---|---|
| ink `#1A1918` | 17.6 | 16.0 | 14.6 |
| inkSoft / muted `#6B6864` | 5.5 | 5.0 | 4.6 |
| maroon `#7A2E1D` | 9.4 | 8.5 | 7.8 |
| maroonDeep `#5E2216` | 12.2 | 11.1 | 10.2 |
| greatInk `#1E5E3C` | 7.7 | 7.0 | 6.4 |
| fineInk `#7A5205` | 6.9 | 6.3 | 5.8 |
| lowInk `#8E3624` | 7.8 | 7.1 | 6.5 |
| white on maroon | 9.4 | | |
| white on great `#2F7A52` / low `#B4472F` | 5.2 / 5.4 | | |
| ink on fine `#C98A1B` | 6.0 | | |

Not text colours (they fail 4.5:1, so strokes, rings, fills and placeholders only):
- `faint #B9B5B0` (2.0): empty score rings, dashed outlines, the empty-photo camera.
- `fine #C98A1B` (2.9): the amber score ring and fill. White on it fails, so the solid amber
  badge uses `ink` text.
- `great`, `low`: score rings and fills; their `-ink` partners carry the number.
- `line #E7E5E2`: hairlines, card and control borders.

Roles:
- **Paper** (white) is the background everywhere. **Sunken** is chips, inputs and quiet panels.
  Cards are white with a 1px `line` border. No shadows.
- **Rust (`maroon`)** is the only brand accent: wordmark, text links, primary buttons, the
  Rate button, focus rings.
- **Score scale** is the only other colour: great 4.5+ green, fine 3.0–4.4 amber, low under 3 red.
  A white circle with a 2px ring and an `-ink` number, or a solid fill in the feed.
- No gradients, no drop shadows, no emoji in UI.

## 4. Shape

| Token | px | Use |
|---|---|---|
| `rounded-sm` | 8 | Small thumbnails |
| `rounded-md` | 12 | Buttons, inputs, list rows, the Rate button |
| `rounded-lg` | 14 | Cards, photos, panels, sheets, map |
| `rounded-full` | 9999 | Chips, tags, avatars, score badges, sidebar pill |

One border weight: 1px (`line`). Score rings are 2px. Dividers are hairlines inset to the text.

## 5. Motion

Following Emil Kowalski's rules. Motion exists to give feedback or explain a change. If it can't
name one of those, it doesn't ship.

| Moment | How often | Motion |
|---|---|---|
| Tab switch, sidebar nav | 100+ a day | **None.** Tabs are peers. |
| Scrolling, typing | constant | None. |
| Any press (rows, buttons, chips) | tens a day | `press`: scale to 0.97, 120ms, `ease-out`. |
| Chip / tab / score step selected | tens a day | Colour crossfade, 160ms, `ease-out`. |
| Like, save to want-to-try | tens a day | Icon settles from 0.85 → 1 in 160ms (`animate-pop`). |
| Rating saved | a few a week | Score enters: opacity 0 → 1, scale 0.85 → 1, 160ms. |
| New content block | rare | `animate-rise`: opacity 0 → 1, 12px up, 240ms. Never on scroll. |
| Screen change, sheet | — | None on web; native stack defaults on phone. |

Curves:
- `ease-out = cubic-bezier(0.23, 1, 0.32, 1)` for anything entering or responding.
- `ease-in-out = cubic-bezier(0.77, 0, 0.175, 1)` for things moving on screen.
- Never `ease-in`. Never `scale(0)`. Nothing over 300ms, except recap story transitions.

Rules:
- Only `transform`, `opacity` and colours animate. Never width, height, margin or padding.
- **Reduced motion:** scale and translation are dropped; colour and opacity changes stay.

## 6. Layout

| Width | Layout |
|---|---|
| under 1024 | **Phone.** One column capped at 560 and centred, bottom tab bar with the Rate button in the middle. |
| 1024 to 1279 | **Laptop.** A 240 sidebar (wordmark, Feed / Explore / Lists / You, a full-width Rate button) and a 640 content column. No bottom bar. |
| 1280 and up | **Desktop.** The laptop layout plus a 320 right rail: your monthly recap, friends this week, your want-to-try list. |

Rules:
- The content column never stretches. Text lines stay under about 70 characters.
- The sidebar and rail stay put while the column scrolls, separated by 1px `line` borders.
- Sidebar items are 48 tall pills: 24 icon, 16 label. Current: `sunken` pill, `ink`, bold.
  Others: `inkSoft`, darkening to `ink` on hover.
- Phone content is 20px from each edge; the laptop column uses 24.
- Immersive screens (restaurant, post, rate, order, recap) hide the tab bar and always show a
  Back or Close control top-left.
- Fixed bars never cover focused content: the page keeps `scroll-padding` equal to their height.

## 7. Patterns

- **Score badge** is the hero of any rating. Never stars.
- **Friends first**: wherever there are ratings, friends come before everyone.
- **Halal facts** are quiet text, never coloured icon soup. Unknown facts read "Not confirmed yet"
  in `muted`, never guessed.
- **Photos**: a real photo, or an empty `photo` slot with a small camera. The restaurant page hero
  uses `PlateArt` until photos exist.
- Icons come from `components/Icon.tsx`: 24 grid, 1.75 stroke, round caps.

## 8. Forms and keyboard

- Every field has a visible label or a visible placeholder plus an `sr-only` label.
- Focus is always visible: a 2px `maroon` ring (`:focus-visible`), or a `maroon` border on text
  fields. Custom controls built on hidden inputs show the ring on their label.
- The first Tab stop on every page is "Skip to content".
- Sheets (rate) close on Escape as well as their Close button.
- A disabled primary button says what's missing ("Pick a score"), so the empty state explains
  itself. Text fields have a `maxLength`: dish 80, comment 300, notes 500, order note 200.
- Every search shows a "No places match" line, never a blank list.

## 9. Copy

- Talk like a friend: "Notes for your friends", "Go now. Bring people."
- Halal status is facts only: who certified it and when. No religious rulings.

## Known drift (resolve after Demo Day)

The phone app (`src/theme.ts`) still differs from this file:
- Font is Figtree, not Hanken Grotesk.
- Every score is rust, with no green / amber / red scale.
- Radii are 8 / 10 / 10 / 16, not 8 / 12 / 14 / full; ink is `#191919`, sunken `#F3F3F3`.
- Phone screen padding is 16, not 20.
Pick one direction for both apps, then update this file and the losing codebase together.
