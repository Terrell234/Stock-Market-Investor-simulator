export type YahooEquitySearchResult = {
  symbol: string;
  name: string;
  exchange: string;
};

const yahooSymbolPattern = /^[A-Z0-9^][A-Z0-9.^=-]{0,19}$/;

export function isYahooSymbol(value: string) {
  return yahooSymbolPattern.test(value);
}
