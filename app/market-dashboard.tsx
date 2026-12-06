"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { WorkspaceNavigation, type WorkspaceTab } from "./workspace-navigation";
import { YahooStockSearch } from "./yahoo-stock-search";
import { isYahooSymbol, type YahooEquitySearchResult } from "../lib/yahoo-finance";

type MarketPage = Exclude<WorkspaceTab, "simulator">;
type Sector = "Technology" | "Healthcare" | "Consumer" | "Finance" | "Energy" | "Industrials" | "Other";

type Stock = {
  symbol: string;
  name: string;
  sector: Sector;
  price: number;
  change: number;
  score: number;
  risk: "Moderate" | "Elevated" | "Unrated";
  thesis: string;
  metrics: [string, string][];
  chart: number[];
  discovered?: boolean;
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

type ChartRange = "1d" | "1w" | "1mo" | "1y" | "5y";
type AnalysisChart = MarketQuote & { range: ChartRange };
type AnalysisChartError = { symbol: string; range: ChartRange; message: string };

type MarketDataResponse = {
  quotes: MarketQuote[];
  errors: { symbol: string; message: string }[];
};

type PriceAlert = {
  id: string;
  symbol: string;
  condition: "Above" | "Below";
  target: number;
  createdAt: string;
};

type SavedState = {
  discoveredStocks: YahooEquitySearchResult[];
  watchlist: string[];
  positions: Record<string, number>;
  cash: number;
  transactions: { symbol: string; side: "Buy" | "Sell"; quantity: number; price: number; date: string }[];
  alerts: PriceAlert[];
};

const stocks: Stock[] = [
  {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    sector: "Technology",
    price: 142.80,
    change: 2.34,
    score: 94,
    risk: "Elevated",
    thesis: "Strong data-center demand and AI infrastructure investment support the growth story. Expect meaningful volatility.",
    metrics: [["Market cap", "$3.5T"], ["P/E ratio", "56.2"], ["Analyst sentiment", "Strong"]],
    chart: [24, 31, 27, 38, 35, 44, 41, 52, 48, 62, 57, 72],
  },
  {
    symbol: "MSFT",
    name: "Microsoft Corporation",
    sector: "Technology",
    price: 497.20,
    change: 1.12,
    score: 91,
    risk: "Moderate",
    thesis: "Diversified cloud, productivity, and AI businesses provide several durable growth drivers.",
    metrics: [["Market cap", "$3.7T"], ["P/E ratio", "37.8"], ["Analyst sentiment", "Strong"]],
    chart: [28, 33, 30, 40, 37, 43, 41, 48, 45, 54, 51, 60],
  },
  {
    symbol: "AMZN",
    name: "Amazon.com, Inc.",
    sector: "Consumer",
    price: 226.40,
    change: 0.86,
    score: 87,
    risk: "Moderate",
    thesis: "Cloud services and improving retail efficiency offer a balanced long-term growth profile.",
    metrics: [["Market cap", "$2.4T"], ["P/E ratio", "34.6"], ["Analyst sentiment", "Positive"]],
    chart: [25, 30, 28, 35, 33, 39, 36, 45, 42, 49, 47, 55],
  },
  {
    symbol: "LLY",
    name: "Eli Lilly and Company",
    sector: "Healthcare",
    price: 812.50,
    change: -0.48,
    score: 84,
    risk: "Elevated",
    thesis: "A strong medicines pipeline and demand growth are balanced by valuation and product concentration risks.",
    metrics: [["Market cap", "$770B"], ["P/E ratio", "43.1"], ["Analyst sentiment", "Positive"]],
    chart: [58, 55, 60, 53, 56, 49, 54, 46, 52, 47, 50, 45],
  },
  {
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    sector: "Technology",
    price: 178.70,
    change: 0.64,
    score: 82,
    risk: "Moderate",
    thesis: "Search, cloud, and a sizable cash position support the business, with regulatory uncertainty to monitor.",
    metrics: [["Market cap", "$2.2T"], ["P/E ratio", "21.4"], ["Analyst sentiment", "Positive"]],
    chart: [24, 29, 26, 34, 32, 38, 35, 43, 40, 48, 44, 52],
  },
  {
    symbol: "JPM",
    name: "JPMorgan Chase & Co.",
    sector: "Finance",
    price: 286.10,
    change: 0.31,
    score: 79,
    risk: "Moderate",
    thesis: "Scale and diversified financial services provide resilience; results remain sensitive to rates and credit conditions.",
    metrics: [["Market cap", "$800B"], ["P/E ratio", "14.1"], ["Analyst sentiment", "Positive"]],
    chart: [24, 27, 26, 30, 28, 34, 31, 36, 34, 40, 38, 43],
  },
  {
    symbol: "TSM",
    name: "Taiwan Semiconductor Manufacturing",
    sector: "Technology",
    price: 192.40,
    change: 1.38,
    score: 89,
    risk: "Moderate",
    thesis: "Advanced foundry capacity supports demand across accelerated computing and high-performance chips.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [25, 30, 28, 37, 34, 42, 40, 48, 46, 55, 53, 61],
  },
  {
    symbol: "ASML",
    name: "ASML Holding N.V.",
    sector: "Technology",
    price: 718.90,
    change: 0.92,
    score: 88,
    risk: "Elevated",
    thesis: "Leading-edge lithography equipment is central to long-term semiconductor capacity investment.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [54, 51, 56, 49, 53, 47, 52, 48, 57, 55, 60, 58],
  },
  {
    symbol: "AAPL",
    name: "Apple Inc.",
    sector: "Technology",
    price: 228.50,
    change: 0.41,
    score: 83,
    risk: "Moderate",
    thesis: "A durable hardware ecosystem and services base are balanced against product-cycle and valuation risks.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [30, 34, 31, 39, 37, 43, 40, 47, 45, 50, 49, 55],
  },
  {
    symbol: "AVGO",
    name: "Broadcom Inc.",
    sector: "Technology",
    price: 176.80,
    change: 1.02,
    score: 86,
    risk: "Elevated",
    thesis: "Semiconductor and infrastructure software businesses provide exposure to data-center investment.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [27, 32, 29, 39, 35, 44, 42, 51, 48, 57, 55, 64],
  },
  {
    symbol: "AMD",
    name: "Advanced Micro Devices, Inc.",
    sector: "Technology",
    price: 144.60,
    change: -0.62,
    score: 80,
    risk: "Elevated",
    thesis: "Competition in CPUs and accelerators creates opportunity alongside meaningful execution risk.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [62, 58, 64, 55, 59, 52, 56, 48, 53, 46, 50, 44],
  },
  {
    symbol: "CEG",
    name: "Constellation Energy Corporation",
    sector: "Energy",
    price: 248.30,
    change: 0.73,
    score: 81,
    risk: "Elevated",
    thesis: "Electricity demand and low-carbon generation may support the business, with policy and power-price risks.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [25, 29, 27, 35, 33, 40, 38, 46, 44, 52, 49, 57],
  },
  {
    symbol: "ETN",
    name: "Eaton Corporation plc",
    sector: "Industrials",
    price: 346.90,
    change: 0.55,
    score: 82,
    risk: "Moderate",
    thesis: "Electrical equipment demand is linked to grid upgrades, data centers, and industrial investment.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [28, 33, 30, 37, 35, 42, 40, 48, 45, 52, 50, 56],
  },
  {
    symbol: "NEE",
    name: "NextEra Energy, Inc.",
    sector: "Energy",
    price: 78.40,
    change: -0.21,
    score: 76,
    risk: "Moderate",
    thesis: "Renewable generation and regulated utilities offer long-term themes with rate sensitivity.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [59, 55, 61, 54, 57, 51, 55, 49, 53, 47, 50, 46],
  },
  {
    symbol: "CRWD",
    name: "CrowdStrike Holdings, Inc.",
    sector: "Technology",
    price: 348.20,
    change: 1.16,
    score: 85,
    risk: "Elevated",
    thesis: "Cloud security demand supports growth, while valuation and execution remain important risks.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [23, 30, 27, 36, 33, 42, 40, 49, 46, 57, 54, 63],
  },
  {
    symbol: "PANW",
    name: "Palo Alto Networks, Inc.",
    sector: "Technology",
    price: 384.50,
    change: 0.29,
    score: 84,
    risk: "Moderate",
    thesis: "Platform consolidation and recurring software revenue support the thesis, with competition to monitor.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [27, 31, 28, 35, 33, 39, 36, 44, 42, 50, 47, 54],
  },
  {
    symbol: "ZS",
    name: "Zscaler, Inc.",
    sector: "Technology",
    price: 202.15,
    change: -0.34,
    score: 78,
    risk: "Elevated",
    thesis: "Zero-trust security adoption may drive growth; competition and valuation are key considerations.",
    metrics: [["Market cap", "Illustrative"], ["P/E ratio", "Illustrative"], ["Analyst sentiment", "Sample"]],
    chart: [61, 56, 62, 54, 58, 50, 54, 47, 52, 45, 49, 43],
  },
];

const curatedPortfolios = [
  {
    name: "AI Hardware & Infrastructure",
    sector: "Semiconductor & compute",
    ytd: "+42.8%",
    description: "A thematic basket spanning accelerator compute, foundry capacity, and semiconductor equipment.",
    holdings: [["NVDA", 30], ["TSM", 25], ["ASML", 20], ["AVGO", 15], ["AMD", 10]] as const,
  },
  {
    name: "Clean Energy Grid",
    sector: "Grid modernization & storage",
    ytd: "+18.4%",
    description: "A sample theme around electricity generation, grid investment, and power infrastructure.",
    holdings: [["CEG", 35], ["ETN", 35], ["NEE", 30]] as const,
  },
  {
    name: "Cloud Cybersecurity",
    sector: "Zero-trust & identity",
    ytd: "+24.1%",
    description: "A sample basket of cloud security companies focused on recurring enterprise software.",
    holdings: [["CRWD", 40], ["PANW", 35], ["ZS", 25]] as const,
  },
];

const defaultState: SavedState = {
  discoveredStocks: [],
  watchlist: ["NVDA", "MSFT", "LLY"],
  positions: {},
  cash: 10000,
  transactions: [],
  alerts: [],
};

const stateKey = "obsidian-wealth-demo-v1";
const maxCustomQuoteSymbols = 20;
const sectors = ["All sectors", "Technology", "Healthcare", "Consumer", "Finance", "Energy", "Industrials", "Other"] as const;
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
type StoreSnapshot = { raw: string | null; error: string };
const serverSnapshot: StoreSnapshot = { raw: null, error: "" };
let cachedSnapshot: StoreSnapshot | undefined;
const storeListeners = new Set<() => void>();

function parseDiscoveredStock(value: unknown): YahooEquitySearchResult | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.symbol !== "string" ||
    typeof candidate.name !== "string" ||
    typeof candidate.exchange !== "string"
  ) return null;

  const symbol = candidate.symbol.toUpperCase();
  const name = candidate.name.trim();
  const exchange = candidate.exchange.trim();
  if (!isYahooSymbol(symbol) || !name || name.length > 120 || exchange.length > 60) return null;
  return { symbol, name, exchange: exchange || "Exchange unavailable" };
}

