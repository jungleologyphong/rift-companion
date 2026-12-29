# RIFT — League of Legends Companion

> A modern, Vietnamese-language League of Legends companion web app featuring live Riot API player lookups, an interactive 3D T1 Hall of Fame, a 4D animated Hextech background, an esports match scoreboard, and an official YouTube Worlds anthem player.

**English** | [🇻🇳 Tiếng Việt](README.vi.md) · **Live Preview (Static):** [jungleologyphong.github.io/rift-companion](https://jungleologyphong.github.io/rift-companion/)

![Rift Companion Home — 4D Animated Ryze Player Search Hero](docs/screenshots/home-ryze-hero.png)

---

## Overview

**RIFT** is an independent League of Legends companion built with **Vanilla ES Modules**, **Three.js**, **Vinext**, **Cloudflare Workers**, and **Cloudflare D1 (SQLite)**. It combines static Riot Data Dragon game data (`16.21.1`, `vi_VN`) with real-time Riot Games API player profiles, match histories, interactive objective/kill timelines, and a museum-lit 3D T1 championship gallery.

---

## Features

### 1. Home Dashboard & 4D Animated Ryze Hero
- Prominent **Player Search** form (`Region` + `Riot ID Name#TAG`) directly inside an interactive **4D Ryze** hero frame with mouse-driven perspective tilt, dual spinning SVG arcane rune rings, Realm Warp glow, and a crackling particle canvas.
- Quick-lookup chips for recent searches (persisted in `localStorage`).

### 2. Esports Match Schedule & Official Logos
- Clean scoreboard displaying **27 matches** (15 upcoming fixtures shown first, followed by 12 recent completed results) with **32 locally cached official team and league logos** (`Worlds`, `LCP P&R`, `LEC`, `CBLOL`).
- Interactive league filter tabs, team crests, match scores, `BO5` / `BO3` / `BO1` tags, and high-contrast backing plates for dark-ink logos.

![Esports Schedule with Official Team and League Logos](docs/screenshots/esports-schedule.png)

### 3. Live Player Lookup, Match History & Interactive Timeline
- **Player Profiles** across 17 Riot platforms (default: `VN2`): summoner level, profile icon, Ranked Solo/Duo & Flex tiers, LP, W/L, and champion masteries.
- **Paginated Match History** (10 matches per page) with queue/champion filters, detailed scoreboards, items, summoner spells, runes, damage, gold, and vision stats.
- **Interactive Match Timeline**: scrub Dragon, Baron, and kill events directly on the Summoner's Rift minimap with estimated teamfight grouping.
- **Regional Challenger Ladder** and an **Indexed Champion Leaderboard** powered by the open ranking formula in [`RANKING.md`](RANKING.md) (strictly evaluating explicitly looked-up players and fetched matches — never fabricating hidden MMR).

### 4. T1 3D Hall of Fame (`#/team/cups`)
- Interactive showcase of **23 SKT T1 / T1 championships** (`Worlds`, `LCK / Champions`, `MSI`, `EWC`, `KeSPA Cup`, `IEM`, `All-Star`) powered by **10 custom Blender 3D GLB trophy models** with drag-to-rotate and zoom controls.
- **Per-trophy exhibition lighting**: Three.js spotlights, rim lights, pedestal uplight, backlit halo glow, and CSS volumetric ceiling beams tailored to each tournament's color palette.
- **Distinct Championship Rosters & Season-Matched Portraits**: every single championship year lists its verified starting lineup, substitutes, coaches, Finals MVP badge, match score, and contribution notes — complete with **114 locally optimized WebP portraits** covering all **50 players and coaches** (prioritizing exact season photos from 2012 through 2025).

| Worlds 2025 — Lit 3D Trophy & Honor Roll | Worlds 2013 — Classic Era SKT T1 |
| :---: | :---: |
| ![T1 Hall of Fame Worlds 2025](docs/screenshots/t1-hall-of-fame.png) | ![SKT T1 Worlds 2013 Roster](docs/screenshots/t1-worlds-2013.png) |

### 5. Champion Database, Tier List, Items & Runes
- All **173 champions** with search, role filtering, abilities, passive, lore, recommended builds, and local portraits.
- **Tier List** powered by cached LoLalytics Emerald+ global snapshots across all 5 roles with hourly server checks when backed by D1.
- **Item Catalog & Custom 6-Slot Builder** (persisted in `localStorage`) and **5 Rune Trees**.

### 6. 3D/4D Hextech Animated Background & Official YouTube Music Dock
- Full-viewport **Three.js Hextech Nexus astrolabe** background with 3-axis rotating rings, drifting rune shards, undulating energy wave mesh, rising wisps, pointer/scroll parallax, and **route-reactive color moods**:
  - Default pages: **Hextech Cyan & Gold**
  - Team / Hall of Fame: **T1 Crimson & Championship Gold**
  - Ranked / Players: **Challenger Sapphire & Gold**
- Persistent mini **official YouTube IFrame Player** (`35%` default volume, autoplay with first-gesture fallback, collapsible dock, prev/next, playlist picker) streaming **5 official League of Legends channel anthems**: *Legends Never Die*, *RISE*, *GODS*, *Warriors*, and *Heavy Is The Crown*.
- Subtle **Web Audio API Hextech UI sound effects** (hover, navigation, selection, and trophy chord) with independent toggles in the topbar settings popover (`⚙`).

![3D Challenger Sapphire Mood Background](docs/screenshots/ranked-3d-mood.png)

---

## Getting Started (Local Development)

### Requirements
- **Node.js `>= 22.13.0`** (required for `node:sqlite` tests and Wrangler/Workers runtime)
- A valid **Riot Games API key** (optional — static pages, champion database, schedule, and 3D Hall of Fame work without a key)

### 1. Install & Build
```bash
git clone https://github.com/jungleologyphong/rift-companion.git
cd rift-companion
npm ci
npm run build
```

### 2. Configure Local Database & Riot API Key
Apply the initial D1 migration locally (first time only):
```bash
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB \
  --local --config dist/server/wrangler.json --persist-to .wrangler/state \
  --file drizzle/0000_harsh_photon.sql
```

Create a private `.dev.vars` file (already gitignored) based on `.dev.vars.example`:
```env
RIOT_API_KEY=RGAPI-your-key-here
```

> **Security:** Never commit `.dev.vars`, API keys, or account credentials to source control.

### 3. Run Locally
```bash
# Development mode (HMR)
npm run dev -- --port 5173

# Production-like local Cloudflare Workers preview
npm start
```
Open `http://127.0.0.1:8787/` (or the port printed in your terminal).

### 4. Tests & Checks
```bash
npm run check
npm test
npm run build
```

---

## Usage Guide

| Section | Hash Route | What You Can Do |
| :--- | :--- | :--- |
| **Home** | `#/` | Search players by Riot ID inside the 4D Ryze hero; browse the 27-match esports schedule and filter by league. |
| **Champions** | `#/champions` | Filter all 173 champions by role, search by name, switch grid/table view, and inspect abilities/builds. |
| **Tier List** | `#/tierlist` | View Emerald+ Solo/Duo snapshots by patch and role. |
| **Player Search** | `#/players` | Look up live Riot profiles, Ranked tiers, masteries, match history, and match timelines. |
| **Rankings** | `#/rankings` | Check regional Challenger ladders and indexed champion leaderboards (`#/formula` explains scoring). |
| **T1 Hall of Fame** | `#/team` / `#/team/cups` | Explore the 3D trophy cabinet, drag/zoom 10 Blender GLB cups, switch seasons, and inspect all 50 champions & coaches. |
| **Items & Runes** | `#/items` / `#/runes` | Browse items, assemble a persistent 6-slot build, and explore the 5 rune trees. |
| **Atmosphere & Audio** | Topbar `♪` / `⚙` | Toggle 3D/4D background motion, UI sound effects, mini YouTube dock, track selection, and volume (defaults to `35%`). |

---

## Deployment

### Static Hosting (GitHub Pages)
Push to `main` with **Settings → Pages → Source: GitHub Actions**. The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) deploys `./public` automatically (static features, 3D trophies, 4D backgrounds, schedule, YouTube player, and `riot.txt`).

