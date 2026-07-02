import React, { useState } from "react";
import { Folder, File, FileCode, FolderPlus, FilePlus, Trash2, Edit2, RefreshCw } from "lucide-react";
import { FileEntry } from "../types.js";

interface FileExplorerProps {
  files: FileEntry[];
  onFileSelect: (path: string) => void;
  activeFile: string | null;
  onRefresh: () => void;
  onCreateFile: (path: string) => void;
  onCreateFolder: (path: string) => void;
  onDelete: (path: string) => void;
  onRename: (oldPath: string, newPath: string) => void;
}

export default function FileExplorer({
  files,
  onFileSelect,
  activeFile,
  onRefresh,
  onCreateFile,
  onCreateFolder,
  onDelete,
  onRename,
}: FileExplorerProps) {
  const [newFileName, setNewFileName] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renamedName, setRenamedName] = useState("");

  const handleCreateFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFileName.trim()) {
      onCreateFile(newFileName.trim());
      setNewFileName("");
      setIsCreatingFile(false);
    }
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName("");
      setIsCreatingFolder(false);
    }
  };

  const handleRenameSubmit = (e: React.FormEvent, oldPath: string) => {
    e.preventDefault();
    if (renamedName.trim() && renamingPath) {
      const parts = oldPath.split("/");
      parts[parts.length - 1] = renamedName.trim();
      const newPath = parts.join("/");
      onRename(oldPath, newPath);
      setRenamingPath(null);
      setRenamedName("");
    }
  };

  // Group files: directory first, then files
  const sortedFiles = [...files].sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === "directory" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="flex flex-col h-full text-xs font-mono text-gray-300">
      {/* Header controls */}
      <div className="flex items-center justify-between p-2 border-b border-[#2b2b2b] bg-[#1e1e1e]">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-gray-400">
          Filesystem Explorer
        </span>
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => setIsCreatingFile(!isCreatingFile)}
            className="p-1 hover:bg-[#333333] rounded text-gray-400 hover:text-white"
            title="New File"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsCreatingFolder(!isCreatingFolder)}
            className="p-1 hover:bg-[#333333] rounded text-gray-400 hover:text-white"
            title="New Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onRefresh}
            className="p-1 hover:bg-[#333333] rounded text-gray-400 hover:text-white"
            title="Refresh Explorer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Creation Inputs */}
      {isCreatingFile && (
        <form onSubmit={handleCreateFileSubmit} className="p-2 border-b border-[#2b2b2b] bg-[#252526]">
          <input
            autoFocus
            type="text"
            placeholder="file.txt or src/main.js"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            className="w-full bg-[#1e1e1e] border border-[#007acc]/40 rounded px-1.5 py-1 text-white focus:outline-none focus:border-[#007acc] text-xs"
          />
        </form>
      )}

      {isCreatingFolder && (
        <form onSubmit={handleCreateFolderSubmit} className="p-2 border-b border-[#2b2b2b] bg-[#252526]">
          <input
            autoFocus
            type="text"
            placeholder="folder_name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="w-full bg-[#1e1e1e] border border-[#007acc]/40 rounded px-1.5 py-1 text-white focus:outline-none focus:border-[#007acc] text-xs"
          />
        </form>
      )}

      {/* File Tree List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 select-none">
        {sortedFiles.length === 0 ? (
          <div className="text-center text-gray-500 py-8">Workspace empty</div>
        ) : (
          sortedFiles.map((file) => {
            const isSelected = activeFile === file.path;
            const isRenaming = renamingPath === file.path;

            return (
              <div
                key={file.path}
                className={`group flex items-center justify-between px-2 py-1.5 rounded transition ${
                  isSelected ? "bg-[#007acc]/10 text-white border-l-2 border-[#007acc]" : "hover:bg-[#333333]"
                }`}
              >
                {isRenaming ? (
                  <form onSubmit={(e) => handleRenameSubmit(e, file.path)} className="flex-1">
                    <input
                      autoFocus
                      type="text"
                      value={renamedName}
                      onChange={(e) => setRenamedName(e.target.value)}
                      className="w-full bg-[#1e1e1e] border border-[#007acc] rounded px-1 text-white focus:outline-none text-[11px]"
                      onBlur={() => setRenamingPath(null)}
                    />
                  </form>
                ) : (
                  <div
                    className="flex items-center space-x-2 flex-1 cursor-pointer truncate"
                    onClick={() => {
                      if (file.type === "file") {
                        onFileSelect(file.path);
                      }
                    }}
                  >
                    {file.type === "directory" ? (
                      <Folder className="w-4 h-4 text-amber-500 shrink-0" />
                    ) : (
                      <FileCode className="w-4 h-4 text-[#007acc] shrink-0" />
                    )}
                    <span className="truncate">{file.name}</span>
                  </div>
                )}

                {/* Hover tools */}
                {!isRenaming && (
                  <div className="opacity-0 group-hover:opacity-100 flex items-center space-x-1 shrink-0 ml-2">
                    <button
                      onClick={() => {
                        setRenamingPath(file.path);
                        setRenamedName(file.name);
                      }}
                      className="p-0.5 hover:bg-[#252526] rounded text-gray-400 hover:text-white"
                      title="Rename"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDelete(file.path)}
                      className="p-0.5 hover:bg-[#252526] rounded text-gray-400 hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
