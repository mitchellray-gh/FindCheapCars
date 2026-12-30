# AutoFind

Finds affordable used cars across several sites, scores them for reliability and value, and warns you about known engine and transmission failures before you go see one.

## Features

- **Quick finder**: pick a budget and what you need the car for
- **Known problems**: documented engine, transmission and cooling failures matched by model, year and engine, each with warning signs, what to check, and a source
- **Owner complaints and recalls**: live from NHTSA, grouped by part, with links to CarComplaints.com
- **Check a car**: the same report for any car by VIN or make and model, for cars you find on Facebook, Craigslist or a lot
- **Saved cars**: compare side by side (stored in your browser)
- **Buying help**: price against similar cars, monthly cost estimate, and an inspection checklist for that car
- **Many sites**: see below. The same car listed on several sites shows once, at its lowest price

## Listing sites

| Site | Needs | Notes |
|---|---|---|
| CarGurus, CarMax, AutoTrader | Nothing | Unofficial endpoints, so they can break or block you. CarGurus has been answering with a bot check |
| Cars.com | A local browser | Works only when the app runs on your computer, not on Vercel |
| Auto.dev | `AUTODEV_API_KEY` | Official API, dealer listings |
| MarketCheck | `MARKETCHECK_API_KEY` | Official API, dealer listings |
| eBay Motors | `EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET` | Official API. Auctions are left out |

"Search more sites" also opens AutoTempest, Facebook Marketplace, Craigslist, Carvana, TrueCar and others with your search filled in.

## Scoring

Overall score = 60% reliability + 40% value. Reliability adds up the parts below, scales them to 100, then subtracts points for known problems (up to 30). Owner, accident, service, market and days-listed data are left out when unknown.

| Reliability | Points | | Value | Points |
|---|---|---|---|---|
| Model rating | 35 | | Price vs similar cars | 40 |
| Miles for its age | 25 | | Price vs reliability | 30 |
| Title | 15 | | Service records | 15 |
| Owners | 15 | | Days listed | 15 |
| Accidents | 10 | | | |

A car with a serious known problem is capped at "Worth considering".

Known problems live in `apps/web/src/lib/knowledge/issues.ts`. After editing them, run `npm run rescore` in `apps/web`.

### Tiers

| Tier | Score Range |
|---|---|
| Top Pick | 80+ |
| Great Value | 65–79 |
| Worth Considering | 50–64 |
| Proceed with Caution | < 50 |

## Tech Stack

- **Frontend** — Next.js 15, React 19, Tailwind CSS
- **Backend** — Next.js API routes (serverless)
- **Database** — libSQL (SQLite) via Drizzle ORM — local file for dev, [Turso](https://turso.tech/) for production
- **Scraping** — CarGurus JSON API, Playwright for Cars.com/AutoTrader
- **Deployment** — Vercel-ready (monorepo)

## Project Structure

```
auto-find/
├── apps/
│   ├── api/              # Fastify server (legacy, used for local scraping)
│   └── web/              # Next.js app (frontend + API routes)
│       ├── src/
│       │   ├── app/
│       │   │   ├── api/          # Next.js API route handlers
│       │   │   ├── listing/      # Listing detail page
│       │   │   └── page.tsx      # Dashboard
│       │   ├── components/       # UI components
│       │   └── lib/
│       │       ├── db/           # Schema, client, services
│       │       └── scoring/      # Reliability + value scoring
│       ├── next.config.ts
│       └── vercel.json       # Vercel build settings
├── packages/
│   ├── shared/           # TypeScript type definitions
│   ├── db/               # Drizzle schema + seed data
│   └── scraping/         # CarGurus, Cars.com, AutoTrader scrapers
└── turbo.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Install

```bash
npm install
```

### Seed Database

```bash
cd apps/web
npm run seed
```

Schema creation and reference data (reliability ratings + source configs) run
automatically on first DB access, so this step is optional. For local dev it
creates a SQLite file at `./data/autofind.db`.

### Start Development

```bash
cd apps/web
DATABASE_PATH=../data/autofind.db npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scrape Listings

The dashboard starts empty. Trigger a scrape via the API:

```bash
# One source
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"source":"cargurus","zipCode":"60601","maxPages":10,"maxPrice":15000}'

# All available sources at once
curl -X POST http://localhost:3000/api/scrape \
  -H "Content-Type: application/json" \
  -d '{"source":"all","zipCode":"60601","maxPages":5,"maxPrice":15000}'

# Multiple zip codes for more results
curl -X POST http://localhost:3000/api/scrape -H "Content-Type: application/json" \
  -d '{"source":"cargurus","zipCode":"10001","maxPages":10,"maxPrice":15000}'

curl -X POST http://localhost:3000/api/scrape -H "Content-Type: application/json" \
  -d '{"source":"cargurus","zipCode":"90210","maxPages":10,"maxPrice":15000}'
```

**PowerShell:**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/scrape" -Method POST `
  -ContentType "application/json" `
  -Body '{"source":"cargurus","zipCode":"60601","maxPages":10,"maxPrice":15000}'
```

### Build for Production

```bash
cd apps/web
npm run build
```

## Deploy to Vercel

On Vercel the app keeps its database in a private **Vercel Blob** store: connect one to
the project under Storage and it works with no other setup. Each search saves the database;
if two searches finish at the same moment, the last one wins.

For heavier use, set the [Turso](https://turso.tech/) variables below. Turso is used
instead of Blob whenever they are set.

1. **Optional: create a free Turso database:**
   ```bash
   npm i -g @tursodatabase/cli
   turso auth signup
   turso db create autofind
   turso db show autofind --url        # -> TURSO_DATABASE_URL
   turso db tokens create autofind     # -> TURSO_AUTH_TOKEN
   ```
2. Push to GitHub.
3. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
4. Set **Root Directory** to `apps/web` and **Framework** to **Next.js**. Vercel may guess `apps/api` and Fastify, which fails to build.
5. Connect a private Blob store, or add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (from step 1).
6. Deploy, then trigger a scrape from the dashboard's **Get new listings** button
   (or `POST /api/scrape`) to populate the database.

> Local dev needs no env vars — it falls back to a SQLite file at
> `./data/autofind.db`. Set `TURSO_*` locally too if you want to share the
> hosted database.

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/listings` | List cars with filters (make, model, year, price, score, tier, etc.) |
| `GET` | `/api/listings/:id` | Single listing with score breakdown and Carfax summary |
| `GET` | `/api/reliability?make=&model=&year=` or `?vin=` | Known problems for any car |
| `GET` | `/api/complaints?make=&model=&year=` | NHTSA complaints and recalls (cached 30 days) |
| `GET` | `/api/sources` | Listing sites and whether each is ready |
| `GET` | `/api/stats` | Dashboard stats (total, avg score, tier distribution, top makes) |
| `GET` | `/api/makes` | Distinct makes in database |
| `GET` | `/api/models?make=X` | Models for a given make |
| `POST` | `/api/scrape` | Trigger a scrape job (source, zipCode, maxPages, maxPrice) |
| `GET` | `/api/scrape` | Recent scrape logs |

## Model ratings

Model ratings in `apps/web/src/lib/db/bootstrap.ts` are hand-entered estimates. They are labelled "Consumer Reports" and "JD Power" in the data, but have not been checked against either.

## License

MIT
