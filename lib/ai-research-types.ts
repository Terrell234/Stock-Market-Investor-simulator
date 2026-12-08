export const aiResearchAgents = [
  {
    id: "market-data",
    name: "Market Data Analyst",
    role: "Interprets the supplied quote and five-year price history without inventing market facts.",
  },
  {
    id: "historical-performance",
    name: "Historical Performance Analyst",
    role: "Summarizes the company's observed historical returns and price behavior without making forecasts.",
  },
  {
    id: "risk-review",
    name: "Risk Reviewer",
    role: "Explains measured volatility and drawdown, separates evidence from uncertainty, and flags missing data.",
  },
  {
    id: "research-synthesizer",
    name: "Historical Performance Summary",
    role: "Combines the supplied historical performance evidence into a concise, neutral summary.",
  },
] as const;

export type AiResearchAgentId = (typeof aiResearchAgents)[number]["id"];

export type AiResearchAgentResult = {
  id: AiResearchAgentId;
  name: string;
  role: string;
  content: string;
};

export type AiResearchBranch = {
  id: "data-availability" | "risk-screen";
  label: string;
  condition: string;
  selectedPath: string;
  outcome: string;
};

export type AiResearchResponse = {
  symbol: string;
  marketData: {
    price: number | null;
    updatedAt: string | null;
    observationCount: number;
    totalReturn: number | null;
    annualizedReturn: number | null;
    annualizedVolatility: number | null;
    maximumDrawdown: number | null;
    bestMonthReturn: number | null;
    worstMonthReturn: number | null;
    observedYears: number | null;
    error: string | null;
  };
  branches: AiResearchBranch[];
  agents: AiResearchAgentResult[];
  disclaimer: string;
};
