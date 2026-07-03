import React from "react";
import { Cpu, Circle, HelpCircle, HardDrive, Settings, Monitor, Shield, Zap } from "lucide-react";
import { IDEState } from "../types.js";

interface TitleBarProps {
  state: IDEState;
  onThemeChange: (theme: any) => void;
  activeBranch: string;
}

export default function TitleBar({ state, onThemeChange, activeBranch }: TitleBarProps) {
  return (
    <div className="h-11 bg-[#323233] text-[#d4d4d4] border-b border-[#2b2b2b] flex items-center justify-between px-4 select-none">
      {/* Brand Logo & Name */}
      <div className="flex items-center space-x-2.5">
        <div className="w-5.5 h-5.5 bg-[#007acc] rounded flex items-center justify-center text-white font-black text-xs shadow-md shadow-[#007acc]/20">
          V
        </div>
        <span className="font-sans font-semibold tracking-tight text-white text-sm">
          Aether <span className="text-[#007acc] font-medium">AI IDE</span>
        </span>
        <div className="h-4 w-px bg-[#454545] hidden sm:block"></div>
        <span className="text-xs text-gray-400 font-mono hidden sm:flex items-center space-x-1.5">
          <HardDrive className="w-3.5 h-3.5 text-[#007acc]" />
          <span>workspace/</span>
          <span className="text-gray-200 font-semibold">{activeBranch || "main"}</span>
        </span>
      </div>

      {/* Center Breadcrumbs / Path */}
      <div className="text-[11px] text-gray-400 font-mono hidden md:block bg-[#3c3c3c] px-6 py-1 rounded border border-[#454545]">
        {state.activeFile ? `workspace / ${state.activeFile}` : "No file selected"}
      </div>

      {/* Right Side Status & Quick Settings */}
      <div className="flex items-center space-x-4">
        {/* Node Active Indicator */}
        <div className="flex items-center space-x-1.5 text-[10px] bg-[#1a2e1d] border border-[#214c27] text-green-400 px-2 py-0.5 rounded font-mono">
          <Circle className="w-1.5 h-1.5 fill-green-400 text-green-400 animate-pulse" />
          <span className="font-bold uppercase tracking-wider text-[8px]">Live Agent Node</span>
        </div>

        {/* Current Active AI Model Details */}
        <div className="hidden lg:flex items-center space-x-1.5 text-xs text-gray-400 bg-[#252526] border border-[#2b2b2b] px-2.5 py-1 rounded font-mono">
          <Cpu className="w-3.5 h-3.5 text-[#007acc]" />
          <span className="text-gray-300 uppercase font-semibold text-[9px]">
            {state.settings.modelProvider}:
          </span>
          <span className="text-[#007acc] text-[10px] font-bold">
            {state.settings.modelName}
          </span>
        </div>

        {/* Theme Picker */}
        <div className="flex items-center space-x-1">
          <Monitor className="w-3.5 h-3.5 text-gray-400" />
          <select
            value={state.theme}
            onChange={(e) => onThemeChange(e.target.value)}
            className="bg-[#252526] border border-[#2b2b2b] text-xs text-gray-300 px-2 py-0.5 rounded focus:outline-none focus:ring-1 focus:ring-[#007acc] font-mono"
          >
            <option value="vs-dark">Aether Dark</option>
            <option value="vs-light">Aether Light</option>
            <option value="hc-black">High Contrast</option>
            {state.settings.installedExtensions?.includes("Nord Deep Theme") && (
              <option value="nord-deep">❄️ Nord Deep</option>
            )}
            {state.settings.installedExtensions?.includes("Dracula Theme") && (
              <option value="dracula">🧛 Dracula</option>
            )}
          </select>
        </div>
      </div>
    </div>
  );
}
