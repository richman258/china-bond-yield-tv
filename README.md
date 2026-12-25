# China Bond Yield TV

A mobile-first charting page for China's 10-year and 30-year government bond yields.

## Current status

This repository contains the first application scaffold. The interface is designed to show:
- 10Y and 30Y yield series
- Intraday, daily, weekly, and monthly views
- Source and last-update status
- No fabricated or placeholder market quotes

**Live market data is not enabled yet.** The API deliberately reports that a verified provider is not configured. Historical and intraday feeds must be validated before the page can display market values.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Connect this repository to Cloudflare Workers Builds, or deploy with Wrangler:

```bash
npm install
npx wrangler deploy
```

## Data integration requirements

Before enabling quotes, verify the provider's:
1. Official endpoint and permitted usage
2. Intraday update frequency and trading-session coverage
3. Historical daily curve coverage
4. Timestamp, units, and holiday behavior

Weekly and monthly bars should be aggregated from verified daily observations. Intraday charts must never be populated by interpolating daily data.

## Project structure

- `public/index.html` — chart interface
- `src/index.js` — API and static asset routing
- `wrangler.jsonc` — Cloudflare Workers configuration
