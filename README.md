# FlipTop Analytics

Open-source historical battle records, Win/Loss database, tournament brackets, and analytics platform for the **FlipTop Battle League** (2010–2026).

Created and maintained by **Henzel**.

## Features

- **League Dashboard:** Total documented battles, rappers, events, yearly activity charts, most active MCs, top winning emcees, most-viewed battles, and global search across MCs, crews/groups (`reppin`), alter egos, former names, divisions, and hometowns.
- **Rapper Rankings:** Searchable, sortable leaderboard with division filters, format splits (`1v1`, `2v2`, `Royal Rumble`, `Tournament`), minimum verified battle thresholds, and cumulative YouTube views.
- **Rapper Profiles:** Career Win/Loss/Draw record, Win %, winning/losing streaks, format breakdown, former names (`Formerly known as`), alter egos (`Alter Ego`), total YouTube views, average battle length, battle history, and opponent head-to-head links.
- **Battle Database:** Filterable archive of 1,440+ battles with judge scores (where documented), battle durations, verification badges, and direct YouTube links (including multi-part `Pt 1` / `Pt 2` uploads).
- **Tournament Brackets:** Visual bracket progression for *Isabuhay*, *Dos Por Dos*, and *Langit Lupa* highlighting advancing winners and champions.
- **Head-to-Head Comparison:** Side-by-side career comparison and direct matchup history between any two emcees.

## Architecture

- **`data/`** — Canonical YAML records for rappers (`data/rappers/`), battles (`data/battles/`), events (`data/events/`), and generated summaries (`data/statistics/`).
- **`schemas/`** — JSON Schema definitions (`rapper.schema.yaml`, `battle.schema.yaml`, `event.schema.yaml`) enforced on every build.
- **`scripts/`** — Python data pipeline for collection, normalization, YouTube matching (including alter egos & multi-part uploads), schema/integrity validation, and statistics generation (`src/data/database.json`).
- **`src/`** — Static React + Vite + TypeScript + Tailwind CSS + Recharts frontend with zero backend dependencies.

## Local Development

### Prerequisites

- Node.js 18+ and npm
- Python 3.10+

### Setup & Run

```bash
git clone <your-repo-url>
cd fliptop-analytics

npm install

python3 -m venv .venv
.venv/bin/pip install pyyaml requests beautifulsoup4 jsonschema yt-dlp

npm run dev
```

`npm run dev` validates all YAML files, regenerates `src/data/database.json`, and starts the Vite dev server.

### Production Build

```bash
npm run build
```

Outputs a static bundle to `dist/` (including Cloudflare Pages `_headers` and `_redirects`).

## Refreshing Data & YouTube Views

Refresh YouTube view counts, durations, and newly uploaded `@fliptopbattles` videos locally (no API key required):

```bash
npm run data:refresh-views
```

To re-validate YAML and rebuild statistics after manual edits:

```bash
npm run data:build
```

## Contributing

Contributions are welcome! To add missing judge scores, correct battle metadata, or add historical details:

1. Edit the corresponding YAML file under `data/battles/`, `data/rappers/`, or `data/events/`.
2. Run `npm run data:build` to verify schema compliance and referential integrity.
3. Open a Merge Request / Pull Request with your source URLs included in `source_urls`.

## Data Policy

- Unjudged exhibitions/promo battles (`is_judged: false`) are never counted as wins or losses.
- Missing or undocumented outcomes use `null` and `unknown` — results are never fabricated.

## Credits & License

- **Creator & Maintainer:** Henzel
- **License:** [MIT](LICENSE)

*Disclaimer: This is an independent, unofficial fan-made statistics and archive project. FlipTop is a trademark of FlipTop Kru Corp. All battle videos and official media belong to their respective owners.*
