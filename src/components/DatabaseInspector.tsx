import React, { useState, useEffect } from "react";
import { Database, Settings, MessageSquare, ListTodo, ShieldAlert, RotateCcw, RefreshCw, FileCode } from "lucide-react";

export default function DatabaseInspector() {
  const [activeSubTab, setActiveSubTab] = useState<"settings" | "conversations" | "tasks" | "backups" | "memory">("settings");
  const [dbStore, setDbStore] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const fetchDbStore = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/db/store");
      const data = await res.json();
      setDbStore(data);
    } catch (err) {
      console.error("Failed to load db store:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDbStore();
  }, []);

  const handleManualRollback = async (taskId: string) => {
    if (!confirm(`Are you sure you want to manually ROLLBACK all file snapshots for task ${taskId}? This will restore files to their pre-task states.`)) {
      return;
    }
    setLoading(true);
    setStatusMsg("");
    try {
      const res = await fetch(`/api/db/tasks/${taskId}/rollback`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        setStatusMsg(`Successfully rolled back! Restored files: ${data.restored.join(", ") || "None (already clean)"}`);
        fetchDbStore();
      } else {
        setStatusMsg(`Rollback failed: ${data.error || "Unknown error"}`);
      }
    } catch (err: any) {
      setStatusMsg(`Rollback failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!dbStore) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500 font-mono text-xs">
        <RefreshCw className="w-4 h-4 animate-spin mr-2" />
        Loading Database Store...
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-xs font-mono text-gray-300">
      {/* 1. Header Toolbar */}
      <div className="h-8 bg-[#252526] border-b border-[#2b2b2b] flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center space-x-2">
          <Database className="w-3.5 h-3.5 text-[#007acc]" />
          <span className="font-bold text-gray-400">RELATIONAL JSON PERSISTENCE DB</span>
        </div>
        <div className="flex items-center space-x-2">
          {statusMsg && (
            <span className="text-[10px] text-amber-400 max-w-xs truncate font-semibold">
              {statusMsg}
            </span>
          )}
          <button
            onClick={fetchDbStore}
            disabled={loading}
            className="p-1 hover:bg-[#333333] rounded text-gray-400 hover:text-white disabled:opacity-40 flex items-center space-x-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="text-[10px]">Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Side/Top Navigation and View Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Rail */}
        <div className="w-36 bg-[#252526] border-r border-[#2b2b2b] flex flex-col p-1.5 shrink-0 space-y-1">
          {[
            { id: "settings", label: "Settings", icon: Settings },
            { id: "conversations", label: "Conversations", icon: MessageSquare },
            { id: "tasks", label: "Agent Tasks", icon: ListTodo },
            { id: "backups", label: "File Backups", icon: FileCode },
            { id: "memory", label: "Project Memory", icon: Database },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = activeSubTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSubTab(item.id as any);
                  setStatusMsg("");
                }}
                className={`flex items-center space-x-2 w-full px-2.5 py-1.5 rounded text-left transition ${
                  isSelected
                    ? "bg-[#007acc] text-white font-bold"
                    : "hover:bg-[#2d2d2d] text-gray-400 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[10px] truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Display Grid */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {/* A. SETTINGS VIEW */}
          {activeSubTab === "settings" && (
            <div className="space-y-3">
              <h4 className="font-bold text-white border-b border-[#2b2b2b] pb-1.5 uppercase text-[10px] text-[#007acc]">
                Active IDE Configuration Parameters
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(dbStore.settings || {}).map(([key, val]: any) => (
                  <div key={key} className="p-2.5 bg-[#252526] border border-[#2b2b2b] rounded flex flex-col justify-between">
                    <span className="text-gray-500 text-[10px] uppercase font-bold">{key}</span>
                    <span className="text-white text-[11px] font-semibold truncate mt-1">
                      {typeof val === "boolean" ? (val ? "true" : "false") : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* B. CONVERSATIONS VIEW */}
          {activeSubTab === "conversations" && (
            <div className="space-y-3">
              <h4 className="font-bold text-white border-b border-[#2b2b2b] pb-1.5 uppercase text-[10px] text-[#007acc]">
                Stored Chat Sessions ({dbStore.conversations?.length || 0})
              </h4>
              {(!dbStore.conversations || dbStore.conversations.length === 0) ? (
                <div className="text-center py-8 text-gray-500">No conversations recorded.</div>
              ) : (
                <div className="space-y-3">
                  {dbStore.conversations.map((conv: any) => (
                    <div key={conv.id} className="p-3 bg-[#252526] border border-[#2b2b2b] rounded-lg space-y-2">
                      <div className="flex justify-between items-center border-b border-[#2b2b2b] pb-1.5">
                        <div>
                          <span className="font-bold text-white text-[11px]">{conv.title}</span>
                          <span className="text-gray-500 text-[9px] block">ID: {conv.id}</span>
                        </div>
                        <span className="text-gray-400 font-mono text-[9px]">
                          Created: {new Date(conv.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {conv.messages?.map((msg: any) => (
                          <div key={msg.id} className="p-2 bg-[#1e1e1e] rounded border border-[#2b2b2b] space-y-1">
                            <div className="flex justify-between items-center text-[9px]">
                              <span className={`font-black uppercase ${
                                msg.role === "assistant" ? "text-green-400" : msg.role === "system" ? "text-amber-400" : "text-[#007acc]"
                              }`}>
                                {msg.role} {msg.agentName ? `(${msg.agentName})` : ""}
                              </span>
                              <span className="text-gray-500">{new Date(msg.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-gray-300 leading-normal text-[10px] whitespace-pre-wrap truncate max-h-16">
                              {msg.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* C. AGENT TASKS VIEW */}
          {activeSubTab === "tasks" && (
            <div className="space-y-3">
              <h4 className="font-bold text-white border-b border-[#2b2b2b] pb-1.5 uppercase text-[10px] text-[#007acc]">
                Autonomous Multi-Agent Activity Logs ({dbStore.agentTasks?.length || 0})
              </h4>
              {(!dbStore.agentTasks || dbStore.agentTasks.length === 0) ? (
                <div className="text-center py-8 text-gray-500">No multi-agent tasks recorded.</div>
              ) : (
                <div className="space-y-3">
                  {dbStore.agentTasks.map((task: any) => {
                    // Check if this task has backups
                    const hasBackups = dbStore.fileBackups?.some((b: any) => b.taskId === task.id);
                    return (
                      <div key={task.id} className="p-3 bg-[#252526] border border-[#2b2b2b] rounded-lg space-y-3">
                        <div className="flex justify-between items-start border-b border-[#2b2b2b] pb-1.5">
                          <div>
                            <span className="font-bold text-white text-[11px]">Goal: {task.title}</span>
                            <div className="flex space-x-3 text-gray-500 text-[9px] mt-0.5">
                              <span>Task ID: {task.id}</span>
                              <span>Agent: {task.agent}</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                              task.status === "completed"
                                ? "bg-green-950 text-green-400"
                                : task.status === "failed"
                                ? "bg-red-950 text-red-400"
                                : task.status === "rolled_back"
                                ? "bg-amber-950 text-amber-400"
                                : "bg-[#007acc]/20 text-[#007acc]"
                            }`}>
                              {task.status}
                            </span>
                            {hasBackups && task.status !== "rolled_back" && (
                              <button
                                onClick={() => handleManualRollback(task.id)}
                                className="bg-[#cc3300] hover:bg-[#b32400] text-white text-[9px] font-bold px-2 py-0.5 rounded flex items-center space-x-1 transition"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Rollback Files</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Subtasks checklist */}
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase text-gray-500 font-bold block mb-1">Execution Subtasks Blueprint</span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {task.subtasks?.map((sub: any) => (
                              <div key={sub.id} className="p-1.5 bg-[#1e1e1e] rounded border border-[#2b2b2b] flex justify-between items-center">
                                <span className="text-gray-300 font-semibold truncate pr-2">{sub.title}</span>
                                <span className={`text-[8px] uppercase font-black px-1.5 py-0.5 rounded shrink-0 ${
                                  sub.status === "completed"
                                    ? "bg-green-950/40 text-green-400"
                                    : sub.status === "failed"
                                    ? "bg-red-950/40 text-red-400"
                                    : sub.status === "running"
                                    ? "bg-[#007acc]/10 text-[#007acc] animate-pulse"
                                    : "bg-gray-800 text-gray-500"
                                }`}>
                                  {sub.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* D. FILE BACKUPS VIEW */}
          {activeSubTab === "backups" && (
            <div className="space-y-3">
              <h4 className="font-bold text-white border-b border-[#2b2b2b] pb-1.5 uppercase text-[10px] text-[#007acc]">
                Durable File Rollback Snapshots ({dbStore.fileBackups?.length || 0})
              </h4>
              {(!dbStore.fileBackups || dbStore.fileBackups.length === 0) ? (
                <div className="text-center py-8 text-gray-500">No snapshot backups found. Workspace files are pristine.</div>
              ) : (
                <div className="space-y-2">
                  {dbStore.fileBackups.map((backup: any) => (
                    <div key={backup.id} className="p-2.5 bg-[#252526] border border-[#2b2b2b] rounded flex justify-between items-center hover:border-[#3c3c3c] transition-colors">
                      <div className="space-y-1 max-w-[70%]">
                        <span className="font-bold text-white text-[11px] truncate block">{backup.filePath}</span>
                        <div className="flex space-x-3 text-gray-500 text-[9px]">
                          <span>ID: {backup.id}</span>
                          <span>Task ID: {backup.taskId}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-gray-400 text-[9px] font-mono block">
                          Size before: {backup.contentBefore?.length || 0} bytes
                        </span>
                        <span className="text-gray-500 text-[8px] block mt-0.5">
                          {new Date(backup.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* E. PROJECT MEMORY */}
          {activeSubTab === "memory" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-bold text-white border-b border-[#2b2b2b] pb-1.5 uppercase text-[10px] text-[#007acc]">
                  Aether Autonomous Project Memory context
                </h4>
                <div className="p-3 bg-[#252526] border border-[#2b2b2b] rounded-lg space-y-3">
                  <div>
                    <span className="text-[9px] uppercase text-gray-500 font-bold block">Recognized System Architecture</span>
                    <p className="text-white text-[11px] font-semibold mt-0.5">
                      {dbStore.projectMemory?.architecture || "Not analyzed yet"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-gray-500 font-bold block">Assigned Project Goals</span>
                    <ul className="list-disc list-inside space-y-1 text-gray-300 text-[10px] mt-1">
                      {dbStore.projectMemory?.goals?.map((g: string, idx: number) => (
                        <li key={idx} className="font-semibold">{g}</li>
                      )) || <li className="text-gray-500">No active goals stored</li>}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase text-gray-500 font-black block px-0.5">Key Architect Decisions Log</span>
                {(!dbStore.projectMemory?.decisions || dbStore.projectMemory.decisions.length === 0) ? (
                  <div className="text-center py-6 border border-[#2b2b2b] rounded bg-[#252526] text-gray-500">
                    No architecture decisions recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dbStore.projectMemory.decisions.map((dec: any) => (
                      <div key={dec.id} className="p-2.5 bg-[#252526] border border-[#2b2b2b] rounded space-y-1">
                        <div className="flex justify-between text-[9px] text-gray-500">
                          <span className="font-bold text-white">Decision: {dec.decision}</span>
                          <span>{new Date(dec.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-gray-300 text-[10px]">{dec.rationale}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
