"use client";

import { WorkspaceNavigation } from "../workspace-navigation";
import { ReturnSimulator } from "./return-simulator";

const routes: Record<string, string> = {
  picks: "/",
  analysis: "/analysis",
  watchlist: "/watchlist",
  simulator: "/simulator",
  portfolios: "/portfolios",
};

export default function SimulatorPage() {
  return (
    <main className="simulator-page">
      <WorkspaceNavigation active="simulator" />
      <div className="market-content simulator-content">
        <ReturnSimulator />
        <details className="assumptions-simulator">
          <summary>Open the assumptions-based ROI simulator</summary>
          <p>These projections use fixed example return assumptions and are not forecasts or historical results.</p>
          <iframe
            className="simulator-frame"
            onLoad={(event) => {
              const document = event.currentTarget.contentDocument;
              if (!document) return;
              document.querySelectorAll<HTMLAnchorElement>("a[data-path]").forEach((anchor) => {
                const route = anchor.dataset.path;
                if (route && routes[route]) anchor.href = routes[route];
              });
            }}
            src="/simulator.html"
            title="Obsidian Wealth assumptions-based investment simulator"
          />
        </details>
      </div>
    </main>
  );
}
