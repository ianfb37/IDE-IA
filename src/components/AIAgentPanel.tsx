import React, { useState, useEffect } from "react";
import { Cpu, Play, Trash2, Code, Shield, CheckCircle, AlertTriangle, HelpCircle, ArrowRight } from "lucide-react";
import { AGENT_REGISTRY, AgentRole, AgentTask, ConversationSession, ConversationMessage } from "../types.js";

interface AIAgentPanelProps {
  conversation: ConversationSession | null;
  onSendMessage: (content: string, agent?: string) => void;
  onRefreshWorkspace: () => void;
  initialGoal?: string;
  onClearInitialGoal?: () => void;
}

export default function AIAgentPanel({
  conversation,
  onSendMessage,
  onRefreshWorkspace,
  initialGoal,
  onClearInitialGoal,
}: AIAgentPanelProps) {
  const [goal, setGoal] = useState("");
  const [selectedAgent, setSelectedAgent] = useState<AgentRole>("ARCHITECT");
  const [running, setRunning] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("");
  const [activeTask, setActiveTask] = useState<AgentTask | null>(null);
  const [errorLog, setErrorLog] = useState("");

  useEffect(() => {
    if (initialGoal) {
      setGoal(initialGoal);
      if (onClearInitialGoal) {
        onClearInitialGoal();
      }
    }
  }, [initialGoal, onClearInitialGoal]);

  const handleLaunchAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal.trim() || !conversation) return;

    setRunning(true);
    setCurrentStatus("Initializing multi-agent workspace...");
    setErrorLog("");
    setActiveTask(null);

    // Save user request into conversation messages
    onSendMessage(goal, selectedAgent);

    try {
      const response = await fetch("/api/ai/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversation.id,
          goal: goal,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned error status ${response.status}`);
      }

      // Read SSE stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) {
        throw new Error("Could not access response stream reader");
      }

      let done = false;
      let buffer = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: !done });
          const lines = buffer.split("\n\n");
          // Keep the last partial line in buffer
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const parsed = JSON.parse(line.substring(6));
                if (parsed.error) {
                  setErrorLog(parsed.error);
                  setCurrentStatus("Execution halted on error");
                } else if (parsed.complete) {
                  setCurrentStatus("Workflow successfully completed!");
                  onRefreshWorkspace();
                } else if (parsed.status) {
                  setCurrentStatus(parsed.status);
                  if (parsed.details?.planData) {
                    // Loaded task from architect planning
                    setActiveTask({
                      id: parsed.details.taskId || "active",
                      title: goal,
                      status: "running",
                      agent: "ARCHITECT",
                      subtasks: parsed.details.planData.subtasks.map((st: any) => ({
                        id: st.id,
                        title: st.title,
                        status: "pending",
                      })),
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    });
                  } else if (parsed.details?.currentStep !== undefined) {
                    // Modify active steps status
                    setActiveTask((prev) => {
                      if (!prev) return null;
                      const updatedSteps = [...prev.subtasks];
                      const currentIdx = parsed.details.currentStep - 1;
                      
                      // Set previous steps to completed
                      for (let k = 0; k < currentIdx; k++) {
                        updatedSteps[k].status = "completed";
                      }
                      if (currentIdx < updatedSteps.length) {
                        updatedSteps[currentIdx].status = "running";
                      }
                      return {
                        ...prev,
                        subtasks: updatedSteps,
                      };
                    });
                  }
                }
              } catch (parseErr) {
                // Ignore incomplete line parse failures
              }
            }
          }
        }
      }
    } catch (err: any) {
      setErrorLog(err.message || "Execution error occurred");
      setCurrentStatus("Failed");
    } finally {
      setRunning(false);
      setGoal("");
      onRefreshWorkspace();
    }
  };

  return (
    <div className="flex flex-col h-full text-xs font-mono text-gray-300">
      {/* Header */}
      <div className="p-2 border-b border-[#2b2b2b] bg-[#1e1e1e] flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-gray-400">
          Autonomous AI Agents
        </span>
        <div className="flex items-center space-x-1 text-[#007acc]">
          <Cpu className="w-3.5 h-3.5 animate-pulse" />
          <span className="text-[9px] uppercase tracking-wider font-bold">Agents Connected</span>
        </div>
      </div>

      {/* Goal Input form */}
      <form onSubmit={handleLaunchAgent} className="p-3 bg-[#252526] border-b border-[#2b2b2b] space-y-3">
        <div className="space-y-1">
          <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Primary Specialist</label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value as AgentRole)}
            className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1.5 text-white text-xs focus:outline-none focus:border-[#007acc]"
          >
            {Object.keys(AGENT_REGISTRY).map((key) => (
              <option key={key} value={key}>
                {AGENT_REGISTRY[key as AgentRole].avatar} {key} - {AGENT_REGISTRY[key as AgentRole].description.substring(0, 32)}...
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Autonomous Project Goal</label>
          <textarea
            placeholder="Describe what project or feature you want built from scratch (e.g., 'Make a Rust web scraper that saves to files and has simple tests')."
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            disabled={running}
            className="w-full h-24 bg-[#1e1e1e] border border-[#3c3c3c] rounded p-2 text-white text-xs focus:outline-none focus:border-[#007acc] resize-none font-mono"
            required
          />
        </div>

        <button
          type="submit"
          disabled={running}
          className="w-full bg-[#007acc] hover:bg-[#005a9e] disabled:opacity-55 text-white py-2 rounded font-bold transition flex items-center justify-center space-x-1.5 shadow-md shadow-[#007acc]/10"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{running ? "Agents Executing..." : "Launch Agent System"}</span>
        </button>
      </form>

      {/* Progress & Subtask Output */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4 bg-[#1e1e1e]">
        {/* Active Stage Label */}
        {currentStatus && (
          <div className="bg-[#2a2d2e] border border-[#007acc]/20 rounded p-2.5 space-y-1.5">
            <div className="text-[10px] text-[#007acc] font-bold uppercase tracking-wider">Current Stage</div>
            <div className="text-white text-[11px] flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#007acc] animate-ping" />
              <span className="font-semibold">{currentStatus}</span>
            </div>
          </div>
        )}

        {/* Error Console */}
        {errorLog && (
          <div className="bg-red-950/40 border border-red-500/30 text-red-300 p-2.5 rounded text-[11px] space-y-1.5">
            <div className="flex items-center space-x-1.5 font-bold text-red-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>EXECUTION HALTED</span>
            </div>
            <p className="font-mono text-xs bg-red-950/80 p-1.5 rounded text-red-200 border border-red-900/40 break-all select-text">
              {errorLog}
            </p>
          </div>
        )}

        {/* Action Steps Planner Visualizer */}
        {activeTask && (
          <div className="space-y-2">
            <div className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Execution Subtask Log</div>
            <div className="space-y-1.5">
              {activeTask.subtasks.map((st, sIdx) => {
                const isPending = st.status === "pending";
                const isRunning = st.status === "running";
                const isCompleted = st.status === "completed";
                const isFailed = st.status === "failed";

                return (
                  <div
                    key={st.id}
                    className={`flex items-start justify-between p-2 rounded border transition ${
                      isRunning
                        ? "bg-[#2a2d2e] border-[#007acc]/45"
                        : isCompleted
                        ? "bg-[#182a1a] border-green-900/45"
                        : isFailed
                        ? "bg-red-950/20 border-red-900/45"
                        : "bg-[#1e1e1e] border-[#2b2b2b]"
                    }`}
                  >
                    <div className="flex items-start space-x-2.5 truncate">
                      <div className="text-[10px] text-gray-500 mt-0.5 shrink-0 font-bold">
                        {sIdx + 1}.
                      </div>
                      <div className="truncate">
                        <div
                          className={`font-semibold text-[11px] truncate ${
                            isCompleted ? "text-gray-400 line-through" : "text-white"
                          }`}
                        >
                          {st.title}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 ml-2">
                      {isRunning ? (
                        <span className="text-[9px] uppercase font-black tracking-wider text-[#007acc] bg-[#007acc]/10 px-1.5 py-0.5 rounded animate-pulse">
                          Running
                        </span>
                      ) : isCompleted ? (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      ) : isFailed ? (
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                      ) : (
                        <span className="text-[9px] uppercase font-bold tracking-wider text-gray-500 bg-gray-800/40 px-1.5 py-0.5 rounded">
                          Queue
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Chat Log History */}
        {!activeTask && conversation && conversation.messages.length > 1 && (
          <div className="space-y-3">
            <div className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Recent Agent Actions</div>
            <div className="space-y-2">
              {conversation.messages.slice(1).map((msg, mIdx) => {
                const isAssistant = msg.role === "assistant";
                return (
                  <div
                    key={mIdx}
                    className={`p-2.5 rounded border ${
                      isAssistant
                        ? "bg-[#1e1e1e] border-[#2b2b2b]"
                        : "bg-[#2a2d2e] border-[#007acc]/10"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-[10px] text-[#007acc] uppercase">
                        {isAssistant ? `Agent: ${msg.agentName || "Coordinator"}` : "Developer Prompt"}
                      </span>
                      <span className="text-[9px] text-gray-500">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-gray-200 text-[11px] whitespace-pre-wrap select-text leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
