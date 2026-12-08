"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  assessHistoricalProfile,
  calculateHistoricalOutlook,
  type HistoricalQuote,
} from "../lib/market-outlook";
import { getCompanyProfile } from "../lib/company-profiles";

const comparisonStocks = [
  { symbol: "NVDA", name: "NVIDIA Corporation" },
  { symbol: "MSFT", name: "Microsoft Corporation" },
  { symbol: "AMZN", name: "Amazon.com, Inc." },
  { symbol: "LLY", name: "Eli Lilly and Company" },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "JPM", name: "JPMorgan Chase & Co." },
  { symbol: "TSM", name: "Taiwan Semiconductor Manufacturing" },
  { symbol: "ASML", name: "ASML Holding N.V." },
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "AVGO", name: "Broadcom Inc." },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc." },
  { symbol: "CEG", name: "Constellation Energy Corporation" },
  { symbol: "ETN", name: "Eaton Corporation plc" },
  { symbol: "NEE", name: "NextEra Energy, Inc." },
  { symbol: "CRWD", name: "CrowdStrike Holdings, Inc." },
  { symbol: "PANW", name: "Palo Alto Networks, Inc." },
  { symbol: "ZS", name: "Zscaler, Inc." },
  { symbol: "META", name: "Meta Platforms, Inc." },
  { symbol: "TSLA", name: "Tesla, Inc." },
  { symbol: "NFLX", name: "Netflix, Inc." },
  { symbol: "ORCL", name: "Oracle Corporation" },
  { symbol: "COST", name: "Costco Wholesale Corporation" },
  { symbol: "WMT", name: "Walmart Inc." },
  { symbol: "XOM", name: "Exxon Mobil Corporation" },
  { symbol: "UNH", name: "UnitedHealth Group Incorporated" },
  { symbol: "PFE", name: "Pfizer Inc." },
  { symbol: "V", name: "Visa Inc." },
  { symbol: "MA", name: "Mastercard Incorporated" },
  { symbol: "CAT", name: "Caterpillar Inc." },
  { symbol: "KO", name: "The Coca-Cola Company" },
];
const comparisonSymbols = comparisonStocks.map(({ symbol }) => symbol);

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });
const drawdownPercent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });

type MarketHistoryQuote = HistoricalQuote & {
  symbol: string;
  updatedAt: string;
};

type MarketHistoryResponse = {
  quotes: MarketHistoryQuote[];
  errors: { symbol: string; message: string }[];
};

