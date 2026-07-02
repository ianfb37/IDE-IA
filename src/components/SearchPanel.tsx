import React, { useState } from "react";
import { Search, Replace, RefreshCw, FileText } from "lucide-react";
import { FileEntry } from "../types.js";

interface SearchPanelProps {
  files: FileEntry[];
  onFileSelect: (path: string) => void;
  onReplaceInFile: (filePath: string, search: string, replacement: string) => void;
}

export interface SearchResult {
  filePath: string;
  line: number;
  text: string;
}

export default function SearchPanel({ files, onFileSelect, onReplaceInFile }: SearchPanelProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [replaceTerm, setReplaceTerm] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotification(null);
    if (!searchTerm.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    setResults([]);

    try {
      // Loop through all workspace files and read contents
      const matches: SearchResult[] = [];
      const filePaths = files.filter((f) => f.type === "file");

      for (const f of filePaths) {
        const res = await fetch(`/api/fs/read?path=${encodeURIComponent(f.path)}`);
        const data = await res.json();
        if (data.success && data.content) {
          const lines = data.content.split("\n");
          lines.forEach((lineText: string, idx: number) => {
            if (lineText.toLowerCase().includes(searchTerm.toLowerCase())) {
              matches.push({
                filePath: f.path,
                line: idx + 1,
                text: lineText.trim(),
              });
            }
          });
        }
      }
      setResults(matches);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setSearching(false);
    }
  };

  const handleReplaceAll = () => {
    if (!searchTerm.trim() || results.length === 0) return;
    const uniqueFiles = Array.from(new Set(results.map((r) => r.filePath)));
    uniqueFiles.forEach((filePath: string) => {
      onReplaceInFile(filePath, searchTerm, replaceTerm);
    });
    // Re-trigger search to update lists
    setResults([]);
    setNotification(`Replaced instances of "${searchTerm}" with "${replaceTerm}" across ${uniqueFiles.length} files.`);
  };

  return (
    <div className="flex flex-col h-full text-xs font-mono text-gray-300">
      {/* Header */}
      <div className="p-2 border-b border-[#2b2b2b] bg-[#1e1e1e] flex items-center justify-between">
        <span className="font-semibold uppercase tracking-wider text-[10px] text-gray-400">
          Global Search & Replace
        </span>
      </div>

      {/* Form inputs */}
      <form onSubmit={handleSearch} className="p-3 space-y-2 border-b border-[#2b2b2b] bg-[#252526]">
        <div className="relative">
          <input
            type="text"
            placeholder="Search term..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded pl-8 pr-2 py-1.5 text-white focus:outline-none focus:border-[#007acc] text-xs"
          />
          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Replace with..."
            value={replaceTerm}
            onChange={(e) => setReplaceTerm(e.target.value)}
            className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded pl-8 pr-2 py-1.5 text-white focus:outline-none focus:border-[#007acc] text-xs"
          />
          <Replace className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
        </div>

        <div className="flex space-x-2 pt-1">
          <button
            type="submit"
            className="flex-1 bg-[#007acc] hover:bg-[#005a9e] text-white py-1 rounded font-semibold transition"
          >
            {searching ? "Searching..." : "Find"}
          </button>
          <button
            type="button"
            onClick={handleReplaceAll}
            disabled={results.length === 0}
            className="px-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-white rounded transition"
            title="Replace All"
          >
            Replace All
          </button>
        </div>
      </form>

      {notification && (
        <div className="p-2 m-2 bg-green-950/20 border border-green-900/40 text-green-300 rounded text-[11px]">
          {notification}
        </div>
      )}

      {/* Search results list */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="text-[10px] uppercase text-gray-500 mb-2 font-bold px-1 flex items-center justify-between">
          <span>Results ({results.length})</span>
          {searching && <RefreshCw className="w-3 h-3 animate-spin text-[#007acc]" />}
        </div>

        {results.length === 0 ? (
          <div className="text-center text-gray-500 py-12">
            {searchTerm ? "No matches found" : "Enter a search query to scan files"}
          </div>
        ) : (
          <div className="space-y-1.5">
            {results.map((res, idx) => (
              <div
                key={idx}
                onClick={() => onFileSelect(res.filePath)}
                className="p-1.5 bg-[#1e1e1e] hover:bg-[#333333] border border-[#2b2b2b] rounded cursor-pointer transition select-none"
              >
                <div className="flex items-center space-x-1.5 text-[10px] text-[#007acc] font-semibold mb-0.5">
                  <FileText className="w-3 h-3 text-[#007acc] shrink-0" />
                  <span className="truncate">{res.filePath}</span>
                  <span className="text-gray-500 font-normal">Line {res.line}</span>
                </div>
                <div className="text-gray-300 font-mono text-[11px] truncate bg-[#1e1e1e] p-1 rounded border border-[#2b2b2b]">
                  {res.text}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
