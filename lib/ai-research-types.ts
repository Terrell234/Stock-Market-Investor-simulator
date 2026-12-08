export const aiResearchAgents = [
  {
    id: "historical-performance",
    name: "Historical Performance Summary",
    role: "Summarizes Yahoo Finance historical returns and price behavior without making forecasts.",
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
  summaryNotice: string | null;
  disclaimer: string;
};