function useHistoricalQuotes(symbols: string) {
  const [quotes, setQuotes] = useState<MarketHistoryQuote[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setErrors([]);
      try {
        const response = await fetch(
          `/api/market-data?symbols=${encodeURIComponent(symbols)}&range=5y`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as MarketHistoryResponse;
        if (!response.ok && data.quotes.length === 0) {
          throw new Error(data.errors.map(({ symbol, message }) => `${symbol}: ${message}`).join(" ") || "Yahoo Finance could not load five-year history.");
        }
        if (active) {
          setQuotes(data.quotes);
          setErrors(data.errors.map(({ symbol, message }) => `${symbol}: ${message}`));
        }
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setQuotes([]);
        setErrors([error instanceof Error ? error.message : "Yahoo Finance could not load five-year history."]);
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadHistory();
    return () => {
      active = false;
      controller.abort();
    };
  }, [symbols]);

  return { quotes, errors, loading };
}

export function MarketLeaders() {
  const { quotes, errors, loading } = useHistoricalQuotes(comparisonSymbols.join(","));
  const companies = useMemo(
    () => quotes.flatMap((quote) => {
      const outlook = calculateHistoricalOutlook(quote);
      const company = comparisonStocks.find((item) => item.symbol === quote.symbol);
      return outlook && company ? [{ ...company, quote, outlook }] : [];
    }).sort((left, right) => right.outlook.annualizedReturn - left.outlook.annualizedReturn),
    [quotes],
  );
  const leader = companies[0];

  return (
    <section aria-labelledby="market-leaders-title" className="panel market-leaders-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">YAHOO FINANCE · FIVE-YEAR HISTORY</p>
          <h2 id="market-leaders-title">Featured stock prices &amp; outlook</h2>
        </div>
        <span className="count-chip">{loading ? `${comparisonSymbols.length} featured stocks` : `${companies.length}/${comparisonSymbols.length} stocks compared`}</span>
      </div>
      <p className="market-leaders-intro">
        Compare current share prices with a one-year value estimate based on each stock&apos;s five-year annualized historical return. This is a simple scenario, not a forecast or recommendation.
      </p>
      {loading && <p className="inline-notice" role="status">Loading five-year price histories for the featured stocks…</p>}
      {!loading && companies.length === 0 && (
        <p className="inline-notice" role="alert">{errors.join(" ") || "Yahoo Finance returned insufficient history to compare these stocks."}</p>
      )}
      {!loading && leader && (
        <>
          <div className="market-leader-highlight">
            <div>
              <span className="market-leader-label">Top past performer in this group</span>
              <Link className="market-leader-ticker" href={`/outlook?ticker=${encodeURIComponent(leader.symbol)}`}>
                {leader.symbol}<small>{leader.name}</small><span>View outlook →</span>
              </Link>
            </div>
            <div className="market-leader-stat"><span>Current price per share</span><strong>{currency.format(leader.quote.price)}</strong></div>
            <div className="market-leader-stat"><span>5Y annualized return</span><strong className={leader.outlook.annualizedReturn >= 0 ? "positive" : "negative"}>{percent.format(leader.outlook.annualizedReturn)}</strong></div>
            <div className="market-leader-stat"><span>Annualized volatility</span><strong>{percent.format(leader.outlook.annualizedVolatility)}</strong></div>
            <div className="market-leader-stat"><span>Max sampled drawdown</span><strong className={leader.outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(leader.outlook.maximumDrawdown)}</strong></div>
          </div>
          <div className="candidate-grid">
            {companies.slice(0, 3).map((company, index) => {
              const profile = getCompanyProfile(company.symbol);
              const riskLabel = company.outlook.annualizedVolatility >= 0.35 ? "Higher risk" : company.outlook.annualizedVolatility >= 0.22 ? "Moderate risk" : "Lower risk";
              return (
                <article className="candidate-card" key={company.symbol}>
                  <div className="candidate-card-heading">
                    <span>#{index + 1} RESEARCH CANDIDATE</span>
                    <strong>{company.symbol}</strong>
                  </div>
                  <p className="candidate-name">{company.name}</p>
                  {profile && <p className="candidate-industry">{profile.industry}</p>}
                  {profile && <p className="candidate-summary">{profile.position}</p>}
                  <div className="candidate-metrics">
                    <div><span>5Y annualized</span><strong className="positive">{percent.format(company.outlook.annualizedReturn)}</strong></div>
                    <div><span>Risk profile</span><strong>{riskLabel}</strong></div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="market-leader-table-wrap">
            <table className="market-leader-table">
              <thead><tr><th scope="col">Rank</th><th scope="col">Company</th><th scope="col">Price / share</th><th scope="col">1Y value estimate*</th><th scope="col">5Y return</th><th scope="col">Volatility</th><th scope="col">Sampled drawdown</th></tr></thead>
              <tbody>
                {companies.map((company, index) => {
                  const oneYearProjection = company.outlook.scenarios
                    .find((scenario) => scenario.key === "historical")
                    ?.projections.find((projection) => projection.horizon === 1);
                  return (
                    <tr key={company.symbol}>
                      <td>{index + 1}</td>
                      <th scope="row">
                        <Link href={`/outlook?ticker=${encodeURIComponent(company.symbol)}`}>{company.symbol}</Link>
                        <small className="market-leader-company-name">{company.name}</small>
                      </th>
                      <td>{currency.format(company.quote.price)}</td>
                      <td>
                        {oneYearProjection ? (
                          <>
                            <strong>{currency.format(oneYearProjection.valueForThousand / 10)}</strong>
                            <small className={oneYearProjection.returnPercent >= 0 ? "positive" : "negative"}>
                              {percent.format(oneYearProjection.returnPercent)} · per $100 invested
                            </small>
                          </>
                        ) : "Unavailable"}
                      </td>
                      <td className={company.outlook.annualizedReturn >= 0 ? "positive" : "negative"}>{percent.format(company.outlook.annualizedReturn)}</td>
                      <td>{percent.format(company.outlook.annualizedVolatility)}</td>
                      <td className={company.outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(company.outlook.maximumDrawdown)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {errors.length > 0 && <p className="market-leader-partial">Comparison is partial: {errors.join(" ")}</p>}
          <p className="market-leader-disclaimer">
            *Illustrative value estimate for $100 using the historical annualized return for one year; not a projected trading price. Total-return estimates use adjusted history where available and may reflect reinvested distributions. Source: Yahoo Finance monthly prices. Past performance does not predict future results; drawdown uses month-end observations and may miss intramonth declines. Comparison covers {companies.length} of {comparisonSymbols.length} featured stocks.
          </p>
        </>
      )}
    </section>
  );
}

export function HistoricalCompanyAnalysis({ symbol }: { symbol: string }) {
  const { quotes, errors, loading } = useHistoricalQuotes(symbol);
  const quote = quotes.find((item) => item.symbol === symbol);
  const outlook = quote ? calculateHistoricalOutlook(quote) : null;
  const assessment = outlook ? assessHistoricalProfile(outlook) : null;

  return (
    <section className="historical-company-analysis">
      <p className="eyebrow">FIVE-YEAR MARKET HISTORY</p>
      <h2>{symbol} performance &amp; risk</h2>
      {loading && <p className="inline-notice" role="status">Loading Yahoo Finance history…</p>}
      {!loading && !outlook && (
        <p className="analysis-disclaimer">{errors.join(" ") || "Yahoo Finance did not return enough history to calculate these measures."}</p>
      )}
      {outlook && quote && assessment && (
        <>
          <div className={`investment-assessment investment-assessment-${assessment.tone}`} aria-live="polite">
            <span className="investment-assessment-label">HISTORICAL RISK/REWARD CHECK</span>
            <strong>{assessment.label}</strong>
            <p>{assessment.summary}</p>
            <small>
              Screening rules: a negative annualized return is weak; volatility of 35% or higher or drawdown of 40% or worse is elevated risk; a stronger profile requires volatility below 22% and drawdown above -25%.
            </small>
          </div>
          <dl className="historical-metrics">
            <div><dt>Current market price</dt><dd>{currency.format(quote.price)}</dd></div>
            <div><dt>Historical annualized return</dt><dd className={outlook.annualizedReturn >= 0 ? "positive" : "negative"}>{percent.format(outlook.annualizedReturn)}</dd></div>
            <div><dt>Annualized volatility</dt><dd>{percent.format(outlook.annualizedVolatility)}</dd></div>
            <div><dt>Max sampled drawdown</dt><dd className={outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(outlook.maximumDrawdown)}</dd></div>
          </dl>
          <Link className="historical-outlook-link" href={`/outlook?ticker=${encodeURIComponent(symbol)}`}>See conservative, historical, and upside scenarios →</Link>
          <p className="analysis-disclaimer">This screen uses price history only; it does not assess valuation, earnings, debt, business quality, or your circumstances. Check those fundamentals before investing. Monthly observations may miss intramonth declines. Past performance does not predict future results; this is not personalized investment advice.</p>
        </>
      )}
    </section>
  );
}
