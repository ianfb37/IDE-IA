import React, { useState, useRef, useEffect } from "react";
import { Terminal as TermIcon, AlertCircle, Cpu, FileText, ChevronRight, CheckCircle, HelpCircle, Database as DatabaseIcon } from "lucide-react";
import { IDEState } from "../types.js";
import DatabaseInspector from "./DatabaseInspector.js";

interface BottomPanelProps {
  state: IDEState;
  onTabChange: (tab: IDEState["activeBottomTab"]) => void;
  onExecuteCommand: (cmd: string) => void;
  onClearTerminal: () => void;
  tasks: any[];
}

export default function BottomPanel({
  state,
  onTabChange,
  onExecuteCommand,
  onClearTerminal,
  tasks,
}: BottomPanelProps) {
  const [cmdInput, setCmdInput] = useState("");
  const terminalBottomRef = useRef<HTMLDivElement>(null);
  const consoleBottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (state.activeBottomTab === "terminal" && terminalBottomRef.current) {
      terminalBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [state.terminalOutput, state.activeBottomTab]);

  useEffect(() => {
    if (state.activeBottomTab === "ai-console" && consoleBottomRef.current) {
      consoleBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [state.consoleOutput, state.activeBottomTab]);

  const handleSubmitCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (cmdInput.trim()) {
      onExecuteCommand(cmdInput.trim());
      setCmdInput("");
    }
  };

  const tabs = [
    { id: "terminal", icon: TermIcon, label: "Interactive Terminal" },
    { id: "problems", icon: AlertCircle, label: "Problems" },
    { id: "ai-console", icon: Cpu, label: "AI Agent Logs" },
    { id: "output", icon: FileText, label: "Console Output" },
    { id: "db-inspector", icon: DatabaseIcon, label: "Database Inspector" },
  ] as const;

  return (
    <div className="h-60 bg-[#252526] border-t border-[#2b2b2b] flex flex-col font-mono text-xs text-gray-300 overflow-hidden shrink-0">
      {/* 1. Header Tab Selector */}
      <div className="h-8 bg-[#252526] border-b border-[#2b2b2b] flex items-center justify-between px-4 select-none shrink-0">
        <div className="flex items-center space-x-4 h-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = state.activeBottomTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center space-x-1.5 h-full px-1 border-b-2 transition text-[11px] font-semibold ${
                  isSelected ? "border-[#007acc] text-white font-bold" : "border-transparent text-gray-400 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.id === "problems" && state.problems.length > 0 && (
                  <span className="bg-red-600 text-white rounded-full px-1.5 text-[9px] font-black leading-none py-0.5">
                    {state.problems.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Clear buttons */}
        {state.activeBottomTab === "terminal" && (
          <button
            onClick={onClearTerminal}
            className="text-[10px] bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold px-2 py-0.5 rounded transition"
          >
            Clear Screen
          </button>
        )}
      </div>

      {/* 2. Main content pane */}
      <div className="flex-1 overflow-hidden relative">
        {/* INTERACTIVE TERMINAL */}
        {state.activeBottomTab === "terminal" && (
          <div className="w-full h-full flex flex-col bg-[#1e1e1e] p-2.5">
            <div className="flex-1 overflow-y-auto space-y-0.5 font-mono text-xs pb-1 select-text scrollbar-thin">
              {state.terminalOutput.length === 0 ? (
                <div className="text-gray-500 leading-relaxed">
                  <span className="text-[#007acc] font-bold">Æther Terminal Server Active.</span> Ready to run system processes in workspace directory.<br />
                  Try typing <code className="text-gray-300 bg-gray-800/40 px-1 py-0.5 rounded">ls</code>, <code className="text-gray-300 bg-gray-800/40 px-1 py-0.5 rounded">node -v</code> or <code className="text-gray-300 bg-gray-800/40 px-1 py-0.5 rounded">git status</code> below.
                </div>
              ) : (
                state.terminalOutput.map((line, idx) => (
                  <div key={idx} className="whitespace-pre-wrap font-mono break-all leading-tight">
                    {line}
                  </div>
                ))
              )}
              <div ref={terminalBottomRef} />
            </div>

            {/* Input Prompt row */}
            <form onSubmit={handleSubmitCommand} className="flex items-center space-x-1.5 pt-1.5 border-t border-[#2b2b2b] shrink-0">
              <ChevronRight className="w-4 h-4 text-[#007acc] shrink-0" />
              <span className="text-gray-500 font-bold">workspace $</span>
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                placeholder="Enter shell command..."
                className="flex-1 bg-transparent border-none text-white focus:outline-none focus:ring-0 font-mono text-xs"
                autoFocus
              />
            </form>
          </div>
        )}

        {/* PROBLEMS TAB */}
        {state.activeBottomTab === "problems" && (
          <div className="w-full h-full overflow-y-auto p-3.5 bg-[#1e1e1e] space-y-2 select-text">
            {state.problems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-gray-500 space-y-2">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <p className="font-semibold text-gray-400">No problems have been detected in the workspace.</p>
                <p className="text-[10px]">All compiler checkers are currently green.</p>
              </div>
            ) : (
              state.problems.map((prob, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded border flex items-start space-x-2.5 ${
                    prob.severity === "error"
                      ? "bg-red-950/25 border-red-500/20 text-red-300"
                      : "bg-amber-950/25 border-amber-500/20 text-amber-300"
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{prob.message}</p>
                    {prob.filePath && (
                      <p className="text-[10px] text-gray-400 mt-1 font-mono">
                        {prob.filePath} {prob.line ? `(Line ${prob.line})` : ""}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* AI AGENT LOGS */}
        {state.activeBottomTab === "ai-console" && (
          <div className="w-full h-full flex flex-col bg-[#1e1e1e] p-2.5">
            <div className="flex-1 overflow-y-auto space-y-1.5 pb-2 scrollbar-thin select-text">
              {tasks.length === 0 ? (
                <div className="text-center text-gray-500 py-12">
                  <Cpu className="w-8 h-8 text-gray-600 mx-auto mb-2 animate-pulse" />
                  <p className="font-bold">No active agent workflows loaded</p>
                  <p className="text-[10px] mt-0.5">Launches from the AI Agent panel will record actions here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task, idx) => (
                    <div key={idx} className="p-2.5 bg-[#1e1e1e] rounded border border-[#2b2b2b] space-y-1.5">
                      <div className="flex justify-between items-center border-b border-[#2b2b2b] pb-1">
                        <span className="font-bold text-[#007acc] text-[10px] uppercase">Goal: {task.title}</span>
                        <span
                          className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded ${
                            task.status === "completed"
                              ? "bg-green-900/30 text-green-400"
                              : task.status === "failed"
                              ? "bg-red-900/30 text-red-400"
                              : "bg-[#007acc]/10 text-[#007acc] animate-pulse"
                          }`}
                        >
                          {task.status}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {task.subtasks.map((sub: any, sIdx: number) => (
                          <div key={sub.id} className="flex justify-between items-center text-[11px] font-mono px-1">
                            <span className="text-gray-300">
                              {sIdx + 1}. {sub.title}
                            </span>
                            <span
                              className={`text-[9px] font-bold ${
                                sub.status === "completed"
                                  ? "text-green-400"
                                  : sub.status === "failed"
                                  ? "text-red-400"
                                  : "text-[#007acc] animate-pulse"
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div ref={consoleBottomRef} />
            </div>
          </div>
        )}

        {/* CONSOLE OUTPUT */}
        {state.activeBottomTab === "output" && (
          <div className="w-full h-full overflow-y-auto p-3 bg-[#1e1e1e] font-mono text-xs select-text scrollbar-thin">
            {state.consoleOutput.length === 0 ? (
              <span className="text-gray-600">Console is idle. Launch compilation or debug processes.</span>
            ) : (
              state.consoleOutput.map((logLine, idx) => (
                <div key={idx} className="whitespace-pre-wrap leading-relaxed py-0.5">
                  {logLine}
                </div>
              ))
            )}
          </div>
        )}

        {/* DATABASE INSPECTOR */}
        {state.activeBottomTab === "db-inspector" && (
          <DatabaseInspector />
        )}
      </div>
    </div>
  );
}