function createDiscoveredStock(stock: YahooEquitySearchResult): Stock {
  return {
    ...stock,
    sector: "Other",
    price: 0,
    change: 0,
    score: 0,
    risk: "Unrated",
    thesis: "Live market data from Yahoo Finance. This workspace does not provide a rating or company fundamentals for discovered stocks.",
    metrics: [["Exchange", stock.exchange], ["Data source", "Yahoo Finance"], ["App rating", "Not available"]],
    chart: [50, 50, 50, 50, 50, 50],
    discovered: true,
  };
}

function readSavedState(value: string | null): SavedState {
  if (!value) return defaultState;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return defaultState;
  }
  if (typeof parsed !== "object" || parsed === null) return defaultState;

  const saved = parsed as Partial<SavedState>;
  const discoveredStocks = Array.isArray(saved.discoveredStocks)
    ? saved.discoveredStocks
        .map(parseDiscoveredStock)
        .filter((stock): stock is YahooEquitySearchResult => stock !== null)
        .filter((stock) => !stocks.some((featuredStock) => featuredStock.symbol === stock.symbol))
    : defaultState.discoveredStocks;
  const validSymbols = new Set([
    ...stocks.map((stock) => stock.symbol),
    ...discoveredStocks.map((stock) => stock.symbol),
  ]);

  return {
    discoveredStocks,
    watchlist: Array.isArray(saved.watchlist)
      ? saved.watchlist.filter((symbol): symbol is string => validSymbols.has(symbol))
      : defaultState.watchlist,
    positions: saved.positions && typeof saved.positions === "object"
      ? Object.fromEntries(
          Object.entries(saved.positions).filter(
            ([symbol, quantity]) => validSymbols.has(symbol) && typeof quantity === "number" && quantity > 0,
          ),
        )
      : {},
    cash: typeof saved.cash === "number" && Number.isFinite(saved.cash) ? saved.cash : defaultState.cash,
    transactions: Array.isArray(saved.transactions)
      ? saved.transactions.filter(
          (transaction) =>
            transaction &&
            validSymbols.has(transaction.symbol) &&
            (transaction.side === "Buy" || transaction.side === "Sell") &&
            typeof transaction.quantity === "number" &&
            typeof transaction.price === "number" &&
            typeof transaction.date === "string",
        ).slice(0, 20)
      : [],
    alerts: Array.isArray(saved.alerts)
      ? saved.alerts.filter(
          (alert): alert is PriceAlert =>
            Boolean(alert) &&
            typeof alert.id === "string" &&
            validSymbols.has(alert.symbol) &&
            (alert.condition === "Above" || alert.condition === "Below") &&
            typeof alert.target === "number" &&
            Number.isFinite(alert.target) &&
            alert.target > 0 &&
            typeof alert.createdAt === "string",
        )
      : [],
  };
}

