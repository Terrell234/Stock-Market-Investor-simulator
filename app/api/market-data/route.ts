import { marketTickers } from "../../../lib/market-tickers";
import { isYahooSymbol } from "../../../lib/yahoo-finance";

const symbols = marketTickers;
const maxRequestedSymbols = 30;
const ranges = {
  "1d": { period: "1d", interval: "5m" },
  "1w": { period: "5d", interval: "1d" },
  "1mo": { period: "1mo", interval: "1d" },
  "1y": { period: "1y", interval: "1wk" },
  "5y": { period: "5y", interval: "1mo" },
} as const;

type YahooChartResponse = {
  chart?: {
    error?: { description?: string | null } | null;
    result?: Array<{
      meta?: {
        currency?: string;
        exchangeTimezoneName?: string;
        regularMarketPrice?: number;
        regularMarketTime?: number;
        chartPreviousClose?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{ close?: Array<number | null> }>;
        adjclose?: Array<{ adjclose?: Array<number | null> }>;
      };
    } | null> | null;
  };
};

type MarketQuote = {
  symbol: string;
  price: number;
  change: number;
  chart: number[];
  updatedAt: string;
  history: { timestamp: number; price: number; close: number }[];
  adjusted: boolean;
};

function getExchangeDate(timestamp: number, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(timestamp * 1000));
}

function createQuote(symbol: string, data: YahooChartResponse): MarketQuote {
  const result = data.chart?.result?.[0];
  const meta = result?.meta;
  const price = meta?.regularMarketPrice;
  const marketTime = meta?.regularMarketTime;
  const timeZone = meta?.exchangeTimezoneName;

  if (
    !result ||
    !meta ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    typeof marketTime !== "number" ||
    !Number.isFinite(marketTime) ||
    !timeZone
  ) {
    throw new Error(data.chart?.error?.description || "Yahoo Finance returned incomplete quote data.");
  }

  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const adjustedCloses = result.indicators?.adjclose?.[0]?.adjclose ?? [];
  const timestamps = result.timestamp ?? [];
  const marketDate = getExchangeDate(marketTime, timeZone);
  let previousClose: number | undefined;
  const historicalCloses: number[] = [];
  const history: MarketQuote["history"] = [];

  closes.forEach((close, index) => {
    const timestamp = timestamps[index];
    if (typeof close !== "number" || !Number.isFinite(close) || !Number.isFinite(timestamp)) return;
    historicalCloses.push(close);
    const adjustedClose = adjustedCloses[index];
    history.push({
      timestamp,
      price: typeof adjustedClose === "number" && Number.isFinite(adjustedClose) ? adjustedClose : close,
      close,
    });
    if (getExchangeDate(timestamp, timeZone) < marketDate) previousClose = close;
  });

  previousClose ??= meta.chartPreviousClose;
  if (!previousClose || previousClose <= 0) {
    throw new Error("Yahoo Finance did not return a previous closing price.");
  }

  const chartPrices = [...historicalCloses.slice(-11), price];
  if (chartPrices.length === 1) chartPrices.unshift(price);
  const min = Math.min(...chartPrices);
  const max = Math.max(...chartPrices);
  const chart = chartPrices.map((value) => max === min ? 50 : 20 + ((value - min) / (max - min)) * 60);

  return {
    symbol,
    price,
    change: ((price / previousClose) - 1) * 100,
    chart,
    updatedAt: new Date(marketTime * 1000).toISOString(),
    history,
    adjusted: history.some((point, index) => adjustedCloses[index] != null && Number.isFinite(adjustedCloses[index])),
  };
}

async function fetchQuote(
  symbol: string,
  range: (typeof ranges)[keyof typeof ranges],
): Promise<MarketQuote> {
  const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`);
  url.searchParams.set("range", range.period);
  url.searchParams.set("interval", range.interval);

  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance is unavailable (HTTP ${response.status}).`);
  }

  return createQuote(symbol, await response.json() as YahooChartResponse);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const requestedSymbol = requestUrl.searchParams.get("symbol");
  const requestedSymbolsParameter = requestUrl.searchParams.get("symbols");
  const rangeKey = requestUrl.searchParams.get("range") ?? "1mo";
  const range = ranges[rangeKey as keyof typeof ranges];

  if (!range) {
    return Response.json({ error: "Unsupported chart range." }, { status: 400 });
  }
  if (requestedSymbol && requestedSymbolsParameter) {
    return Response.json({ error: "Use either symbol or symbols, not both." }, { status: 400 });
  }

  let requestedSymbols: string[] = [...symbols];
  if (requestedSymbol) {
    const normalizedSymbol = requestedSymbol.toUpperCase();
    if (!isYahooSymbol(normalizedSymbol)) {
      return Response.json({ error: "Invalid stock symbol." }, { status: 400 });
    }
    requestedSymbols = [normalizedSymbol];
  } else if (requestedSymbolsParameter !== null) {
    requestedSymbols = [...new Set(requestedSymbolsParameter.split(",").map((symbol) => symbol.trim().toUpperCase()))];
    if (
      requestedSymbols.length === 0 ||
      requestedSymbols.length > maxRequestedSymbols ||
      requestedSymbols.some((symbol) => !isYahooSymbol(symbol))
    ) {
      return Response.json(
        { error: `Provide between 1 and ${maxRequestedSymbols} valid stock symbols.` },
        { status: 400 },
      );
    }
  }

  const results = await Promise.all(
    requestedSymbols.map(async (symbol) => {
      try {
        return { quote: await fetchQuote(symbol, range) };
      } catch (error) {
        return {
          error: {
            symbol,
            message: error instanceof Error ? error.message : "Yahoo Finance could not provide a current quote.",
          },
        };
      }
    }),
  );
  const quotes = results.flatMap((result) => "quote" in result ? [result.quote] : []);
  const errors = results.flatMap((result) => "error" in result ? [result.error] : []);

  return Response.json(
    { quotes, errors },
    {
      status: quotes.length > 0 ? 200 : 502,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
