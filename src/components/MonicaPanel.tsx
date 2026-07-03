import React, { useState, useEffect } from "react";
import {
  Globe,
  PlusCircle,
  FolderPlus,
  RefreshCw,
  Trash2,
  Check,
  Undo2,
  Redo2,
  FileCode,
  GitBranch,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
  ShieldCheck,
  AlertTriangle,
  Code,
  Layers,
  ArrowRight,
  Clipboard,
  Terminal,
  Settings,
  X,
  Play,
  Monitor,
  CheckSquare,
  Square,
  Lock,
  ArrowUpRight
} from "lucide-react";
import { FileEntry, IDEState } from "../types.js";

interface MonicaPanelProps {
  state: IDEState;
  files: FileEntry[];
  onRefreshWorkspace: () => void;
  onFileSelect: (path: string) => void;
}

interface ExtractedAction {
  id: string;
  type: "create_folder" | "create_file" | "modify_file" | "rename_file" | "delete_file";
  path: string;
  targetPath?: string; // For rename
  content?: string;
  originalContent?: string;
  explanation?: string;
  confirmed: boolean; // Must be toggled/confirmed by user
}

export default function MonicaPanel({
  state,
  files,
  onRefreshWorkspace,
  onFileSelect,
}: MonicaPanelProps) {
  // Navigation & View State
  const [activeTab, setActiveTab] = useState<"webview" | "clipboard" | "simulator">("webview");
  const [webViewMode, setWebViewMode] = useState<"proxy" | "popout">("popout");
  const [targetUrl, setTargetUrl] = useState("https://monica.im");
  const [inputUrl, setInputUrl] = useState("https://monica.im");
  const [inputText, setInputText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [actions, setActions] = useState<ExtractedAction[]>([]);
  
  // Clipboard Watcher States
  const [clipboardActive, setClipboardActive] = useState(false);
  const [lastClipboardText, setLastClipboardText] = useState("");
  const [clipboardStatus, setClipboardStatus] = useState("Inactive");

  // History Stack for Undo/Redo
  const [undoStack, setUndoStack] = useState<Array<{ actions: ExtractedAction[]; timestamp: string }>>([]);
  const [redoStack, setRedoStack] = useState<Array<{ actions: ExtractedAction[]; timestamp: string }>>([]);

  // Git Support
  const [isGitRepo, setIsGitRepo] = useState(false);
  const [autoCommit, setAutoCommit] = useState(true);
  const [commitMessage, setCommitMessage] = useState("Sync: Monica AI automated updates");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  
  // Preview States
  const [activeDiffIndex, setActiveDiffIndex] = useState<number | null>(null);

  // Integrated Local Chat Simulator States (for testing)
  const [simMessage, setSimMessage] = useState("");
  const [simChatLog, setSimChatLog] = useState<Array<{ role: "user" | "monica"; text: string }>>([
    { role: "monica", text: "Hello! I am Monica AI. You can write directives here, or use the official Web View tab to log in with your account and create real chats." }
  ]);
  const [isSimLoading, setIsSimLoading] = useState(false);

  // Check Git status on load
  const checkGitStatus = async () => {
    try {
      const res = await fetch("/api/git/status");
      const data = await res.json();
      setIsGitRepo(data.initialized || false);
    } catch (err) {
      console.error("Error checking Git status:", err);
    }
  };

  useEffect(() => {
    checkGitStatus();
  }, [files]);

  // Clipboard Watcher Effect
  useEffect(() => {
    if (!clipboardActive) {
      setClipboardStatus("Inactive");
      return;
    }

    setClipboardStatus("Pulsing - Listening for copied text...");
    
    const interval = setInterval(async () => {
      try {
        // Read text from browser clipboard
        const text = await navigator.clipboard.readText();
        if (text && text.trim() !== lastClipboardText.trim()) {
          setLastClipboardText(text);
          setInputText(text);
          setClipboardStatus("New copied text detected! Parsing actions...");
          
          // Trigger automatic code analysis
          await handleAnalyzeResponseWithText(text);
          
          // Brief success flash
          setTimeout(() => {
            if (clipboardActive) {
              setClipboardStatus("Listening for new copied text...");
            }
          }, 4000);
        }
      } catch (err: any) {
        setClipboardStatus(`Clipboard blocked: ${err.message || "Grant permission in browser"}`);
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [clipboardActive, lastClipboardText]);

  // Simple search check if file exists in project
  const fileExistsInWorkspace = (filePath: string): boolean => {
    const cleanPath = filePath.replace(/^\/+/, "").trim();
    return files.some(
      (f) => f.path.replace(/^\/+/, "").trim() === cleanPath && f.type === "file"
    );
  };

  // Read file content
  const fetchFileContent = async (filePath: string): Promise<string> => {
    try {
      const res = await fetch(`/api/fs/read?path=${encodeURIComponent(filePath)}`);
      const data = await res.json();
      return data.success ? data.content : "";
    } catch {
      return "";
    }
  };

  // Process and Analyze text
  const handleAnalyzeResponseWithText = async (textToAnalyze: string) => {
    if (!textToAnalyze.trim()) return;
    setIsAnalyzing(true);
    setStatusMsg("");
    setErrorMsg("");
    setActiveDiffIndex(null);

    try {
      const detectedActions: ExtractedAction[] = [];
      const lines = textToAnalyze.split("\n");

      // 1. Parse Folders
      const folderPatterns = [
        /(?:create|new|add)\s+folder\s+`?([a-zA-Z0-9_\-\/]+)`?/gi,
        /(?:create|new|add)\s+directory\s+`?([a-zA-Z0-9_\-\/]+)`?/gi,
        /folder:\s*`?([a-zA-Z0-9_\-\/]+)`?/gi,
        /directorio:\s*`?([a-zA-Z0-9_\-\/]+)`?/gi,
      ];

      lines.forEach((line) => {
        folderPatterns.forEach((regex) => {
          let match;
          regex.lastIndex = 0;
          while ((match = regex.exec(line)) !== null) {
            const folderPath = match[1].trim().replace(/^\/+|\/+$/g, "");
            if (folderPath && folderPath.length > 2) {
              const id = `folder_${folderPath.replace(/[\/]/g, "_")}`;
              if (!detectedActions.some((a) => a.path === folderPath)) {
                detectedActions.push({
                  id,
                  type: "create_folder",
                  path: folderPath,
                  confirmed: true,
                  explanation: `Extracting folder creation request: /${folderPath}`,
                });
              }
            }
          }
        });
      });

      // 2. Parse Code Blocks
      const codeBlockRegex = /```(\w+)?(?:\s+([\w\.\-\/]+))?\r?\n([\s\S]*?)```/gm;
      let blockMatch;
      let blockIdx = 0;

      while ((blockMatch = codeBlockRegex.exec(textToAnalyze)) !== null) {
        blockIdx++;
        const lang = blockMatch[1] || "";
        let filePath = blockMatch[2] || "";
        const codeContent = blockMatch[3] || "";

        // Fallback: If no filepath in block header, look back in the text prior to block
        if (!filePath) {
          const matchIndex = blockMatch.index;
          const textBefore = textToAnalyze.slice(Math.max(0, matchIndex - 150), matchIndex);
          const fileInTextMatch = /(?:file|archivo|path|en|write|in|to)\s*`?([\w\-_\/]+\.[\w]+)`?/gi.exec(textBefore);
          if (fileInTextMatch) {
            filePath = fileInTextMatch[1];
          }
        }

        // Second Fallback: Inspect the code block comment for path
        if (!filePath) {
          const commentMatch = /(?:\/\/\/|#|\/\*|\/\/)\s*(?:filepath|file|path|archivo):\s*([\w\.\-_\/]+)/i.exec(codeContent);
          if (commentMatch) {
            filePath = commentMatch[1];
          }
        }

        if (filePath) {
          const cleanPath = filePath.trim().replace(/^\/+/, "");
          const isExisting = fileExistsInWorkspace(cleanPath);
          const origContent = isExisting ? await fetchFileContent(cleanPath) : "";

          detectedActions.push({
            id: `file_${blockIdx}_${cleanPath.replace(/[\/\.]/g, "_")}`,
            type: isExisting ? "modify_file" : "create_file",
            path: cleanPath,
            content: codeContent.trim(),
            originalContent: origContent,
            confirmed: true, // Auto-select for creations/modifications
            explanation: isExisting
              ? `Update existing file /${cleanPath} with parsed code`
              : `Create new project file /${cleanPath}`,
          });
        }
      }

      // 3. Parse File moves/renames
      const renameRegex = /(?:rename|move|renombrar|mover)\s+`?([\w\.\-\/]+)`?\s+(?:to|a)\s+`?([\w\.\-\/]+)`?/gi;
      lines.forEach((line) => {
        let match;
        renameRegex.lastIndex = 0;
        while ((match = renameRegex.exec(line)) !== null) {
          const oldPath = match[1].trim().replace(/^\/+/, "");
          const newPath = match[2].trim().replace(/^\/+/, "");
          if (oldPath && newPath) {
            detectedActions.push({
              id: `rename_${oldPath.replace(/[\/\.]/g, "_")}`,
              type: "rename_file",
              path: oldPath,
              targetPath: newPath,
              confirmed: true,
              explanation: `Move file from /${oldPath} to /${newPath}`,
            });
          }
        }
      });

      // 4. Parse Deletions with forced unconfirmed state (safe checks!)
      const deleteRegex = /(?:delete|remove|eliminar|borrar)\s+(?:file\s+)?`?([\w\.\-\/]+)`?/gi;
      lines.forEach((line) => {
        let match;
        deleteRegex.lastIndex = 0;
        while ((match = deleteRegex.exec(line)) !== null) {
          const deletePath = match[1].trim().replace(/^\/+/, "");
          if (deletePath && fileExistsInWorkspace(deletePath)) {
            if (!detectedActions.some((a) => a.type === "delete_file" && a.path === deletePath)) {
              detectedActions.push({
                id: `delete_${deletePath.replace(/[\/\.]/g, "_")}`,
                type: "delete_file",
                path: deletePath,
                confirmed: false, // Forces manual user toggle confirmation!
                explanation: `Delete workspace file /${deletePath} (Requires user safety checkmark!)`,
              });
            }
          }
        }
      });

      if (detectedActions.length === 0) {
        setStatusMsg("No file operations, directories, or code blocks were parsed from this text. Make sure the response contains markdown code blocks!");
      } else {
        setActions(detectedActions);
        setStatusMsg(`Successfully extracted ${detectedActions.length} workspace modification actions! Review them below.`);
      }
    } catch (err: any) {
      setErrorMsg(`Analysis failed: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualAnalyze = () => {
    handleAnalyzeResponseWithText(inputText);
  };

  // Apply Changes to project
  const handleApplyChanges = async () => {
    if (actions.length === 0) return;

    setIsAnalyzing(true);
    setStatusMsg("Applying changes to project files...");
    setErrorMsg("");

    const backupStates: ExtractedAction[] = [];

    try {
      for (const action of actions) {
        // Safe check for deletions
        if (action.type === "delete_file" && !action.confirmed) {
          continue; // Skips unconfirmed destructive changes!
        }

        // Backup current file state for Undo support
        if (action.type === "modify_file" || action.type === "delete_file") {
          const currentContent = await fetchFileContent(action.path);
          backupStates.push({
            ...action,
            originalContent: currentContent,
          });
        } else if (action.type === "create_file") {
          backupStates.push({
            ...action,
            originalContent: undefined, // Indicates didn't exist
          });
        }

        // Perform write/folder/move/delete requests
        if (action.type === "create_folder") {
          await fetch("/api/fs/folder", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: action.path }),
          });
        } else if (action.type === "create_file" || action.type === "modify_file") {
          await fetch("/api/fs/write", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: action.path, content: action.content }),
          });
        } else if (action.type === "rename_file" && action.targetPath) {
          await fetch("/api/fs/move", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ oldPath: action.path, newPath: action.targetPath }),
          });
        } else if (action.type === "delete_file" && action.confirmed) {
          await fetch("/api/fs/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: action.path }),
          });
        }
      }

      // Add rollback action states to undo stack
      setUndoStack((prev) => [{ actions: backupStates, timestamp: new Date().toLocaleTimeString() }, ...prev]);
      setRedoStack([]); // Clear redo stack on new operation

      // Refresh workspace file list and layout
      onRefreshWorkspace();

      // Handle optional automated Git Commit
      if (isGitRepo && autoCommit) {
        setStatusMsg("Files written. Committing snapshot to source control...");
        const commitRes = await fetch("/api/git/commit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: commitMessage }),
        });
        const commitData = await commitRes.json();
        if (commitData.success) {
          setStatusMsg("Accept complete. Changes applied and Git snapshot recorded successfully!");
        } else {
          setStatusMsg("Changes written, but Git commit failed. Recheck branch details.");
        }
      } else {
        setStatusMsg("All accepted actions applied to workspace successfully!");
      }

      // Highlight the first modified/created file
      const primaryFile = actions.find((a) => a.type === "modify_file" || a.type === "create_file");
      if (primaryFile) {
        onFileSelect(primaryFile.path);
      }

      // Clear pending queue and text
      setActions([]);
      setInputText("");
    } catch (err: any) {
      setErrorMsg(`Failed applying changes: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Undo Last operation
  const handleUndo = async () => {
    if (undoStack.length === 0) return;
    const item = undoStack[0];
    setIsAnalyzing(true);
    setStatusMsg("Undoing last applied actions...");

    try {
      const redoStates: ExtractedAction[] = [];

      for (const action of item.actions) {
        // Read current state to make redo possible
        const currentContent = await fetchFileContent(action.path);
        redoStates.push({
          ...action,
          content: currentContent,
        });

        if (action.originalContent === undefined) {
          // It was a newly created file, so undo means DELETE it!
          await fetch("/api/fs/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: action.path }),
          });
        } else {
          // Revert to backup content
          await fetch("/api/fs/write", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path: action.path, content: action.originalContent }),
          });
        }
      }

      setUndoStack((prev) => prev.slice(1));
      setRedoStack((prev) => [{ actions: redoStates, timestamp: new Date().toLocaleTimeString() }, ...prev]);

      onRefreshWorkspace();
      setStatusMsg("Undo operation completed successfully! Workspace restored.");
    } catch (err: any) {
      setErrorMsg(`Undo failed: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Redo operation
  const handleRedo = async () => {
    if (redoStack.length === 0) return;
    const item = redoStack[0];
    setIsAnalyzing(true);
    setStatusMsg("Redoing reverted actions...");

    try {
      const undoStates: ExtractedAction[] = [];

      for (const action of item.actions) {
        const currentContent = await fetchFileContent(action.path);
        undoStates.push({
          ...action,
          originalContent: currentContent,
        });

        await fetch("/api/fs/write", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: action.path, content: action.content }),
        });
      }

      setRedoStack((prev) => prev.slice(1));
      setUndoStack((prev) => [{ actions: undoStates, timestamp: new Date().toLocaleTimeString() }, ...prev]);

      onRefreshWorkspace();
      setStatusMsg("Redo operation completed successfully!");
    } catch (err: any) {
      setErrorMsg(`Redo failed: ${err.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Render Visual Inline Diffs
  const renderInlineDiff = (original: string | undefined, current: string | undefined) => {
    const origLines = (original || "").split("\n");
    const newLines = (current || "").split("\n");
    const maxLines = Math.max(origLines.length, newLines.length, 1);
    const diffRows = [];

    for (let i = 0; i < Math.min(maxLines, 80); i++) {
      const oL = origLines[i];
      const nL = newLines[i];

      if (oL !== nL) {
        if (oL !== undefined) {
          diffRows.push(
            <div key={`o-${i}`} className="bg-red-950/40 text-red-400 px-1.5 py-0.5 border-l-2 border-red-600 font-mono text-[9px] truncate">
              -{i + 1}: {oL}
            </div>
          );
        }
        if (nL !== undefined) {
          diffRows.push(
            <div key={`n-${i}`} className="bg-green-950/40 text-green-400 px-1.5 py-0.5 border-l-2 border-green-600 font-mono text-[9px] truncate">
              +{i + 1}: {nL}
            </div>
          );
        }
      } else if (oL !== undefined) {
        diffRows.push(
          <div key={`eq-${i}`} className="text-gray-500 px-1.5 py-0.5 font-mono text-[9px] opacity-75 truncate">
            &nbsp;{i + 1}: {oL}
          </div>
        );
      }
    }

    if (maxLines > 80) {
      diffRows.push(
        <div key="more" className="text-center text-gray-600 text-[8px] py-1 border-t border-[#2b2b2b] font-mono">
          ... (+ {maxLines - 80} lines truncated for clarity) ...
        </div>
      );
    }

    return (
      <div className="bg-[#121212] rounded border border-[#2b2b2b] p-2 space-y-0.5 max-h-48 overflow-y-auto">
        {diffRows}
      </div>
    );
  };

  // Launch popup window for Monica AI
  const handleLaunchPopout = () => {
    window.open("https://monica.im/chat", "_blank", "width=900,height=750,noopener,noreferrer");
    setClipboardActive(true); // Automatically turn on the clipboard sync!
  };

  // Local AI Chat Simulator trigger
  const handleSendSimulatorMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simMessage.trim()) return;

    const userText = simMessage;
    setSimChatLog((prev) => [...prev, { role: "user", text: userText }]);
    setSimMessage("");
    setIsSimLoading(true);

    try {
      // Fetch response using server-side Gemini system
      const response = await fetch("/api/db/conversations");
      const list = await response.json();
      let activeId = list[0]?.id;
      if (!activeId) {
        const createRes = await fetch("/api/db/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "Monica Chat Simulator" }),
        });
        const createData = await createRes.json();
        activeId = createData.id;
      }

      // Execute a quick simulation response
      const prompt = `Act as the Monica AI assistant inside our local workspace. The user asks: "${userText}". 
      Respond with clear code modifications or instructions in Markdown. Be extremely specific. Always wrap code in blocks indicating files like:
      \`\`\`typescript src/utils.ts
      // code
      \`\`\`
      Keep code clean and functional.`;

      const chatRes = await fetch(`/api/db/conversations/${activeId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "user",
          content: prompt,
        }),
      });

      // Simple mock responses if Gemini API is disabled
      setTimeout(() => {
        let responseText = "";
        if (userText.toLowerCase().includes("hola") || userText.toLowerCase().includes("hello")) {
          responseText = `Hello! I am ready to process your IDE changes. For example, ask me to create a file by writing:\n\n\`\`\`typescript src/test.ts\nexport function testFunc() {\n  console.log("Sync success!");\n}\n\`\`\``;
        } else if (userText.toLowerCase().includes("crea") || userText.toLowerCase().includes("create") || userText.toLowerCase().includes("make")) {
          responseText = `Sure! I have generated a sample utility file for you. Look at the changes panel to apply it:\n\n\`\`\`typescript src/utils/math.ts\nexport function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function subtract(a: number, b: number): number {\n  return a - b;\n}\n\`\`\``;
        } else {
          responseText = `I have analyzed your workspace files. Here is the suggested update for src/App.tsx:\n\n\`\`\`typescript src/App.tsx\n// Monica AI Integrated Code\nconsole.log("Local sync loaded!");\n\`\`\``;
        }

        setSimChatLog((prev) => [...prev, { role: "monica", text: responseText }]);
        setInputText(responseText); // automatically copy mock text to the parser
        setIsSimLoading(false);
      }, 1000);

    } catch (err: any) {
      setSimChatLog((prev) => [...prev, { role: "monica", text: `Simulation error: ${err.message}` }]);
      setIsSimLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#252526] text-xs font-sans text-gray-300">
      {/* Top Banner Toolbar */}
      <div className="h-9 border-b border-[#2b2b2b] bg-[#1e1e1e] flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center space-x-1.5 font-bold">
          <Sparkles className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          <span className="text-gray-100 uppercase tracking-tight text-[10px]">MONICA AI EXPERIMENTAL CONNECTOR</span>
        </div>

        <span className="text-[9px] bg-[#007acc]/20 text-[#73c5ff] border border-[#007acc]/30 px-1.5 py-0.5 rounded font-black font-mono">
          BETA ENG-v3
        </span>
      </div>

      {/* Tabs list */}
      <div className="h-8 bg-[#1a1a1c] border-b border-[#2b2b2b] flex items-center px-1 shrink-0 space-x-1 select-none">
        <button
          onClick={() => setActiveTab("webview")}
          className={`px-3 py-1 text-[10px] rounded font-bold transition flex items-center space-x-1.5 ${
            activeTab === "webview"
              ? "bg-[#252526] text-white border-b-2 border-[#007acc]"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Web View (Monica)</span>
        </button>
        <button
          onClick={() => setActiveTab("clipboard")}
          className={`px-3 py-1 text-[10px] rounded font-bold transition flex items-center space-x-1.5 ${
            activeTab === "clipboard"
              ? "bg-[#252526] text-white border-b-2 border-[#007acc]"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          <Clipboard className="w-3.5 h-3.5" />
          <span>Sync Parser & Clipboard</span>
        </button>
        <button
          onClick={() => setActiveTab("simulator")}
          className={`px-3 py-1 text-[10px] rounded font-bold transition flex items-center space-x-1.5 ${
            activeTab === "simulator"
              ? "bg-[#252526] text-white border-b-2 border-[#007acc]"
              : "text-gray-400 hover:text-gray-200"
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Local Chat Sim</span>
        </button>
      </div>

      {/* Workspace Panel Split Grid */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">

        {/* Tab 1: WEBVIEW CONNECTOR CONTAINER */}
        {activeTab === "webview" && (
          <div className="space-y-3">
            {/* Control Bar */}
            <div className="flex items-center justify-between p-2.5 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg">
              <span className="font-bold text-[10px] text-gray-400 uppercase tracking-tight">Embedding Method:</span>
              <div className="flex space-x-1">
                <button
                  onClick={() => setWebViewMode("popout")}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    webViewMode === "popout"
                      ? "bg-[#007acc] text-white"
                      : "bg-[#2d2d2d] text-gray-400 hover:text-gray-200"
                  }`}
                >
                  Popout Companion (Recomended)
                </button>
                <button
                  onClick={() => setWebViewMode("proxy")}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    webViewMode === "proxy"
                      ? "bg-[#007acc] text-white"
                      : "bg-[#2d2d2d] text-gray-400 hover:text-gray-200"
                  }`}
                >
                  Server Proxy WebView
                </button>
              </div>
            </div>

            {webViewMode === "popout" ? (
              /* POPOUT METHOD VIEW */
              <div className="border border-[#2b2b2b] rounded-lg bg-[#1e1e1e] overflow-hidden">
                <div className="bg-[#252526] p-2 border-b border-[#2b2b2b] flex items-center justify-between">
                  <span className="font-bold text-[10px] text-emerald-400 flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>NATIVE COMPANION LINK</span>
                  </span>
                  <button
                    onClick={handleLaunchPopout}
                    className="text-[#72c5ff] hover:text-white font-bold flex items-center space-x-1 text-[10px] cursor-pointer"
                  >
                    <span>Launch popup</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-4 bg-[#151515] text-center space-y-3">
                  <div className="flex justify-center">
                    <ShieldCheck className="w-9 h-9 text-emerald-500 animate-bounce" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-gray-200 text-[11px]">Secure External Popout Window</h4>
                    <p className="text-[10px] text-gray-400 max-w-xs mx-auto leading-relaxed">
                      Opens Monica AI directly in a secure, independent window. Enter your credentials safely.
                      When you write or copy text, the IDE will grab and process it in real time!
                    </p>
                  </div>

                  <button
                    onClick={handleLaunchPopout}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 px-4 rounded transition inline-flex items-center space-x-1.5 cursor-pointer shadow-md"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Login & Chat on Monica</span>
                  </button>
                </div>
              </div>
            ) : (
              /* SERVER PROXY WEBVIEW METHOD */
              <div className="border border-[#2b2b2b] rounded-lg bg-[#1e1e1e] overflow-hidden flex flex-col h-96">
                {/* Proxy browser navigation bar */}
                <div className="bg-[#252526] p-2 border-b border-[#2b2b2b] flex items-center space-x-1">
                  <Globe className="w-3.5 h-3.5 text-sky-400" />
                  <input
                    type="text"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && setTargetUrl(inputUrl)}
                    className="flex-1 bg-[#151515] border border-[#2b2b2b] rounded px-2 py-0.5 text-[10px] text-gray-300 focus:outline-none focus:ring-1 focus:ring-[#007acc]"
                  />
                  <button
                    onClick={() => setTargetUrl(inputUrl)}
                    className="p-1 bg-[#2e3440] hover:bg-sky-900/40 rounded transition cursor-pointer"
                    title="Load URL"
                  >
                    <Play className="w-3 h-3 text-emerald-400" />
                  </button>
                </div>

                {/* Experimental Proxied Iframe */}
                <div className="flex-1 bg-[#151515] relative">
                  <iframe
                    src={`/api/proxy?url=${encodeURIComponent(targetUrl)}`}
                    className="w-full h-full border-none"
                    title="Monica AI Embedded Proxy Frame"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  />
                  
                  {/* Warning overlay badge */}
                  <div className="absolute bottom-2 left-2 right-2 bg-yellow-950/90 border border-yellow-800/40 p-2 rounded text-[10px] text-yellow-400 flex items-start space-x-1.5 leading-normal">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>CORS Proxy Sandbox Alert:</strong> Direct logins to Google, Apple, or Microsoft inside nested proxies can be blocked by security frameworks. If login fails, switch to <strong>Popout Companion</strong> above!
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Helper Tips */}
            <div className="p-3 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg space-y-1.5 text-[10px]">
              <span className="font-bold text-gray-400 block">How to sync your chat:</span>
              <ul className="list-decimal list-inside text-gray-500 space-y-1 leading-normal">
                <li>Create a chat on Monica AI inside the panel or popout.</li>
                <li>Request changes like: <span className="text-gray-300 font-mono">"Create a math utility in src/math.ts with add/sub"</span>.</li>
                <li>Copy the AI's markdown response containing code blocks.</li>
                <li>Enable the <strong>Clipboard Watcher</strong> toggle inside the next tab to automatically parse and apply it instantly!</li>
              </ul>
            </div>
          </div>
        )}

        {/* Tab 2: SYNCHRONIZATION PARSER & CLIPBOARD */}
        {activeTab === "clipboard" && (
          <div className="space-y-3">
            {/* Clipboard automated listener switch */}
            <div className={`p-3 rounded-lg border transition ${
              clipboardActive 
                ? "bg-emerald-950/20 border-emerald-900/40" 
                : "bg-[#1e1e1e] border-[#2b2b2b]"
            }`}>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="font-bold text-gray-200 flex items-center space-x-1.5">
                    <Clipboard className={`w-3.5 h-3.5 ${clipboardActive ? "text-emerald-400 animate-pulse" : "text-gray-400"}`} />
                    <span>Auto-Sync from Clipboard</span>
                  </span>
                  <p className="text-[10px] text-gray-500 leading-normal">
                    Instantly extracts and loads code blocks whenever you copy text in Monica.
                  </p>
                </div>

                <button
                  onClick={() => setClipboardActive(!clipboardActive)}
                  className={`px-3 py-1 rounded text-[10px] font-bold transition cursor-pointer ${
                    clipboardActive 
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20" 
                      : "bg-[#333] hover:bg-[#444] text-gray-300"
                  }`}
                >
                  {clipboardActive ? "ACTIVE (Stop)" : "START MONITOR"}
                </button>
              </div>

              {/* Monitor status line */}
              <div className="mt-2.5 pt-2 border-t border-[#2b2b2b] flex items-center justify-between text-[9px] font-mono text-gray-500">
                <span>Status:</span>
                <span className={clipboardActive ? "text-emerald-400 font-bold" : "text-gray-500"}>
                  {clipboardStatus}
                </span>
              </div>
            </div>

            {/* Manual input Area */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[10px]">
                <span className="font-black text-gray-500 uppercase tracking-wider">
                  Or Paste Response Manually
                </span>
                <button
                  onClick={() => setInputText("")}
                  className="text-gray-500 hover:text-white font-mono"
                >
                  Clear text
                </button>
              </div>

              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Paste Monica AI markdown here..."
                className="w-full h-32 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg p-2.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#007acc] font-mono resize-none"
              />

              <button
                onClick={handleManualAnalyze}
                disabled={isAnalyzing || !inputText.trim()}
                className="w-full bg-[#007acc] hover:bg-[#005a9e] disabled:opacity-50 text-white font-bold py-1.5 rounded-lg flex items-center justify-center space-x-1.5 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                <span>Parse Markdown Text</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: INTEGRATED CHAT SIMULATOR */}
        {activeTab === "simulator" && (
          <div className="space-y-3 flex flex-col h-[400px]">
            <div className="p-2 bg-sky-950/20 border border-sky-900/30 rounded-lg text-[10px] text-sky-400 leading-normal flex items-start space-x-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                <strong>Integrated Sandbox AI Simulator:</strong> Ask for creations, modifications or directories here! Responses contain real markdown patterns which feed directly into our changes extractor system.
              </span>
            </div>

            {/* Simulator Chat Log */}
            <div className="flex-1 bg-[#151515] border border-[#2b2b2b] rounded-lg p-2.5 overflow-y-auto space-y-2.5 min-h-[220px]">
              {simChatLog.map((log, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded max-w-[90%] text-[10.5px] leading-relaxed ${
                    log.role === "user"
                      ? "bg-[#007acc]/20 border border-[#007acc]/30 text-sky-300 ml-auto"
                      : "bg-[#252526] border border-[#2b2b2b] text-gray-300"
                  }`}
                >
                  <div className="font-bold text-[9px] uppercase tracking-wider text-gray-500 mb-0.5">
                    {log.role === "user" ? "You" : "Monica AI Sandbox"}
                  </div>
                  <div className="whitespace-pre-wrap font-mono">{log.text}</div>
                </div>
              ))}
              {isSimLoading && (
                <div className="p-2 bg-[#252526] rounded border border-[#2b2b2b] max-w-[40%] text-[10px] text-gray-400 animate-pulse font-mono">
                  Monica is formulating response...
                </div>
              )}
            </div>

            {/* Simulator Inputs */}
            <form onSubmit={handleSendSimulatorMsg} className="flex space-x-1">
              <input
                type="text"
                value={simMessage}
                onChange={(e) => setSimMessage(e.target.value)}
                placeholder="Write a directive e.g. 'Create src/test.ts'..."
                className="flex-1 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg px-2.5 py-1.5 text-xs text-gray-200 focus:outline-none focus:ring-1 focus:ring-[#007acc]"
              />
              <button
                type="submit"
                disabled={isSimLoading || !simMessage.trim()}
                className="px-3 bg-[#007acc] hover:bg-[#005a9e] disabled:opacity-50 text-white font-bold rounded-lg text-xs"
              >
                Send
              </button>
            </form>
          </div>
        )}

        {/* Status / Error Displays */}
        {statusMsg && (
          <div className="p-2.5 bg-sky-950/30 border border-sky-900/30 rounded text-sky-400 text-[10px] font-semibold flex items-start space-x-2">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-2.5 bg-red-950/30 border border-red-900/30 rounded text-red-400 text-[10px] font-semibold flex items-start space-x-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Undo/Redo Controls */}
        {(undoStack.length > 0 || redoStack.length > 0) && (
          <div className="flex items-center justify-between p-2 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg">
            <span className="text-[10px] text-gray-400 font-bold font-mono">Workspace Operations History:</span>
            <div className="flex space-x-1.5">
              <button
                onClick={handleUndo}
                disabled={undoStack.length === 0}
                className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-gray-300 rounded text-[9px] flex items-center space-x-1 transition cursor-pointer"
                title="Undo last change"
              >
                <Undo2 className="w-3 h-3" />
                <span>Undo ({undoStack.length})</span>
              </button>
              <button
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-gray-300 rounded text-[9px] flex items-center space-x-1 transition cursor-pointer"
                title="Redo reverted change"
              >
                <Redo2 className="w-3 h-3" />
                <span>Redo ({redoStack.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* EXTIRE CHANGE ACTIONS LISTING & REVIEW SECTION */}
        {actions.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase text-gray-500 tracking-wider">
                Review Pending Changes ({actions.length})
              </span>
              <button
                onClick={() => setActions([])}
                className="text-red-400 hover:text-red-300 text-[9px] font-bold font-mono"
              >
                Discard All
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {actions.map((act, index) => {
                const isOpen = activeDiffIndex === index;
                return (
                  <div
                    key={act.id}
                    className="p-2.5 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg space-y-2 hover:border-[#333] transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-2 max-w-[85%]">
                        {act.type === "create_folder" && <FolderPlus className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />}
                        {act.type === "create_file" && <PlusCircle className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />}
                        {act.type === "modify_file" && <FileCode className="w-4 h-4 text-[#007acc] shrink-0 mt-0.5" />}
                        {act.type === "rename_file" && <RefreshCw className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />}
                        {act.type === "delete_file" && <Trash2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />}

                        <div className="space-y-0.5">
                          <div className="text-[9px] font-bold text-gray-400 uppercase tracking-tight">
                            {act.type.replace("_", " ")}
                          </div>
                          <span className="text-gray-200 text-[11px] block font-mono truncate">
                            {act.path}
                            {act.targetPath && (
                              <>
                                <ArrowRight className="inline-block w-3 h-3 mx-1 text-purple-400" />
                                {act.targetPath}
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Explicit confirmation safety checklist */}
                      {act.type === "delete_file" ? (
                        <button
                          onClick={() => {
                            const copy = [...actions];
                            copy[index].confirmed = !copy[index].confirmed;
                            setActions(copy);
                          }}
                          className={`p-1 rounded ${
                            act.confirmed 
                              ? "bg-rose-900/40 border border-rose-600 text-rose-400" 
                              : "bg-[#2d2d2d] border border-[#3c3c3c] text-gray-500"
                          }`}
                          title="Click to authorize deletion"
                        >
                          {act.confirmed ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                        </button>
                      ) : (
                        <span className="text-green-500 mt-1">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-gray-500 font-medium leading-relaxed">
                      {act.explanation}
                    </p>

                    {/* Diff toggle button */}
                    {(act.type === "modify_file" || act.type === "create_file") && (
                      <div>
                        <button
                          onClick={() => setActiveDiffIndex(isOpen ? null : index)}
                          className="text-[9.5px] text-[#007acc] hover:text-sky-300 font-bold font-mono flex items-center space-x-1 cursor-pointer"
                        >
                          <ChevronRight className={`w-3.5 h-3.5 transform transition-transform ${isOpen ? "rotate-90" : ""}`} />
                          <span>{isOpen ? "Hide Visual Line Diff" : "Show Visual Line Diff"}</span>
                        </button>

                        {isOpen && (
                          <div className="mt-2 space-y-1">
                            <div className="text-[9px] text-gray-500 font-bold font-mono">FILE COMPARISON:</div>
                            {renderInlineDiff(act.originalContent, act.content)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Git Auto commit snapshot checkbox */}
            {isGitRepo && (
              <div className="p-2.5 bg-[#1e1e1e] border border-[#2b2b2b] rounded-lg space-y-2 text-[10px] font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 font-bold flex items-center space-x-1">
                    <GitBranch className="w-3.5 h-3.5 text-blue-400" />
                    <span>Create git commit on apply</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={autoCommit}
                    onChange={(e) => setAutoCommit(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-[#007acc] bg-gray-800 border-[#2b2b2b] cursor-pointer focus:ring-[#007acc]"
                  />
                </div>
                {autoCommit && (
                  <input
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    placeholder="Commit message..."
                    className="w-full bg-[#151515] border border-[#2b2b2b] rounded px-2 py-1 text-[10px] text-gray-300 focus:outline-none focus:ring-1 focus:ring-[#007acc]"
                  />
                )}
              </div>
            )}

            {/* Accept & Cancel Options */}
            <div className="flex space-x-2 pt-1">
              <button
                onClick={handleApplyChanges}
                disabled={isAnalyzing}
                className="flex-1 bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white font-bold py-2 rounded-lg text-center transition cursor-pointer shadow-md"
              >
                Accept and Write files
              </button>
              <button
                onClick={() => setActions([])}
                disabled={isAnalyzing}
                className="px-4 bg-[#333] hover:bg-[#444] disabled:opacity-50 text-gray-300 font-bold py-2 rounded-lg text-center transition cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
