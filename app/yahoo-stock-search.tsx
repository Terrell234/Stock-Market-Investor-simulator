"use client";

import { useEffect, useId, useState } from "react";
import type { YahooEquitySearchResult } from "../lib/yahoo-finance";

type SearchResponse = {
  stocks?: YahooEquitySearchResult[];
  error?: string;
};

type YahooStockSearchProps = {
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (stock: YahooEquitySearchResult) => void;
  label?: string;
  placeholder?: string;
};

export function YahooStockSearch({
  query,
  onQueryChange,
  onSelect,
  label,
  placeholder = "Search stocks by company or ticker",
}: YahooStockSearchProps) {
  const inputId = useId();
  const resultsId = useId();
  const [searchState, setSearchState] = useState<{
    query: string;
    stocks: YahooEquitySearchResult[];
    error?: string;
  }>({ query: "", stocks: [] });
  const [loadingQuery, setLoadingQuery] = useState("");

  useEffect(() => {
    const searchTerm = query.trim();
    if (!searchTerm) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoadingQuery(searchTerm);
      try {
        const response = await fetch(
          `/api/market-search?q=${encodeURIComponent(searchTerm)}`,
          { cache: "no-store", signal: controller.signal },
        );
        const data = await response.json() as SearchResponse;
        if (!response.ok || !Array.isArray(data.stocks)) {
          throw new Error(data.error || "Yahoo Finance stock search failed.");
        }
        setSearchState({ query: searchTerm, stocks: data.stocks });
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setSearchState({
          query: searchTerm,
          stocks: [],
          error: requestError instanceof Error ? requestError.message : "Yahoo Finance stock search failed.",
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoadingQuery((current) => current === searchTerm ? "" : current);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  const searchTerm = query.trim();
  const hasCurrentResults = searchState.query === searchTerm;
  const results = hasCurrentResults ? searchState.stocks : [];
  const error = hasCurrentResults ? searchState.error : "";
  const loading = Boolean(searchTerm) && (!hasCurrentResults || loadingQuery === searchTerm);

  return (
    <div className="yahoo-stock-search">
      {label && <label className="yahoo-search-label" htmlFor={inputId}>{label}</label>}
      <label className="search-field" htmlFor={inputId}>
        <span aria-hidden="true">⌕</span>
        <input
          aria-autocomplete="list"
          aria-controls={resultsId}
          aria-expanded={Boolean(searchTerm)}
          aria-label={label ? undefined : "Search Yahoo Finance stocks"}
          autoComplete="off"
          id={inputId}
          maxLength={80}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          role="combobox"
          value={query}
        />
        {loading && <span aria-label="Searching" className="yahoo-search-spinner" role="status" />}
      </label>
      {searchTerm && (
        <div aria-busy={loading} className="yahoo-search-results" id={resultsId} role="listbox">
          {loading && <p className="yahoo-search-message" role="status">Searching Yahoo Finance…</p>}
          {error && <p className="yahoo-search-message error" role="alert">{error}</p>}
          {!loading && !error && results.length === 0 && (
            <p className="yahoo-search-message">No matching stocks found. Try a ticker or another company name.</p>
          )}
          {results.map((stock) => (
            <button
              aria-label={`View ${stock.name} (${stock.symbol})`}
              className="yahoo-search-option"
              key={stock.symbol}
              onClick={() => onSelect(stock)}
              aria-selected="false"
              role="option"
              type="button"
            >
              <span className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
              <span className="yahoo-search-stock-name">
                <strong>{stock.symbol}</strong>
                <small>{stock.name} · {stock.exchange}</small>
              </span>
              <span className="yahoo-search-view">View</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
