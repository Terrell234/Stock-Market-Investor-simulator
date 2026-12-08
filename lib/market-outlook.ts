export type HistoricalQuote = {
  price: number;
  adjusted: boolean;
  history: { timestamp: number; price: number }[];
};

export type ProjectionHorizon = 1 | 3 | 5;

export type OutlookScenario = {
  key: "conservative" | "historical" | "upside";
  label: string;
  annualReturn: number;
  projections: {
    horizon: ProjectionHorizon;
    valueForThousand: number;
    returnPercent: number;
  }[];
};

export type HistoricalOutlook = {
  totalReturn: number;
  annualizedReturn: number;
  annualizedVolatility: number;
  maximumDrawdown: number;
  bestMonthReturn: number;
  worstMonthReturn: number;
  observedYears: number;
  observationCount: number;
  adjusted: boolean;
  scenarios: OutlookScenario[];
};

export type HistoricalAssessment = {
  label: string;
  tone: "positive" | "caution" | "negative";
  summary: string;
};

export function assessHistoricalProfile(
  outlook: Pick<HistoricalOutlook, "annualizedReturn" | "annualizedVolatility" | "maximumDrawdown">,
): HistoricalAssessment {
  if (outlook.annualizedReturn <= 0) {
    return {
      label: "Weak historical profile",
      tone: "negative",
      summary: "The stock had a negative annualized return over the sampled period. Review the reasons for that decline before considering an investment.",
    };
  }

  if (outlook.annualizedVolatility >= 0.35 || outlook.maximumDrawdown <= -0.4) {
    return {
      label: "Positive history, elevated risk",
      tone: "caution",
      summary: "The stock gained over the sampled period, but its volatility or month-end drawdown crossed the higher-risk screening threshold.",
    };
  }

  if (outlook.annualizedVolatility < 0.22 && outlook.maximumDrawdown > -0.25) {
    return {
      label: "Stronger historical profile",
      tone: "positive",
      summary: "The stock gained historically with comparatively lower measured volatility and month-end drawdown. It may be worth researching further, not treated as a buy signal.",
    };
  }

  return {
    label: "Mixed historical profile",
    tone: "caution",
    summary: "The stock had positive historical returns, but its risk measures do not meet the stronger-profile screening thresholds.",
  };
}

const secondsPerYear = 365.25 * 24 * 60 * 60;
const projectionHorizons: ProjectionHorizon[] = [1, 3, 5];

export function calculateHistoricalOutlook(quote: HistoricalQuote): HistoricalOutlook | null {
  if (!Number.isFinite(quote.price) || quote.price <= 0) return null;

  const history = quote.history
    .filter((point) => Number.isFinite(point.timestamp) && Number.isFinite(point.price) && point.price > 0)
    .sort((left, right) => left.timestamp - right.timestamp);
  if (history.length < 13) return null;

  const first = history[0];
  const last = history[history.length - 1];
  const observedYears = (last.timestamp - first.timestamp) / secondsPerYear;
  if (!Number.isFinite(observedYears) || observedYears < 1) return null;

  const annualizedReturn = Math.pow(last.price / first.price, 1 / observedYears) - 1;
  const totalReturn = last.price / first.price - 1;
  const monthlyReturns = history.slice(1).map((point, index) => point.price / history[index].price - 1);
  const bestMonthReturn = Math.max(...monthlyReturns);
  const worstMonthReturn = Math.min(...monthlyReturns);
  const meanMonthlyReturn = monthlyReturns.reduce((total, value) => total + value, 0) / monthlyReturns.length;
  const variance = monthlyReturns.reduce((total, value) => total + (value - meanMonthlyReturn) ** 2, 0) /
    (monthlyReturns.length - 1);
  const annualizedVolatility = Math.sqrt(variance * 12);
  let peak = history[0].price;
  let maximumDrawdown = 0;
  for (const point of history) {
    peak = Math.max(peak, point.price);
    maximumDrawdown = Math.min(maximumDrawdown, point.price / peak - 1);
  }

  if (
    !Number.isFinite(annualizedReturn) ||
    !Number.isFinite(totalReturn) ||
    !Number.isFinite(annualizedVolatility) ||
    !Number.isFinite(maximumDrawdown) ||
    !Number.isFinite(bestMonthReturn) ||
    !Number.isFinite(worstMonthReturn)
  ) return null;

  const scenarioRates = [
    { key: "conservative", label: "Conservative", annualReturn: Math.max(-0.95, annualizedReturn - annualizedVolatility) },
    { key: "historical", label: "Historical trend", annualReturn: annualizedReturn },
    { key: "upside", label: "Upside scenario", annualReturn: annualizedReturn + annualizedVolatility },
  ] as const;

  return {
    totalReturn,
    annualizedReturn,
    annualizedVolatility,
    maximumDrawdown,
    bestMonthReturn,
    worstMonthReturn,
    observedYears,
    observationCount: history.length,
    adjusted: quote.adjusted,
    scenarios: scenarioRates.map((scenario) => ({
      ...scenario,
      projections: projectionHorizons.map((horizon) => {
        const growthFactor = Math.pow(1 + scenario.annualReturn, horizon);
        const valueForThousand = 1000 * growthFactor;
        return {
          horizon,
          valueForThousand,
          returnPercent: growthFactor - 1,
        };
      }),
    })),
  };
}
