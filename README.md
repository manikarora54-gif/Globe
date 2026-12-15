# World Atlas — An Interactive 3D Encyclopedia of Earth

A 3D interactive globe where you select any country and explore its geography,
history, culture, economy, and government — travel through a historical
timeline, and ask **Atlas AI** about whatever place or era you're looking at.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript** + **React 19**
- **Tailwind CSS v4** for styling, hand-rolled shadcn-style UI primitives on **Radix UI**
- **react-globe.gl** / **three-globe** / **Three.js** for the 3D globe
- **Zustand** for client state (selection, mode, timeline year, search/panel state)
- **cmdk** for the command-palette search
- **@anthropic-ai/sdk** for Atlas AI, streamed from a Next.js Route Handler
- Country border geometry from **world-atlas** (Natural Earth 1:50m, via `topojson-client`)

No database is used — see [Data layer](#data-layer) below for why, and how to
swap one in.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Optional | Enables **Atlas AI**. Without it, the assistant panel opens but clearly explains it isn't configured instead of failing silently. |
| `ATLAS_AI_MODEL` | Optional | Overrides the model used for Atlas AI (defaults to `claude-sonnet-5`). |

Create a `.env.local` with `ANTHROPIC_API_KEY=sk-ant-...` to turn on the assistant.

## What's implemented

**Core globe (Phase 1)**
- 3D Earth with real country borders, dark space background, procedural starfield, atmosphere glow, auto-rotate, drag-to-rotate, scroll/pinch-to-zoom
- Click any of the world's ~195 countries to get a rich tabbed panel (Overview, Geography, People, Economy, Government, Culture, Travel) with real, sourced data. Only genuine dependent territories and a few disputed regions with no clean ISO code (Puerto Rico, Hong Kong, Greenland, Western Sahara, etc.) fall back to a short explanatory note — never a dead click.
- Global search (⌘K) across all ~195 countries, cities, and historical events, categorized results, flies the camera to the selection
- Fully responsive: side panel on desktop (≥1024px), full-width bottom sheet on mobile *and* tablet (portrait and landscape up to 1024px, where a narrow 420px sidebar would feel cramped); touch rotate/pinch works

**History mode (Phase 2)**
- Timeline scrubber from 2600 BC to today with era shortcuts (500 BC, 0, 500, 1000, 1500, 1800, 1900, 1945, 1990, 2026)
- ~30 real, sourced historical events (wars, revolutions, treaties, independence, etc.) plotted on the timeline and as pulsing rings on the globe at their real location
- Per-country historical timelines (e.g. Germany: Holy Roman Empire → unification → WWI → Nazi Germany → division → reunification)
- Event detail panel with related countries, key figures, and linked events

**Knowledge graph (Phase 3, partial)**
- Cities: population, founding, history, landmarks, and their own mini-timelines, linked from their country
- Country relationships (border / alliance / trade / historical conflict / diplomatic / colonial history) with plain-language descriptions, clickable to jump between related countries
- Cross-navigation: events link to countries, countries link to events and cities, search jumps to any of them

**Atlas AI (Phase 4)**
- Context-aware chat: the backend is told the currently selected country/city/event and, in History Mode, the selected year, so "why did this happen here?" resolves correctly
- Streams responses from Claude via a Next.js Route Handler; system prompt explicitly instructs the model not to fabricate specific facts and to flag time-sensitive figures as approximate
- Graceful, honest "not configured" state when `ANTHROPIC_API_KEY` is absent, rather than a broken chat box

**Visualization modes (Phase 5, partial)**
- **Explore**, **History**, **Population**, and **Economy** modes are live, both colored using real data for all ~195 countries
- **Languages**, **Climate**, **Geography**, **Conflict**, **Empires**, **Trade** are visible in the mode switcher and clearly labeled "coming soon" rather than silently doing nothing

## Data layer

There is no live database in this build. `src/lib/data-provider.ts` is a thin
access layer that every component reads through instead of importing the
underlying JSON/TS data files directly — country, city, and event data
currently live in `src/data/*.ts`. Swapping in Wikidata, a Postgres/Supabase
schema, or any other source later means rewriting `data-provider.ts` only;
no UI code needs to change.

All ~195 countries (`src/data/countries.ts`, merging 10 originally
hand-curated "flagship" entries with `src/data/countries-extended.json`,
185 more) now get the same full profile depth: geography, people, economy,
government, culture, travel, a historical timeline, and relationships to
other countries, each with a source list. Figures (GDP, population, etc.)
are real-world order-of-magnitude estimates compiled from widely published
World Bank / UN / IMF-style statistics — reliable for a general picture,
not precise real-time data, and intentionally thinner for countries with
less public statistical coverage rather than padded to look complete.

Genuinely non-sovereign dependent territories (Puerto Rico, Hong Kong,
Macao, Greenland, Bermuda, the Crown dependencies, French/British/Dutch/US
overseas territories, etc.) and a handful of disputed regions that share no
single clean ISO numeric id in this map data (Kosovo, Somaliland, Northern
Cyprus, Western Sahara) are intentionally left out of both tiers — they
still resolve to a short, honest explanatory panel rather than invented
government/economy data.

Historical events and timelines are all real, independently verifiable
history (Berlin Wall, Meiji Restoration, Indian independence, etc.) —
nothing on the timeline is invented.

Country border geometry is Natural Earth 1:50m via the `world-atlas` npm
package, served as a static JSON file from `/public/data` and converted to
GeoJSON client-side with `topojson-client`.

## What's not implemented yet

Being upfront about the gap between this build and the full spec:

- **No historical border geometry.** History Mode changes the timeline,
  the events shown, and each country's historical era description, but the
  country *shapes* on the globe are always present-day borders — real
  historical border shapefiles (e.g. for the Holy Roman Empire or the USSR)
  are a substantial data-sourcing effort on their own.
- **No dedicated People/Empire/War/Treaty entity pages.** Notable people,
  empires, and organizations appear as labels inside country and event
  panels rather than as their own explorable profiles with a full knowledge
  graph.
- **Languages / Climate / Geography / Conflict / Empires / Trade modes**
  are stubbed as "coming soon" in the UI rather than built, since each needs
  its own reliable geographic dataset.
- **No persistence/accounts.** There's no database — see above.

## Known environment note

This was built and tested primarily in a sandboxed container with no
hardware GPU, where WebGL falls back to software rasterization
(SwiftShader). A raw WebGL clear-loop hits 60fps there, but this scene's
alpha-blended country layers and atmosphere shader drop to only a few fps
under that specific software renderer — real hardware-accelerated browsers
(what actual users have) render the same scene smoothly. Antialiasing is
disabled and the device pixel ratio is capped to keep the app light on
lower-power real hardware too.

## Scripts

```bash
npm run dev     # start the dev server
npm run build   # production build
npm run start   # run the production build
npm run lint    # eslint
```
