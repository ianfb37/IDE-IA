import React from "react";
import { Folder, Search, GitBranch, Cpu, ShoppingBag, Settings, HelpCircle } from "lucide-react";
import { IDEState, FileEntry } from "../types.js";
import FileExplorer from "./FileExplorer.js";
import SearchPanel from "./SearchPanel.js";
import GitPanel from "./GitPanel.js";
import AIAgentPanel from "./AIAgentPanel.js";
import SettingsPanel from "./SettingsPanel.js";

interface SidebarProps {
  state: IDEState;
  files: FileEntry[];
  activeFile: string | null;
  onFileSelect: (path: string) => void;
  onRefreshWorkspace: () => void;
  onCreateFile: (path: string) => void;
  onCreateFolder: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
  onReplaceInFile: (filePath: string, search: string, replacement: string) => void;
  onSaveSettings: (settings: Partial<IDEState["settings"]>) => void;
  onSendMessage: (content: string, agent?: string) => void;
  conversation: any;
  onTabChange: (tab: IDEState["activeSidebarTab"]) => void;
}

export default function Sidebar({
  state,
  files,
  activeFile,
  onFileSelect,
  onRefreshWorkspace,
  onCreateFile,
  onCreateFolder,
  onDeleteFile,
  onRenameFile,
  onReplaceInFile,
  onSaveSettings,
  onSendMessage,
  conversation,
  onTabChange,
}: SidebarProps) {
  const tabs = [
    { id: "explorer", icon: Folder, label: "Explorer" },
    { id: "search", icon: Search, label: "Search" },
    { id: "git", icon: GitBranch, label: "Source Control" },
    { id: "ai", icon: Cpu, label: "AI Agent" },
    { id: "extensions", icon: ShoppingBag, label: "Marketplace" },
    { id: "shortcuts", icon: HelpCircle, label: "Keyboard Shortcuts" },
    { id: "settings", icon: Settings, label: "Settings" },
  ] as const;

  return (
    <div className="flex h-full bg-[#1e1e1e] text-[#d4d4d4]">
      {/* Activity Bar Selector (Narrow Visual icons Left) */}
      <div className="w-12 bg-[#333333] border-r border-[#2b2b2b] flex flex-col items-center justify-between py-4 shrink-0">
        <div className="flex flex-col items-center space-y-3 w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = state.activeSidebarTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`group relative p-2.5 w-full flex items-center justify-center transition-all ${
                  isSelected ? "text-white border-l-2 border-[#007acc] bg-[#252526]" : "text-gray-400 opacity-60 hover:opacity-100 hover:text-white"
                }`}
                title={tab.label}
              >
                <Icon className="w-5 h-5" />
                <span className="absolute left-14 scale-0 group-hover:scale-100 transition-all bg-[#252526] text-white text-[10px] font-sans font-bold px-2 py-1 rounded border border-[#2b2b2b] shadow-xl z-50 whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Sidebar Panels Drawer */}
      <div className="w-72 bg-[#252526] border-r border-[#2b2b2b] flex flex-col h-full shrink-0">
        {state.activeSidebarTab === "explorer" && (
          <FileExplorer
            files={files}
            onFileSelect={onFileSelect}
            activeFile={activeFile}
            onRefresh={onRefreshWorkspace}
            onCreateFile={onCreateFile}
            onCreateFolder={onCreateFolder}
            onDelete={onDeleteFile}
            onRename={onRenameFile}
          />
        )}

        {state.activeSidebarTab === "search" && (
          <SearchPanel files={files} onFileSelect={onFileSelect} onReplaceInFile={onReplaceInFile} />
        )}

        {state.activeSidebarTab === "git" && <GitPanel onRefreshWorkspace={onRefreshWorkspace} />}

        {state.activeSidebarTab === "ai" && (
          <AIAgentPanel
            conversation={conversation}
            onSendMessage={onSendMessage}
            onRefreshWorkspace={onRefreshWorkspace}
          />
        )}

        {state.activeSidebarTab === "settings" && (
          <SettingsPanel settings={state.settings} onSaveSettings={onSaveSettings} />
        )}

        {state.activeSidebarTab === "extensions" && (
          <div className="flex flex-col h-full p-3 font-mono text-xs text-gray-300">
            <div className="pb-2 border-b border-[#2b2b2b] font-semibold uppercase tracking-wider text-[10px] text-gray-400">
              Extensions Marketplace
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pt-3">
              {[
                { name: "Copilot Auto-Refactor", desc: "Local DRY and SOLID audit linter extension.", ver: "v2.0.1", inst: true },
                { name: "Rust Compiler Checker", desc: "Local rustc error interpretation.", ver: "v1.4.0", inst: false },
                { name: "Aether Docker Container Hook", desc: "Interact directly with terminal sandboxes.", ver: "v1.0.2", inst: false },
                { name: "IntelliSense TypeScript Analyzer", desc: "Advanced semantic autocomplete structures.", ver: "v3.1.2", inst: true },
              ].map((ext, idx) => (
                <div key={idx} className="p-2.5 bg-[#1e1e1e] rounded border border-[#2b2b2b] space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-white text-[11px]">{ext.name}</h4>
                      <p className="text-[10px] text-gray-400 mt-0.5 leading-relaxed">{ext.desc}</p>
                    </div>
                    <span className="text-[8px] bg-[#007acc]/20 text-[#007acc] px-1.5 py-0.5 rounded font-black">
                      {ext.ver}
                    </span>
                  </div>
                  <button
                    className={`w-full py-1 rounded text-[10px] font-bold transition ${
                      ext.inst
                        ? "bg-[#182a1a] text-green-400 border border-green-900/30 cursor-default"
                        : "bg-[#007acc] hover:bg-[#005a9e] text-white"
                    }`}
                  >
                    {ext.inst ? "Installed" : "Install extension"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {state.activeSidebarTab === "shortcuts" && (
          <div className="flex flex-col h-full p-3 font-mono text-xs text-gray-300">
            <div className="pb-2 border-b border-[#2b2b2b] font-semibold uppercase tracking-wider text-[10px] text-gray-400">
              Atajos de Teclado (Shortcuts)
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pt-3">
              {[
                { keys: "Ctrl + P", desc: "Búsqueda rápida de archivos" },
                { keys: "Ctrl + `", desc: "Abrir/Cerrar terminal" },
                { keys: "Ctrl + S", desc: "Guardar archivo activo" },
                { keys: "Ctrl + F", desc: "Buscar en editor" },
                { keys: "Alt + R", desc: "Activar agente autónomo refactorizador" },
                { keys: "Alt + L", desc: "Corregir fallos de compilación" },
              ].map((sc, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 bg-[#1e1e1e] rounded border border-[#2b2b2b]">
                  <span className="text-[11px] font-bold text-[#007acc]">{sc.keys}</span>
                  <span className="text-[10px] text-gray-400">{sc.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
