"use client";

import { ChatWindow } from "@/components/ChatWindow";
import { SettingsModal } from "@/components/SettingsModal";
import { Sidebar } from "@/components/Sidebar";
import {
  defaultSettings,
  exportPayload,
  importPayload,
  loadChats,
  loadSettings,
  newChat,
  saveChats,
  saveSettings,
  titleFromMessage,
} from "@/lib/storage";
import { AppSettings, Chat, ChatErrorResponse, ChatMessage, ChatResponse, FeatureSettings } from "@/lib/types";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [hydrated, setHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | undefined>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<string | undefined>();
  const [setupKey, setSetupKey] = useState("");
  const [setupMessage, setSetupMessage] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const loadedSettings = loadSettings();
    const loadedChats = loadChats();
    setSettings(loadedSettings);
    setSetupKey(loadedSettings.apiKey);
    setChats(loadedChats);
    setActiveChatId(loadedChats[0]?.id);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveSettings(settings);
  }, [hydrated, settings]);

  useEffect(() => {
    if (hydrated) saveChats(chats);
  }, [hydrated, chats]);

  const activeChat = chats.find((chat) => chat.id === activeChatId);

  function createChat() {
    const chat = newChat(settings);
    setChats((current) => [chat, ...current]);
    setActiveChatId(chat.id);
  }

  function deleteChat(id: string) {
    setChats((current) => current.filter((chat) => chat.id !== id));
    if (activeChatId === id) {
      const next = chats.find((chat) => chat.id !== id);
      setActiveChatId(next?.id);
    }
  }

  function renameChat(id: string, title: string) {
    const cleanTitle = title.trim() || "New chat";
    setChats((current) =>
      current.map((chat) => (chat.id === id ? { ...chat, title: cleanTitle, updatedAt: now() } : chat)),
    );
  }

  function updateActiveChat(updater: (chat: Chat) => Chat) {
    if (!activeChatId) return;
    setChats((current) => current.map((chat) => (chat.id === activeChatId ? updater(chat) : chat)));
  }

  function updateModel(model: string) {
    updateActiveChat((chat) => ({ ...chat, model, updatedAt: now() }));
  }

  function updateFeatures(features: FeatureSettings) {
    updateActiveChat((chat) => ({ ...chat, features, updatedAt: now() }));
  }

  function addCustomModel(model: string) {
    const cleanModel = model.trim();
    if (!cleanModel) return;
    setSettings((current) =>
      current.customModels.includes(cleanModel)
        ? current
        : { ...current, customModels: [...current.customModels, cleanModel] },
    );
  }

  async function sendMessage(content: string) {
    if (!activeChat || loadingChatId) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: now(),
    };

    const chatBeforeRequest = activeChat;
    const nextMessages = [...chatBeforeRequest.messages, userMessage];
    const updatedAt = now();
    const nextTitle =
      chatBeforeRequest.messages.length === 0 || chatBeforeRequest.title === "New chat"
        ? titleFromMessage(content)
        : chatBeforeRequest.title;

    setChats((current) =>
      current.map((chat) =>
        chat.id === chatBeforeRequest.id
          ? {
              ...chat,
              title: nextTitle,
              updatedAt,
              messages: nextMessages,
            }
          : chat,
      ),
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setLoadingChatId(chatBeforeRequest.id);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          apiKey: settings.apiKey,
          model: chatBeforeRequest.model,
          messages: nextMessages
            .filter((message) => !message.error && message.content.trim())
            .map((message) => ({ role: message.role, content: message.content })),
          searchEnabled: chatBeforeRequest.features.webSearch,
          systemPromptEnabled: chatBeforeRequest.features.systemPrompt,
          systemPrompt: settings.defaultSystemPrompt,
          reasoning: chatBeforeRequest.features.reasoning,
          temperature: chatBeforeRequest.features.temperature,
          maxOutputTokens: chatBeforeRequest.features.maxOutputTokens,
        }),
      });

      const data = (await response.json()) as ChatResponse | ChatErrorResponse;
      const assistantMessage = assistantFromResponse(data, chatBeforeRequest.model, chatBeforeRequest.features.webSearch);
      appendAssistant(chatBeforeRequest.id, assistantMessage);
    } catch (error) {
      const stopped = error instanceof DOMException && error.name === "AbortError";
      appendAssistant(chatBeforeRequest.id, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: stopped ? "Generation stopped." : "The local app could not complete this request.",
        createdAt: now(),
        model: chatBeforeRequest.model,
        searchEnabled: chatBeforeRequest.features.webSearch,
        error: stopped ? "Stopped by user." : "Network error. Check that the dev server is still running.",
      });
    } finally {
      abortRef.current = null;
      setLoadingChatId((current) => (current === chatBeforeRequest.id ? undefined : current));
    }
  }

  function appendAssistant(chatId: string, message: ChatMessage) {
    setChats((current) =>
      current.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              updatedAt: now(),
              messages: [...chat.messages, message],
            }
          : chat,
      ),
    );
  }

  function stopGeneration() {
    abortRef.current?.abort();
  }

  async function testKey(apiKey: string) {
    const cleanKey = apiKey.trim();
    if (!cleanKey) return "Enter an API key first.";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: cleanKey,
          model: settings.defaultModel,
          messages: [{ role: "user", content: "Reply with OK." }],
          searchEnabled: false,
          systemPromptEnabled: false,
          systemPrompt: "",
          reasoning: "low",
          temperature: 0,
          maxOutputTokens: 8,
        }),
      });
      const data = (await response.json()) as ChatResponse | ChatErrorResponse;
      return "error" in data ? data.error || "The test request failed." : "Key works.";
    } catch {
      return "Could not reach the local API route.";
    }
  }

  function exportChats() {
    const blob = new Blob([JSON.stringify(exportPayload(chats, settings), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `local-chat-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function importChats(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = importPayload(JSON.parse(String(reader.result)));
        setChats(imported.chats);
        setActiveChatId(imported.chats[0]?.id);
        if (imported.settings) {
          setSettings((current) => ({
            ...current,
            ...imported.settings,
            apiKey: current.apiKey,
          }));
        }
      } catch (error) {
        window.alert(error instanceof Error ? error.message : "Import failed.");
      }
    };
    reader.readAsText(file);
  }

  function clearChats() {
    const confirmed = window.confirm("Clear all saved chats? This cannot be undone.");
    if (!confirmed) return;
    setChats([]);
    setActiveChatId(undefined);
  }

  if (!hydrated) {
    return <div className="boot-screen">Loading...</div>;
  }

  if (!settings.apiKey) {
    return (
      <main className="setup-screen">
        <section className="setup-card">
          <p className="eyebrow">Local-first BYOK chat</p>
          <h1>Enter your OpenAI API key</h1>
          <p>Your key is stored only in this browser and sent only to the local API route.</p>
          <input
            type="password"
            value={setupKey}
            onChange={(event) => setSetupKey(event.target.value)}
            placeholder="sk-..."
            autoFocus
          />
          <div className="setup-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={async () => setSetupMessage(await testKey(setupKey))}
              disabled={!setupKey}
            >
              Test key
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => setSettings({ ...settings, apiKey: setupKey.trim() })}
              disabled={!setupKey.trim()}
            >
              Save key
            </button>
          </div>
          {setupMessage ? <p className="setup-message">{setupMessage}</p> : null}
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={createChat}
        onSelectChat={setActiveChatId}
        onDeleteChat={deleteChat}
        onRenameChat={renameChat}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <ChatWindow
        chat={activeChat}
        customModels={settings.customModels}
        isLoading={Boolean(activeChat && loadingChatId === activeChat.id)}
        onCreateChat={createChat}
        onSendMessage={sendMessage}
        onStop={stopGeneration}
        onUpdateModel={updateModel}
        onAddCustomModel={addCustomModel}
        onUpdateFeatures={updateFeatures}
      />
      {settingsOpen ? (
        <SettingsModal
          settings={settings}
          chatCount={chats.length}
          onClose={() => setSettingsOpen(false)}
          onSave={setSettings}
          onExport={exportChats}
          onImport={importChats}
          onClearChats={clearChats}
          onTestKey={testKey}
        />
      ) : null}
    </div>
  );
}

function assistantFromResponse(data: ChatResponse | ChatErrorResponse, model: string, searchEnabled: boolean): ChatMessage {
  if ("error" in data) {
    return {
      id: crypto.randomUUID(),
      role: "assistant",
      content: data.error,
      createdAt: now(),
      model,
      searchEnabled,
      error: data.error,
    };
  }

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: data.content || "OpenAI returned an empty response.",
    createdAt: now(),
    model,
    searchEnabled,
    citations: data.citations,
  };
}

function now() {
  return new Date().toISOString();
}
