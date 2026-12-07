"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  calculateHistoricalOutlook,
  type HistoricalQuote,
} from "../lib/market-outlook";

const comparisonStocks = [
  { symbol: "NVDA", name: "NVIDIA Corporation" },
  { symbol: "MSFT", name: "Microsoft Corporation" },
  { symbol: "AMZN", name: "Amazon.com, Inc." },
  { symbol: "GOOGL", name: "Alphabet Inc." },
  { symbol: "AAPL", name: "Apple Inc." },
  { symbol: "LLY", name: "Eli Lilly and Company" },
  { symbol: "JPM", name: "JPMorgan Chase & Co." },
  { symbol: "AMD", name: "Advanced Micro Devices, Inc." },
];
const comparisonSymbols = comparisonStocks.map(({ symbol }) => symbol);

const companyProfiles: Record<string, { industry: string; position: string; catalysts: string }> = {
  NVDA: { industry: "Semiconductors & AI infrastructure", position: "A leading accelerator and platform supplier with broad exposure across AI training and data-center software.", catalysts: "Accelerator demand, networking attach rates, data-center capital spending" },
  MSFT: { industry: "Cloud software & enterprise technology", position: "A scaled cloud and productivity platform with recurring revenue and deep enterprise distribution.", catalysts: "Azure growth, AI monetization, commercial cloud retention" },
  AMZN: { industry: "Cloud, e-commerce & digital advertising", position: "A major commerce operator and cloud infrastructure provider with a growing high-margin advertising business.", catalysts: "AWS demand, retail efficiency, advertising growth" },
  GOOGL: { industry: "Digital advertising & cloud technology", position: "A diversified internet platform with search leadership, a large ad network, and a growing cloud segment.", catalysts: "Search monetization, AI product adoption, Google Cloud margin" },
  AAPL: { industry: "Consumer devices & digital services", position: "A premium ecosystem with strong installed-base economics, services growth, and global brand reach.", catalysts: "Services expansion, device replacement cycles, installed-base growth" },
  LLY: { industry: "Biopharmaceuticals", position: "A fast-growing large-cap innovator in metabolic and immunology medicines with significant commercial scale.", catalysts: "Drug uptake, capacity expansion, pipeline approvals" },
  JPM: { industry: "Global banking", position: "A diversified financial institution combining consumer, commercial, investment banking, and asset-management franchises.", catalysts: "Net interest income, credit trends, capital markets activity" },
  AMD: { industry: "Semiconductors & high-performance computing", position: "A competitive chip designer expanding from PCs and gaming into data-center accelerators and enterprise silicon.", catalysts: "Data-center share gains, AI accelerator adoption, server demand" },
  TSM: { industry: "Semiconductor manufacturing", position: "A scaled foundry with advanced-node leadership and a central role in global semiconductor supply chains.", catalysts: "Advanced-node utilization, AI chip demand, overseas capacity" },
  ASML: { industry: "Semiconductor equipment", position: "The dominant supplier of extreme-ultraviolet lithography systems used in leading-edge chip manufacturing.", catalysts: "Logic and memory investment cycles, advanced-node backlog" },
  AVGO: { industry: "Semiconductors & infrastructure software", position: "A broad chip and software company serving networking, custom silicon, enterprise infrastructure, and virtualization.", catalysts: "Custom accelerator demand, networking refresh, software integration" },
  CEG: { industry: "Power generation", position: "A large nuclear and diversified generation operator benefiting from durable, carbon-free baseload power demand.", catalysts: "Power contract pricing, nuclear availability, grid demand" },
  ETN: { industry: "Electrical equipment & grid infrastructure", position: "An industrial technology company with exposure to electrical distribution, data-center power, and electrification.", catalysts: "Grid investment, data-center power systems, reshoring" },
  NEE: { industry: "Renewable power", position: "A large renewable developer and regulated utility with broad exposure to generation and transmission investment.", catalysts: "Project execution, power contracts, transmission spending" },
  CRWD: { industry: "Cybersecurity", position: "A cloud-native endpoint security platform built around a large customer base and consolidated security offerings.", catalysts: "Platform consolidation, enterprise budgets, module adoption" },
  PANW: { industry: "Cybersecurity", position: "A broad security platform spanning network, cloud, and security operations with a growing subscription mix.", catalysts: "Platformization, cloud security demand, federal spending" },
  ZS: { industry: "Cloud security", position: "A cloud security specialist focused on secure access and zero-trust network services.", catalysts: "Zero-trust adoption, large-customer expansion, international growth" },
};

