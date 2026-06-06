import { NextResponse } from "next/server";
import { createChatResponse, PublicOpenAIError } from "@/lib/openai";
import { ChatRequest, MessageRole, ReasoningLevel } from "@/lib/types";

export const runtime = "nodejs";

const roles = new Set<MessageRole>(["user", "assistant"]);
const reasoningLevels = new Set(["low", "medium", "high"]);

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON.", code: "invalid_request" }, { status: 400 });
  }

  const parsed = parseRequest(body);
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error, code: "invalid_request" }, { status: 400 });
  }

  try {
    const response = await createChatResponse(parsed);
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof PublicOpenAIError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: publicStatus(error.code) });
    }

    return NextResponse.json(
      { error: "Something went wrong while calling OpenAI. Try again.", code: "unknown_error" },
      { status: 500 },
    );
  }
}

function parseRequest(value: unknown): ChatRequest | { error: string } {
  if (!value || typeof value !== "object") {
    return { error: "Request body must be an object." };
  }

  const candidate = value as Partial<ChatRequest>;
  if (!candidate.apiKey || typeof candidate.apiKey !== "string") {
    return { error: "API key is required." };
  }

  if (!candidate.model || typeof candidate.model !== "string") {
    return { error: "Model is required." };
  }

  if (!Array.isArray(candidate.messages) || candidate.messages.length === 0) {
    return { error: "At least one message is required." };
  }

  const messages = candidate.messages
    .filter((message) => message && typeof message === "object")
    .map((message) => message as { role?: unknown; content?: unknown });

  if (
    messages.length === 0 ||
    messages.some((message) => !roles.has(message.role as MessageRole) || typeof message.content !== "string")
  ) {
    return { error: "Messages must include valid role and content fields." };
  }

  const reasoning: ReasoningLevel = reasoningLevels.has(candidate.reasoning ?? "")
    ? (candidate.reasoning as ReasoningLevel)
    : "medium";
  const temperature =
    typeof candidate.temperature === "number" && Number.isFinite(candidate.temperature)
      ? Math.min(Math.max(candidate.temperature, 0), 2)
      : undefined;
  const maxOutputTokens =
    typeof candidate.maxOutputTokens === "number" && Number.isFinite(candidate.maxOutputTokens)
      ? Math.max(1, Math.min(Math.floor(candidate.maxOutputTokens), 32000))
      : undefined;

  return {
    apiKey: candidate.apiKey.trim(),
    model: candidate.model.trim(),
    messages: messages.map((message) => ({
      role: message.role as MessageRole,
      content: String(message.content),
    })),
    searchEnabled: Boolean(candidate.searchEnabled),
    systemPromptEnabled: Boolean(candidate.systemPromptEnabled),
    systemPrompt: typeof candidate.systemPrompt === "string" ? candidate.systemPrompt : "",
    reasoning,
    temperature,
    maxOutputTokens,
  };
}

function publicStatus(code: PublicOpenAIError["code"]) {
  if (code === "invalid_api_key") return 401;
  if (code === "rate_limit") return 429;
  if (code === "model_unavailable" || code === "search_unavailable" || code === "invalid_request") return 400;
  return 500;
}
