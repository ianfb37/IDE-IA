import React, { useState, useEffect } from "react";
import { GitBranch, Plus, GitCommit, RefreshCw, FolderPlus, Info, CheckCircle } from "lucide-react";
import { GitStatus } from "../types.js";

interface GitPanelProps {
  onRefreshWorkspace: () => void;
}

export default function GitPanel({ onRefreshWorkspace }: GitPanelProps) {
  const [gitStatus, setGitStatus] = useState<GitStatus>({
    initialized: false,
    branch: "main",
    changes: [],
  });
  const [commits, setCommits] = useState<any[]>([]);
  const [commitMessage, setCommitMessage] = useState("");
  const [newBranchName, setNewBranchName] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchGitCommits = async () => {
    try {
      const res = await fetch("/api/git/log");
      const data = await res.json();
      if (data.success) {
        setCommits(data.commits || []);
      }
    } catch (err) {
      console.error("Failed to fetch git commits:", err);
    }
  };

  const fetchGitStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/git/status");
      const data = await res.json();
      setGitStatus(data);
      if (data.initialized) {
        fetchGitCommits();
      }
    } catch (err) {
      console.error("Failed to fetch git status:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGitStatus();
  }, []);

  const handleInitGit = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/git/init", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg("Git repository initialized successfully!");
        fetchGitStatus();
        onRefreshWorkspace();
      }
    } catch (err) {
      console.error("Init Git failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMessage.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/git/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: commitMessage }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg("Committed changes successfully!");
        setCommitMessage("");
        fetchGitStatus();
      }
    } catch (err) {
      console.error("Commit failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/git/branch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newBranchName }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(`Switched to branch "${newBranchName}"!`);
        setNewBranchName("");
        fetchGitStatus();
      }
    } catch (err) {
      console.error("Branch checkout failed:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full text-xs font-mono text-gray-300">
      {/* Header */}
      <div className="p-2 border-b border-[#2b2b2b] bg-[#1e1e1e] flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-gray-400">
          Source Control (Git)
        </span>
        <button
          onClick={fetchGitStatus}
          disabled={loading}
          className="p-1 hover:bg-[#333333] rounded text-gray-400 hover:text-white disabled:opacity-40"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {successMsg && (
        <div className="p-2.5 bg-[#172c1c] text-green-300 border-b border-[#214c27] flex items-start space-x-2 text-[11px]">
          <CheckCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p>{successMsg}</p>
            <button
              onClick={() => setSuccessMsg("")}
              className="text-green-400 font-bold hover:underline mt-1 block"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {!gitStatus.initialized ? (
          <div className="text-center py-8 space-y-3">
            <Info className="w-8 h-8 text-[#007acc] mx-auto" />
            <h4 className="font-semibold text-white">Repository Uninitialized</h4>
            <p className="text-gray-400 text-[11px]">
              This workspace is not tracked by Git yet. Initialize it to start managing commits, branches, and merges.
            </p>
            <button
              onClick={handleInitGit}
              className="w-full bg-[#007acc] hover:bg-[#005a9e] text-white font-semibold py-1.5 rounded transition shadow-md shadow-[#007acc]/10"
            >
              Initialize Git Repo
            </button>
          </div>
        ) : (
          <>
            {/* Branch status */}
            <div className="bg-[#1e1e1e] border border-[#2b2b2b] rounded p-2.5 space-y-2">
              <div className="flex items-center space-x-2 text-white">
                <GitBranch className="w-4 h-4 text-[#007acc]" />
                <span className="font-bold">Active Branch:</span>
                <span className="text-[#3399ff] font-semibold">{gitStatus.branch}</span>
              </div>

              {/* Checkout Branch */}
              <form onSubmit={handleCreateBranch} className="flex space-x-1.5 pt-1">
                <input
                  type="text"
                  placeholder="New branch name..."
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  className="flex-1 bg-[#1e1e1e] border border-[#3c3c3c] rounded px-1.5 py-1 text-white text-[11px] focus:outline-none focus:border-[#007acc]"
                />
                <button
                  type="submit"
                  className="bg-gray-700 hover:bg-gray-600 text-white px-2 rounded font-semibold text-[11px]"
                >
                  Create
                </button>
              </form>
            </div>

            {/* Commit Message Box */}
            <form onSubmit={handleCommit} className="space-y-2">
              <div className="text-[10px] uppercase text-gray-500 font-bold px-0.5">Commit Message</div>
              <textarea
                placeholder="Commit message (e.g. feat: add core AI layout)..."
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                className="w-full h-16 bg-[#1e1e1e] border border-[#3c3c3c] rounded p-2 text-white focus:outline-none focus:border-[#007acc] text-xs resize-none"
                required
              />
              <button
                type="submit"
                className="w-full bg-[#007acc] hover:bg-[#005a9e] text-white font-semibold py-1.5 rounded flex items-center justify-center space-x-1.5 transition"
              >
                <GitCommit className="w-3.5 h-3.5" />
                <span>Commit Files</span>
              </button>
            </form>

            {/* Changes Log */}
            <div className="space-y-1.5">
              <div className="text-[10px] uppercase text-gray-500 font-bold px-0.5">
                Staged & Unstaged Changes ({gitStatus.changes.length})
              </div>

              {gitStatus.changes.length === 0 ? (
                <div className="text-center text-gray-500 py-6 border border-[#2b2b2b] rounded-md bg-[#1e1e1e]">
                  Workspace clean (no changes)
                </div>
              ) : (
                <div className="space-y-1">
                  {gitStatus.changes.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-2.5 py-1.5 bg-[#1e1e1e] rounded border border-[#2b2b2b]"
                    >
                      <span className="truncate text-gray-300 font-semibold">{c.file}</span>
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          c.type === "modified"
                            ? "bg-blue-900/30 text-blue-400"
                            : c.type === "untracked"
                            ? "bg-amber-900/30 text-amber-400"
                            : c.type === "added"
                            ? "bg-green-900/30 text-green-400"
                            : "bg-red-900/30 text-red-400"
                        }`}
                      >
                        {c.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Commit History */}
            <div className="space-y-1.5 pt-4 border-t border-[#2b2b2b]">
              <div className="text-[10px] uppercase text-gray-500 font-bold px-0.5">
                Commit History ({commits.length})
              </div>

              {commits.length === 0 ? (
                <div className="text-center text-gray-500 py-6 border border-[#2b2b2b] rounded-md bg-[#1e1e1e]">
                  No commits yet in repository
                </div>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin pr-1">
                  {commits.map((commit, idx) => (
                    <div
                      key={idx}
                      className="p-2 bg-[#1e1e1e] rounded border border-[#2b2b2b] space-y-1 hover:border-[#3c3c3c] transition-colors"
                    >
                      <div className="flex justify-between items-center text-[9px]">
                        <span className="text-[#007acc] font-bold font-mono">{commit.hash}</span>
                        <span className="text-gray-500 font-mono">{commit.date}</span>
                      </div>
                      <p className="text-gray-200 font-semibold text-[10px] break-words leading-tight">
                        {commit.message}
                      </p>
                      <span className="text-[9px] text-gray-500 block font-mono">
                        Author: {commit.author}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