export function getCompanyProfile(symbol: string) {
  return companyProfiles[symbol] ?? null;
}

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
          <h2 id="market-leaders-title">Highest historical return</h2>
        </div>
        <span className="count-chip">{loading ? `${comparisonSymbols.length} featured stocks` : `${companies.length}/${comparisonSymbols.length} stocks compared`}</span>
      </div>
      <p className="market-leaders-intro">
        Ranked by annualized return across this featured group. Historical performance is not a recommendation or a forecast.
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
              <thead><tr><th scope="col">Rank</th><th scope="col">Company</th><th scope="col">5Y annualized</th><th scope="col">Volatility</th><th scope="col">Sampled drawdown</th></tr></thead>
              <tbody>
                {companies.map((company, index) => (
                  <tr key={company.symbol}>
                    <td>{index + 1}</td>
                    <th scope="row">
                      <Link href={`/outlook?ticker=${encodeURIComponent(company.symbol)}`}>{company.symbol}</Link>
                      <small className="market-leader-company-name">{company.name}</small>
                    </th>
                    <td className={company.outlook.annualizedReturn >= 0 ? "positive" : "negative"}>{percent.format(company.outlook.annualizedReturn)}</td>
                    <td>{percent.format(company.outlook.annualizedVolatility)}</td>
                    <td className={company.outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(company.outlook.maximumDrawdown)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {errors.length > 0 && <p className="market-leader-partial">Comparison is partial: {errors.join(" ")}</p>}
          <p className="market-leader-disclaimer">
            Source: Yahoo Finance monthly closing prices, adjusted where available. Drawdown uses month-end observations and may miss intramonth declines. Comparison covers {companies.length} of {comparisonSymbols.length} featured stocks; annualized returns do not account for taxes, fees, or future conditions.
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

  return (
    <section className="historical-company-analysis">
      <p className="eyebrow">FIVE-YEAR MARKET HISTORY</p>
      <h2>{symbol} performance &amp; risk</h2>
      {loading && <p className="inline-notice" role="status">Loading Yahoo Finance history…</p>}
      {!loading && !outlook && (
        <p className="analysis-disclaimer">{errors.join(" ") || "Yahoo Finance did not return enough history to calculate these measures."}</p>
      )}
      {outlook && quote && (
        <>
          <dl className="historical-metrics">
            <div><dt>Current market price</dt><dd>{currency.format(quote.price)}</dd></div>
            <div><dt>Historical annualized return</dt><dd className={outlook.annualizedReturn >= 0 ? "positive" : "negative"}>{percent.format(outlook.annualizedReturn)}</dd></div>
            <div><dt>Annualized volatility</dt><dd>{percent.format(outlook.annualizedVolatility)}</dd></div>
            <div><dt>Max sampled drawdown</dt><dd className={outlook.maximumDrawdown < 0 ? "negative" : ""}>{drawdownPercent.format(outlook.maximumDrawdown)}</dd></div>
          </dl>
          <Link className="historical-outlook-link" href={`/outlook?ticker=${encodeURIComponent(symbol)}`}>See conservative, historical, and upside scenarios →</Link>
          <p className="analysis-disclaimer">Monthly observations may miss intramonth declines. Historical price behavior is not a reliable indicator of future results; this is not a stock rating or investment advice.</p>
        </>
      )}
    </section>
  );
}
