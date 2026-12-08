"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { WorkspaceNavigation, type WorkspaceTab } from "./workspace-navigation";
import { YahooStockSearch } from "./yahoo-stock-search";
import { getCompanyProfile } from "../lib/company-profiles";
import { HistoricalCompanyAnalysis, MarketLeaders } from "./market-insights";
import { isYahooSymbol, type YahooEquitySearchResult } from "../lib/yahoo-finance";

type MarketPage = Exclude<WorkspaceTab, "outlook">;
type Sector = "Technology" | "Healthcare" | "Consumer" | "Finance" | "Energy" | "Industrials" | "Other";

type Stock = {
  symbol: string;
  name: string;
  sector: Sector;
  price: number | null;
  change: number | null;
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
  alerts: PriceAlert[];
};

const stocks: Stock[] = [
  {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    sector: "Technology",
    price: 142.80,
    change: 2.34,
    chart: [24, 31, 27, 38, 35, 44, 41, 52, 48, 62, 57, 72],
  },
  {
    symbol: "MSFT",
    name: "Microsoft Corporation",
    sector: "Technology",
    price: 497.20,
    change: 1.12,
    chart: [28, 33, 30, 40, 37, 43, 41, 48, 45, 54, 51, 60],
  },
  {
    symbol: "AMZN",
    name: "Amazon.com, Inc.",
    sector: "Consumer",
    price: 226.40,
    change: 0.86,
    chart: [25, 30, 28, 35, 33, 39, 36, 45, 42, 49, 47, 55],
  },
  {
    symbol: "LLY",
    name: "Eli Lilly and Company",
    sector: "Healthcare",
    price: 812.50,
    change: -0.48,
    chart: [58, 55, 60, 53, 56, 49, 54, 46, 52, 47, 50, 45],
  },
  {
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    sector: "Technology",
    price: 178.70,
    change: 0.64,
    chart: [24, 29, 26, 34, 32, 38, 35, 43, 40, 48, 44, 52],
  },
  {
    symbol: "JPM",
    name: "JPMorgan Chase & Co.",
    sector: "Finance",
    price: 286.10,
    change: 0.31,
    chart: [24, 27, 26, 30, 28, 34, 31, 36, 34, 40, 38, 43],
  },
  {
    symbol: "TSM",
    name: "Taiwan Semiconductor Manufacturing",
    sector: "Technology",
    price: 192.40,
    change: 1.38,
    chart: [25, 30, 28, 37, 34, 42, 40, 48, 46, 55, 53, 61],
  },
  {
    symbol: "ASML",
    name: "ASML Holding N.V.",
    sector: "Technology",
    price: 718.90,
    change: 0.92,
    chart: [54, 51, 56, 49, 53, 47, 52, 48, 57, 55, 60, 58],
  },
  {
    symbol: "AAPL",
    name: "Apple Inc.",
    sector: "Technology",
    price: 228.50,
    change: 0.41,
    chart: [30, 34, 31, 39, 37, 43, 40, 47, 45, 50, 49, 55],
  },
  {
    symbol: "AVGO",
    name: "Broadcom Inc.",
    sector: "Technology",
    price: 176.80,
    change: 1.02,
    chart: [27, 32, 29, 39, 35, 44, 42, 51, 48, 57, 55, 64],
  },
  {
    symbol: "AMD",
    name: "Advanced Micro Devices, Inc.",
    sector: "Technology",
    price: 144.60,
    change: -0.62,
    chart: [62, 58, 64, 55, 59, 52, 56, 48, 53, 46, 50, 44],
  },
  {
    symbol: "CEG",
    name: "Constellation Energy Corporation",
    sector: "Energy",
    price: 248.30,
    change: 0.73,
    chart: [25, 29, 27, 35, 33, 40, 38, 46, 44, 52, 49, 57],
  },
  {
    symbol: "ETN",
    name: "Eaton Corporation plc",
    sector: "Industrials",
    price: 346.90,
    change: 0.55,
    chart: [28, 33, 30, 37, 35, 42, 40, 48, 45, 52, 50, 56],
  },
  {
    symbol: "NEE",
    name: "NextEra Energy, Inc.",
    sector: "Energy",
    price: 78.40,
    change: -0.21,
    chart: [59, 55, 61, 54, 57, 51, 55, 49, 53, 47, 50, 46],
  },
  {
    symbol: "CRWD",
    name: "CrowdStrike Holdings, Inc.",
    sector: "Technology",
    price: 348.20,
    change: 1.16,
    chart: [23, 30, 27, 36, 33, 42, 40, 49, 46, 57, 54, 63],
  },
  {
    symbol: "PANW",
    name: "Palo Alto Networks, Inc.",
    sector: "Technology",
    price: 384.50,
    change: 0.29,
    chart: [27, 31, 28, 35, 33, 39, 36, 44, 42, 50, 47, 54],
  },
  {
    symbol: "ZS",
    name: "Zscaler, Inc.",
    sector: "Technology",
    price: 202.15,
    change: -0.34,
    chart: [61, 56, 62, 54, 58, 50, 54, 47, 52, 45, 49, 43],
  },
  { symbol: "META", name: "Meta Platforms, Inc.", sector: "Technology", price: null, change: null, chart: [] },
  { symbol: "TSLA", name: "Tesla, Inc.", sector: "Consumer", price: null, change: null, chart: [] },
  { symbol: "NFLX", name: "Netflix, Inc.", sector: "Consumer", price: null, change: null, chart: [] },
  { symbol: "ORCL", name: "Oracle Corporation", sector: "Technology", price: null, change: null, chart: [] },
  { symbol: "COST", name: "Costco Wholesale Corporation", sector: "Consumer", price: null, change: null, chart: [] },
  { symbol: "WMT", name: "Walmart Inc.", sector: "Consumer", price: null, change: null, chart: [] },
  { symbol: "XOM", name: "Exxon Mobil Corporation", sector: "Energy", price: null, change: null, chart: [] },
  { symbol: "UNH", name: "UnitedHealth Group Incorporated", sector: "Healthcare", price: null, change: null, chart: [] },
  { symbol: "PFE", name: "Pfizer Inc.", sector: "Healthcare", price: null, change: null, chart: [] },
  { symbol: "V", name: "Visa Inc.", sector: "Finance", price: null, change: null, chart: [] },
  { symbol: "MA", name: "Mastercard Incorporated", sector: "Finance", price: null, change: null, chart: [] },
  { symbol: "CAT", name: "Caterpillar Inc.", sector: "Industrials", price: null, change: null, chart: [] },
  { symbol: "KO", name: "The Coca-Cola Company", sector: "Consumer", price: null, change: null, chart: [] },
];

