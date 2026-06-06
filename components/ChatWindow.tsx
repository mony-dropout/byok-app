"use client";

import { Chat, FeatureSettings } from "@/lib/types";
import { Message } from "./Message";
import { ModelSelector } from "./ModelSelector";
import { useEffect, useRef, useState } from "react";

type ChatWindowProps = {
  chat?: Chat;
  customModels: string[];
  isLoading: boolean;
  onCreateChat: () => void;
  onSendMessage: (content: string) => void;
  onStop: () => void;
  onUpdateModel: (model: string) => void;
  onAddCustomModel: (model: string) => void;
  onUpdateFeatures: (features: FeatureSettings) => void;
};

export function ChatWindow({
  chat,
  customModels,
  isLoading,
  onCreateChat,
  onSendMessage,
  onStop,
  onUpdateModel,
  onAddCustomModel,
  onUpdateFeatures,
}: ChatWindowProps) {
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat?.messages.length, isLoading]);

  if (!chat) {
    return (
      <main className="main empty-main">
        <div className="empty-state">
          <h1>No chat selected</h1>
          <p>Create a new chat or pick one from the sidebar.</p>
          <button type="button" className="primary-button" onClick={onCreateChat}>
            New Chat
          </button>
        </div>
      </main>
    );
  }

  function submit() {
    const content = draft.trim();
    if (!content || isLoading) return;
    setDraft("");
    onSendMessage(content);
  }

  return (
    <main className="main">
      <div className="message-scroll" ref={scrollRef}>
        {chat.messages.length === 0 ? (
          <div className="welcome">
            <h1>New chat</h1>
            <p>Ask anything. Your chats and settings stay in this browser.</p>
          </div>
        ) : (
          chat.messages.map((message) => <Message message={message} key={message.id} />)
        )}
        {isLoading ? (
          <div className="message message-assistant">
            <div className="message-bubble loading-bubble">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        ) : null}
      </div>
      <div className="composer-wrap">
        <div className="settings-row">
          <ModelSelector
            value={chat.model}
            customModels={customModels}
            onChange={onUpdateModel}
            onAddCustomModel={onAddCustomModel}
          />
          <label className="toggle">
            <input
              type="checkbox"
              checked={chat.features.webSearch}
              onChange={(event) => onUpdateFeatures({ ...chat.features, webSearch: event.target.checked })}
            />
            Web search
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={chat.features.systemPrompt}
              onChange={(event) => onUpdateFeatures({ ...chat.features, systemPrompt: event.target.checked })}
            />
            System prompt
          </label>
          <label className="compact-field">
            Detail
            <select
              value={chat.features.reasoning}
              onChange={(event) =>
                onUpdateFeatures({
                  ...chat.features,
                  reasoning: event.target.value as FeatureSettings["reasoning"],
                })
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="compact-field temperature">
            Temp {chat.features.temperature.toFixed(1)}
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={chat.features.temperature}
              onChange={(event) =>
                onUpdateFeatures({ ...chat.features, temperature: Number(event.target.value) })
              }
            />
          </label>
          <label className="compact-field tokens">
            Max tokens
            <input
              type="number"
              min="1"
              max="32000"
              value={chat.features.maxOutputTokens ?? ""}
              onChange={(event) =>
                onUpdateFeatures({
                  ...chat.features,
                  maxOutputTokens: event.target.value ? Number(event.target.value) : undefined,
                })
              }
              placeholder="Auto"
            />
          </label>
        </div>
        <div className="composer">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="Message"
            rows={1}
          />
          {isLoading ? (
            <button type="button" className="secondary-button" onClick={onStop}>
              Stop
            </button>
          ) : (
            <button type="button" className="primary-button" onClick={submit}>
              Send
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
