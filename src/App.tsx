import { useState, useEffect } from "react";
import { Folder, Search, GitBranch, Cpu, ShoppingBag, Settings, Terminal, AlertCircle } from "lucide-react";
import TitleBar from "./components/TitleBar.js";
import Sidebar from "./components/Sidebar.js";
import EditorArea from "./components/EditorArea.js";
import BottomPanel from "./components/BottomPanel.js";
import { IDEState, FileEntry, ConversationSession } from "./types.js";

/**
 * Aether AI IDE - Root Coordinator Component
 * Orchestrates file tree caches, active editor file handles, terminal runners,
 * git synchronizer states, and visual tabs.
 */

export default function App() {
  // Global React state following IDEState layout
  const [state, setState] = useState<IDEState>({
    openFiles: [],
    activeFile: null,
    theme: "vs-dark",
    activeSidebarTab: "explorer",
    activeBottomTab: "terminal",
    settings: {
      theme: "vs-dark",
      modelProvider: "gemini",
      modelName: "gemini-3.5-flash",
      ollamaUrl: "http://localhost:11434",
      lmStudioUrl: "http://localhost:1234",
      temperature: 0.7,
      maxTokens: 4096,
      agentMemoryEnabled: true,
      autoSave: true,
      installedExtensions: ["Copilot Auto-Refactor", "IntelliSense TypeScript Analyzer"],
      minimapEnabled: false,
    },
    terminalOutput: [],
    consoleOutput: [],
    problems: [],
  });

  const [files, setFiles] = useState<FileEntry[]>([]);
  const [activeFileContent, setActiveFileContent] = useState("");
  const [activeBranch, setActiveBranch] = useState("main");
  const [activeTasks, setActiveTasks] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationSession | null>(null);

  // Compare file buffer states
  const [compareFile, setCompareFile] = useState<string | null>(null);

  // Quick Action AI Goals state
  const [initialAgentGoal, setInitialAgentGoal] = useState("");

  const handleTriggerAgentRefactor = (filePath: string) => {
    setInitialAgentGoal(`Refactor and clean up the active file /${filePath} to adhere to clean code, SOLID principles, and DRY standards.`);
    setState((prev) => ({
      ...prev,
      activeSidebarTab: "ai",
    }));
  };

  /**
   * 1. CORE API FETCHERS
   */

  // Refresh files list
  const refreshWorkspaceFiles = async () => {
    try {
      const res = await fetch("/api/fs/list");
      const data = await res.json();
      if (data.success && data.list) {
        setFiles(data.list);
      }
    } catch (err) {
      console.error("Failed to load workspace files:", err);
    }
  };

  // Load backend store configuration
  const loadDatabaseStore = async () => {
    try {
      const res = await fetch("/api/db/store");
      const storeData = await res.json();
      if (storeData) {
        setState((prev) => ({
          ...prev,
          settings: storeData.settings,
          theme: storeData.settings.theme || "vs-dark",
        }));

        // Load active conversation session or create one
        if (storeData.conversations && storeData.conversations.length > 0) {
          setActiveConversation(storeData.conversations[0]);
        } else {
          // Create default
          const createRes = await fetch("/api/db/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: "Primary IDE Session" }),
          });
          const createData = await createRes.json();
          if (createData.success) {
            loadDatabaseStore();
          }
        }
      }
    } catch (err) {
      console.error("Failed to load database config on boot:", err);
    }
  };

  // Load task logs
  const refreshTaskLogs = async () => {
    try {
      const res = await fetch("/api/db/tasks");
      const tasksData = await res.json();
      if (tasksData) {
        setActiveTasks(tasksData);
      }
    } catch (err) {
      console.error("Failed to load agent tasks:", err);
    }
  };

  // Poll branch and git status
  const checkGitStatus = async () => {
    try {
      const res = await fetch("/api/git/status");
      const data = await res.json();
      if (data && data.initialized) {
        setActiveBranch(data.branch);
      } else {
        setActiveBranch("main (untracked)");
      }
    } catch (err) {
      console.error("Failed to pull Git states:", err);
    }
  };

  // Mount listeners on startup
  useEffect(() => {
    loadDatabaseStore();
    refreshWorkspaceFiles();
    refreshTaskLogs();
    checkGitStatus();

    // Setup global window resize or keybind listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl + ` to toggle bottom terminal panel
      if (e.ctrlKey && e.key === "`") {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          activeBottomTab: prev.activeBottomTab === "terminal" ? "problems" : "terminal",
        }));
      }
      // Ctrl + S to save active file
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        saveActiveFile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [state.activeFile, activeFileContent]);

  /**
   * 2. FILE OPERATIONS
   */

  // Load file content into editor
  const handleFileSelect = async (filePath: string) => {
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(filePath)}`);
      const data = await res.json();
      if (data.success) {
        setActiveFileContent(data.content);
        setCompareFile(null); // Clear diff states
        setState((prev) => {
          const updatedOpen = prev.openFiles.includes(filePath)
            ? prev.openFiles
            : [...prev.openFiles, filePath];
          return {
            ...prev,
            openFiles: updatedOpen,
            activeFile: filePath,
          };
        });
      }
    } catch (err) {
      console.error(`Failed to read file ${filePath}:`, err);
    }
  };

  // Close tab
  const handleFileClose = (filePath: string) => {
    setState((prev) => {
      const remaining = prev.openFiles.filter((f) => f !== filePath);
      const wasActive = prev.activeFile === filePath;
      const nextActive = wasActive ? (remaining.length > 0 ? remaining[remaining.length - 1] : null) : prev.activeFile;

      // Handle editor buffer update
      if (nextActive) {
        setTimeout(() => handleFileSelect(nextActive), 50);
      } else {
        setActiveFileContent("");
      }

      return {
        ...prev,
        openFiles: remaining,
        activeFile: nextActive,
      };
    });
  };

  // Save active file
  const saveActiveFile = async () => {
    if (!state.activeFile) return;
    try {
      const res = await fetch("/api/fs/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: state.activeFile,
          content: activeFileContent,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Log in Output Panel
        setState((prev) => ({
          ...prev,
          consoleOutput: [...prev.consoleOutput, `[System] Saved file: ${state.activeFile}`],
        }));
        refreshWorkspaceFiles();
      }
    } catch (err) {
      console.error("Save active file failed:", err);
    }
  };

  // Create new file
  const handleCreateFile = async (filePath: string) => {
    try {
      const res = await fetch("/api/fs/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: filePath, content: "" }),
      });
      const data = await res.json();
      if (data.success) {
        refreshWorkspaceFiles();
        handleFileSelect(filePath);
      }
    } catch (err) {
      console.error("File creation failed:", err);
    }
  };

  // Create new folder
  const handleCreateFolder = async (folderPath: string) => {
    try {
      const res = await fetch("/api/fs/folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: folderPath }),
      });
      const data = await res.json();
      if (data.success) {
        refreshWorkspaceFiles();
      }
    } catch (err) {
      console.error("Folder creation failed:", err);
    }
  };

  // Delete file
  const handleDeleteFile = async (filePath: string) => {
    if (confirm(`Are you sure you want to delete ${filePath}?`)) {
      try {
        const res = await fetch("/api/fs/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: filePath }),
        });
        const data = await res.json();
        if (data.success) {
          handleFileClose(filePath);
          refreshWorkspaceFiles();
        }
      } catch (err) {
        console.error("Failed to delete file:", err);
      }
    }
  };

  // Rename file
  const handleRenameFile = async (oldPath: string, newPath: string) => {
    try {
      const res = await fetch("/api/fs/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPath, newPath }),
      });
      const data = await res.json();
      if (data.success) {
        // Adjust open tabs if rename affected active file
        setState((prev) => {
          const updatedOpen = prev.openFiles.map((f) => (f === oldPath ? newPath : f));
          const updatedActive = prev.activeFile === oldPath ? newPath : prev.activeFile;
          return {
            ...prev,
            openFiles: updatedOpen,
            activeFile: updatedActive,
          };
        });
        refreshWorkspaceFiles();
      }
    } catch (err) {
      console.error("Failed to rename file:", err);
    }
  };

  // Replace term inside file
  const handleReplaceInFile = async (filePath: string, search: string, replacement: string) => {
    try {
      const readRes = await fetch(`/api/fs/read?path=${encodeURIComponent(filePath)}`);
      const readData = await readRes.json();
      if (readData.success && readData.content) {
        const updatedContent = readData.content.replaceAll(search, replacement);
        await fetch("/api/fs/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: filePath, content: updatedContent }),
        });

        // Update editor state if replacing active file
        if (state.activeFile === filePath) {
          setActiveFileContent(updatedContent);
        }
        refreshWorkspaceFiles();
      }
    } catch (err) {
      console.error("Replace inside file failed:", err);
    }
  };

  /**
   * 3. TERMINAL RUNNER CONTROLLER
   */
  const handleExecuteTerminalCommand = async (cmd: string) => {
    setState((prev) => ({
      ...prev,
      terminalOutput: [...prev.terminalOutput, `workspace $ ${cmd}`],
    }));

    try {
      const res = await fetch("/api/terminal/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: cmd }),
      });
      const data = await res.json();

      const outputLines = [];
      if (data.stdout) outputLines.push(data.stdout);
      if (data.stderr) outputLines.push(data.stderr);
      if (data.code !== undefined) {
        outputLines.push(`[Process exited with status code ${data.code}]`);
      }

      setState((prev) => {
        const nextOutput = [...prev.terminalOutput, ...outputLines.join("\n").split("\n")];
        // Populate problems panel if exit code is not 0 (potential build issue)
        const problemsList = [...prev.problems];
        if (data.code !== 0 && data.stderr) {
          problemsList.push({
            severity: "error",
            message: `Terminal command "${cmd}" failed: ${data.stderr.substring(0, 150)}...`,
          });
        }
        return {
          ...prev,
          terminalOutput: nextOutput,
          problems: problemsList,
        };
      });

      // Pull updates on workspaces after commands complete
      refreshWorkspaceFiles();
      checkGitStatus();
    } catch (err: any) {
      setState((prev) => ({
        ...prev,
        terminalOutput: [...prev.terminalOutput, `Fatal Execution Error: ${err.message}`],
      }));
    }
  };

  /**
   * 4. SETTINGS PERSISTENCE
   */
  const handleSaveSettings = async (settingsUpdates: Partial<IDEState["settings"]>) => {
    try {
      const res = await fetch("/api/db/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsUpdates),
      });
      const data = await res.json();
      if (data.success) {
        setState((prev) => ({
          ...prev,
          settings: data.settings,
          theme: data.settings.theme,
        }));
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  };

  /**
   * 5. AGENT MESSAGE LOGGER
   */
  const handleSendConversationMessage = async (content: string, agentName?: string) => {
    if (!activeConversation) return;
    try {
      const res = await fetch(`/api/db/conversations/${activeConversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "user",
          content,
          agentName,
        }),
      });
      const data = await res.json();
      if (data.success) {
        // Sync active state conversation
        const getStore = await fetch("/api/db/store");
        const storeData = await getStore.json();
        const updatedConv = storeData.conversations.find((c: any) => c.id === activeConversation.id);
        setActiveConversation(updatedConv || null);
        refreshTaskLogs();
      }
    } catch (err) {
      console.error("Failed to log discussion message:", err);
    }
  };

  // Helper theme backgrounds
  const getThemeBg = () => {
    if (state.theme === "vs-light") return "bg-gray-100 text-gray-900";
    if (state.theme === "hc-black") return "bg-black text-white";
    if (state.theme === "nord-deep") return "bg-[#2e3440] text-[#d8dee9]";
    if (state.theme === "dracula") return "bg-[#282a36] text-[#f8f8f2]";
    return "bg-[#1e1e1e] text-gray-200";
  };

  return (
    <div className={`h-screen flex flex-col overflow-hidden font-sans ${getThemeBg()}`}>
      {/* Top Titlebar */}
      <TitleBar
        state={state}
        onThemeChange={(theme) => handleSaveSettings({ theme })}
        activeBranch={activeBranch}
      />

      {/* Main Workspace Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side Tab Drawer */}
        <Sidebar
          state={state}
          files={files}
          activeFile={state.activeFile}
          onFileSelect={handleFileSelect}
          onRefreshWorkspace={refreshWorkspaceFiles}
          onCreateFile={handleCreateFile}
          onCreateFolder={handleCreateFolder}
          onDeleteFile={handleDeleteFile}
          onRenameFile={handleRenameFile}
          onReplaceInFile={handleReplaceInFile}
          onSaveSettings={handleSaveSettings}
          onSendMessage={handleSendConversationMessage}
          conversation={activeConversation}
          onTabChange={(tab) => setState((prev) => ({ ...prev, activeSidebarTab: tab }))}
          initialGoal={initialAgentGoal}
          onClearInitialGoal={() => setInitialAgentGoal("")}
        />

        {/* Right Side Editor & Terminal Stack */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Active Code editor or Compare Panel */}
          <EditorArea
            state={state}
            onFileClose={handleFileClose}
            onFileSelect={handleFileSelect}
            fileContent={activeFileContent}
            onContentChange={setActiveFileContent}
            onSaveActiveFile={saveActiveFile}
            compareFile={compareFile}
            onCancelCompare={() => setCompareFile(null)}
            onTriggerAgentRefactor={handleTriggerAgentRefactor}
          />

          {/* Bottom Terminal / Output Console drawer */}
          <BottomPanel
            state={state}
            onTabChange={(tab) => setState((prev) => ({ ...prev, activeBottomTab: tab }))}
            onExecuteCommand={handleExecuteTerminalCommand}
            onClearTerminal={() => setState((prev) => ({ ...prev, terminalOutput: [] }))}
            tasks={activeTasks}
          />
        </div>
      </div>

      {/* Bottom Status bar */}
      <div className="h-6 bg-[#007acc] text-white flex items-center justify-between px-3.5 select-none text-[11px] shrink-0 font-mono">
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1 font-bold">
            <GitBranch className="w-3.5 h-3.5" />
            <span>{activeBranch}</span>
          </span>
          <span className="hidden sm:inline">● UTF-8</span>
          <span className="hidden md:inline">● React & TypeScript Stack</span>
        </div>
        <div className="flex items-center space-x-4">
          <span className="hidden sm:inline bg-white/20 px-1.5 py-0.5 rounded font-black text-[9px]">
            Ollama, LM Studio & Gemini API Node Ready
          </span>
          <span className="flex items-center space-x-1.5 font-semibold text-green-300">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span>● Connected to Cloud Ingress: 3000</span>
          </span>
        </div>
      </div>
    </div>
  );
}
