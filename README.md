# Stock Market Analysis

Obsidian Bank is a Next.js stock-market research workspace with Yahoo Finance quotes, searchable equities, company analysis, a saved watchlist, market themes, and historical-trend outlook scenarios.

The Picks, Analysis, Watchlist, and Themes screens request quote prices, daily changes, and historical trends from Yahoo Finance. The Picks screen compares live share prices and one-year historical-trend value estimates across featured companies, alongside five-year annualized returns, volatility, and month-end sampled drawdown. These estimates extrapolate historical returns and are not analyst forecasts, guarantees, or recommendations. Search by company name or ticker to find equities beyond the featured list and view their individual outlooks. The Analysis screen provides a transparent historical risk/reward check: negative returns are flagged as weak, high volatility or drawdown as elevated risk, and positive lower-risk histories as stronger profiles. This screen does not assess valuation, earnings, debt, business quality, or personal circumstances, so it is a research aid rather than a buy recommendation. The Outlook page estimates potential values for 1, 3, and 5 years using the selected stock's five-year annualized historical return. Its conservative and upside scenarios subtract or add one annualized standard deviation of monthly historical returns. Yahoo search is not an exhaustive or supported public catalog; coverage depends on Yahoo Finance. Discovered symbols are validated server-side before quote requests. Yahoo's endpoints are unofficial; quotes may be delayed or rate-limited, and clearly identified sample prices may appear for featured stocks when data is unavailable. Historical drawdown is calculated from monthly observations and may miss intramonth declines. Research themes are editorial starting points, not investment recommendations. Watchlists, discovered symbols, and price alerts work locally without an account; after email sign-in, they are synchronized to the user's Supabase account. Alerts are checked while the app is open but do not send push notifications. The workspace can export a JSON snapshot locally. It does not place brokerage orders.

The Picks and Analysis screens include 30 featured companies across multiple industries. Featured stock options and search results include a plain-language description of each business and general topics to watch; these are research prompts, not forecasts or recommendations. Company search supports keyboard navigation (arrow keys, Enter, and Escape) and can find additional Yahoo Finance-listed equities. For searched companies without a curated summary, the app clearly indicates that the overview is unavailable rather than guessing.

The workspace navigation includes a “New to stocks?” guide that explains share price, daily move, annualized return, annualized volatility, maximum sampled drawdown, historical estimates, risk labels, and quote sources in plain language.

## Local Development

Requirements: Node.js 20.9 or later and npm.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`. It contains this app's public Supabase URL and publishable key; override them if connecting to a different project. Sign-in and cloud saves use these public settings.
3. Install [Ollama](https://ollama.com/download). In this workspace, start the local server with `~/.local/bin/ollama serve`, then download the model with `~/.local/bin/ollama pull llama3.2` in another terminal. If Ollama is installed on your PATH, use `ollama` instead of `~/.local/bin/ollama`.
4. Start the development server with `npm run dev` and open `http://localhost:3000`.

## Sign-In and Cloud Saves

Users can create an account and sign in with an email address and password through Supabase Auth.

1. In Supabase, enable **Email** under **Authentication → Providers** and keep email confirmation enabled.
2. Configure a custom SMTP provider under **Project Settings → Authentication → SMTP Settings**. Enable custom SMTP and enter the provider's host, port, username, password, and a verified sender name/address. Supabase's built-in mailer is for testing only, has a low send limit, and may only deliver to project team addresses. Keep SMTP credentials in Supabase settings; never put them in the app or commit them.
3. Set the Supabase **Site URL** to your production app URL and add the callback URL for localhost, your production app, and any preview/development host you use to the allowed redirect URLs. The app redirects confirmation links to the origin where the user started signup.
4. For confirmation links that must work when opened on a different device, update **Authentication → Email Templates → Confirm signup** to link directly to the app callback using the token hash: `<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=signup">Confirm your email</a>`. The callback also accepts Supabase's standard code-based link.
5. In the Supabase SQL Editor, run the contents of `supabase/migrations/20261206000000_user_progress.sql`. This creates the progress table and row-level security policies so each account can only access its own data.
6. Choose **Sign in / Create account** in the app, then **Create an account**. Email sign-up requires confirming the address before the first sign-in; the dialog can resend a confirmation link. If no email arrives after resending, check spam/junk, verify the custom SMTP sender and credentials, and review **Authentication → Logs** in Supabase. Existing browser progress is uploaded on the first sign-in; subsequent updates sync automatically and are restored on later sign-ins.

Do not disable row-level security or expose a Supabase service-role key in the browser.

Routes: `/` for Picks, `/analysis` for company analysis, `/watchlist` for saved symbols and price alerts, `/outlook` for historical-trend projections, `/portfolios` for market themes, `/agents` for AI-assisted research, and `/data-sources` for Yahoo Finance connection details. The former `/simulator` route redirects to `/outlook`. The Supabase browser and server clients are available in `lib/supabase/client.ts` and `lib/supabase/server.ts`. Session cookies are refreshed by `proxy.ts`.

## AI Research Workflow

The `/agents` page runs four specialist agents: a Market Data Analyst, Company Diligence Analyst, Risk Reviewer, and Research Synthesizer. Requests require a signed-in Supabase user. Local development uses Ollama at `http://127.0.0.1:11434` with the `llama3.2` model by default; local inference needs no provider API key and uses your machine's resources. Vercel deployments use the free `nvidia/nemotron-3.5-lightning-free` model through Vercel AI Gateway and project OIDC, so no third-party AI key is required. Free-model usage is subject to rate limits and availability. The workflow sends the ticker, Yahoo Finance quote/history, and any curated company profile to Vercel AI Gateway and its model provider. It analyzes historical return, volatility, and sampled drawdown and describes the company's business when a curated profile is available. It does not retrieve current financial statements, valuation metrics, recent news, or filings; the agents must identify these as missing rather than inventing them.

The workflow has two data-driven branches. First, it checks whether Yahoo Finance supplies at least 13 valid monthly observations spanning one year; limited or unavailable history is explicitly passed to the agents and prevents quantitative conclusions. Second, a negative annualized return, annualized volatility of at least 35%, or sampled drawdown of 40% or worse routes the synthesis through a cautionary, conservative interpretation; otherwise it follows the standard research path. The feature is a research aid, not personalized financial advice or a trading recommendation.

## Vercel Deployment

Import this repository into Vercel and keep the detected Next.js framework settings and default build command (`npm run build`). The app includes its public Supabase project URL and publishable key as defaults, so sign-in works on preview deployments without environment-variable setup. To use a different Supabase project, set these in **Project Settings → Environment Variables**:

- `NEXT_PUBLIC_SUPABASE_URL`: the project URL from Supabase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported.

Set overrides for the deployment environments you use, then redeploy. The public key is intended for browser use; protect data with Supabase Row Level Security and never add a service-role key to a `NEXT_PUBLIC_` variable.

AI research on Vercel uses the deployment's project OIDC token to authenticate with [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/authentication-and-byok/oidc); no provider API key or AI-specific environment variable is needed. Local development continues to use Ollama. The free model can be rate-limited or temporarily unavailable; wait and retry if the workflow reports a gateway limit.