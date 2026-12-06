"use client";

import { useEffect, useMemo, useState } from "react";
import { YahooStockSearch } from "../yahoo-stock-search";

type ChartRange = "1w" | "1mo" | "1y" | "5y";
type HistoricalQuote = {
  symbol: string;
  price: number;
  updatedAt: string;
  history: { timestamp: number; price: number; close: number }[];
  adjusted: boolean;
};
type MarketDataResponse = {
  quotes: HistoricalQuote[];
  errors: { symbol: string; message: string }[];
};
type QuoteResult = HistoricalQuote & { range: ChartRange };
type QuoteFailure = { symbol: string; range: ChartRange; message: string };

const periods: { value: ChartRange; label: string }[] = [
  { value: "1w", label: "1 week" },
  { value: "1mo", label: "1 month" },
  { value: "1y", label: "1 year" },
  { value: "5y", label: "5 years" },
];
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const compactCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function ReturnSimulator() {
  const [symbol, setSymbol] = useState("NVDA");
  const [companySearch, setCompanySearch] = useState("");
  const [range, setRange] = useState<ChartRange>("1y");
  const [principal, setPrincipal] = useState(10_000);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [failure, setFailure] = useState<QuoteFailure | null>(null);

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;

    async function loadHistory() {
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch(
          `/api/market-data?symbol=${encodeURIComponent(symbol)}&range=${range}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as MarketDataResponse;
        const result = data.quotes.find((item) => item.symbol === symbol);
        if (!response.ok || !result) {
          throw new Error(data.errors.map(({ message }) => message).join(" ") || "Yahoo Finance did not return this stock's price history.");
        }
        if (!active) return;
        setQuote({ ...result, range });
        setFailure(null);
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setFailure({
          symbol,
          range,
          message: error instanceof Error ? error.message : "Unable to retrieve Yahoo Finance history.",
        });
      }
    }

    void loadHistory();
    const interval = window.setInterval(() => void loadHistory(), 60_000);
    return () => {
      active = false;
      window.clearInterval(interval);
      controller?.abort();
    };
  }, [range, symbol]);

  const currentQuote = quote?.symbol === symbol && quote.range === range ? quote : null;
  const currentFailure = failure?.symbol === symbol && failure.range === range ? failure.message : "";
  const investment = useMemo(() => {
    if (!currentQuote || currentQuote.history.length === 0 || !Number.isFinite(principal) || principal <= 0) return null;
    const startPrice = currentQuote.history[0].price;
    const startClose = currentQuote.history[0].close;
    if (
      !Number.isFinite(startPrice) ||
      startPrice <= 0 ||
      !Number.isFinite(startClose) ||
      startClose <= 0 ||
      !Number.isFinite(currentQuote.price) ||
      currentQuote.price <= 0
    ) return null;
    const finalValue = principal * (currentQuote.price / startPrice);
    const points = currentQuote.history.map(({ timestamp, price }) => ({
      timestamp,
      value: principal * (price / startPrice),
    }));
    points.push({ timestamp: new Date(currentQuote.updatedAt).getTime() / 1000, value: finalValue });
    return {
      quote: currentQuote,
      startPrice,
      finalValue,
      profit: finalValue - principal,
      returnPercent: ((finalValue / principal) - 1) * 100,
      shares: principal / startClose,
      points,
    };
  }, [currentQuote, principal]);

  const chartPoints = useMemo(() => {
    if (!investment || investment.points.length < 2) return "";
    const values = investment.points.map(({ value }) => value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return investment.points.map(({ value }, index) => {
      const x = (index / (investment.points.length - 1)) * 100;
      const y = max === min ? 50 : 90 - ((value - min) / (max - min)) * 80;
      return `${x},${y}`;
    }).join(" ");
  }, [investment]);

  return (
    <section className="return-simulator">
      <header className="return-simulator-heading">
        <div>
          <p className="eyebrow">HISTORICAL STOCK RETURNS</p>
          <h1>What if I had invested?</h1>
          <p>Estimate how a one-time investment would have changed using a company&apos;s past share-price performance.</p>
        </div>
        <span className="historical-badge">Historical · not a forecast</span>
      </header>

      <div className="return-controls">
        <div className="form-field company-selector">
          <YahooStockSearch
            label="Search a stock"
            onQueryChange={setCompanySearch}
            onSelect={(stock) => {
              setSymbol(stock.symbol);
              setCompanySearch("");
            }}
            placeholder="Company name or ticker"
            query={companySearch}
          />
          <span className="company-selector-current">Selected: {symbol}</span>
        </div>
        <label className="form-field">Starting investment
          <div className="investment-input">
            <span>$</span>
            <input
              min="1"
              onChange={(event) => {
                if (!event.target.value) {
                  setPrincipal(0);
                  return;
                }
                const amount = Number(event.target.value);
                if (Number.isFinite(amount) && amount > 0) setPrincipal(amount);
              }}
              step="100"
              type="number"
              value={principal}
            />
          </div>
        </label>
        <div className="form-field period-control">
          <span>Holding period</span>
          <div className="period-buttons" role="group" aria-label="Historical holding period">
            {periods.map((period) => (
              <button
                aria-pressed={range === period.value}
                className={range === period.value ? "period-button active" : "period-button"}
                key={period.value}
                onClick={() => setRange(period.value)}
                type="button"
              >
                {period.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {currentFailure ? (
        <p className="inline-notice" role="alert">{currentFailure} Historical earnings are unavailable until Yahoo Finance returns the requested data.</p>
      ) : principal <= 0 ? (
        <p className="inline-notice" role="alert">Enter a starting investment greater than zero.</p>
      ) : !investment ? (
        <p className="inline-notice" role="status">Loading Yahoo Finance price history for {symbol}…</p>
      ) : (
        <>
          <div className="return-summary">
            <article className="return-value-card">
              <span>ESTIMATED VALUE TODAY</span>
              <strong>{currency.format(investment.finalValue)}</strong>
              <small>From {currency.format(principal)} invested in {symbol}</small>
            </article>
            <article className="return-metric-card">
              <span>HISTORICAL GAIN / LOSS</span>
              <strong className={investment.profit >= 0 ? "positive" : "negative"}>
                {investment.profit >= 0 ? "+" : "−"}{currency.format(Math.abs(investment.profit))}
              </strong>
              <small className={investment.returnPercent >= 0 ? "positive" : "negative"}>
                {investment.returnPercent >= 0 ? "+" : ""}{investment.returnPercent.toFixed(2)}% total return
              </small>
            </article>
            <article className="return-metric-card">
              <span>SHARES AT START</span>
              <strong>{investment.shares.toFixed(3)}</strong>
              <small>Fractional shares assumed</small>
            </article>
          </div>

          <div className="return-chart-panel">
            <div className="return-chart-topline">
              <div><h2>{symbol} investment value</h2><p>{periods.find((period) => period.value === range)?.label} ending {new Date(investment.quote.history[investment.quote.history.length - 1].timestamp * 1000).toLocaleDateString()}</p></div>
              <strong className={investment.profit >= 0 ? "positive" : "negative"}>{investment.returnPercent >= 0 ? "+" : ""}{investment.returnPercent.toFixed(2)}%</strong>
            </div>
            <svg aria-label={`${symbol} historical hypothetical investment value chart`} className="return-chart" role="img" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line x1="0" x2="100" y1="50" y2="50" />
              <polyline points={chartPoints} />
            </svg>
            <div className="return-chart-labels">
              <span>{new Date(investment.quote.history[0].timestamp * 1000).toLocaleDateString()}</span>
              <span>{compactCurrency.format(principal)} initial investment</span>
              <span>Today · {currency.format(investment.quote.price)} per share</span>
            </div>
          </div>
          <p className="return-disclaimer">
            Source: Yahoo Finance. {investment.quote.adjusted ? "Adjusted closing prices account for splits and distributions where Yahoo provides them." : "Price-only history; dividends are not included."}
            {" "}This hypothetical excludes taxes, fees, and trading constraints. Past performance does not predict future results.
            {" "}Quote as of {new Date(investment.quote.updatedAt).toLocaleString()}.
          </p>
        </>
      )}
    </section>
  );
}
