export const marketTickers = [
  "NVDA", "MSFT", "AMZN", "LLY", "GOOGL", "JPM", "TSM", "ASML", "AAPL", "AVGO", "AMD",
  "CEG", "ETN", "NEE", "CRWD", "PANW", "ZS",
] as const;

export type MarketTicker = (typeof marketTickers)[number];
