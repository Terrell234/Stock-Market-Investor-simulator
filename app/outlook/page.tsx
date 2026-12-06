import { MarketOutlook } from "./market-outlook";

export default async function OutlookPage({
  searchParams,
}: {
  searchParams: Promise<{ ticker?: string | string[] }>;
}) {
  const { ticker } = await searchParams;
  return <MarketOutlook initialSymbol={Array.isArray(ticker) ? ticker[0] : ticker} />;
}
