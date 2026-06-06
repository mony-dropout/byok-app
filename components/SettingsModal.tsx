"use client";

import { AppSettings, DEFAULT_SYSTEM_PROMPT } from "@/lib/types";
import { ChangeEvent, useMemo, useState } from "react";

type SettingsModalProps = {
  settings: AppSettings;
  chatCount: number;
  onClose: () => void;
  onSave: (settings: AppSettings) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onClearChats: () => void;
  onTestKey: (apiKey: string) => Promise<string>;
};

export function SettingsModal({
  settings,
  chatCount,
  onClose,
  onSave,
  onExport,
  onImport,
  onClearChats,
  onTestKey,
}: SettingsModalProps) {
  const [draft, setDraft] = useState(settings);
  const [testResult, setTestResult] = useState("");
  const [testing, setTesting] = useState(false);
  const keyStatus = useMemo(() => (draft.apiKey ? "Saved locally in this browser" : "No API key saved"), [draft.apiKey]);

  function save() {
    onSave({
      ...draft,
      apiKey: draft.apiKey.trim(),
      defaultModel: draft.defaultModel.trim() || settings.defaultModel,
      defaultSystemPrompt: draft.defaultSystemPrompt.trim() || DEFAULT_SYSTEM_PROMPT,
    });
    onClose();
  }

  async function testKey() {
    setTesting(true);
    setTestResult("");
    try {
      setTestResult(await onTestKey(draft.apiKey));
    } finally {
      setTesting(false);
    }
  }

  function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onImport(file);
    event.target.value = "";
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="settings-modal">
        <div className="modal-header">
          <div>
            <h2 id="settings-title">Settings</h2>
            <p>{keyStatus}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close settings">
            Close
          </button>
        </div>

        <section className="settings-section">
          <h3>API key</h3>
          <div className="settings-inline">
            <input
              type="password"
              value={draft.apiKey}
              onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
              placeholder="sk-..."
            />
            <button type="button" className="secondary-button" onClick={testKey} disabled={testing || !draft.apiKey}>
              {testing ? "Testing" : "Test key"}
            </button>
            <button type="button" className="secondary-button" onClick={() => setDraft({ ...draft, apiKey: "" })}>
              Delete
            </button>
          </div>
          {testResult ? <p className="settings-note">{testResult}</p> : null}
        </section>

        <section className="settings-section">
          <h3>Defaults</h3>
          <label>
            Default model
            <input
              value={draft.defaultModel}
              onChange={(event) => setDraft({ ...draft, defaultModel: event.target.value })}
              placeholder="gpt-5.5"
            />
          </label>
          <label className="toggle standalone">
            <input
              type="checkbox"
              checked={draft.defaultWebSearch}
              onChange={(event) => setDraft({ ...draft, defaultWebSearch: event.target.checked })}
            />
            Enable web search for new chats
          </label>
          <label>
            Default system prompt
            <textarea
              value={draft.defaultSystemPrompt}
              onChange={(event) => setDraft({ ...draft, defaultSystemPrompt: event.target.value })}
              rows={8}
            />
          </label>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setDraft({ ...draft, defaultSystemPrompt: DEFAULT_SYSTEM_PROMPT })}
          >
            Reset prompt
          </button>
        </section>

        <section className="settings-section">
          <h3>Chats</h3>
          <p className="settings-note">{chatCount} chats stored locally.</p>
          <div className="settings-actions">
            <button type="button" className="secondary-button" onClick={onExport}>
              Export JSON
            </button>
            <label className="file-button">
              Import JSON
              <input type="file" accept="application/json" onChange={handleImport} />
            </label>
            <button type="button" className="danger-button" onClick={onClearChats}>
              Clear all chats
            </button>
          </div>
        </section>

        <div className="modal-footer">
          <button type="button" className="secondary-button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={save}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
