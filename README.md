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

### Intraday source candidate: CFETS / ChinaMoney

The official CFETS English real-time yield-curve page is publicly viewable and includes the 10-year and 30-year Treasury tenors. It states that the curve is published from 09:30 and refreshed every minute until 17:00 on trading days, with bid, ask, and mid-market curves. This is the strongest public intraday source candidate identified so far.

Official page: https://www.chinamoney.org.cn/english/bmkycvrty/

The Chinese page is also available: https://www.chinamoney.org.cn/chinese/bkcurvrty/

Important: the public page being viewable does not prove that its underlying data endpoint is stable or that automated redistribution is permitted. The page's live data endpoint, timestamp semantics, and reuse terms still need validation before enabling automated ingestion.\n\nThe separate ChinaMoney data-interface service describes its market-data subscriptions as services for market-member institutions. Therefore, the public webpage's availability does not by itself establish that an unrestricted API is available for this project. The exact public-data retrieval route and permitted reuse must be confirmed before implementation. Official interface information: https://www.chinamoney.org.cn/chinese/dataInterfaceService/

### Historical source candidate: ChinaBond

ChinaBond publishes the government-bond yield curve with 10-year and 30-year points. Its public description says end-of-day curves are published on working days at about 17:30 China time. Historical daily observations can support daily, weekly, monthly, and longer-range views once a stable retrieval route and permitted use are confirmed.

Official latest curve: https://yield.chinabond.com.cn/cbweb-cbrc-web/cbrc/more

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