const curatedThemes = [
  {
    name: "AI Hardware & Infrastructure",
    sector: "Semiconductor & compute",
    description: "Companies exposed to accelerator compute, foundry capacity, and semiconductor equipment.",
    companies: ["NVDA", "TSM", "ASML", "AVGO", "AMD"],
  },
  {
    name: "Clean Energy Grid",
    sector: "Grid modernization & storage",
    description: "Companies involved in electricity generation, grid investment, and power infrastructure.",
    companies: ["CEG", "ETN", "NEE"],
  },
  {
    name: "Cloud Cybersecurity",
    sector: "Zero-trust & identity",
    description: "Companies focused on cloud security, endpoint protection, and zero-trust access.",
    companies: ["CRWD", "PANW", "ZS"],
  },
];

const defaultState: SavedState = {
  discoveredStocks: [],
  watchlist: ["NVDA", "MSFT", "LLY"],
  alerts: [],
};

const stateKey = "obsidian-wealth-demo-v1";
const maxCustomQuoteSymbols = 20;
const sectors = ["All industries", "Technology", "Healthcare", "Consumer", "Finance", "Energy", "Industrials", "Other"] as const;

const industryDescriptions: Record<Exclude<Sector, never>, string> = {
  Technology: "Software, semiconductor, networking, and digital infrastructure companies.",
  Healthcare: "Drug makers, medical technology, and healthcare services.",
  Consumer: "Consumer platforms, retail, and discretionary brands.",
  Finance: "Banks, payments, insurance, and capital markets businesses.",
  Energy: "Power generation, renewables, utilities, and energy infrastructure.",
  Industrials: "Manufacturing, electrical equipment, transport, and infrastructure.",
  Other: "Additional Yahoo Finance equities without a curated industry classification.",
};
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
    price: null,
    change: null,
    chart: [],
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
  window.addEventListener("workspace-state-hydrated", onStorage);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("workspace-state-hydrated", onStorage);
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
  window.dispatchEvent(new CustomEvent("workspace-state-change", { detail: nextState }));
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
  const [sector, setSector] = useState<(typeof sectors)[number]>("All industries");
  const [search, setSearch] = useState("");
  const [chartRange, setChartRange] = useState<ChartRange>("1mo");
  const storedSnapshot = useSyncExternalStore(subscribeToStore, getStoreSnapshot, () => serverSnapshot);
  const state = useMemo(() => readSavedState(storedSnapshot.raw), [storedSnapshot.raw]);
  const allStocks = useMemo(
    () => [...stocks, ...state.discoveredStocks.map(createDiscoveredStock)],
    [state.discoveredStocks],
  );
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
      ...state.alerts.map((alert) => alert.symbol),
    ];
    return [...new Set(trackedSymbols)]
      .filter((symbol) => discoveredSymbols.has(symbol))
      .slice(0, maxCustomQuoteSymbols);
  }, [selectedSymbol, state.alerts, state.discoveredStocks, state.watchlist]);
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
    const matchesSector = sector === "All industries" || stock.sector === sector;
    const query = search.trim().toLowerCase();
    return matchesSector && (!query || `${stock.symbol} ${stock.name}`.toLowerCase().includes(query));
  }), [currentStocks, search, sector]);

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
    const contents = JSON.stringify({ exportedAt: new Date().toISOString(), research: state }, null, 2);
    const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "obsidian-wealth-research.json";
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

  return (
    <main className="market-app">
      <WorkspaceNavigation active={page} marketStatus={marketStatus} />

      <div className="market-content">
        <div className="page-intro">
          <div>
            <p className="eyebrow">YOUR INVESTING WORKSPACE</p>
            <h1>
              {page === "picks" ? "Market Radar" : page === "analysis" ? "Stock analysis" : page === "watchlist" ? "Watchlist" : "Market themes"}
            </h1>
            <p className="intro-copy">
              {page === "picks" && "Explore featured ideas or search Yahoo Finance for stocks to view and track."}
              {page === "analysis" && "Inspect current quotes, historical trends, and company research indicators."}
              {page === "watchlist" && "Saved equities and price alerts in one place."}
              {page === "themes" && "Explore market sectors and representative companies for further research."}
            </p>
          </div>
        </div>

        {storedSnapshot.error && <p className="inline-notice" role="status">{storedSnapshot.error}</p>}
        {quoteError && <p className="inline-notice" role="status">{quoteError}</p>}

        {page === "picks" && <MarketLeaders />}

        {page === "picks" && (
          <section className="workspace-grid">
            <div className="panel picks-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">MARKET COVERAGE</p><h2>Featured stocks</h2></div>
                <span className="count-chip">{visibleStocks.length} companies</span>
              </div>
              <YahooStockSearch
                label="Search companies by name or ticker"
                onQueryChange={setSearch}
                onSelect={selectSearchResult}
                placeholder="Search any company or ticker"
                query={search}
              />
              <div className="sector-filters industry-filters" aria-label="Filter by industry">
                {sectors.map((item) => (
                  <button aria-pressed={sector === item} className={sector === item ? "selected" : ""} key={item} onClick={() => setSector(item)} type="button">
                    {item === "All industries" ? item : item}
                  </button>
                ))}
              </div>
              <div className="industry-stock-sections">
                {(sector === "All industries"
                  ? sectors.filter((item): item is Exclude<(typeof sectors)[number], "All industries"> => item !== "All industries")
                  : [sector as Exclude<(typeof sectors)[number], "All industries">]
                ).map((industry) => {
                  const industryStocks = visibleStocks.filter((stock) => stock.sector === industry);
                  if (industryStocks.length === 0) return null;
                  return (
                    <section className="industry-stock-section" key={industry}>
                      <div className="industry-section-heading">
                        <div><p className="eyebrow">INDUSTRY</p><h3>{industry}</h3></div>
                        <span>{industryDescriptions[industry]}</span>
                        <span className="count-chip">{industryStocks.length} companies</span>
                      </div>
                      <div className="stock-list">
                        {industryStocks.map((stock, index) => {
                          const profile = getCompanyProfile(stock.symbol);
                          return (
                            <button
                              aria-pressed={selectedSymbol === stock.symbol}
                              className={`stock-row${selectedSymbol === stock.symbol ? " chosen" : ""}`}
                              key={stock.symbol}
                              onClick={() => setSelectedSymbol(stock.symbol)}
                              type="button"
                            >
                              <span className="stock-rank">{String(index + 1).padStart(2, "0")}</span>
                              <span aria-hidden="true" className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                              <span className="stock-option-copy">
                                <span className="stock-name"><strong>{stock.symbol}</strong><small>{stock.name}</small></span>
                                {profile ? (
                                  <>
                                    <span className="stock-option-summary">{profile.position}</span>
                                    <span className="stock-option-watch"><strong>Worth watching:</strong> {profile.catalysts}</span>
                                  </>
                                ) : (
                                  <span className="stock-option-summary stock-option-undocumented">
                                    No plain-language company overview is available yet. Check company sources before drawing conclusions.
                                  </span>
                                )}
                              </span>
                              <span className="row-chart">
                                {stock.chart.length > 1
                                  ? <MiniChart negative={stock.change !== null && stock.change < 0} values={stock.chart} />
                                  : <span aria-hidden="true" className="chart-unavailable">—</span>}
                              </span>
                              <span className={`stock-change${stock.change !== null && stock.change < 0 ? " down" : ""}`}>
                                {stock.change === null ? "—" : `${stock.change > 0 ? "+" : ""}${stock.change.toFixed(2)}%`}
                              </span>
                              <span
                                aria-label={quotes[stock.symbol] ? "Yahoo Finance quote" : stock.discovered ? "Waiting for Yahoo Finance quote" : stock.price === null ? "Quote unavailable" : "Sample quote"}
                                className={`quote-source-badge${quotes[stock.symbol] ? " live" : stock.discovered ? " pending" : stock.price === null ? "" : " sample"}`}
                                title={quotes[stock.symbol] ? "Yahoo Finance quote" : stock.discovered ? "Waiting for Yahoo Finance quote" : stock.price === null ? "Quote unavailable" : "Sample quote"}
                              >
                                {quotes[stock.symbol] ? "YAHOO" : stock.discovered ? "LOADING" : stock.price === null ? "N/A" : "SAMPLE"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
                {visibleStocks.length === 0 && <p className="empty-state">No companies match this industry filter. Search Yahoo Finance above to discover a stock.</p>}
              </div>
              <p className="list-footnote">Quote labels distinguish Yahoo Finance data from illustrative fallback prices. Search for additional Yahoo Finance-listed stocks.</p>
            </div>

            <StockDetail
              onCreateAlert={openPriceAlert}
              onToggleWatchlist={toggleWatchlist}
              quoteUpdatedAt={quotes[selectedStock.symbol]?.updatedAt}
              chartRange={chartRange}
              chartValues={displayedChart}
              chartError={displayedChartError}
              onChartRangeChange={setChartRange}
              stock={selectedStock}
              watched={state.watchlist.includes(selectedStock.symbol)}
            />
          </section>
        )}

        {page === "analysis" && (
          <section className="analysis-layout">
            <div className="panel analysis-main">
              <div className="panel-heading"><div><p className="eyebrow">COMPANY SNAPSHOT</p><h2>Compare a company</h2></div></div>
              <YahooStockSearch
                label="Find a company to analyze"
                onQueryChange={setSearch}
                onSelect={selectSearchResult}
                placeholder="Search any company or ticker"
                query={search}
              />
              <div className="stock-switcher" role="group" aria-label="Select company to analyze">
                {currentStocks.map((stock) => (
                  <button
                    aria-pressed={selectedSymbol === stock.symbol}
                    aria-label={`Analyze ${stock.name} (${stock.symbol})`}
                    className={selectedSymbol === stock.symbol ? "stock-pill active" : "stock-pill"}
                    title={stock.name}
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
                onToggleWatchlist={toggleWatchlist}
                quoteUpdatedAt={quotes[selectedStock.symbol]?.updatedAt}
                chartRange={chartRange}
                chartValues={displayedChart}
                chartError={displayedChartError}
                onChartRangeChange={setChartRange}
                stock={selectedStock}
                watched={state.watchlist.includes(selectedStock.symbol)}
              />
            </div>
            <aside className="panel analysis-aside">
              <HistoricalCompanyAnalysis symbol={selectedStock.symbol} />
            </aside>
          </section>
        )}

        {page === "watchlist" && (
          <section className="portfolio-layout watchlist-layout">
            <div className="panel">
              <div className="panel-heading">
                <div><p className="eyebrow">SAVED EQUITIES</p><h2>My watchlist</h2></div>
                <div className="panel-heading-actions">
                  <span className="count-chip">{state.watchlist.length} saved</span>
                  <button
                    aria-label="Export research list as JSON"
                    className="button-secondary"
                    onClick={exportSnapshot}
                    type="button"
                  >
                    Export JSON
                  </button>
                </div>
              </div>
              {state.watchlist.length > 0 ? (
                <div className="portfolio-list">
                  {currentStocks.filter((stock) => state.watchlist.includes(stock.symbol)).map((stock) => (
                    <div className="portfolio-row" key={stock.symbol}>
                      <span className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                      <span className="stock-name"><strong>{stock.symbol}</strong><small>{stock.name}</small></span>
                      {stock.chart.length > 1
                        ? <MiniChart negative={stock.change !== null && stock.change < 0} values={stock.chart} />
                        : <span aria-hidden="true" className="chart-unavailable">—</span>}
                      <span className="portfolio-price">{stock.price === null ? "Unavailable" : currency.format(stock.price)}</span>
                      <span className={`stock-change${stock.change !== null && stock.change < 0 ? " down" : ""}`}>
                        {stock.change === null ? "—" : `${stock.change > 0 ? "+" : ""}${stock.change.toFixed(2)}%`}
                      </span>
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
                    const reached = stock.price !== null &&
                      (alert.condition === "Above" ? stock.price >= alert.target : stock.price <= alert.target);
                    return (
                      <div className="alert-row" key={alert.id}>
                        <span className={`alert-indicator${reached ? " reached" : ""}`} />
                        <div className="stock-name">
                          <strong>{alert.symbol} {alert.condition.toLowerCase()} {currency.format(alert.target)}</strong>
                          <small>
                            {stock.price === null
                              ? "Current quote unavailable"
                              : reached
                                ? "Target reached at the latest displayed quote"
                                : `Current price ${currency.format(stock.price)}`}
                          </small>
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

        {page === "themes" && (
          <section className="portfolio-layout themes-layout">
            <div className="panel market-themes-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">THEMATIC RESEARCH</p><h2>Market themes</h2></div>
                <span className="count-chip">RESEARCH STARTERS</span>
              </div>
              <div className="portfolio-theme-grid">
                {curatedThemes.map((theme) => (
                  <article className="theme-card" key={theme.name}>
                    <div className="theme-card-heading">
                      <div><h3>{theme.name}</h3><span>{theme.sector}</span></div>
                    </div>
                    <p>{theme.description}</p>
                    <div className="theme-holdings">
                      {theme.companies.map((symbol) => (
                        <Link href={`/analysis?ticker=${encodeURIComponent(symbol)}`} key={symbol}>{symbol} <span>Analyze</span></Link>
                      ))}
                    </div>
                    <span className="theme-disclaimer">Representative companies, not a portfolio recommendation.</span>
                  </article>
                ))}
              </div>
              <div className="curation-note">
                <strong>Research starting points</strong>
                <span>Use these themes to compare companies and market trends. They are not personalized investment advice.</span>
              </div>
            </div>
          </section>
        )}

        <footer className="market-footer">
          <span>OBSIDIAN BANK</span>
          <span>Yahoo Finance quotes may be delayed. Historical trends and future scenarios are estimates, not investment advice.</span>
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
  compact?: boolean;
}) {
  return (
    <article className={`panel detail-panel${compact ? " detail-compact" : ""}`}>
      <div className="detail-topline"><span className="eyebrow">{stock.discovered ? "YAHOO FINANCE EQUITY" : "FEATURED COMPANY"}</span></div>
      <div className="detail-company">
        <span className="ticker-avatar large-avatar">{stock.symbol.slice(0, 1)}</span>
        <div><h2>{stock.symbol}</h2><p>{stock.name}</p></div>
      </div>
      <div className="price-block">
        {stock.discovered && !quoteUpdatedAt ? (
          <strong className="quote-pending">Loading quote…</strong>
        ) : (
          <>
            <strong>{stock.price === null ? "Quote unavailable" : currency.format(stock.price)}</strong>
            <span className={stock.change === null ? "" : stock.change < 0 ? "down" : "up"}>
              {stock.change === null ? "Daily move unavailable" : `${stock.change > 0 ? "+" : ""}${stock.change.toFixed(2)}%`}
              {stock.change !== null && <small> daily move</small>}
            </span>
          </>
        )}
      </div>
      <p className="quote-timestamp">
        {quoteUpdatedAt
          ? `Yahoo Finance quote · ${new Date(quoteUpdatedAt).toLocaleString()}`
          : stock.discovered ? "Waiting for Yahoo Finance quote" : stock.price === null ? "Yahoo Finance quote unavailable" : "Sample quote"}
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
        {chartValues.length > 1
          ? <MiniChart negative={stock.change !== null && stock.change < 0} values={chartValues} />
          : <p className="chart-unavailable-message" role="status">Chart data is unavailable.</p>}
        <div className="chart-labels"><span>Earlier</span><span>{quoteUpdatedAt ? `Yahoo Finance · ${chartRange}` : stock.chart.length > 1 ? "Sample trend" : "Unavailable"}</span><span>Latest</span></div>
      </div>
      {chartError && <p className="inline-notice" role="status">{chartError}</p>}
      {getCompanyProfile(stock.symbol) && (() => {
        const profile = getCompanyProfile(stock.symbol)!;
        return (
          <div className="industry-summary">
            <span>COMPANY AT A GLANCE</span>
            <strong>{profile.industry}</strong>
            <p>{profile.position}</p>
            <small><b>What to watch:</b> {profile.catalysts}</small>
            <small>These are general research topics, not predictions or buy/sell signals.</small>
          </div>
        );
      })()}
      {!getCompanyProfile(stock.symbol) && (
        <div className="industry-summary">
          <span>COMPANY AT A GLANCE</span>
          <strong>Overview not available</strong>
          <p>We do not have a verified plain-language business summary for this searched company yet.</p>
          <small>Use the company&apos;s official website and recent filings to confirm what it does and what may affect its results.</small>
        </div>
      )}
      {!compact && <HistoricalCompanyAnalysis symbol={stock.symbol} />}
      <div className="detail-actions">
        <button className={`button-secondary${watched ? " saved" : ""}`} onClick={() => onToggleWatchlist(stock.symbol)} type="button">
          {watched ? "✓ Saved to watchlist" : "+ Add to watchlist"}
        </button>
        <button className="button-secondary" disabled={stock.price === null || (stock.discovered && !quoteUpdatedAt)} onClick={() => onCreateAlert(stock.symbol)} type="button">Set alert</button>
      </div>
      {!compact && (
        <div className="detail-research-links">
          <Link className="text-button" href={`/analysis?ticker=${encodeURIComponent(stock.symbol)}`}>Open detailed analysis</Link>
          <Link className="text-button" href={`/outlook?ticker=${encodeURIComponent(stock.symbol)}`}>View market outlook</Link>
        </div>
      )}
      <p className="detail-disclaimer">Market information is for research only and is not an investment recommendation.</p>
    </article>
  );
}
