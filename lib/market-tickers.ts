export const marketTickers = [
  "NVDA", "MSFT", "AMZN", "LLY", "GOOGL", "JPM", "TSM", "ASML", "AAPL", "AVGO", "AMD",
  "CEG", "ETN", "NEE", "CRWD", "PANW", "ZS", "META", "TSLA", "NFLX", "ORCL", "COST",
  "WMT", "XOM", "UNH", "PFE", "V", "MA", "CAT", "KO",
] as const;

export type MarketTicker = (typeof marketTickers)[number];
