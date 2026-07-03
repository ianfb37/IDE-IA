/**
 * Aether AI IDE Frontend Type Definitions
 */

export interface FileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
}

export type AgentRole =
  | "ARCHITECT"
  | "PROGRAMMER"
  | "REFACTORER"
  | "DOCUMENTER"
  | "TESTER"
  | "DEBUGGER"
  | "OPTIMIZER";

export interface AgentContext {
  role: AgentRole;
  systemInstruction: string;
  avatar: string;
  description: string;
}

export const AGENT_REGISTRY: Record<AgentRole, AgentContext> = {
  ARCHITECT: {
    role: "ARCHITECT",
    systemInstruction: "",
    avatar: "🏗️",
    description: "Designs folder layouts, system architecture, separates layers, and plans steps.",
  },
  PROGRAMMER: {
    role: "PROGRAMMER",
    systemInstruction: "",
    avatar: "💻",
    description: "Generates files, writes functional code, and adds features.",
  },
  REFACTORER: {
    role: "REFACTORER",
    systemInstruction: "",
    avatar: "🧹",
    description: "Cleans up code, improves modular structure, and applies best practices.",
  },
  DOCUMENTER: {
    role: "DOCUMENTER",
    systemInstruction: "",
    avatar: "📄",
    description: "Generates project documentation, markdown guides, and inline descriptions.",
  },
  TESTER: {
    role: "TESTER",
    systemInstruction: "",
    avatar: "🧪",
    description: "Writes tests, designs test harnesses, and audits edge cases.",
  },
  DEBUGGER: {
    role: "DEBUGGER",
    systemInstruction: "",
    avatar: "🪲",
    description: "Diagnoses compile failures, reviews logs, and outlines code repairs.",
  },
  OPTIMIZER: {
    role: "OPTIMIZER",
    systemInstruction: "",
    avatar: "⚡",
    description: "Analyzes complexity bounds, minimizes memory footprint, and speeds up runtimes.",
  },
};

export interface IDEState {
  openFiles: string[]; // List of relative file paths open in tabs
  activeFile: string | null; // Relative file path currently active
  theme: string;
  activeSidebarTab: "explorer" | "search" | "git" | "ai" | "extensions" | "settings" | "shortcuts" | "monica";
  activeBottomTab: "terminal" | "problems" | "ai-console" | "output" | "db-inspector";
  settings: {
    theme: string;
    modelProvider: "gemini" | "ollama" | "lm-studio" | "custom";
    modelName: string;
    ollamaUrl: string;
    lmStudioUrl: string;
    temperature: number;
    maxTokens: number;
    agentMemoryEnabled: boolean;
    autoSave: boolean;
    installedExtensions: string[];
    minimapEnabled: boolean;
  };
  terminalOutput: string[];
  consoleOutput: string[];
  problems: Array<{
    severity: "error" | "warning" | "info";
    message: string;
    filePath?: string;
    line?: number;
  }>;
}

export interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  agentName?: string;
  content: string;
  timestamp: string;
  toolsUsed?: Array<{
    name: string;
    args: any;
    result: any;
    success: boolean;
  }>;
  reasoning?: string;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ConversationMessage[];
}

export interface AgentSubtask {
  id: string;
  title: string;
  status: "pending" | "running" | "completed" | "failed";
  error?: string;
}

export interface AgentTask {
  id: string;
  title: string;
  status: "pending" | "running" | "completed" | "failed" | "rolled_back";
  agent: string;
  subtasks: AgentSubtask[];
  createdAt: string;
  updatedAt: string;
  rollbackSnapshotId?: string;
}

export interface GitStatus {
  initialized: boolean;
  branch: string;
  changes: Array<{
    file: string;
    type: "modified" | "untracked" | "deleted" | "added";
  }>;
  error?: string;
}
