import Link from "next/link";
import { WorkspaceAuth } from "./workspace-auth";

export type WorkspaceTab = "picks" | "analysis" | "watchlist" | "outlook" | "themes";

const tabs: { href: string; key: WorkspaceTab; label: string; icon: string }[] = [
  { href: "/", key: "picks", label: "Picks", icon: "✦" },
  { href: "/analysis", key: "analysis", label: "Analysis", icon: "⌁" },
  { href: "/watchlist", key: "watchlist", label: "Watchlist", icon: "☆" },
  { href: "/outlook", key: "outlook", label: "Outlook", icon: "↗" },
  { href: "/portfolios", key: "themes", label: "Themes", icon: "◈" },
];

export function WorkspaceNavigation({
  active,
  marketStatus = "Yahoo Finance source",
  alertCount = 0,
}: {
  active?: WorkspaceTab;
  marketStatus?: string;
  alertCount?: number;
}) {
  const statusClass = marketStatus.toLowerCase().includes("partial") || marketStatus.toLowerCase().includes("sample")
    ? "error"
    : marketStatus.toLowerCase().includes("delayed quotes")
      ? "connected"
      : "";

  return (
    <>
      <header className="market-header workspace-header">
        <Link className="brand" href="/">
          <span aria-hidden="true" className="brand-mark">
            <svg fill="none" viewBox="0 0 32 32">
              <path d="M4.5 12.5 16 6l11.5 6.5M6.5 13h19M9 14.5v8m4.7-8v8m4.6-8v8m4.7-8v8M6.5 23.5h19M5.5 26h21" />
            </svg>
          </span>
          <span>OBSIDIAN <span className="brand-muted">BANK</span><small>INVESTOR WORKSPACE</small></span>
        </Link>
        <div className="workspace-header-actions">
          <span className={`market-status ${statusClass}`}><span className="status-dot" />{marketStatus}</span>
          <Link className="header-action" href="/data-sources" aria-label="View market data source">Data source</Link>
          <Link className="header-action notification-action" href="/watchlist" aria-label={`Price alerts, ${alertCount} active`}>
            Alerts{alertCount > 0 && <span className="notification-count">{alertCount}</span>}
          </Link>
          <WorkspaceAuth />
        </div>
      </header>
      <nav className="feature-tabs" aria-label="Workspace sections">
        {tabs.map((tab) => (
          <Link
            aria-current={active === tab.key ? "page" : undefined}
            className={active === tab.key ? "feature-tab active" : "feature-tab"}
            href={tab.href}
            key={tab.key}
          >
            <span className="feature-tab-icon" aria-hidden="true">{tab.icon}</span>
            {tab.label}
          </Link>
        ))}
      </nav>
      <nav className="mobile-bottom-nav" aria-label="Workspace sections">
        {tabs.map((tab) => (
          <Link
            aria-current={active === tab.key ? "page" : undefined}
            className={active === tab.key ? "mobile-tab active" : "mobile-tab"}
            href={tab.href}
            key={tab.key}
          >
            <span className="mobile-tab-icon" aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
