import { getVercelOidcToken } from "@vercel/oidc";
import { assessHistoricalProfile, calculateHistoricalOutlook } from "../../../lib/market-outlook";
import { isYahooSymbol } from "../../../lib/yahoo-finance";
import { getCompanyProfile } from "../../../lib/company-profiles";
import {
  aiResearchAgents,
  type AiResearchAgentResult,
  type AiResearchResponse,
} from "../../../lib/ai-research-types";
import { isSupabaseConfigured } from "../../../lib/supabase/env";
import { createClient } from "../../../lib/supabase/server";

export const maxDuration = 60;

type YahooChartResponse = {
  chart?: {
    error?: { description?: string | null } | null;
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        regularMarketTime?: number;
        longName?: string;
        shortName?: string;
        exchangeName?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{ close?: Array<number | null> }>;
        adjclose?: Array<{ adjclose?: Array<number | null> }>;
      };
    } | null> | null;
  };
};

type MarketSnapshot = {
  price: number;
  updatedAt: string;
  companyName: string | null;
  exchange: string | null;
  history: { timestamp: number; price: number }[];
  adjusted: boolean;
};

type OllamaChatResponse = {
  error?: string;
  message?: { content?: unknown };
};

type GatewayChatCompletionResponse = {
  choices?: Array<{ message?: { content?: unknown } }>;
  error?: { code?: number | string; message?: string; type?: string };
};

const gatewayModel = "nvidia/nemotron-3.5-lightning-free";

async function fetchMarketSnapshot(symbol: string): Promise<MarketSnapshot> {
  const url = new URL(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`);
  url.searchParams.set("range", "5y");
  url.searchParams.set("interval", "1mo");

  const response = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Yahoo Finance is unavailable (HTTP ${response.status}).`);
  }

  const data = await response.json() as YahooChartResponse;
  const result = data.chart?.result?.[0];
  const price = result?.meta?.regularMarketPrice;
  const marketTime = result?.meta?.regularMarketTime;
  if (
    !result ||
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price <= 0 ||
    typeof marketTime !== "number" ||
    !Number.isFinite(marketTime)
  ) {
    throw new Error(data.chart?.error?.description || "Yahoo Finance returned incomplete quote data.");
  }

  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const adjustedCloses = result.indicators?.adjclose?.[0]?.adjclose ?? [];
  const history = (result.timestamp ?? []).flatMap((timestamp, index) => {
    const adjustedClose = adjustedCloses[index];
    const close = closes[index];
    const historicalPrice = typeof adjustedClose === "number" && Number.isFinite(adjustedClose)
      ? adjustedClose
      : close;
    return Number.isFinite(timestamp) &&
      typeof historicalPrice === "number" &&
      Number.isFinite(historicalPrice) &&
      historicalPrice > 0
      ? [{ timestamp, price: historicalPrice }]
      : [];
  });
  const companyName = [result.meta?.longName, result.meta?.shortName]
    .find((value): value is string => typeof value === "string" && value.trim().length > 0)
    ?.trim() ?? null;
  const exchange = typeof result.meta?.exchangeName === "string"
    ? result.meta.exchangeName.trim() || null
    : null;

  return {
    price,
    updatedAt: new Date(marketTime * 1000).toISOString(),
    companyName,
    exchange,
    history,
    adjusted: adjustedCloses.some((value) => typeof value === "number" && Number.isFinite(value)),
  };
}

function getAgentSystemPrompt(
  agent: (typeof aiResearchAgents)[number],
  task: string,
): string {
  return `You are ${agent.name}, one specialist in a stock research workflow. Your role: ${agent.role} ${task} Be concise, distinguish supplied evidence from uncertainty, do not claim to have browsed or verified sources, and do not give personalized financial advice or buy/sell instructions.`;
}

function createAgentResult(agent: (typeof aiResearchAgents)[number], content: unknown): AiResearchAgentResult {
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new Error(`The AI model returned an empty response for ${agent.name}.`);
  }
  return { id: agent.id, name: agent.name, role: agent.role, content: content.trim() };
}