### Full Stack with Live Riot API (Cloudflare Workers + D1)
1. Authenticate: `npx wrangler login`
2. Create a production D1 database: `npx wrangler d1 create rift-companion-db`
3. Replace the placeholder `database_id` in `vite.config.ts` with your real D1 ID.
4. Build and run migrations:
   ```bash
   npm run build
   npx wrangler d1 execute DB --remote --config dist/server/wrangler.json --file drizzle/0000_harsh_photon.sql
   ```
5. Store your Riot key as a Worker secret:
   ```bash
   npx wrangler secret put RIOT_API_KEY --config dist/server/wrangler.json
   ```
6. Deploy: `npx wrangler deploy --config dist/server/wrangler.json`
7. Attach your custom domain in **Cloudflare Dashboard → Workers & Pages → Settings → Domains & Routes**.

---

## Project Structure

```text
public/               Frontend HTML/CSS/ES modules & local assets
  app.js              SPA router, home hero, champions, items, runes
  home-fx.mjs         4D Ryze parallax/particles & esports match schedule
  players.js          Riot ID lookup, profiles, match history & leaderboards
  team.mjs            T1 team page & 23-trophy Hall of Fame UI
  trophy.mjs          Three.js 3D trophy viewer with per-cup spotlight rigs
  t1-history.mjs      Historical championship squads, MVPs & contributions
  t1-portraits.mjs    Season-matched portrait manifest (197 entries)
  rift-bg.mjs         Full-viewport 3D/4D Hextech animated background
  rift-audio.mjs      Official YouTube anthem list & Web Audio UI SFX
  atmosphere.mjs      Topbar audio controls & persistent YouTube mini dock
  assets/             Data Dragon assets, 3D GLBs, T1 portraits & team logos
  vendor/             Bundled Three.js r187 & GLTFLoader (MIT)
app/                  Vinext root & API route bridge
server/               Riot API client, D1 caching, rate limiter & endpoints
db/ & drizzle/        Drizzle schema & D1 SQL migrations
tests/                Node unit & integration tests (30 tests)
scripts/              Build helpers, Blender trophy generator & tier importer
```

---

## Disclaimer & Credits

- **Non-affiliation:** RIFT is an independent fan project and is **not endorsed by, affiliated with, or sponsored by Riot Games** or any esports organization. *League of Legends* and all game imagery/trademarks belong to Riot Games, Inc.
- **Game data & art:** Riot Data Dragon (`16.21.1`) and Riot Games API.
- **Esports team/league logos:** Official marks displayed solely for match identification.
- **Historical player portraits:** Archival seasonal photos sourced from Leaguepedia.
- **Music playback:** Embedded via the official YouTube IFrame Player API from the official League of Legends YouTube channel.
- **3D engine:** Three.js r187 & GLTFLoader (MIT License, bundled in `public/vendor/`).
- Detailed API documentation: [`API.md`](API.md) · Ranking methodology: [`RANKING.md`](RANKING.md).
