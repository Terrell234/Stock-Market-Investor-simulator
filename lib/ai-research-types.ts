export const aiResearchAgents = [
  {
    id: "market-data",
    name: "Market Data Analyst",
    role: "Interprets the supplied quote and five-year price history without inventing market facts.",
  },
  {
    id: "company-diligence",
    name: "Company Diligence Analyst",
    role: "Analyzes supplied company context and identifies business drivers and current fundamentals that still need verification.",
  },
  {
    id: "risk-review",
    name: "Risk Reviewer",
    role: "Explains measured volatility and drawdown, separates evidence from uncertainty, and flags missing data.",
  },
  {
    id: "research-synthesizer",
    name: "Research Synthesizer",
    role: "Combines the other agents' findings into a neutral research brief, following the workflow branches.",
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
  company: {
    name: string | null;
    exchange: string | null;
    industry: string | null;
    businessDescription: string | null;
    researchTopics: string | null;
  };
  marketData: {
    price: number | null;
    updatedAt: string | null;
    observationCount: number;
    annualizedReturn: number | null;
    annualizedVolatility: number | null;
    maximumDrawdown: number | null;
    observedYears: number | null;
    error: string | null;
  };
  branches: AiResearchBranch[];
  agents: AiResearchAgentResult[];
  disclaimer: string;
};
