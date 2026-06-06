"use client";

import { Chat } from "@/lib/types";
import { useState } from "react";

type SidebarProps = {
  chats: Chat[];
  activeChatId?: string;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onOpenSettings: () => void;
};

export function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onRenameChat,
  onOpenSettings,
}: SidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const sorted = [...chats].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <button className="primary-button full-width" type="button" onClick={onNewChat}>
          New Chat
        </button>
        <button className="secondary-button full-width" type="button" onClick={onOpenSettings}>
          Settings
        </button>
      </div>
      <div className="chat-list">
        {sorted.length === 0 ? <p className="sidebar-empty">No chats yet.</p> : null}
        {sorted.map((chat) => (
          <div className={`chat-list-item ${chat.id === activeChatId ? "active" : ""}`} key={chat.id}>
            <button type="button" className="chat-select" onClick={() => onSelectChat(chat.id)}>
              {renamingId === chat.id ? (
                <input
                  autoFocus
                  defaultValue={chat.title}
                  onClick={(event) => event.stopPropagation()}
                  onBlur={(event) => {
                    onRenameChat(chat.id, event.target.value);
                    setRenamingId(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      onRenameChat(chat.id, event.currentTarget.value);
                      setRenamingId(null);
                    }
                    if (event.key === "Escape") {
                      setRenamingId(null);
                    }
                  }}
                />
              ) : (
                <>
                  <span className="chat-title">{chat.title}</span>
                  <span className="chat-time">{formatTime(chat.updatedAt)}</span>
                </>
              )}
            </button>
            <div className="chat-actions">
              <button type="button" aria-label="Rename chat" onClick={() => setRenamingId(chat.id)}>
                Rename
              </button>
              <button type="button" aria-label="Delete chat" onClick={() => onDeleteChat(chat.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
