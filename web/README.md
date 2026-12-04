# Sufra web app (Next.js + Tailwind)

The web version of Sufra. It shares its restaurant data and logic with the phone app
(`../src/data`: seed, queries, recap), and takes every colour, size, radius and curve from
`../DESIGN.md`, set as Tailwind theme tokens in `src/app/globals.css` with Tailwind's defaults
switched off.

## Run it

```bash
cd web
npm install
npm run dev          # http://localhost:3000
npm run build        # static site in out/, host it anywhere
```

## Layouts

- Under 1024px: phone layout with a bottom tab bar.
- 1024px and up: sidebar navigation and a 640px content column.
- 1280px and up: adds a right rail (monthly recap, friends this week, want to try).

## Deploy (free)

Import the GitHub repo into Vercel and set the root directory to `web`. Or run
`npm run build` and upload `out/` to Netlify, Cloudflare Pages or GitHub Pages.

## QA

```bash
npm run build && npx serve out -l 4300     # in one terminal
node qa/shots.mjs r1                       # screenshots at 375 and 1440 + overflow/error log
node qa/flows.mjs                          # search, map, like, rate, recap
node qa/stage4.mjs <round>                 # DESIGN.md rules, every link, tab bar, forms, tab order
```

## Notes

- Demo data lives in the browser (localStorage). Supabase wiring is shared with the phone app
  plan in `../supabase/schema.sql`.
- Detail pages use query strings (`/restaurant/?id=...`) so the whole app exports as static
  files.
- The map uses Leaflet with CARTO light tiles over OpenStreetMap data (attribution shown).
