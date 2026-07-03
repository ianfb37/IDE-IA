import React, { useState, useEffect } from "react";
import { Settings, Save, AlertCircle, Sparkles } from "lucide-react";
import { IDEState } from "../types.js";

interface SettingsPanelProps {
  settings: IDEState["settings"];
  onSaveSettings: (settings: Partial<IDEState["settings"]>) => void;
}

export default function SettingsPanel({ settings, onSaveSettings }: SettingsPanelProps) {
  const [provider, setProvider] = useState(settings.modelProvider);
  const [modelName, setModelName] = useState(settings.modelName);
  const [ollamaUrl, setOllamaUrl] = useState(settings.ollamaUrl);
  const [lmStudioUrl, setLmStudioUrl] = useState(settings.lmStudioUrl);
  const [temperature, setTemperature] = useState(settings.temperature);
  const [maxTokens, setMaxTokens] = useState(settings.maxTokens);
  const [agentMemory, setAgentMemory] = useState(settings.agentMemoryEnabled);
  const [minimap, setMinimap] = useState(settings.minimapEnabled ?? false);
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setProvider(settings.modelProvider);
    setModelName(settings.modelName);
    setOllamaUrl(settings.ollamaUrl);
    setLmStudioUrl(settings.lmStudioUrl);
    setTemperature(settings.temperature);
    setMaxTokens(settings.maxTokens);
    setAgentMemory(settings.agentMemoryEnabled);
    setMinimap(settings.minimapEnabled ?? false);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaveSuccess(false);

    try {
      await onSaveSettings({
        modelProvider: provider,
        modelName,
        ollamaUrl,
        lmStudioUrl,
        temperature,
        maxTokens,
        agentMemoryEnabled: agentMemory,
        minimapEnabled: minimap,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error("Save settings failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleProviderPresetChange = (prov: string) => {
    setProvider(prov as any);
    if (prov === "gemini") {
      setModelName("gemini-3.5-flash");
    } else if (prov === "ollama") {
      setModelName("llama3");
    } else if (prov === "lm-studio") {
      setModelName("meta-llama-3-8b-instruct");
    }
  };

  return (
    <div className="flex flex-col h-full text-xs font-mono text-gray-300">
      {/* Header */}
      <div className="p-2 border-b border-[#2b2b2b] bg-[#1e1e1e] flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-gray-400">
          IDE & LLM Settings
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3 space-y-4">
        {saveSuccess && (
          <div className="bg-[#172c1c] text-green-300 border border-[#214c27] p-2.5 rounded text-[11px] flex items-center space-x-1.5 font-bold">
            <Sparkles className="w-4 h-4 text-green-400 shrink-0" />
            <span>Settings saved successfully!</span>
          </div>
        )}

        {/* Provider Group */}
        <div className="space-y-1.5">
          <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Model Provider</label>
          <div className="grid grid-cols-3 gap-1">
            {["gemini", "ollama", "lm-studio"].map((p) => {
              const isActive = provider === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProviderPresetChange(p)}
                  className={`py-1.5 rounded border transition uppercase text-[10px] font-bold ${
                    isActive
                      ? "bg-[#007acc] border-[#007acc] text-white shadow shadow-[#007acc]/15"
                      : "bg-[#1e1e1e] border-[#2b2b2b] hover:bg-[#333333] text-gray-400"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        {/* Model name */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Model Name / Alias</label>
          <input
            type="text"
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded p-2 text-white text-xs focus:outline-none focus:border-[#007acc] font-mono"
            required
          />
        </div>

        {/* Ollama Endpoint settings */}
        {provider === "ollama" && (
          <div className="space-y-1 bg-[#1e1e1e] border border-[#2b2b2b] p-2.5 rounded">
            <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Ollama API URL</label>
            <input
              type="text"
              value={ollamaUrl}
              onChange={(e) => setOllamaUrl(e.target.value)}
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded p-1.5 text-white text-xs focus:outline-none focus:border-[#007acc] font-mono"
              required
            />
            <span className="text-[9px] text-gray-500 pt-1 block leading-relaxed">
              Ensure Ollama is running locally with <code className="bg-gray-800 text-gray-300 px-1 py-0.5 rounded">OLLAMA_ORIGINS="*"</code> enabled for connectivity.
            </span>
          </div>
        )}

        {/* LM Studio settings */}
        {provider === "lm-studio" && (
          <div className="space-y-1 bg-[#1e1e1e] border border-[#2b2b2b] p-2.5 rounded">
            <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">LM Studio Endpoint</label>
            <input
              type="text"
              value={lmStudioUrl}
              onChange={(e) => setLmStudioUrl(e.target.value)}
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded p-1.5 text-white text-xs focus:outline-none focus:border-[#007acc] font-mono"
              required
            />
          </div>
        )}

        {/* Temperature slider */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] uppercase text-gray-500 font-bold px-0.5">
            <span>Temperature</span>
            <span className="text-[#007acc]">{temperature}</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full h-1 bg-[#1e1e1e] rounded-lg appearance-none cursor-pointer focus:outline-none accent-[#007acc]"
          />
        </div>

        {/* Max Tokens */}
        <div className="space-y-1">
          <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Max Output Tokens</label>
          <input
            type="number"
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value))}
            className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded p-2 text-white text-xs focus:outline-none focus:border-[#007acc] font-mono"
            required
          />
        </div>

        {/* Toggle options */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between p-2 bg-[#1e1e1e] rounded border border-[#2b2b2b]">
            <span className="text-gray-300 text-[11px] font-semibold">Enable Agent Long-Term Memory</span>
            <input
              type="checkbox"
              checked={agentMemory}
              onChange={(e) => setAgentMemory(e.target.checked)}
              className="w-4 h-4 rounded text-[#007acc] focus:ring-[#007acc] focus:ring-offset-gray-900 focus:ring-2 border-[#2b2b2b] bg-gray-800 cursor-pointer"
            />
          </div>

          {settings.installedExtensions?.includes("Minimap Editor Extension") && (
            <div className="flex items-center justify-between p-2 bg-[#1e1e1e] rounded border border-[#2b2b2b] transition-all">
              <span className="text-gray-300 text-[11px] font-semibold">Show Editor Minimap Outline</span>
              <input
                type="checkbox"
                checked={minimap}
                onChange={(e) => setMinimap(e.target.checked)}
                className="w-4 h-4 rounded text-[#007acc] focus:ring-[#007acc] focus:ring-offset-gray-900 focus:ring-2 border-[#2b2b2b] bg-gray-800 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Save button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#007acc] hover:bg-[#005a9e] text-white font-bold py-2 rounded flex items-center justify-center space-x-1.5 transition mt-4"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save Settings</span>
        </button>
      </form>
    </div>
  );
}
