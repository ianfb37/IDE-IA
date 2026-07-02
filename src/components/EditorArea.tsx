import React, { useState } from "react";
import MonacoEditor, { DiffEditor } from "@monaco-editor/react";
import { Play, FileCode, X, Copy, BookOpen, Layers, Terminal, Cpu } from "lucide-react";
import { IDEState } from "../types.js";

interface EditorAreaProps {
  state: IDEState;
  onFileClose: (path: string) => void;
  onFileSelect: (path: string) => void;
  fileContent: string;
  onContentChange: (content: string) => void;
  onSaveActiveFile: () => void;
  compareFile: string | null;
  onCancelCompare: () => void;
}

export default function EditorArea({
  state,
  onFileClose,
  onFileSelect,
  fileContent,
  onContentChange,
  onSaveActiveFile,
  compareFile,
  onCancelCompare,
}: EditorAreaProps) {
  const [compareWithContent, setCompareWithContent] = useState("");

  const handleEditorChange = (value: string | undefined) => {
    onContentChange(value || "");
  };

  const handleEditorMount = (editor: any, monaco: any) => {
    // Add custom shortcuts or settings inside Monaco if needed
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      onSaveActiveFile();
    });
  };

  // Determine file language based on extension
  const getLanguage = (path: string) => {
    const ext = path.split(".").pop();
    switch (ext) {
      case "js":
      case "jsx":
        return "javascript";
      case "ts":
      case "tsx":
        return "typescript";
      case "py":
        return "python";
      case "json":
        return "json";
      case "rs":
        return "rust";
      case "go":
        return "go";
      case "java":
        return "java";
      case "cs":
        return "csharp";
      case "cpp":
      case "h":
        return "cpp";
      case "css":
        return "css";
      case "html":
        return "html";
      case "md":
        return "markdown";
      default:
        return "plaintext";
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#1e1e1e] border-r border-[#2b2b2b] h-full overflow-hidden">
      {/* 1. Tabs Row */}
      {state.openFiles.length > 0 && (
        <div className="h-9 bg-[#252526] border-b border-[#2b2b2b] flex items-center overflow-x-auto select-none shrink-0 scrollbar-none">
          {state.openFiles.map((f) => {
            const isActive = state.activeFile === f;
            const fileName = f.split("/").pop() || f;
            return (
              <div
                key={f}
                className={`group flex items-center h-full px-3 border-r border-[#2b2b2b] transition cursor-pointer text-xs ${
                  isActive ? "bg-[#1e1e1e] text-white font-bold border-t-2 border-[#007acc]" : "bg-[#2d2d2d] text-gray-400 hover:bg-[#333333]"
                }`}
                onClick={() => onFileSelect(f)}
              >
                <FileCode className="w-3.5 h-3.5 text-[#007acc] shrink-0 mr-1.5" />
                <span className="truncate max-w-[120px]">{fileName}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFileClose(f);
                  }}
                  className="ml-2 p-0.5 rounded text-gray-500 hover:bg-gray-800 hover:text-white shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Breadcrumbs path indicator */}
      {state.activeFile && (
        <div className="h-6 bg-[#1e1e1e] border-b border-[#2b2b2b] flex items-center px-4 shrink-0 text-[10px] font-mono text-gray-500">
          <span className="text-gray-400">workspace</span>
          {state.activeFile.split("/").map((part, idx) => (
            <React.Fragment key={idx}>
              <span className="mx-1 text-gray-600">/</span>
              <span className={idx === state.activeFile!.split("/").length - 1 ? "text-[#007acc] font-bold" : "text-gray-400"}>
                {part}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* 3. Editor Content Panel */}
      <div className="flex-1 relative overflow-hidden bg-[#1e1e1e]">
        {state.activeFile ? (
          compareFile ? (
            // Monaco Diff Editor (Compare file contents)
            <div className="w-full h-full flex flex-col">
              <div className="h-8 bg-[#252526] border-b border-[#2b2b2b] px-4 flex items-center justify-between shrink-0 text-xs text-gray-300">
                <span className="font-bold">Comparing files: {state.activeFile} ⇄ {compareFile}</span>
                <button
                  onClick={onCancelCompare}
                  className="bg-red-900/30 text-red-400 border border-red-900/40 hover:bg-red-900/50 px-2 py-0.5 rounded text-[11px] font-bold"
                >
                  Close Compare
                </button>
              </div>
              <div className="flex-1">
                <DiffEditor
                  original={fileContent}
                  modified={compareWithContent || fileContent}
                  language={getLanguage(state.activeFile)}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: true },
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: 12,
                    readOnly: true,
                  }}
                />
              </div>
            </div>
          ) : (
            // Standard Single File Editor
            <MonacoEditor
              height="100%"
              language={getLanguage(state.activeFile)}
              theme={state.theme === "vs-dark" ? "vs-dark" : state.theme === "vs-light" ? "light" : "hc-black"}
              value={fileContent}
              onChange={handleEditorChange}
              onMount={handleEditorMount}
              options={{
                minimap: { enabled: true },
                fontFamily: "JetBrains Mono, monospace",
                fontSize: 12,
                automaticLayout: true,
                cursorBlinking: "smooth",
                folding: true,
                formatOnPaste: true,
                multiCursorModifier: "alt",
                roundedSelection: true,
                wordWrap: "on",
                lineNumbersMinChars: 3,
                tabSize: 2,
              }}
            />
          )
        ) : (
          // Professional Landing Screen (No files open)
          <div className="w-full h-full flex flex-col justify-center items-center p-6 text-gray-400 select-none bg-[#1e1e1e]">
            <div className="max-w-md w-full space-y-6 text-center">
              <div className="w-16 h-16 bg-[#007acc]/10 border border-[#007acc]/20 rounded-2xl flex items-center justify-center text-[#007acc] mx-auto shadow-inner">
                <Cpu className="w-8 h-8 animate-pulse text-[#007acc]" />
              </div>
              
              <div className="space-y-1">
                <h2 className="text-white font-sans font-bold text-xl tracking-tight">Aether Autonomous Workspace</h2>
                <p className="text-xs text-gray-500 leading-relaxed font-sans max-w-sm mx-auto">
                  An advanced modular development environment with local multi-agent AI system and self-healing compiler loops.
                </p>
              </div>

              {/* Quick Actions List */}
              <div className="bg-[#252526] border border-[#2b2b2b] rounded-lg p-3 text-left space-y-2.5 font-mono text-[11px] max-w-xs mx-auto">
                <div className="text-[10px] text-gray-500 uppercase font-black tracking-wider border-b border-[#2b2b2b] pb-1.5 flex items-center justify-between">
                  <span>Quick Actions</span>
                  <span className="text-[9px] bg-[#007acc]/20 text-[#007acc] px-1 py-0.5 rounded font-bold">Æ Loaded</span>
                </div>
                <div className="flex justify-between items-center text-gray-300">
                  <span className="flex items-center space-x-2">
                    <FileCode className="w-3.5 h-3.5 text-[#007acc]" />
                    <span>Create New File</span>
                  </span>
                  <span className="bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded font-black text-[9px]">CTRL + N</span>
                </div>
                <div className="flex justify-between items-center text-gray-300">
                  <span className="flex items-center space-x-2">
                    <Terminal className="w-3.5 h-3.5 text-[#007acc]" />
                    <span>Toggle Terminal</span>
                  </span>
                  <span className="bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded font-black text-[9px]">CTRL + `</span>
                </div>
                <div className="flex justify-between items-center text-gray-300">
                  <span className="flex items-center space-x-2">
                    <Cpu className="w-3.5 h-3.5 text-[#007acc]" />
                    <span>Autonomous AI Agent</span>
                  </span>
                  <span className="bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded font-black text-[9px]">ALT + R</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