function getStoreSnapshot(): StoreSnapshot {
  if (cachedSnapshot?.error) return cachedSnapshot;
  try {
    const raw = window.localStorage.getItem(stateKey);
    if (cachedSnapshot?.raw === raw) return cachedSnapshot;
    let error = "";
    if (raw) {
      try {
        JSON.parse(raw);
      } catch {
        error = "Saved data could not be read. Your changes will replace the invalid saved data.";
      }
    }
    cachedSnapshot = { raw, error };
  } catch {
    cachedSnapshot = { raw: null, error: "Saved data could not be loaded. Your changes will last for this session only." };
  }
  return cachedSnapshot;
}

function subscribeToStore(listener: () => void) {
  storeListeners.add(listener);
  const onStorage = () => {
    cachedSnapshot = undefined;
    storeListeners.forEach((notify) => notify());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function saveStoreState(nextState: SavedState) {
  const raw = JSON.stringify(nextState);
  try {
    window.localStorage.setItem(stateKey, raw);
    cachedSnapshot = { raw, error: "" };
  } catch {
    cachedSnapshot = {
      raw,
      error: "Saved data could not be stored. Your changes will last for this session only.",
    };
  }
  storeListeners.forEach((notify) => notify());
}

function MiniChart({ values, negative = false }: { values: number[]; negative?: boolean }) {
  const points = values.map((value, index) => `${(index / (values.length - 1)) * 100},${100 - value}`).join(" ");
  return (
    <svg aria-hidden="true" className={`mini-chart${negative ? " negative" : ""}`} viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points={points} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function MarketDashboard({ page, initialSymbol }: { page: MarketPage; initialSymbol?: string }) {
  const defaultSelectedSymbol = initialSymbol && isYahooSymbol(initialSymbol.toUpperCase())
    ? initialSymbol.toUpperCase()
    : stocks[0].symbol;
  const [selectedSymbol, setSelectedSymbol] = useState(defaultSelectedSymbol);
  const [sector, setSector] = useState<(typeof sectors)[number]>("All sectors");
  const [search, setSearch] = useState("");
  const [chartRange, setChartRange] = useState<ChartRange>("1mo");
  const storedSnapshot = useSyncExternalStore(subscribeToStore, getStoreSnapshot, () => serverSnapshot);
  const state = useMemo(() => readSavedState(storedSnapshot.raw), [storedSnapshot.raw]);
  const allStocks = useMemo(
    () => [...stocks, ...state.discoveredStocks.map(createDiscoveredStock)],
    [state.discoveredStocks],
  );
  const [tradeMessage, setTradeMessage] = useState("");
  const [quotes, setQuotes] = useState<Record<string, MarketQuote>>({});
  const [quoteError, setQuoteError] = useState("");
  const [analysisChart, setAnalysisChart] = useState<AnalysisChart | null>(null);
  const [chartError, setChartError] = useState<AnalysisChartError | null>(null);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [alertSymbol, setAlertSymbol] = useState(stocks[0].symbol);
  const [alertCondition, setAlertCondition] = useState<PriceAlert["condition"]>("Above");
  const [alertTarget, setAlertTarget] = useState("");
  const [alertError, setAlertError] = useState("");
  const customQuoteSymbols = useMemo(() => {
    const discoveredSymbols = new Set(state.discoveredStocks.map((stock) => stock.symbol));
    const trackedSymbols = [
      selectedSymbol,
      ...state.watchlist,
      ...Object.keys(state.positions),
      ...state.alerts.map((alert) => alert.symbol),
    ];
    return [...new Set(trackedSymbols)]
      .filter((symbol) => discoveredSymbols.has(symbol))
    .slice(0, maxCustomQuoteSymbols);
  }, [selectedSymbol, state.alerts, state.discoveredStocks, state.positions, state.watchlist]);
  const customQuoteSymbolsKey = customQuoteSymbols.join(",");
  const currentStocks = useMemo(
    () => allStocks.map((stock) => {
      const quote = quotes[stock.symbol];
      return quote ? { ...stock, price: quote.price, change: quote.change, chart: quote.chart } : stock;
    }),
    [allStocks, quotes],
  );
  const selectedStock = currentStocks.find((stock) => stock.symbol === selectedSymbol) ?? currentStocks[0];
  const displayedChart = analysisChart?.symbol === selectedSymbol && analysisChart.range === chartRange
    ? analysisChart.chart
    : selectedStock.chart;
  const displayedChartError = chartError?.symbol === selectedSymbol && chartError.range === chartRange
    ? chartError.message
    : "";
  const marketStatus = quoteError
    ? Object.keys(quotes).length ? "Yahoo Finance · partial data" : "Yahoo Finance · using sample data"
    : Object.keys(quotes).length ? "Yahoo Finance · delayed quotes" : "Connecting to Yahoo Finance";

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;

    async function refreshQuotes() {
      controller?.abort();
      controller = new AbortController();
      try {
        const endpoints = ["/api/market-data"];
        if (customQuoteSymbolsKey) {
          endpoints.push(`/api/market-data?symbols=${encodeURIComponent(customQuoteSymbolsKey)}`);
        }
        const responses = await Promise.all(endpoints.map(async (endpoint) => {
          const response = await fetch(endpoint, { cache: "no-store", signal: controller?.signal });
          return { response, data: await response.json() as MarketDataResponse };
        }));
        if (!active) return;
        const quotes = responses.flatMap(({ data }) => data.quotes);
        const errors = responses.flatMap(({ data }) => data.errors);
        if (quotes.length === 0) {
          setQuoteError(
            `Yahoo Finance is unavailable. Showing sample prices. ${errors.map(({ symbol, message }) => `${symbol}: ${message}`).join(" ")}`,
          );
          return;
        }
        setQuotes((current) => ({
          ...current,
          ...Object.fromEntries(quotes.map((quote) => [quote.symbol, quote])),
        }));
        setQuoteError(errors.length
          ? errors.map(({ symbol, message }) => `${symbol}: ${message}`).join(" ")
          : "");
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setQuoteError("Yahoo Finance could not be reached. Showing sample prices where no quote is available.");
      }
    }

    void refreshQuotes();
    const interval = window.setInterval(() => void refreshQuotes(), 60_000);
    return () => {
      active = false;
      window.clearInterval(interval);
      controller?.abort();
    };
  }, [customQuoteSymbolsKey]);

  useEffect(() => {
    if (page !== "analysis" || chartRange === "1mo") return;

    const controller = new AbortController();
    let active = true;
    async function refreshAnalysisChart() {
      try {
        const response = await fetch(
          `/api/market-data?symbol=${encodeURIComponent(selectedSymbol)}&range=${chartRange}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as MarketDataResponse;
        if (!active) return;
        const quote = data.quotes.find((item) => item.symbol === selectedSymbol);
        if (!response.ok || !quote) {
          setChartError({
            symbol: selectedSymbol,
            range: chartRange,
            message: data.errors.map(({ message }) => message).join(" ") || "Yahoo Finance could not load this chart range.",
          });
          return;
        }
        setAnalysisChart({ ...quote, range: chartRange });
        setChartError(null);
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setChartError({ symbol: selectedSymbol, range: chartRange, message: "Yahoo Finance could not load this chart range." });
      }
    }
    void refreshAnalysisChart();

    return () => {
      active = false;
      controller.abort();
    };
  }, [chartRange, page, selectedSymbol]);

  const visibleStocks = useMemo(() => currentStocks.filter((stock) => {
    const matchesSector = sector === "All sectors" || stock.sector === sector;
    const query = search.trim().toLowerCase();
    return matchesSector && (!query || `${stock.symbol} ${stock.name}`.toLowerCase().includes(query));
  }), [currentStocks, search, sector]);

  const portfolioValue = Object.entries(state.positions).reduce(
    (total, [symbol, quantity]) =>
      total + (currentStocks.find((stock) => stock.symbol === symbol) ?? currentStocks[0]).price * quantity,
    0,
  );

  function getCurrentStock(symbol: string) {
    return currentStocks.find((stock) => stock.symbol === symbol) ?? currentStocks[0];
  }

  function selectSearchResult(stock: YahooEquitySearchResult) {
    if (!stocks.some((featuredStock) => featuredStock.symbol === stock.symbol)) {
      const discoveredStocks = [
        ...state.discoveredStocks.filter((discoveredStock) => discoveredStock.symbol !== stock.symbol),
        stock,
      ];
      saveStoreState({ ...state, discoveredStocks });
    }
    setSelectedSymbol(stock.symbol);
    setSearch("");
  }

  function openPriceAlert(symbol = selectedSymbol) {
    setAlertSymbol(symbol);
    setAlertTarget("");
    setAlertError("");
    setAlertDialogOpen(true);
  }

  function savePriceAlert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = Number(alertTarget);
    if (!Number.isFinite(target) || target <= 0) {
      setAlertError("Enter a target price greater than zero.");
      return;
    }
    const alert: PriceAlert = {
      id: `${Date.now()}-${alertSymbol}`,
      symbol: alertSymbol,
      condition: alertCondition,
      target,
      createdAt: new Date().toISOString(),
    };
    saveStoreState({ ...state, alerts: [alert, ...state.alerts] });
    setAlertDialogOpen(false);
  }

  function deletePriceAlert(id: string) {
    saveStoreState({ ...state, alerts: state.alerts.filter((alert) => alert.id !== id) });
  }

  function exportSnapshot() {
    const contents = JSON.stringify({ exportedAt: new Date().toISOString(), portfolio: state }, null, 2);
    const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "obsidian-wealth-snapshot.json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function toggleWatchlist(symbol: string) {
    saveStoreState({
      ...state,
      watchlist: state.watchlist.includes(symbol)
        ? state.watchlist.filter((item) => item !== symbol)
        : [...state.watchlist, symbol],
    });
  }

  function trade(symbol: string, side: "Buy" | "Sell") {
    const stock = getCurrentStock(symbol);
    const quantity = 1;
    const currentQuantity = state.positions[symbol] ?? 0;
    const total = stock.price * quantity;

    if (side === "Buy" && state.cash < total) {
      setTradeMessage(`Not enough demo cash to buy ${symbol}.`);
      return;
    }
    if (side === "Sell" && currentQuantity < quantity) {
      setTradeMessage(`You do not own any ${symbol} shares to sell.`);
      return;
    }

    saveStoreState({
      ...state,
      cash: state.cash + (side === "Buy" ? -total : total),
      positions: {
        ...state.positions,
        [symbol]: currentQuantity + (side === "Buy" ? quantity : -quantity),
      },
      transactions: [
        { symbol, side, quantity, price: stock.price, date: new Date().toLocaleDateString() },
        ...state.transactions,
      ].slice(0, 20),
    });
    setTradeMessage(`${side === "Buy" ? "Bought" : "Sold"} 1 ${symbol} share in your demo portfolio.`);
  }

  return (
    <main className="market-app">
      <WorkspaceNavigation active={page} marketStatus={marketStatus} alertCount={state.alerts.length} />

      <div className="market-content">
        <div className="page-intro">
          <div>
            <p className="eyebrow">YOUR INVESTING WORKSPACE</p>
            <h1>
              {page === "picks" ? "Market Radar" : page === "analysis" ? "Stock analysis" : page === "watchlist" ? "Watchlist" : "Curated portfolios"}
            </h1>
            <p className="intro-copy">
              {page === "picks" && "Explore featured ideas or search Yahoo Finance for stocks to view and track."}
              {page === "analysis" && "Compare company fundamentals and inspect market price trends."}
              {page === "watchlist" && "Saved equities and price alerts in one place."}
              {page === "portfolios" && "Explore thematic model baskets and track your virtual positions."}
            </p>
          </div>
          <div className="data-notice"><span>i</span> Yahoo quotes may be delayed. Research indicators are illustrative.</div>
        </div>

        <section className="overview-grid" aria-label="Market overview">
          <article className="overview-card"><span>WATCHLIST</span><strong>{state.watchlist.length.toString().padStart(2, "0")} <small>stocks</small></strong><p>Saved ideas</p></article>
          <article className="overview-card"><span>DEMO CASH</span><strong>{currency.format(state.cash)}</strong><p>Available to paper trade</p></article>
          <article className="overview-card"><span>PORTFOLIO VALUE</span><strong>{currency.format(portfolioValue)}</strong><p>Based on displayed prices</p></article>
          <article className="overview-card"><span>COMPANIES TRACKED</span><strong>{currentStocks.length.toString().padStart(2, "0")}</strong><p>Across {sectors.length - 1} sectors</p></article>
        </section>

        {storedSnapshot.error && <p className="inline-notice" role="status">{storedSnapshot.error}</p>}
        {quoteError && <p className="inline-notice" role="status">{quoteError}</p>}

        {page === "picks" && (
          <section className="workspace-grid">
            <div className="panel picks-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">LIVE MARKET RADAR</p><h2>High-conviction ideas</h2></div>
                <span className="count-chip">{visibleStocks.length} companies</span>
              </div>
              <article className="featured-pick">
                <div className="featured-pick-heading">
                  <span className="featured-badge">TOP PICK</span>
                  <span className="score-pill">Illustrative score · 96</span>
                </div>
                <div className="featured-pick-company">
                  <span className="ticker-avatar large-avatar">N</span>
                  <div><strong>NVDA</strong><small>NVIDIA Corporation · AI infrastructure</small></div>
                  <strong className="featured-price">{currency.format(getCurrentStock("NVDA").price)}</strong>
                </div>
                <p>Accelerated computing demand is a key growth theme. Consider valuation, competition, and volatility risks.</p>
                <Link className="button-primary" href="/analysis?ticker=NVDA">View analysis</Link>
              </article>
              <YahooStockSearch
                onQueryChange={setSearch}
                onSelect={selectSearchResult}
                placeholder="Search any company or ticker"
                query={search}
              />
              <div className="sector-filters" aria-label="Filter by sector">
                {sectors.map((item) => (
                  <button aria-pressed={sector === item} className={sector === item ? "selected" : ""} key={item} onClick={() => setSector(item)} type="button">{item}</button>
                ))}
              </div>
              <div className="stock-list">
                {visibleStocks.map((stock, index) => (
                  <button
                    aria-pressed={selectedSymbol === stock.symbol}
                    className={`stock-row${selectedSymbol === stock.symbol ? " chosen" : ""}`}
                    key={stock.symbol}
                    onClick={() => setSelectedSymbol(stock.symbol)}
                    type="button"
                  >
                    <span className="stock-rank">{String(index + 1).padStart(2, "0")}</span>
                    <span className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                    <span className="stock-name"><strong>{stock.symbol}</strong><small>{stock.name}</small></span>
                    <span className="row-chart"><MiniChart negative={stock.change < 0} values={stock.chart} /></span>
                    <span className={`stock-change${stock.change < 0 ? " down" : ""}`}>{stock.change > 0 ? "+" : ""}{stock.change.toFixed(2)}%</span>
                    {stock.discovered
                      ? <span className="count-chip">LIVE</span>
                      : <span className="score-pill">{stock.score}</span>}
                  </button>
                ))}
                {visibleStocks.length === 0 && <p className="empty-state">No featured companies match this filter. Search Yahoo Finance above to discover a stock.</p>}
              </div>
              <p className="list-footnote">Featured scores are illustrative. Discovered stocks show Yahoo Finance market data without an app-generated rating.</p>
            </div>

            <StockDetail
              onCreateAlert={openPriceAlert}
              onTrade={trade}
              onToggleWatchlist={toggleWatchlist}
              quoteUpdatedAt={quotes[selectedStock.symbol]?.updatedAt}
              chartRange={chartRange}
              chartValues={displayedChart}
              chartError={displayedChartError}
              onChartRangeChange={setChartRange}
              stock={selectedStock}
              tradeMessage={tradeMessage}
              watched={state.watchlist.includes(selectedStock.symbol)}
            />
          </section>
        )}

        {page === "analysis" && (
          <section className="analysis-layout">
            <div className="panel analysis-main">
              <div className="panel-heading"><div><p className="eyebrow">COMPANY SNAPSHOT</p><h2>Compare a company</h2></div></div>
              <div className="stock-switcher" role="group" aria-label="Select company to analyze">
                {currentStocks.map((stock) => (
                  <button
                    aria-pressed={selectedSymbol === stock.symbol}
                    className={selectedSymbol === stock.symbol ? "stock-pill active" : "stock-pill"}
                    key={stock.symbol}
                    onClick={() => setSelectedSymbol(stock.symbol)}
                    type="button"
                  >
                    {stock.symbol}
                  </button>
                ))}
              </div>
              <StockDetail
                compact
                onCreateAlert={openPriceAlert}
                onTrade={trade}
                onToggleWatchlist={toggleWatchlist}
                quoteUpdatedAt={quotes[selectedStock.symbol]?.updatedAt}
                chartRange={chartRange}
                chartValues={displayedChart}
                chartError={displayedChartError}
                onChartRangeChange={setChartRange}
                stock={selectedStock}
                tradeMessage={tradeMessage}
                watched={state.watchlist.includes(selectedStock.symbol)}
              />
            </div>
            <aside className="panel analysis-aside">
              <p className="eyebrow">SCORE BREAKDOWN</p>
              <h2>Signal digest</h2>
              {selectedStock.discovered ? (
                <p className="analysis-disclaimer">Yahoo Finance provides market quotes and price history for this discovered stock. This app does not have a rating or company fundamentals for it.</p>
              ) : (
                <>
                  <p className="analysis-disclaimer">{selectedStock.thesis}</p>
                  <ScoreBar label="Business quality" value={selectedStock.score - 2} />
                  <ScoreBar label="Growth outlook" value={selectedStock.score} />
                  <ScoreBar label="Valuation" value={Math.max(52, selectedStock.score - 12)} />
                  <ScoreBar label="Risk profile" value={selectedStock.risk === "Moderate" ? 72 : 54} />
                  <p className="analysis-disclaimer">Illustrative indicators only. Review company filings and your own risk tolerance before making decisions.</p>
                </>
              )}
            </aside>
          </section>
        )}

        {page === "watchlist" && (
          <section className="portfolio-layout watchlist-layout">
            <div className="panel">
              <div className="panel-heading">
                <div><p className="eyebrow">SAVED EQUITIES</p><h2>My watchlist</h2></div>
                <span className="count-chip">{state.watchlist.length} saved</span>
              </div>
              {state.watchlist.length > 0 ? (
                <div className="portfolio-list">
                  {currentStocks.filter((stock) => state.watchlist.includes(stock.symbol)).map((stock) => (
                    <div className="portfolio-row" key={stock.symbol}>
                      <span className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                      <span className="stock-name"><strong>{stock.symbol}</strong><small>{stock.name}</small></span>
                      <MiniChart negative={stock.change < 0} values={stock.chart} />
                      <span className="portfolio-price">{currency.format(stock.price)}</span>
                      <span className={`stock-change${stock.change < 0 ? " down" : ""}`}>{stock.change > 0 ? "+" : ""}{stock.change.toFixed(2)}%</span>
                      <Link className="text-button" href={`/analysis?ticker=${stock.symbol}`}>Analyze</Link>
                      <button className="text-button" onClick={() => toggleWatchlist(stock.symbol)} type="button">Remove</button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state portfolio-empty">
                  <strong>Your watchlist is empty.</strong>
                  <p>Save a company from Picks or Analysis to keep track of it here.</p>
                  <Link className="button-secondary" href="/">Explore picks</Link>
                </div>
              )}
            </div>
            <div className="panel">
              <div className="panel-heading">
                <div><p className="eyebrow">PRICE MONITORING</p><h2>Price alerts</h2></div>
                <button className="button-primary" onClick={() => openPriceAlert()} type="button">+ New alert</button>
              </div>
              {state.alerts.length > 0 ? (
                <div className="alert-list">
                  {state.alerts.map((alert) => {
                    const stock = getCurrentStock(alert.symbol);
                    const reached = alert.condition === "Above" ? stock.price >= alert.target : stock.price <= alert.target;
                    return (
                      <div className="alert-row" key={alert.id}>
                        <span className={`alert-indicator${reached ? " reached" : ""}`} />
                        <div className="stock-name">
                          <strong>{alert.symbol} {alert.condition.toLowerCase()} {currency.format(alert.target)}</strong>
                          <small>{reached ? "Target reached at the latest displayed quote" : `Current price ${currency.format(stock.price)}`}</small>
                        </div>
                        <span className={reached ? "alert-state reached" : "alert-state"}>{reached ? "Target reached" : "Watching"}</span>
                        <button aria-label={`Delete ${alert.symbol} alert`} className="text-button" onClick={() => deletePriceAlert(alert.id)} type="button">Remove</button>
                      </div>
                    );
                  })}
                </div>
              ) : <div className="empty-state portfolio-empty">No active price alerts. Create one to track a target price.</div>}
              <p className="list-footnote">Alerts are checked against quotes while this page is open; they do not send push notifications.</p>
            </div>
          </section>
        )}

        {page === "portfolios" && (
          <section className="portfolio-layout">
            <div className="panel curated-portfolio-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">THEMATIC BASKETS</p><h2>Curated portfolios</h2></div>
                <span className="virtual-badge">ILLUSTRATIVE</span>
              </div>
              <div className="portfolio-theme-grid">
                {curatedPortfolios.map((portfolio) => (
                  <article className="theme-card" key={portfolio.name}>
                    <div className="theme-card-heading">
                      <div><h3>{portfolio.name}</h3><span>{portfolio.sector}</span></div>
                      <span className="theme-return">{portfolio.ytd}</span>
                    </div>
                    <p>{portfolio.description}</p>
                    <div className="theme-holdings">
                      {portfolio.holdings.map(([symbol, weight]) => (
                        <Link href={`/analysis?ticker=${symbol}`} key={symbol}>{symbol} <span>{weight}%</span></Link>
                      ))}
                    </div>
                    <span className="theme-disclaimer">Illustrative allocation and past-return figure</span>
                  </article>
                ))}
              </div>
              <div className="curation-note">
                <strong>Zero-noise curation</strong>
                <span>Sample baskets emphasize business quality, financial resilience, and a plain-English thesis. Not investment advice.</span>
              </div>
            </div>
            <div className="panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR SHORTLIST</p><h2>Watchlist</h2></div><span className="count-chip">{state.watchlist.length} saved</span></div>
              {state.watchlist.length > 0 ? (
                <div className="portfolio-list">
                  {currentStocks.filter((stock) => state.watchlist.includes(stock.symbol)).map((stock) => (
                    <div className="portfolio-row" key={stock.symbol}>
                      <span className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                      <span className="stock-name"><strong>{stock.symbol}</strong><small>{stock.name}</small></span>
                      <span className="portfolio-price">{currency.format(stock.price)}</span>
                      <button className="text-button" onClick={() => toggleWatchlist(stock.symbol)} type="button">Remove</button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state portfolio-empty"><strong>Your watchlist is empty.</strong><p>Save a company from Market picks to keep track of it here.</p><Link className="button-secondary" href="/">Explore picks</Link></div>
              )}
            </div>
            <div className="panel">
              <div className="panel-heading"><div><p className="eyebrow">PRACTICE TRADING</p><h2>Demo positions</h2></div><span className="virtual-badge">VIRTUAL</span></div>
              <p className="portfolio-description">Use the buy and sell controls on a pick to trade one share at the displayed price. No real orders are placed.</p>
              {Object.entries(state.positions).filter(([, quantity]) => quantity > 0).length > 0 ? (
                <div className="portfolio-list">
                  {Object.entries(state.positions).filter(([, quantity]) => quantity > 0).map(([symbol, quantity]) => (
                    <div className="portfolio-row" key={symbol}>
                      <span className="ticker-avatar">{symbol.slice(0, 1)}</span>
                      <span className="stock-name"><strong>{symbol}</strong><small>{getCurrentStock(symbol).name}</small></span>
                      <span className="position-quantity">{quantity} share{quantity === 1 ? "" : "s"}</span>
                      <span className="portfolio-price">{currency.format(getCurrentStock(symbol).price * quantity)}</span>
                      <button className="button-secondary compact-button" onClick={() => trade(symbol, "Sell")} type="button">Sell 1</button>
                    </div>
                  ))}
                </div>
              ) : <div className="empty-state portfolio-empty">No demo positions yet. Open a pick and buy a share to try paper trading.</div>}
              <div className="cash-summary"><span>Available demo cash</span><strong>{currency.format(state.cash)}</strong></div>
              {tradeMessage && <p className="inline-notice" role="status">{tradeMessage}</p>}
            </div>
            <div className="panel export-panel">
              <div><p className="eyebrow">PORTABLE BACKUP</p><h2>Export your workspace</h2><p>Download your watchlist, virtual positions, transactions, and price alerts as JSON.</p></div>
              <button className="button-secondary" onClick={exportSnapshot} type="button">Download JSON snapshot</button>
            </div>
            {state.transactions.length > 0 && (
              <div className="panel transactions-panel">
                <div className="panel-heading"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Demo transactions</h2></div></div>
                <div className="portfolio-list">
                  {state.transactions.map((transaction, index) => (
                    <div className="portfolio-row" key={`${transaction.symbol}-${transaction.date}-${index}`}>
                      <span className={`transaction-side ${transaction.side.toLowerCase()}`}>{transaction.side}</span>
                      <span className="stock-name"><strong>{transaction.symbol}</strong><small>{transaction.date}</small></span>
                      <span className="position-quantity">{transaction.quantity} share</span>
                      <span className="portfolio-price">{currency.format(transaction.price)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <footer className="market-footer">
          <span>OBSIDIAN WEALTH</span>
          <span>Quotes from Yahoo Finance may be delayed. Scores, company metrics, and projections are illustrative; paper trades use virtual cash only.</span>
        </footer>
      </div>

      {alertDialogOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAlertDialogOpen(false);
        }}>
          <section aria-labelledby="price-alert-title" aria-modal="true" className="price-alert-dialog" role="dialog">
            <div className="panel-heading">
              <div><p className="eyebrow">PRICE MONITORING</p><h2 id="price-alert-title">Set a price alert</h2></div>
              <button aria-label="Close price alert dialog" className="icon-button" onClick={() => setAlertDialogOpen(false)} type="button">×</button>
            </div>
            <form onSubmit={savePriceAlert}>
              <label className="form-field">Stock ticker
                <select onChange={(event) => setAlertSymbol(event.target.value)} value={alertSymbol}>
                  {currentStocks.map((stock) => <option key={stock.symbol} value={stock.symbol}>{stock.symbol} — {stock.name}</option>)}
                </select>
              </label>
              <div className="alert-form-row">
                <label className="form-field">Condition
                  <select onChange={(event) => setAlertCondition(event.target.value as PriceAlert["condition"])} value={alertCondition}>
                    <option value="Above">Price above</option>
                    <option value="Below">Price below</option>
                  </select>
                </label>
                <label className="form-field">Target price
                  <input min="0.01" onChange={(event) => setAlertTarget(event.target.value)} placeholder="150.00" required step="0.01" type="number" value={alertTarget} />
                </label>
              </div>
              {alertError && <p className="inline-notice" role="alert">{alertError}</p>}
              <button className="button-primary dialog-submit" type="submit">Save price alert</button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function StockDetail({
  stock,
  quoteUpdatedAt,
  chartRange,
  chartValues,
  chartError,
  onChartRangeChange,
  watched,
  onToggleWatchlist,
  onCreateAlert,
  onTrade,
  tradeMessage,
  compact = false,
}: {
  stock: Stock;
  quoteUpdatedAt?: string;
  chartRange: ChartRange;
  chartValues: number[];
  chartError: string;
  onChartRangeChange: (range: ChartRange) => void;
  watched: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onCreateAlert: (symbol: string) => void;
  onTrade: (symbol: string, side: "Buy" | "Sell") => void;
  tradeMessage: string;
  compact?: boolean;
}) {
  return (
    <article className={`panel detail-panel${compact ? " detail-compact" : ""}`}>
      <div className="detail-topline"><span className="eyebrow">{stock.discovered ? "YAHOO FINANCE EQUITY" : "FEATURED COMPANY"}</span><span className="risk-tag">{stock.risk === "Unrated" ? "Not rated" : `${stock.risk} risk`}</span></div>
      <div className="detail-company">
        <span className="ticker-avatar large-avatar">{stock.symbol.slice(0, 1)}</span>
        <div><h2>{stock.symbol}</h2><p>{stock.name}</p></div>
      </div>
      <div className="price-block">
        {stock.discovered && !quoteUpdatedAt ? (
          <strong className="quote-pending">Loading quote…</strong>
        ) : (
          <>
            <strong>{currency.format(stock.price)}</strong>
            <span className={stock.change < 0 ? "down" : "up"}>
              {stock.change > 0 ? "+" : ""}{stock.change.toFixed(2)}% <small>daily move</small>
            </span>
          </>
        )}
      </div>
      <p className="quote-timestamp">
        {quoteUpdatedAt
          ? `Yahoo Finance quote · ${new Date(quoteUpdatedAt).toLocaleString()}`
          : stock.discovered ? "Waiting for Yahoo Finance quote" : "Sample quote"}
      </p>
      <div className="chart-container">
        {compact && (
          <div className="chart-range-tabs" role="group" aria-label="Chart time range">
            {([
              ["1d", "1D"],
              ["1w", "1W"],
              ["1mo", "1M"],
              ["1y", "1Y"],
              ["5y", "ALL"],
            ] as const).map(([range, label]) => (
              <button
                aria-pressed={chartRange === range}
                className={chartRange === range ? "chart-range active" : "chart-range"}
                key={range}
                onClick={() => onChartRangeChange(range)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <MiniChart negative={stock.change < 0} values={chartValues} />
        <div className="chart-labels"><span>Earlier</span><span>{quoteUpdatedAt ? `Yahoo Finance · ${chartRange}` : "Sample trend"}</span><span>Latest</span></div>
      </div>
      {chartError && <p className="inline-notice" role="status">{chartError}</p>}
      <div className="detail-score">
        <span>{stock.discovered ? "APP RATING" : "DEMO COMPOSITE SCORE"}</span>
        <strong>{stock.discovered ? "Not available" : <>{stock.score}<small>/100</small></>}</strong>
      </div>
      <p className="stock-thesis">{stock.thesis}</p>
      <div className="metric-grid">
        {stock.metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div>
      <div className="detail-actions">
        <button className={`button-secondary${watched ? " saved" : ""}`} onClick={() => onToggleWatchlist(stock.symbol)} type="button">
          {watched ? "✓ Saved to watchlist" : "+ Add to watchlist"}
        </button>
        <button className="button-secondary" disabled={stock.discovered && !quoteUpdatedAt} onClick={() => onCreateAlert(stock.symbol)} type="button">Set alert</button>
        <button className="button-primary" disabled={stock.discovered && !quoteUpdatedAt} onClick={() => onTrade(stock.symbol, "Buy")} type="button">Buy 1 share</button>
        <button className="button-secondary sell-button" disabled={stock.discovered && !quoteUpdatedAt} onClick={() => onTrade(stock.symbol, "Sell")} type="button">Sell 1</button>
      </div>
      {!compact && <Link className="text-button detail-analysis-link" href={`/analysis?ticker=${encodeURIComponent(stock.symbol)}`}>Open detailed analysis →</Link>}
      {tradeMessage && <p className="inline-notice" role="status">{tradeMessage}</p>}
      <p className="detail-disclaimer">Paper trading uses virtual cash and displayed prices. It does not place real orders.</p>
    </article>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="score-bar">
      <div><span>{label}</span><strong>{value}</strong></div>
      <div className="score-track"><span style={{ width: `${value}%` }} /></div>
    </div>
  );
}
