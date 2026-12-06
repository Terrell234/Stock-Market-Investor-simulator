import { MarketDashboard } from "../market-dashboard";

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ ticker?: string | string[] }>;
}) {
  const { ticker } = await searchParams;
  return <MarketDashboard initialSymbol={Array.isArray(ticker) ? ticker[0] : ticker} page="analysis" />;
}
