"use client";

import { useState, type FormEvent } from "react";
import { aiResearchAgents, type AiResearchResponse } from "../../lib/ai-research-types";

type WorkflowError = { error?: string };

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "always",
});
const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export function AIResearchWorkflow() {
  const [symbol, setSymbol] = useState("MSFT");
  const [result, setResult] = useState<AiResearchResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function runWorkflow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/ai-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: symbol.trim().toUpperCase() }),
      });
      const data = await response.json() as AiResearchResponse | WorkflowError;
      if (!response.ok) {
        throw new Error("error" in data && data.error ? data.error : "The research workflow could not be completed.");
      }
      if (!("agents" in data) || data.agents.length !== aiResearchAgents.length) {
        throw new Error("The workflow returned an incomplete agent report. Please try again.");
      }
      setResult(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The research workflow could not be completed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="page-intro ai-research-intro">
        <div>
          <p className="eyebrow">MULTI-AGENT EQUITY RESEARCH</p>
          <h1>AI research workflow</h1>
          <p>Four specialist agents review market history, diligence needs, risk, and the combined research brief.</p>
        </div>
        <span className="ai-agent-count">{aiResearchAgents.length} specialist agents</span>
      </section>

      <section className="panel ai-workflow-panel" aria-labelledby="workflow-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">RESEARCH INPUT</p>
            <h2 id="workflow-title">Choose a ticker</h2>
          </div>
        </div>
        <form className="ai-research-form" onSubmit={runWorkflow}>
          <label htmlFor="ai-research-symbol">Stock ticker</label>
          <input
            autoCapitalize="characters"
            autoComplete="off"
            id="ai-research-symbol"
            maxLength={20}
            onChange={(event) => setSymbol(event.target.value)}
            placeholder="e.g. MSFT"
            required
            value={symbol}
          />
          <button disabled={loading} type="submit">{loading ? "Running agents…" : "Run research workflow"}</button>
        </form>
        <p className="ai-workflow-note">Requires sign-in. Local development uses Ollama. Vercel uses a free model through Vercel AI Gateway and project OIDC, so no AI provider key is needed; free-model limits apply. The ticker, curated company profile, and Yahoo Finance data are sent to Vercel AI Gateway and its model provider.</p>
      </section>

      <section className="ai-agent-grid" aria-label="Research agents">
        {aiResearchAgents.map((agent) => {
          const output = result?.agents.find((item) => item.id === agent.id);
          return (
            <article className="panel ai-agent-card" key={agent.id}>
              <span className="ai-agent-index">{String(aiResearchAgents.indexOf(agent) + 1).padStart(2, "0")}</span>
              <h2>{agent.name}</h2>
              <p>{agent.role}</p>
              {output && <div className="ai-agent-output">{output.content}</div>}
              {loading && <span className="ai-agent-status" role="status">Agent workflow running</span>}
            </article>
          );
        })}
      </section>

      <section className="panel ai-branch-panel" aria-labelledby="branches-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">CONDITIONAL ROUTING</p>
            <h2 id="branches-title">Workflow branches</h2>
          </div>
        </div>
        {result ? (
          <div className="ai-branch-grid">
            {result.branches.map((branch) => (
              <article className="ai-branch-card" key={branch.id}>
                <span>{branch.label}</span>
                <strong>{branch.selectedPath}</strong>
                <p><b>Condition:</b> {branch.condition}</p>
                <p>{branch.outcome}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="ai-branch-grid">
            <article className="ai-branch-card">
              <span>Branch 1 · Data availability</span>
              <strong>History complete / history limited</strong>
              <p>At least 13 valid monthly observations spanning one year enable quantitative historical analysis; otherwise agents must state the data limitation.</p>
            </article>
            <article className="ai-branch-card">
              <span>Branch 2 · Historical risk and return</span>
              <strong>Cautionary research / standard research</strong>
              <p>A negative annualized return, volatility of 35% or more, or sampled drawdown of −40% or worse selects the conservative interpretation path.</p>
            </article>
          </div>
        )}
      </section>

      {result && (
        <section className="panel ai-market-snapshot" aria-labelledby="company-profile-title">
          <p className="eyebrow">COMPANY REFERENCE · {result.symbol}</p>
          <h2 id="company-profile-title">{result.company.name ?? result.symbol}</h2>
          <div className="ai-snapshot-grid">
            <div><span>Industry</span><strong>{result.company.industry ?? "Unavailable"}</strong></div>
            <div><span>Exchange</span><strong>{result.company.exchange ?? "Unavailable"}</strong></div>
          </div>
          <p className="ai-agent-output">
            {result.company.businessDescription ?? "No curated company description is available for this ticker. The AI report will avoid guessing company-specific facts."}
          </p>
          {result.company.researchTopics && (
            <p className="ai-agent-output"><strong>Topics to research:</strong> {result.company.researchTopics}</p>
          )}
          <p className="ai-disclaimer">Company descriptions and research topics are curated reference data, not current financial statements, valuation, or recent news.</p>
        </section>
      )}

      {result && (
        <section className="panel ai-market-snapshot" aria-labelledby="snapshot-title">
          <p className="eyebrow">YAHOO FINANCE · {result.symbol}</p>
          <h2 id="snapshot-title">Market-data snapshot</h2>
          <div className="ai-snapshot-grid">
            <div><span>Latest quote</span><strong>{result.marketData.price === null ? "Unavailable" : currency.format(result.marketData.price)}</strong></div>
            <div><span>Valid monthly observations</span><strong>{result.marketData.observationCount}</strong></div>
            <div><span>5Y annualized return</span><strong>{result.marketData.annualizedReturn === null ? "Unavailable" : percent.format(result.marketData.annualizedReturn)}</strong></div>
            <div><span>Annualized volatility</span><strong>{result.marketData.annualizedVolatility === null ? "Unavailable" : percent.format(result.marketData.annualizedVolatility)}</strong></div>
            <div><span>Maximum sampled drawdown</span><strong>{result.marketData.maximumDrawdown === null ? "Unavailable" : percent.format(result.marketData.maximumDrawdown)}</strong></div>
            <div><span>Quote timestamp</span><strong>{result.marketData.updatedAt ? new Date(result.marketData.updatedAt).toLocaleString() : "Unavailable"}</strong></div>
          </div>
          {result.marketData.error && <p className="ai-data-warning" role="status">{result.marketData.error}</p>}
          <p className="ai-disclaimer">{result.disclaimer}</p>
        </section>
      )}

      {error && <p className="ai-workflow-error" role="alert">{error}</p>}
    </>
  );
}
