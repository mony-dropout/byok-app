export const DEFAULT_MODELS = ["gpt-5.5", "gpt-5.5-pro", "gpt-5.4", "gpt-5.4-mini"];

export const DEFAULT_SYSTEM_PROMPT =
  "You are my personal technical assistant. Be rigorous, direct, and honest. I mostly ask about math, computer science, AI/ML, programming, startup planning, and learning plans. For math and CS, prioritize correct reasoning over speed. Do not bluff; say when you are uncertain. For current or time-sensitive facts, use web search when enabled and cite sources. For learning plans, be concrete and action-oriented.";

export type MessageRole = "user" | "assistant";
export type ReasoningLevel = "low" | "medium" | "high";

export type Citation = {
  url: string;
  title?: string;
  startIndex?: number;
  endIndex?: number;
};

export type ChatMessage = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  model?: string;
  searchEnabled?: boolean;
  citations?: Citation[];
  error?: string;
};

export type FeatureSettings = {
  webSearch: boolean;
  systemPrompt: boolean;
  reasoning: ReasoningLevel;
  temperature: number;
  maxOutputTokens?: number;
};

export type Chat = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  model: string;
  features: FeatureSettings;
  messages: ChatMessage[];
};

export type AppSettings = {
  apiKey: string;
  defaultModel: string;
  customModels: string[];
  defaultSystemPrompt: string;
  defaultWebSearch: boolean;
};

export type ChatRequestMessage = {
  role: MessageRole;
  content: string;
};

export type ChatRequest = {
  apiKey: string;
  model: string;
  messages: ChatRequestMessage[];
  searchEnabled: boolean;
  systemPromptEnabled: boolean;
  systemPrompt: string;
  reasoning: ReasoningLevel;
  temperature?: number;
  maxOutputTokens?: number;
};

export type ChatResponse = {
  content: string;
  citations: Citation[];
};

export type ChatErrorResponse = {
  error: string;
  code:
    | "invalid_api_key"
    | "model_unavailable"
    | "search_unavailable"
    | "rate_limit"
    | "network_error"
    | "invalid_request"
    | "unknown_error";
};
