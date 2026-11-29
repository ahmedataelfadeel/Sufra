# Sufra design rules

The goal is an app that feels made by people, not generated. When adding UI, keep to these.

## Palette (from the pitch deck), see `src/theme.ts`
- **Paper** `#FBF7F1` is the background everywhere. Cards are white with a 1px warm line, no shadows.
- **Maroon** `#7C2D1E` is the one accent: primary buttons, active tab, top scores. Don't introduce new accent colours.
- **Ochre** `#B9852B` is for small highlights only (Arabic wordmark, trophy, mid scores).
- **Olive** marks team-verified; **maroon tint** marks certified.
- No gradients. No drop shadows. No emoji in UI.

## Type
- **Fraunces** (serif) for screen titles, restaurant names on their page, scores and rank numbers.
- **Inter** for everything else. Eyebrow labels are 11pt uppercase with letter spacing.
- Sentence case for all labels and buttons.

## Patterns
- **Score badge** (`<Score>`) is the hero of any rating: a filled maroon circle for 4.5+, outlined for 3.8+, ochre for 3+. Never stars.
- **Ranked rows** (`<PlaceRow>`): serif rank number on the left (top 3 in maroon), name, one line of facts, friends who've been, score on the right. Hairline dividers inset to the text.
- **Halal facts** are quiet text tags, never icons-with-colours soup. Order: certified/verified, zabiha, slaughter, alcohol.
- **Friends first**: wherever there are ratings, show friends before the community.
- Icons come from `components/Icon.tsx` (our own set). Add new ones there in the same style: 24 grid, 1.75 stroke, round caps.
- Placeholder art (`<PlateArt>`) stands in for photos. Real photos replace it automatically.

## Copy
- Talk like a friend: "Notes for your friends", "Go now. Bring people."
- Facts only on halal status: who certified it and when. No religious rulings.