async function requestOllamaOutput(
  agent: (typeof aiResearchAgents)[number],
  task: string,
  context: string,
  isFinal: boolean,
): Promise<AiResearchAgentResult> {
  const model = process.env.OLLAMA_MODEL || "llama3.2";
  let response: Response;
  try {
    response = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: getAgentSystemPrompt(agent, task) },
          { role: "user", content: context },
        ],
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: isFinal ? 500 : 300,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`Ollama took too long to complete the ${agent.name} review. Try a smaller model or check available system resources.`);
    }
    throw new Error("Cannot connect to Ollama at http://127.0.0.1:11434. Start Ollama and make sure the configured model is installed.");
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null) as OllamaChatResponse | null;
    if (response.status === 404 && errorBody?.error?.includes("model")) {
      throw new Error(`Ollama model "${model}" is not installed. Run "ollama pull ${model}" and try again.`);
    }
    throw new Error(`Ollama could not complete the ${agent.name} review (HTTP ${response.status}).`);
  }

  const data = await response.json() as OllamaChatResponse;
  return createAgentResult(agent, data.message?.content);
}

async function requestGatewayOutput(
  agent: (typeof aiResearchAgents)[number],
  task: string,
  context: string,
  isFinal: boolean,
  gatewayToken: string,
): Promise<AiResearchAgentResult> {
  let response: Response;
  try {
    response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${gatewayToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: gatewayModel,
        messages: [
          { role: "system", content: getAgentSystemPrompt(agent, task) },
          { role: "user", content: context },
        ],
        temperature: 0.2,
        max_tokens: isFinal ? 500 : 350,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error(`Vercel AI Gateway took too long to complete the ${agent.name} review. Please try again.`);
    }
    throw new Error("Could not connect to Vercel AI Gateway. Check the deployment's network and try again.");
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null) as GatewayChatCompletionResponse | null;
    if (response.status === 401 || response.status === 403) {
      throw new Error("Vercel AI Gateway rejected the project OIDC token. Confirm this is a Vercel deployment with OIDC enabled.");
    }
    if (response.status === 429) {
      throw new Error("Vercel AI Gateway's free model is rate-limited or temporarily unavailable. Wait a little and try again.");
    }
    if (response.status === 404) {
      throw new Error(`Vercel AI Gateway model "${gatewayModel}" is unavailable.`);
    }
    const detail = errorBody?.error?.message?.trim();
    throw new Error(
      detail
        ? `Vercel AI Gateway could not complete the ${agent.name} review: ${detail}`
        : `Vercel AI Gateway could not complete the ${agent.name} review (HTTP ${errorBody?.error?.code ?? response.status}).`,
    );
  }

  const data = await response.json() as GatewayChatCompletionResponse;
  return createAgentResult(agent, data.choices?.[0]?.message?.content);
}

async function requestAgentOutput(
  agent: (typeof aiResearchAgents)[number],
  task: string,
  context: string,
  gatewayToken: string | null,
  isFinal = false,
): Promise<AiResearchAgentResult> {
  if (process.env.NODE_ENV === "production") {
    if (!gatewayToken) {
      throw new Error("Vercel AI Gateway authentication is unavailable. Deploy on Vercel with project OIDC enabled.");
    }
    return requestGatewayOutput(agent, task, context, isFinal, gatewayToken);
  }
  return requestOllamaOutput(agent, task, context, isFinal);
}

