# Stock Market Analysis

Obsidian Bank is a Next.js stock-market research workspace with Yahoo Finance quotes, searchable equities, company analysis, a saved watchlist, market themes, and historical-trend outlook scenarios.

The Picks, Analysis, Watchlist, and Themes screens request quote prices, daily changes, and historical trends from Yahoo Finance. The Picks screen compares five-year annualized returns for featured companies and shows volatility and month-end sampled drawdown. Search by company name or ticker to find equities beyond the featured list. The Outlook page estimates potential values for 1, 3, and 5 years using the selected stock's five-year annualized historical return. Its conservative and upside scenarios subtract or add one annualized standard deviation of monthly historical returns. These are simple extrapolations—not analyst forecasts, guarantees, or recommendations. Yahoo search is not an exhaustive or supported public catalog; coverage depends on Yahoo Finance. Discovered symbols are validated server-side before quote requests. Yahoo's endpoints are unofficial; quotes may be delayed or rate-limited, and clearly identified sample prices may appear for featured stocks when data is unavailable. Historical drawdown is calculated from monthly observations and may miss intramonth declines. Research themes are editorial starting points, not investment recommendations. Watchlists, discovered symbols, and price alerts work locally without an account; after email sign-in, they are synchronized to the user's Supabase account. Alerts are checked while the app is open but do not send push notifications. The workspace can export a JSON snapshot locally. It does not place brokerage orders.

## Local Development

Requirements: Node.js 20.9 or later and npm.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add the Supabase project URL and publishable (or legacy anon) key. The app can still display market research without Supabase; sign-in and cloud saves require it.
3. Start the development server with `npm run dev` and open `http://localhost:3000`.

## Sign-In and Cloud Saves

Users can create an account and sign in with an email address and password through Supabase Auth.

1. In Supabase, enable **Email** under **Authentication → Providers** and keep email confirmation enabled.
2. Configure a custom SMTP provider under **Project Settings → Authentication → SMTP Settings**. Supabase's built-in mailer is for testing only, has a low send limit, and may only deliver to project team addresses.
3. Set the Supabase **Site URL** to your production app URL and add `http://localhost:3000/auth/callback` plus your production `/auth/callback` URL to the allowed redirect URLs.
4. In the Supabase SQL Editor, run the contents of `supabase/migrations/20261206000000_user_progress.sql`. This creates the progress table and row-level security policies so each account can only access its own data.
5. Choose **Sign in** in the app to sign in or create an account. Email sign-up requires confirming the address before the first sign-in. Check spam/junk and Supabase Auth logs if a confirmation email does not arrive. Existing browser progress is uploaded on the first sign-in; subsequent updates sync automatically and are restored on later sign-ins.

Do not disable row-level security or expose a Supabase service-role key in the browser.

Routes: `/` for Picks, `/analysis` for company analysis, `/watchlist` for saved symbols and price alerts, `/outlook` for historical-trend projections, `/portfolios` for market themes, and `/data-sources` for Yahoo Finance connection details. The former `/simulator` route redirects to `/outlook`. The Supabase browser and server clients are available in `lib/supabase/client.ts` and `lib/supabase/server.ts`. Session cookies are refreshed by `proxy.ts`.

## Vercel Deployment

Import this repository into Vercel and keep the detected Next.js framework settings and default build command (`npm run build`). In **Project Settings → Environment Variables**, add:

- `NEXT_PUBLIC_SUPABASE_URL`: the project URL from Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported.

Set them for the deployment environments you use, then redeploy. The public key is intended for browser use; protect data with Supabase Row Level Security and never add a service-role key to a `NEXT_PUBLIC_` variable.