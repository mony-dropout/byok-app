import OpenAI from "openai";
import { ChatRequest, Citation } from "./types";

type OpenAIErrorShape = {
  status?: number;
  code?: string;
  type?: string;
  message?: string;
  error?: {
    code?: string;
    type?: string;
    message?: string;
  };
};

export class PublicOpenAIError extends Error {
  code:
    | "invalid_api_key"
    | "model_unavailable"
    | "search_unavailable"
    | "rate_limit"
    | "network_error"
    | "invalid_request"
    | "unknown_error";

  constructor(code: PublicOpenAIError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export async function createChatResponse(payload: ChatRequest) {
  const client = new OpenAI({ apiKey: payload.apiKey });

  const input: Array<{ role: "developer" | "user" | "assistant"; content: string }> = [];
  if (payload.systemPromptEnabled && payload.systemPrompt.trim()) {
    input.push({
      role: "developer",
      content: `${payload.systemPrompt.trim()}\n\nDetail level requested by the user: ${payload.reasoning}.`,
    });
  }

  for (const message of payload.messages) {
    if (!message.content.trim()) continue;
    input.push({
      role: message.role,
      content: message.content,
    });
  }

  const request: Record<string, unknown> = {
    model: payload.model,
    input,
    store: false,
  };

  if (payload.searchEnabled) {
    request.tools = [{ type: "web_search" }];
    request.tool_choice = "auto";
  }

  if (typeof payload.temperature === "number") {
    request.temperature = payload.temperature;
  }

  if (typeof payload.maxOutputTokens === "number" && payload.maxOutputTokens > 0) {
    request.max_output_tokens = Math.floor(payload.maxOutputTokens);
  }

  request.reasoning = { effort: payload.reasoning };

  try {
    const response = await client.responses.create(request as never);
    const content = typeof response.output_text === "string" ? response.output_text : "";
    return {
      content: content || extractOutputText(response),
      citations: extractCitations(response),
    };
  } catch (error) {
    throw normalizeOpenAIError(error, payload.searchEnabled);
  }
}

function extractOutputText(response: unknown) {
  const output = (response as { output?: unknown }).output;
  if (!Array.isArray(output)) return "";

  return output
    .flatMap((item) => {
      const content = (item as { content?: unknown }).content;
      if (!Array.isArray(content)) return [];
      return content
        .map((part) => (part as { text?: unknown }).text)
        .filter((text): text is string => typeof text === "string");
    })
    .join("\n");
}

function extractCitations(response: unknown): Citation[] {
  const output = (response as { output?: unknown }).output;
  if (!Array.isArray(output)) return [];

  const citations: Citation[] = [];
  for (const item of output) {
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;

    for (const part of content) {
      const annotations = (part as { annotations?: unknown }).annotations;
      if (!Array.isArray(annotations)) continue;

      for (const annotation of annotations) {
        const citation = annotation as {
          type?: string;
          url?: unknown;
          title?: unknown;
          start_index?: unknown;
          end_index?: unknown;
        };

        if (citation.type === "url_citation" && typeof citation.url === "string") {
          citations.push({
            url: citation.url,
            title: typeof citation.title === "string" ? citation.title : undefined,
            startIndex: typeof citation.start_index === "number" ? citation.start_index : undefined,
            endIndex: typeof citation.end_index === "number" ? citation.end_index : undefined,
          });
        }
      }
    }
  }

  return dedupeCitations(citations);
}

function dedupeCitations(citations: Citation[]) {
  const seen = new Set<string>();
  return citations.filter((citation) => {
    if (seen.has(citation.url)) return false;
    seen.add(citation.url);
    return true;
  });
}

function normalizeOpenAIError(error: unknown, searchEnabled: boolean): PublicOpenAIError {
  const shaped = error as OpenAIErrorShape;
  const status = shaped.status;
  const code = shaped.code ?? shaped.error?.code ?? "";
  const type = shaped.type ?? shaped.error?.type ?? "";
  const message = shaped.message ?? shaped.error?.message ?? "OpenAI request failed.";
  const lower = `${code} ${type} ${message}`.toLowerCase();

  if (status === 401 || lower.includes("api key")) {
    return new PublicOpenAIError("invalid_api_key", "The API key was rejected. Check the key and try again.");
  }

  if (status === 429 || lower.includes("rate limit")) {
    return new PublicOpenAIError("rate_limit", "OpenAI rate limited this request. Wait a moment and try again.");
  }

  if (
    lower.includes("model") &&
    (lower.includes("not found") ||
      lower.includes("does not exist") ||
      lower.includes("permission") ||
      lower.includes("access"))
  ) {
    return new PublicOpenAIError(
      "model_unavailable",
      "This model may not be available on your API account. Try another model string.",
    );
  }

  if (searchEnabled && (lower.includes("web_search") || lower.includes("web search") || lower.includes("tool"))) {
    return new PublicOpenAIError(
      "search_unavailable",
      "Web search is not available for this model or API account. Turn it off or try another model.",
    );
  }

  if (status && status >= 400 && status < 500) {
    return new PublicOpenAIError("invalid_request", cleanMessage(message));
  }

  if (lower.includes("network") || lower.includes("fetch failed")) {
    return new PublicOpenAIError("network_error", "The local server could not reach OpenAI. Check your connection.");
  }

  return new PublicOpenAIError("unknown_error", "Something went wrong while calling OpenAI. Try again.");
}

function cleanMessage(message: string) {
  if (!message) return "OpenAI rejected the request. Check your settings and try again.";
  return message.replace(/sk-[A-Za-z0-9_-]+/g, "[redacted]");
}
