import Link from "next/link";
import { WorkspaceNavigation } from "../workspace-navigation";

export default function DataSourcesPage() {
  return (
    <main className="market-app">
      <WorkspaceNavigation />
      <div className="market-content settings-content">
        <p className="eyebrow">MARKET CONNECTIVITY</p>
        <h1>API &amp; data sources</h1>
        <p className="intro-copy">Prices are requested on the server so provider details stay out of the browser.</p>
        <section className="panel source-card">
          <div className="source-card-heading">
            <span className="source-icon">Y</span>
            <div><h2>Yahoo Finance</h2><p>Live quotes and interval-based historical prices</p></div>
            <span className="source-status">Unofficial chart endpoint</span>
          </div>
          <dl className="source-details">
            <div><dt>Credentials</dt><dd>No API key configured or required</dd></div>
            <div><dt>Refresh</dt><dd>Dashboard quotes refresh every 60 seconds; five-year comparisons load when the page is opened</dd></div>
            <div><dt>Coverage</dt><dd>Featured stocks plus searchable Yahoo Finance equity listings</dd></div>
            <div><dt>Reliability</dt><dd>Unofficial endpoint; quotes may be delayed or rate-limited</dd></div>
          </dl>
          <p className="inline-notice" role="note">When Yahoo Finance cannot provide a quote, featured stocks may show clearly identified sample data. Historical rankings and future outlooks use Yahoo Finance history when available; they are not analyst forecasts, guarantees, or investment recommendations.</p>
        </section>
        <Link className="button-secondary" href="/">Back to Picks</Link>
      </div>
    </main>
  );
}
