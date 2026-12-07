"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateHistoricalOutlook, type HistoricalOutlook as HistoricalOutlookData, type ProjectionHorizon } from "../../lib/market-outlook";
import { isYahooSymbol } from "../../lib/yahoo-finance";
import { WorkspaceNavigation } from "../workspace-navigation";
import { YahooStockSearch } from "../yahoo-stock-search";
import { getCompanyProfile } from "../market-insights";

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

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });
const drawdownPercent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const horizons: ProjectionHorizon[] = [1, 3, 5];

export function MarketOutlook({ initialSymbol }: { initialSymbol?: string }) {
  const [symbol, setSymbol] = useState(
    initialSymbol && isYahooSymbol(initialSymbol.toUpperCase()) ? initialSymbol.toUpperCase() : "NVDA",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [quote, setQuote] = useState<HistoricalQuote | null>(null);
  const [failure, setFailure] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setFailure("");
      try {
        const response = await fetch(
          `/api/market-data?symbol=${encodeURIComponent(symbol)}&range=5y`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as MarketDataResponse;
        const result = data.quotes.find((item) => item.symbol === symbol);
        if (!response.ok || !result) {
          throw new Error(data.errors.map(({ message }) => message).join(" ") || "Yahoo Finance did not return five-year history for this stock.");
        }
        if (active) setQuote(result);
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setQuote(null);
        setFailure(error instanceof Error ? error.message : "Yahoo Finance could not load this stock's history.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadHistory();
    return () => {
      active = false;
      controller.abort();
    };
  }, [symbol]);

  const outlook: HistoricalOutlookData | null = useMemo(
    () => quote ? calculateHistoricalOutlook(quote) : null,
    [quote],
  );

  return (
    <main className="market-app outlook-page">
      <WorkspaceNavigation active="outlook" />
      <div className="market-content outlook-content">
        <div className="page-intro">
          <div>
            <p className="eyebrow">MARKET DECISION RESEARCH</p>
            <h1>Stock outlook</h1>
            <p className="intro-copy">Compare live share prices, market performance, risk, industry position, and historical-trend scenarios before investing.</p>
          </div>
          <div className="data-notice"><span>i</span> Estimates only. Past returns do not predict future results.</div>
        </div>

        <section className="panel outlook-company-panel">
          <YahooStockSearch
            label="Analyze a company"
            onQueryChange={setSearchQuery}
            onSelect={(stock) => {
              setSymbol(stock.symbol);
              setSearchQuery("");
            }}
            placeholder="Search any company or ticker"
            query={searchQuery}
          />
          <p className="outlook-selected-ticker">Selected ticker <strong>{symbol}</strong></p>
          {quote && (
            <div className="research-price-bar">
              <div><span>CURRENT SHARE PRICE</span><strong>{currency.format(quote.price)}</strong></div>
              <div><span>QUOTE UPDATE</span><strong>{new Date(quote.updatedAt).toLocaleString()}</strong></div>
              <a className="button-secondary" href={`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`} rel="noreferrer" target="_blank">View on Yahoo Finance</a>
            </div>
          )}
        </section>

        {loading && <p className="inline-notice" role="status">Loading five-year Yahoo Finance history for {symbol}…</p>}
        {failure && <p className="inline-notice" role="alert">{failure}</p>}
        {!loading && quote && !outlook && (
          <p className="inline-notice" role="status">There is not enough valid price history to calculate a five-year trend for {symbol}.</p>
        )}
        {outlook && quote && (
          <>
            <section aria-label={`${symbol} market history summary`} className="outlook-summary-grid">
              <article className="outlook-stat-card">
                <span>CURRENT MARKET PRICE</span>
                <strong>{currency.format(quote.price)}</strong>
                <small>Per share · {new Date(quote.updatedAt).toLocaleString()}</small>
              </article>
              <article className="outlook-stat-card">
                <span>HISTORICAL ANNUALIZED RETURN</span>
                <strong className={outlook.annualizedReturn >= 0 ? "positive" : "negative"}>
                  {percent.format(outlook.annualizedReturn)}
                </strong>
                <small>Across {outlook.observedYears.toFixed(1)} years</small>
              </article>
              <article className="outlook-stat-card">
                <span>ANNUALIZED VOLATILITY</span>
                <strong>{percent.format(outlook.annualizedVolatility)}</strong>
                <small>Measured from monthly returns</small>
              </article>
              <article className="outlook-stat-card">
                <span>MAX MONTH-END DRAWDOWN</span>
                <strong className={outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(outlook.maximumDrawdown)}</strong>
                <small>Observed at monthly intervals; intramonth declines may be larger</small>
              </article>
            </section>

            {(() => {
              const profile = getCompanyProfile(symbol);
              if (!profile) return null;
              const riskLabel = outlook.annualizedVolatility >= 0.35
                ? "Higher historical risk"
                : outlook.annualizedVolatility >= 0.22
                  ? "Moderate historical risk"
                  : "Lower historical risk";
              return (
                <section className="panel company-research-panel">
                  <div className="panel-heading">
                    <div><p className="eyebrow">COMPANY &amp; INDUSTRY RESEARCH</p><h2>{symbol} in context</h2></div>
                    <span className="count-chip">{riskLabel}</span>
                  </div>
                  <div className="company-research-grid">
                    <article><span>INDUSTRY</span><strong>{profile.industry}</strong></article>
                    <article><span>MARKET POSITION</span><p>{profile.position}</p></article>
                    <article><span>KEY WATCH FACTORS</span><p>{profile.catalysts}</p></article>
                  </div>
                </section>
              );
            })()}

            <section className="panel outlook-projections">
              <div className="panel-heading">
                <div><p className="eyebrow">HISTORICAL-TREND SCENARIOS</p><h2>{symbol} potential investment outlook</h2></div>
                <span className="count-chip">Based on 5Y history</span>
              </div>
              <p className="outlook-table-intro">
                Estimated future value of $1,000 invested at today&apos;s market price. Values assume fractional shares and reinvested distributions where adjusted prices are available.
              </p>
              <div className="outlook-table-scroll">
                <table className="outlook-table">
                  <thead>
                    <tr>
                      <th scope="col">Scenario</th>
                      {horizons.map((horizon) => <th key={horizon} scope="col">{horizon} year{horizon === 1 ? "" : "s"}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {outlook.scenarios.map((scenario) => (
                      <tr className={scenario.key === "historical" ? "historical-scenario" : ""} key={scenario.key}>
                        <th scope="row">
                          <span>{scenario.label}</span>
                          <small>{percent.format(scenario.annualReturn)} annualized</small>
                        </th>
                        {scenario.projections.map((projection) => (
                          <td key={projection.horizon}>
                            <strong>{currency.format(projection.valueForThousand)}</strong>
                            <small className={projection.returnPercent >= 0 ? "positive" : "negative"}>
                              {percent.format(projection.returnPercent)}
                            </small>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="outlook-method">
                Conservative and upside scenarios are the historical annualized return minus or plus one annualized standard deviation of monthly returns. The historical-trend scenario repeats the observed annualized return. This is a simple extrapolation, not an analyst forecast or statistical guarantee.
              </p>
            </section>
            <p className="outlook-disclaimer">
              Source: Yahoo Finance, {outlook.adjusted ? "adjusted closing prices" : "closing prices"} across {outlook.observationCount} monthly observations.
              {" "}Drawdown uses monthly observations and may miss intramonth declines. Quotes may be delayed. Past performance is not a reliable indicator of future results; scenarios exclude taxes, fees, and market changes.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
