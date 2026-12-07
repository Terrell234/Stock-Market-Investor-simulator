# Stock Market Analysis

Obsidian Bank is a Next.js stock-market research workspace with Yahoo Finance quotes, searchable equities, company analysis, a saved watchlist, market themes, and historical-trend outlook scenarios.

The Picks, Analysis, Watchlist, and Themes screens request quote prices, daily changes, and historical trends from Yahoo Finance. The Picks screen compares five-year annualized returns for featured companies and shows volatility and month-end sampled drawdown. Search by company name or ticker to find equities beyond the featured list. The Outlook page estimates potential values for 1, 3, and 5 years using the selected stock's five-year annualized historical return. Its conservative and upside scenarios subtract or add one annualized standard deviation of monthly historical returns. These are simple extrapolations—not analyst forecasts, guarantees, or recommendations. Yahoo search is not an exhaustive or supported public catalog; coverage depends on Yahoo Finance. Discovered symbols are validated server-side before quote requests. Yahoo's endpoints are unofficial; quotes may be delayed or rate-limited, and clearly identified sample prices may appear for featured stocks when data is unavailable. Historical drawdown is calculated from monthly observations and may miss intramonth declines. Research themes are editorial starting points, not investment recommendations. Watchlists, discovered symbols, and price alerts work locally without an account; with Google sign-in, they are synchronized to the user's Supabase account. Alerts are checked while the app is open but do not send push notifications. The workspace can export a JSON snapshot locally. It does not place brokerage orders.

## Local Development

Requirements: Node.js 20.9 or later and npm.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable (or legacy anon) key. The app can still display market research without Supabase; sign-in and cloud saves require it.
3. Start the development server with `npm run dev` and open `http://localhost:3000`.

## Sign-In and Cloud Saves

Users can sign in with Google or create an account with an email address and password through Supabase Auth. Google sign-in uses the user's Google identity; it does not request access to their Gmail inbox.

1. In Google Cloud Console, create an OAuth client ID for a web application and add Supabase's Google callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) as an authorized redirect URI.
2. In Supabase, enable **Google** under **Authentication → Providers** and enter the Google OAuth client ID and secret.
3. Enable **Email** under **Authentication → Providers**. Configure email confirmation and SMTP in Supabase for production account verification and delivery.
4. Add `http://localhost:3000/auth/callback` and your production app callback URL to Supabase's allowed redirect URLs, and set the production Site URL in Supabase.
5. Apply `supabase/migrations/20261206000000_user_progress.sql` to the Supabase project. It creates the progress table and row-level security policies so each account can only access its own data.
6. Use **Sign in with Google** or **Email** in the app. Email sign-up may require confirming the address before the first sign-in. Existing browser progress is uploaded on the first sign-in; subsequent updates sync automatically and are restored on later sign-ins.

Do not disable row-level security or expose a Supabase service-role key in the browser.

Routes: `/` for Picks, `/analysis` for company analysis, `/watchlist` for saved symbols and price alerts, `/outlook` for historical-trend projections, `/portfolios` for market themes, and `/data-sources` for Yahoo Finance connection details. The former `/simulator` route redirects to `/outlook`. The Supabase browser and server clients are available in `lib/supabase/client.ts` and `lib/supabase/server.ts`. Session cookies are refreshed by `proxy.ts`.

## Vercel Deployment

Import this repository into Vercel and keep the detected Next.js framework settings and default build command (`npm run build`). In **Project Settings → Environment Variables**, add:

- `NEXT_PUBLIC_SUPABASE_URL`: the project URL from Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported.

Set them for the deployment environments you use, then redeploy. The public key is intended for browser use; protect data with Supabase Row Level Security and never add a service-role key to a `NEXT_PUBLIC_` variable.