function getAgent(id: (typeof aiResearchAgents)[number]["id"]) {
  const agent = aiResearchAgents.find((item) => item.id === id);
  if (!agent) throw new Error(`Research agent is not configured: ${id}.`);
  return agent;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    request.headers.get("host");
  const requestProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  let originUrl: URL | null = null;
  try {
    originUrl = origin ? new URL(origin) : null;
  } catch {
    originUrl = null;
  }
  if (
    !originUrl ||
    !requestHost ||
    originUrl.host !== requestHost ||
    (requestProtocol && originUrl.protocol !== `${requestProtocol}:`)
  ) {
    return Response.json({ error: "This research request must come from the app." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Provide a valid JSON request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !("symbol" in body) || typeof body.symbol !== "string") {
    return Response.json({ error: "Provide a stock ticker symbol." }, { status: 400 });
  }

  const symbol = body.symbol.trim().toUpperCase();
  if (!isYahooSymbol(symbol)) {
    return Response.json({ error: "Provide a valid stock ticker symbol." }, { status: 400 });
  }

  if (!isSupabaseConfigured()) {
    return Response.json({ error: "Sign-in is unavailable until Supabase is configured." }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      return Response.json({ error: "Sign in to run the AI research workflow." }, { status: 401 });
    }
  } catch {
    return Response.json({ error: "Could not verify your sign-in. Please try again." }, { status: 503 });
  }

  let gatewayToken: string | null = null;
  if (process.env.NODE_ENV === "production") {
    try {
      gatewayToken = await getVercelOidcToken();
    } catch {
      return Response.json({
        error: "Vercel AI Gateway authentication is unavailable. Deploy on Vercel with project OIDC enabled.",
      }, { status: 503 });
    }
  }

  let marketSnapshot: MarketSnapshot | null = null;
  let marketDataError: string | null = null;
  try {
    marketSnapshot = await fetchMarketSnapshot(symbol);
  } catch (error) {
    marketDataError = error instanceof Error ? error.message : "Yahoo Finance could not provide market history.";
  }

  const outlook = marketSnapshot
    ? calculateHistoricalOutlook(marketSnapshot)
    : null;
  const assessment = outlook ? assessHistoricalProfile(outlook) : null;
  const dataAvailable = outlook !== null;
  const elevatedRisk = outlook !== null && (
    outlook.annualizedReturn <= 0 ||
    outlook.annualizedVolatility >= 0.35 ||
    outlook.maximumDrawdown <= -0.4
  );
  const insufficientHistory = marketSnapshot && !outlook
    ? `Yahoo Finance returned ${marketSnapshot.history.length} valid monthly observations; at least 13 observations spanning one year are needed for a historical profile.`
    : null;

  const marketData: AiResearchResponse["marketData"] = {
    price: marketSnapshot?.price ?? null,
    updatedAt: marketSnapshot?.updatedAt ?? null,
    observationCount: marketSnapshot?.history.length ?? 0,
    annualizedReturn: outlook?.annualizedReturn ?? null,
    annualizedVolatility: outlook?.annualizedVolatility ?? null,
    maximumDrawdown: outlook?.maximumDrawdown ?? null,
    observedYears: outlook?.observedYears ?? null,
    error: marketDataError ?? insufficientHistory,
  };
  const curatedProfile = getCompanyProfile(symbol);
  const company: AiResearchResponse["company"] = {
    name: marketSnapshot?.companyName ?? null,
    exchange: marketSnapshot?.exchange ?? null,
    industry: curatedProfile?.industry ?? null,
    businessDescription: curatedProfile?.position ?? null,
    researchTopics: curatedProfile?.catalysts ?? null,
  };
  const branches: AiResearchResponse["branches"] = [
    {
      id: "data-availability",
      label: "Data availability",
      condition: "At least 13 valid monthly observations spanning at least one year",
      selectedPath: dataAvailable ? "Sufficient history" : "Limited or unavailable history",
      outcome: dataAvailable
        ? `${outlook.observationCount} observations over ${outlook.observedYears.toFixed(1)} years; quantitative historical profile is available.`
        : marketDataError ?? insufficientHistory ?? "Historical profile could not be calculated; quantitative conclusions are withheld.",
    },
    {
      id: "risk-screen",
      label: "Historical risk and return screen",
      condition: "Negative annualized return, volatility ≥35%, or sampled drawdown ≤−40%",
      selectedPath: !outlook ? "Not evaluated" : elevatedRisk ? "Cautionary research path" : "Standard research path",
      outcome: !outlook
        ? "Risk screening is unavailable without sufficient historical data."
        : elevatedRisk
          ? `${assessment?.label}: use a conservative interpretation and highlight downside uncertainty.`
          : `${assessment?.label}: continue with a balanced review while noting that past performance does not predict future results.`,
    },
  ];

  const sourceContext = JSON.stringify({
    symbol,
    source: "Yahoo Finance",
    companyProfile: {
      name: company.name,
      nameSource: company.name ? "Yahoo Finance chart metadata" : null,
      exchange: company.exchange,
      curatedReference: curatedProfile
        ? {
            source: "Curated application reference; not current financial reporting",
            industry: curatedProfile.industry,
            businessDescription: curatedProfile.position,
            researchTopics: curatedProfile.catalysts,
          }
        : null,
    },
    unavailableCompanyData: [
      "current financial statements",
      "valuation metrics",
      "recent company news",
      "current filing details",
    ],
    quote: marketSnapshot
      ? { price: marketSnapshot.price, updatedAt: marketSnapshot.updatedAt }
      : { error: marketDataError },
    historicalProfile: outlook
      ? {
          annualizedReturn: outlook.annualizedReturn,
          annualizedVolatility: outlook.annualizedVolatility,
          maximumDrawdown: outlook.maximumDrawdown,
          observedYears: outlook.observedYears,
          observationCount: outlook.observationCount,
          adjustedPricesUsed: marketSnapshot?.adjusted ?? false,
        }
      : { unavailable: marketData.error },
    workflowBranches: branches,
  });

  try {
    const [marketAnalysis, companyDiligence, riskReview] = await Promise.all([
      requestAgentOutput(
        getAgent("market-data"),
        "Interpret only the supplied quote and historical profile. If data is unavailable or limited, explain the limitation and withhold quantitative conclusions.",
        sourceContext,
        gatewayToken,
      ),
      requestAgentOutput(
        getAgent("company-diligence"),
        "Analyze the supplied Yahoo company name and curated business profile, if present. Explain the business and treat listed research topics as general factors to monitor, not verified current events. If no curated profile is supplied, say so and do not guess company facts. Never invent financial statements, valuation, earnings, recent news, or filings; identify them as unavailable and explain what current evidence should be checked.",
        sourceContext,
        gatewayToken,
      ),
      requestAgentOutput(
        getAgent("risk-review"),
        "Treat supplied numeric metrics as authoritative. Explain measured risks and unknowns. Follow the selected risk-screen path; if data is insufficient, state that risk cannot be quantified.",
        sourceContext,
        gatewayToken,
      ),
    ]);

    const synthesisContext = JSON.stringify({
      snapshot: JSON.parse(sourceContext),
      specialistReviews: [marketAnalysis, companyDiligence, riskReview],
      instructions: elevatedRisk
        ? "Follow the cautionary research path: emphasize any measured risk or negative return and use a conservative interpretation."
        : dataAvailable
          ? "Follow the standard research path: balance historical observations with the diligence checklist and uncertainty."
          : "Follow the limited-data path: withhold quantitative conclusions and emphasize what must be verified before further analysis.",
    });
    const synthesis = await requestAgentOutput(
      getAgent("research-synthesizer"),
      "Synthesize the company profile, historical market evidence, and three specialist reviews into a concise, neutral research brief. Keep curated business context separate from current financial evidence. Do not give a buy, sell, or hold recommendation.",
      synthesisContext,
      gatewayToken,
      true,
    );

    const result: AiResearchResponse = {
      symbol,
      company,
      marketData,
      branches,
      agents: [marketAnalysis, companyDiligence, riskReview, synthesis],
      disclaimer: "AI-generated research can be inaccurate and is not personalized financial advice. Yahoo Finance data may be delayed or incomplete. Verify current company information and consult qualified professionals before making financial decisions.",
    };

    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI research workflow could not be completed.";
    return Response.json({ error: message }, { status: 502 });
  }
}
