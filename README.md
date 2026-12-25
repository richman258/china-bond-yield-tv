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

## Data integration plan

### Intraday source candidate: ChinaMoney

The official ChinaMoney real-time bond yield curve page states that the first curve is published at 09:30 China time on each trading day and refreshed once per minute until 17:00. The curve includes 10-year and 30-year government-bond tenors, with bid, ask, and mean yield curves. This is the intended intraday source, subject to endpoint, access, and permitted-use validation.

Official page: https://www.chinamoney.org.cn/chinese/bkcurvrty/\n\nThe separate ChinaMoney data-interface service describes its market-data subscriptions as services for market-member institutions. Therefore, the public webpage's availability does not by itself establish that an unrestricted API is available for this project. The exact public-data retrieval route and permitted reuse must be confirmed before implementation. Official interface information: https://www.chinamoney.org.cn/chinese/dataInterfaceService/

### Historical source candidate: ChinaBond

ChinaBond publishes government-bond yield curves with 10-year and 30-year points. Its public description says the end-of-day curve is published on working days at about 17:30 China time. Historical daily observations can support daily, weekly, monthly, and longer-range views once a stable retrieval route and permitted use are confirmed.

Official history page: https://yield.chinabond.com.cn/cbweb-cbrc-web/cbrc/showHistory?locale=cn_ZH&mark=1

### Data integrity rules

1. Verify the official endpoint and permitted usage before enabling a feed.
2. Preserve source timestamps, timezone, bid/ask/mean definitions, and stale-data status.
3. Aggregate weekly and monthly bars only from verified daily observations.
4. Never populate intraday charts by interpolating daily data or substituting futures prices.
5. If a source is unavailable or stale, show that state instead of presenting a fabricated quote.

## Project structure

- `public/index.html` — chart interface
- `src/index.js` — API and static asset routing
- `wrangler.jsonc` — Cloudflare Workers configuration
