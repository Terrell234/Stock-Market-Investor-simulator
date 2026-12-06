# Stock Market Investor Simulator

Obsidian Wealth is a Next.js investing workspace with market picks, company analysis, a watchlist, virtual paper trading, and an ROI simulator.

The Picks, Analysis, Watchlist, and Portfolios screens request quote prices, daily changes, and historical price trends from Yahoo Finance. Search by company name or ticker to discover Yahoo Finance-listed equities beyond the featured stocks; the historical return calculator uses the same search to choose a company. Yahoo search is not an exhaustive or supported public catalog, and coverage depends on Yahoo Finance. Discovered symbols are validated server-side before quote requests. The Simulator estimates how a one-time investment would have changed over a selected past period; it is not a forecast. Yahoo's endpoints are unofficial; quotes may be delayed, requests may be rate-limited, and sample prices are shown when data is unavailable. Company metrics, scores, theses, curated allocations, and the legacy assumptions-based projection remain illustrative, not investment recommendations. Watchlist changes, discovered symbols, price alerts, and paper trades are stored in the browser; alerts are evaluated while the app is open but do not send push notifications. The workspace can export a JSON snapshot locally; it does not push data to GitHub or place brokerage orders. Supabase clients are available for a future database integration, but no database schema is configured.

## Local Development

Requirements: Node.js 20.9 or later and npm.

1. Install dependencies with `npm install`.
2. To use the optional Supabase clients, copy `.env.example` to `.env.local` and add the Supabase project URL and publishable (or legacy anon) key. The app does not require Supabase credentials to run or to retrieve Yahoo Finance quotes.
3. Start the development server with `npm run dev` and open `http://localhost:3000`.

Routes: `/` for Picks, `/analysis` for company analysis, `/watchlist` for saved symbols and price alerts, `/simulator` for the ROI simulator, `/portfolios` for thematic baskets and paper-trading positions, and `/data-sources` for Yahoo Finance connection details. The Supabase browser and server clients are available in `lib/supabase/client.ts` and `lib/supabase/server.ts`. Session cookies are refreshed by `proxy.ts`.

## Vercel Deployment

Import this repository into Vercel and keep the detected Next.js framework settings and default build command (`npm run build`). In **Project Settings → Environment Variables**, add:

- `NEXT_PUBLIC_SUPABASE_URL`: the project URL from Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported.

Set them for the deployment environments you use, then redeploy. The public key is intended for browser use; protect data with Supabase Row Level Security and never add a service-role key to a `NEXT_PUBLIC_` variable.