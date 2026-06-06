"use client";

import { DEFAULT_MODELS } from "@/lib/types";

type ModelSelectorProps = {
  value: string;
  customModels: string[];
  onChange: (model: string) => void;
  onAddCustomModel: (model: string) => void;
};

export function ModelSelector({ value, customModels, onChange, onAddCustomModel }: ModelSelectorProps) {
  const models = [...DEFAULT_MODELS, ...customModels.filter((model) => !DEFAULT_MODELS.includes(model))];
  const isKnownModel = models.includes(value);

  return (
    <div className="model-selector">
      <select
        aria-label="Model"
        value={isKnownModel ? value : "__custom__"}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "__custom__") return;
          onChange(next);
        }}
      >
        {models.map((model) => (
          <option value={model} key={model}>
            {model}
          </option>
        ))}
        <option value="__custom__">Custom model</option>
      </select>
      <input
        aria-label="Custom model"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={(event) => {
          const next = event.target.value.trim();
          if (next && !models.includes(next)) onAddCustomModel(next);
        }}
        placeholder="Custom model"
      />
    </div>
  );
}
