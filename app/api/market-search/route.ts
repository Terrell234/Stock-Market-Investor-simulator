import { isYahooSymbol, type YahooEquitySearchResult } from "../../../lib/yahoo-finance";

type YahooSearchResponse = {
  quotes?: {
    symbol?: string;
    shortname?: string;
    longname?: string;
    quoteType?: string;
    exchange?: string;
  }[];
};

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length > 80) {
    return Response.json({ error: "Enter a search term of 1 to 80 characters." }, { status: 400 });
  }

  const url = new URL("https://query1.finance.yahoo.com/v1/finance/search");
  url.searchParams.set("q", query);
  url.searchParams.set("quotesCount", "12");
  url.searchParams.set("newsCount", "0");
  url.searchParams.set("enableFuzzyQuery", "true");

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return Response.json(
        { error: `Yahoo Finance stock search is unavailable (HTTP ${response.status}).` },
        { status: 502 },
      );
    }

    const data = await response.json() as YahooSearchResponse;
    const stocks: YahooEquitySearchResult[] = (data.quotes ?? [])
      .filter((quote) => quote.quoteType === "EQUITY" && typeof quote.symbol === "string")
      .map((quote) => ({
        symbol: quote.symbol!.toUpperCase(),
        name: quote.longname || quote.shortname || quote.symbol!,
        exchange: quote.exchange || "Exchange unavailable",
      }))
      .filter((quote) => isYahooSymbol(quote.symbol))
      .slice(0, 12);

    return Response.json(
      { stocks },
      { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Yahoo Finance stock search failed." },
      { status: 502 },
    );
  }
}
