"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import type { YahooEquitySearchResult } from "../lib/yahoo-finance";
import { getCompanyProfile } from "../lib/company-profiles";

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
  const hintId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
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
  const isExpanded = isOpen && Boolean(searchTerm);

  function selectStock(stock: YahooEquitySearchResult) {
    onSelect(stock);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && isExpanded) {
      event.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => current >= results.length - 1 ? 0 : current + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((current) => current <= 0 ? results.length - 1 : current - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === "Enter" && isExpanded && results[activeIndex]) {
      event.preventDefault();
      selectStock(results[activeIndex]);
    }
  }

  return (
    <div className="yahoo-stock-search">
      {label && <label className="yahoo-search-label" htmlFor={inputId}>{label}</label>}
      <p className="visually-hidden" id={hintId}>
        Type a company name or ticker. Use the up and down arrow keys to browse results, Enter to select, and Escape to close.
      </p>
      <label className="search-field" htmlFor={inputId}>
        <span aria-hidden="true">⌕</span>
        <input
          aria-autocomplete="list"
          aria-controls={resultsId}
          aria-activedescendant={isExpanded && activeIndex >= 0 ? `${resultsId}-option-${activeIndex}` : undefined}
          aria-describedby={hintId}
          aria-expanded={isExpanded}
          aria-label={label ? undefined : "Search Yahoo Finance stocks"}
          autoComplete="off"
          id={inputId}
          maxLength={80}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setIsOpen(Boolean(event.target.value.trim()));
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(Boolean(searchTerm))}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          value={query}
        />
        {loading && <span aria-hidden="true" className="yahoo-search-spinner" />}
      </label>
      <p aria-live="polite" className="visually-hidden" role="status">
        {loading
          ? "Searching Yahoo Finance."
          : error
            ? error
            : searchTerm && isExpanded
              ? results.length === 0
                ? "No matching companies found."
                : `${results.length} matching companies found.`
              : ""}
      </p>
      <div className="yahoo-search-results" hidden={!isExpanded}>
        {isExpanded && (
          <>
            {loading && <p aria-hidden="true" className="yahoo-search-message">Searching Yahoo Finance…</p>}
            {error && <p className="yahoo-search-message error" role="alert">{error}</p>}
            {!loading && !error && results.length === 0 && (
              <p className="yahoo-search-message">No matching stocks found. Try a ticker or another company name.</p>
            )}
          </>
        )}
        <div
          aria-busy={loading}
          aria-label="Company search results"
          className="yahoo-search-listbox"
          id={resultsId}
          role="listbox"
        >
          {isExpanded && results.map((stock, index) => {
            const profile = getCompanyProfile(stock.symbol);
            return (
              <div
                aria-selected={activeIndex === index}
                className="yahoo-search-option"
                id={`${resultsId}-option-${index}`}
                key={stock.symbol}
                onClick={() => selectStock(stock)}
                onMouseEnter={() => setActiveIndex(index)}
                role="option"
              >
                <span aria-hidden="true" className="ticker-avatar">{stock.symbol.slice(0, 1)}</span>
                <span className="yahoo-search-stock-name">
                  <strong>{stock.symbol}</strong>
                  <small>{stock.name} · {stock.exchange}</small>
                  {profile ? (
                    <>
                      <span className="search-company-description">{profile.position}</span>
                      <span className="search-company-watch"><strong>Worth watching:</strong> {profile.catalysts}</span>
                    </>
                  ) : (
                    <span className="search-company-description">Company overview not available yet. Check company sources before drawing conclusions.</span>
                  )}
                </span>
                <span className="yahoo-search-view">View</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
