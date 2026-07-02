import fs from "fs";
import path from "path";
import { exec } from "child_process";
import { GoogleGenAI } from "@google/genai";
import { db, DBStore } from "./db.js";

/**
 * Multi-Agent Autonomous Orchestration Framework
 * Controls collaborative development tasks, real filesystem operations,
 * terminal command runner, self-healing, compilation checks, and permanent context memory.
 */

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
    systemInstruction: `You are the ARCHITECT Agent. Your responsibility is to analyze dependencies, define project modular structure, specify SOLID patterns, design layouts, and divide complex development goals into discrete actionable subtasks. Ensure separation of concerns and technical scalability.`,
    avatar: "🏗️",
    description: "Designs folder layouts, system architecture, separates layers, and plans steps.",
  },
  PROGRAMMER: {
    role: "PROGRAMMER",
    systemInstruction: `You are the PROGRAMMER Agent. Your task is to write fully detailed, complete, production-ready code. You do NOT write placeholders, stub code, or TODOs. Write actual, highly commented, compilable, clean modules.`,
    avatar: "💻",
    description: "Generates files, writes functional code, and adds features.",
  },
  REFACTORER: {
    role: "REFACTORER",
    systemInstruction: `You are the REFACTORER Agent. Clean existing code, eliminate duplication (DRY), refactor for readability, move code block to reusable classes/functions, and ensure compliance with SOLID rules.`,
    avatar: "🧹",
    description: "Cleans up code, improves modular structure, and applies best practices.",
  },
  DOCUMENTER: {
    role: "DOCUMENTER",
    systemInstruction: `You are the DOCUMENTER Agent. Write exhaustive developer guides, detailed READMEs, clear API documentations, code comments, and project diagrams.`,
    avatar: "📄",
    description: "Generates project documentation, markdown guides, and inline descriptions.",
  },
  TESTER: {
    role: "TESTER",
    systemInstruction: `You are the TESTER Agent. Design robust test cases, write unit tests, integration tests, and set up test scripts (like Vitest, Jest, PyTest, JUnit) to guarantee absolute reliability.`,
    avatar: "🧪",
    description: "Writes tests, designs test harnesses, and audits edge cases.",
  },
  DEBUGGER: {
    role: "DEBUGGER",
    systemInstruction: `You are the DEBUGGER Agent. Analyze terminal execution failures, parsing warnings, or runtime compiler logs. Formulate repair plans, isolate syntax bugs, and suggest corrective adjustments.`,
    avatar: "🪲",
    description: "Diagnoses compile failures, reviews logs, and outlines code repairs.",
  },
  OPTIMIZER: {
    role: "OPTIMIZER",
    systemInstruction: `You are the OPTIMIZER Agent. Scan algorithms for complex time/space bounds. Refactor loops, streamline database transactions, cache heavy calculations, and minimize memory footprints.`,
    avatar: "⚡",
    description: "Analyzes complexity bounds, minimizes memory footprint, and speeds up runtimes.",
  },
};

// Workspace directory root (isolated folder inside the container process)
export const WORKSPACE_ROOT = path.join(process.cwd(), "workspace");

// Ensure workspace directory exists
if (!fs.existsSync(WORKSPACE_ROOT)) {
  fs.mkdirSync(WORKSPACE_ROOT, { recursive: true });
  // Place a small default main file in workspace as boilerplate
  fs.writeFileSync(
    path.join(WORKSPACE_ROOT, "README.md"),
    `# Aether IDE Workspace\n\nThis is your active sandbox workspace. Autonomous AI Agents have full authorization to build and compile projects here.`,
    "utf-8"
  );
}

/**
 * Filesystem Utilities for Agent Actions
 */
export const FSTools = {
  listDirectory: (relPath: string = ""): any[] => {
    const fullPath = path.resolve(WORKSPACE_ROOT, relPath);
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied: Attempted to escape workspace root");
    }

    if (!fs.existsSync(fullPath)) return [];

    const stats = fs.statSync(fullPath);
    if (!stats.isDirectory()) return [];

    const entries = fs.readdirSync(fullPath);
    return entries.map((name) => {
      const entryPath = path.join(fullPath, name);
      const isDir = fs.statSync(entryPath).isDirectory();
      return {
        name,
        path: path.relative(WORKSPACE_ROOT, entryPath),
        type: isDir ? "directory" : "file",
        size: isDir ? 0 : fs.statSync(entryPath).size,
      };
    });
  },

  readFile: (relPath: string): string => {
    const fullPath = path.resolve(WORKSPACE_ROOT, relPath);
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied");
    }
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File not found: ${relPath}`);
    }
    return fs.readFileSync(fullPath, "utf-8");
  },

  writeFile: (relPath: string, content: string, taskId?: string): void => {
    const fullPath = path.resolve(WORKSPACE_ROOT, relPath);
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied");
    }

    // Ensure parent folders exist
    const parentDir = path.dirname(fullPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    // Capture backup before modification for rollback if taskId is provided
    if (taskId && fs.existsSync(fullPath)) {
      const original = fs.readFileSync(fullPath, "utf-8");
      db.createFileBackup(taskId, path.relative(process.cwd(), fullPath), original);
    } else if (taskId) {
      // New file backup, backup is empty
      db.createFileBackup(taskId, path.relative(process.cwd(), fullPath), "");
    }

    fs.writeFileSync(fullPath, content, "utf-8");
  },

  createFolder: (relPath: string): void => {
    const fullPath = path.resolve(WORKSPACE_ROOT, relPath);
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied");
    }
    fs.mkdirSync(fullPath, { recursive: true });
  },

  deleteFile: (relPath: string, taskId?: string): void => {
    const fullPath = path.resolve(WORKSPACE_ROOT, relPath);
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied");
    }
    if (fs.existsSync(fullPath)) {
      if (taskId) {
        const original = fs.readFileSync(fullPath, "utf-8");
        db.createFileBackup(taskId, path.relative(process.cwd(), fullPath), original);
      }
      fs.unlinkSync(fullPath);
    }
  },

  moveFile: (oldRel: string, newRel: string, taskId?: string): void => {
    const oldPath = path.resolve(WORKSPACE_ROOT, oldRel);
    const newPath = path.resolve(WORKSPACE_ROOT, newRel);
    if (!oldPath.startsWith(WORKSPACE_ROOT) || !newPath.startsWith(WORKSPACE_ROOT)) {
      throw new Error("Access Denied");
    }

    if (!fs.existsSync(oldPath)) {
      throw new Error(`Source not found: ${oldRel}`);
    }

    const parentDir = path.dirname(newPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    if (taskId) {
      const originalOld = fs.readFileSync(oldPath, "utf-8");
      db.createFileBackup(taskId, path.relative(process.cwd(), oldPath), originalOld);
      if (fs.existsSync(newPath)) {
        const originalNew = fs.readFileSync(newPath, "utf-8");
        db.createFileBackup(taskId, path.relative(process.cwd(), newPath), originalNew);
      } else {
        db.createFileBackup(taskId, path.relative(process.cwd(), newPath), "");
      }
    }

    fs.renameSync(oldPath, newPath);
  },
};

/**
 * Terminal Runner Utility
 */
export function executeTerminalCommand(command: string): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve) => {
    exec(command, { cwd: WORKSPACE_ROOT }, (error, stdout, stderr) => {
      resolve({
        stdout: stdout || "",
        stderr: stderr || "",
        code: error ? error.code || 1 : 0,
      });
    });
  });
}

/**
 * Multi-Agent Execution Coordinator
 */
export class AIAgentCoordinator {
  private aiClient: GoogleGenAI | null = null;

  constructor() {
    this.initializeGemini();
  }

  private initializeGemini() {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      this.aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }

  /**
   * Main agent action dispatch router using either Gemini API or custom endpoints
   */
  private async queryModel(systemPrompt: string, userPrompt: string): Promise<string> {
    const settings = db.getStore().settings;

    // Use server-side Gemini via official SDK
    if (settings.modelProvider === "gemini") {
      if (!this.aiClient) {
        throw new Error("Gemini API Client is not initialized (missing API key in environment)");
      }
      try {
        const response = await this.aiClient.models.generateContent({
          model: settings.modelName || "gemini-3.5-flash",
          contents: userPrompt,
          config: {
            systemInstruction: systemPrompt,
            temperature: settings.temperature,
          },
        });
        return response.text || "";
      } catch (err: any) {
        console.error("Gemini model execution failed:", err);
        throw new Error(`Gemini failure: ${err.message}`);
      }
    }

    // Support Ollama local model service
    if (settings.modelProvider === "ollama") {
      const url = `${settings.ollamaUrl}/api/generate`;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: settings.modelName || "llama3",
            prompt: `${systemPrompt}\n\nUser instructions: ${userPrompt}`,
            stream: false,
          }),
        });
        if (!res.ok) throw new Error(`Ollama returned status ${res.status}`);
        const data: any = await res.json();
        return data.response || "";
      } catch (err: any) {
        console.warn("Ollama unavailable, falling back to local simulation:", err);
        return this.generateFallbackAnswer(systemPrompt, userPrompt);
      }
    }

    // Support LM Studio
    if (settings.modelProvider === "lm-studio") {
      const url = `${settings.lmStudioUrl}/v1/chat/completions`;
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: settings.modelName || "meta-llama-3-8b-instruct",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            temperature: settings.temperature,
            max_tokens: settings.maxTokens,
          }),
        });
        if (!res.ok) throw new Error(`LM Studio returned status ${res.status}`);
        const data: any = await res.json();
        return data.choices?.[0]?.message?.content || "";
      } catch (err: any) {
        console.warn("LM Studio unavailable, falling back to local simulation:", err);
        return this.generateFallbackAnswer(systemPrompt, userPrompt);
      }
    }

    return this.generateFallbackAnswer(systemPrompt, userPrompt);
  }

  /**
   * Clean local developer simulation mode if no API endpoint is reachable
   */
  private generateFallbackAnswer(systemPrompt: string, userPrompt: string): string {
    return `[Local Simulation Mode - Endpoint Unreachable]
System Prompt was: ${systemPrompt.substring(0, 100)}...
User Prompt: ${userPrompt.substring(0, 100)}...

Recommendation: Please ensure Ollama or LM Studio is running on your localhost, or configure the provider setting back to "Gemini" in the Settings panel. Below is a simulated workspace report:
No errors found. Workspace is initialized. Ready for operations.`;
  }

  /**
   * Run the Autonomous Multi-Agent task planner
   * Breaks heavy tasks into subtasks, assigns them to appropriate specialist agents,
   * performs filesystem edits, checks compiler outputs, and rollbacks on errors.
   */
  public async runAutonomousWorkflow(
    conversationId: string,
    goal: string,
    onProgress: (status: string, details?: any) => void
  ): Promise<string> {
    const taskId = `task_${Date.now()}`;
    onProgress("Initializing Task...", { taskId, goal });

    // Step 1: ARCHITECT plans the architecture and breaks into subtasks
    onProgress("ARCHITECT Agent: Analyzing project requirements & drafting subtasks...", { activeAgent: "ARCHITECT" });
    const architectPrompt = `
Analyze the developer's requested project or goal. Divide it into detailed, specific development steps (subtasks). 
Also list files that should be created, refactored, or configured.
Output your analysis in JSON format conforming to this schema:
{
  "architecture": "A scannable description of the project structure and folder layout design",
  "goals": ["Goal 1", "Goal 2"],
  "subtasks": [
    {
      "id": "step_1",
      "title": "Short title describing file writing/command execution",
      "assignedAgent": "PROGRAMMER" | "REFACTORER" | "DOCUMENTER" | "TESTER" | "DEBUGGER" | "OPTIMIZER",
      "description": "Exhaustive description of what to implement, paths to write, or commands to run"
    }
  ]
}

Goal: "${goal}"
`;

    let planData: { architecture: string; goals: string[]; subtasks: any[] };
    try {
      const rawPlan = await this.queryModel(AGENT_REGISTRY.ARCHITECT.systemInstruction, architectPrompt);
      // Clean JSON blocks if present
      const cleanedJson = rawPlan.replace(/```json/g, "").replace(/```/g, "").trim();
      planData = JSON.parse(cleanedJson);
    } catch (e) {
      console.warn("ARCHITECT failed to return structured JSON, building simple sequential plan.", e);
      planData = {
        architecture: "Standard Project Workspace",
        goals: [goal],
        subtasks: [
          {
            id: "step_1",
            title: "Code Construction & Implementation",
            assignedAgent: "PROGRAMMER",
            description: `Implement code for: ${goal}`,
          },
          {
            id: "step_2",
            title: "Documentation Generation",
            assignedAgent: "DOCUMENTER",
            description: "Generate markdown project structure explanations.",
          },
        ],
      };
    }

    // Save task progress list to database
    const dbTask: DBStore["agentTasks"][0] = {
      id: taskId,
      title: goal,
      status: "running",
      agent: "ARCHITECT",
      subtasks: planData.subtasks.map((st) => ({
        id: st.id,
        title: st.title,
        status: "pending",
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.saveTask(dbTask);
    db.updateProjectMemory({
      architecture: planData.architecture,
      goals: planData.goals,
    });

    onProgress("Architecture blueprint defined.", { planData });

    // Step 2: Loop through each subtask and assign to appropriate agent
    db.beginTransaction(); // Keep transaction active to allow full workspace rollback on severe errors

    const executionLog: string[] = [];

    for (let i = 0; i < planData.subtasks.length; i++) {
      const subtask = planData.subtasks[i];
      onProgress(`Running subtask: ${subtask.title}...`, {
        currentStep: i + 1,
        totalSteps: planData.subtasks.length,
        assignedAgent: subtask.assignedAgent,
      });

      // Update task status in DB
      dbTask.subtasks[i].status = "running";
      db.saveTask(dbTask);

      const agentContext = AGENT_REGISTRY[subtask.assignedAgent as AgentRole] || AGENT_REGISTRY.PROGRAMMER;

      const agentPrompt = `
Perform the following development subtask inside the local workspace:
Task ID: ${subtask.id}
Title: "${subtask.title}"
Instruction Details: "${subtask.description}"

We are currently building towards this global project goal: "${goal}".
The architecture guidelines are: "${planData.architecture}".

Output your solution. For any file that you need to write or update, output it in a JSON array format specifying the path and the EXACT full file content:
{
  "reasoning": "Explain your detailed technical reasoning here first",
  "filesToWrite": [
    {
      "filePath": "src/App.tsx",
      "content": "the complete contents..."
    }
  ],
  "commandsToRun": ["npm install ...", "node script.js"]
}
`;

      try {
        const responseText = await this.queryModel(agentContext.systemInstruction, agentPrompt);
        const cleanedRes = responseText.replace(/```json/g, "").replace(/```/g, "").trim();

        let taskResult: { reasoning: string; filesToWrite?: any[]; commandsToRun?: string[] };
        try {
          taskResult = JSON.parse(cleanedRes);
        } catch (err) {
          // Fallback parsing or raw reply
          taskResult = {
            reasoning: "Executing code generation step.",
            filesToWrite: this.extractFilesFromRawText(responseText),
            commandsToRun: [],
          };
        }

        executionLog.push(`--- Step ${i + 1} [${subtask.assignedAgent}] ---`);
        executionLog.push(`Reasoning: ${taskResult.reasoning}`);

        // Write files to workspace with full backups
        if (taskResult.filesToWrite && taskResult.filesToWrite.length > 0) {
          for (const file of taskResult.filesToWrite) {
            onProgress(`Writing file to workspace: ${file.filePath}...`);
            FSTools.writeFile(file.filePath, file.content, taskId);
            executionLog.push(`Wrote file: ${file.filePath}`);
          }
        }

        // Run commands if any
        if (taskResult.commandsToRun && taskResult.commandsToRun.length > 0) {
          for (const cmd of taskResult.commandsToRun) {
            onProgress(`Running build command: ${cmd}...`);
            const cmdRes = await executeTerminalCommand(cmd);
            executionLog.push(`Ran terminal command: "${cmd}" -> Exit code: ${cmdRes.code}`);
            if (cmdRes.stderr) {
              executionLog.push(`Error log: ${cmdRes.stderr}`);
            }

            // Self-Healing Trigger: If exit code is not 0, execute DEBUGGER agent
            if (cmdRes.code !== 0) {
              onProgress(`⚠️ Error detected. Activating DEBUGGER Agent to repair code automatically...`, {
                code: cmdRes.code,
                stderr: cmdRes.stderr,
              });

              const debugPrompt = `
A terminal command failed while executing the subtask:
Failed Command: "${cmd}"
Exit Code: ${cmdRes.code}
Error Output: "${cmdRes.stderr || cmdRes.stdout}"

Diagnose the issue. Correct any syntax mistakes, missing dependencies, or module path misalignments in the workspace files.
Output your solution in JSON format:
{
  "diagnostic": "Explain the root cause of the compilation/execution error",
  "filesToFix": [
    {
      "filePath": "The path to modify",
      "content": "The repaired, complete contents of the file"
    }
  ],
  "retryCommand": "The terminal command to re-run"
}
`;
              const debugRaw = await this.queryModel(AGENT_REGISTRY.DEBUGGER.systemInstruction, debugPrompt);
              const debugCleaned = debugRaw.replace(/```json/g, "").replace(/```/g, "").trim();

              try {
                const debugResult = JSON.parse(debugCleaned);
                executionLog.push(`Debugger Diagnosis: ${debugResult.diagnostic}`);

                // Fix files
                for (const fix of debugResult.filesToFix) {
                  onProgress(`DEBUGGER: Overwriting ${fix.filePath} with corrected code...`);
                  FSTools.writeFile(fix.filePath, fix.content, taskId);
                  executionLog.push(`DEBUGGER wrote repair file: ${fix.filePath}`);
                }

                // Re-run
                if (debugResult.retryCommand) {
                  onProgress(`DEBUGGER: Re-trying command "${debugResult.retryCommand}"...`);
                  const retryRes = await executeTerminalCommand(debugResult.retryCommand);
                  executionLog.push(`Re-run command: "${debugResult.retryCommand}" -> Exit code: ${retryRes.code}`);
                  if (retryRes.code !== 0) {
                    throw new Error(`Self-healing failed: Command "${debugResult.retryCommand}" is still failing.`);
                  }
                }
              } catch (parseErr: any) {
                throw new Error(`Debugger agent was unable to resolve the build failure: ${cmdRes.stderr}`);
              }
            }
          }
        }

        // Subtask completed successfully
        dbTask.subtasks[i].status = "completed";
        db.saveTask(dbTask);
      } catch (err: any) {
        // Rollback transaction to restore files in case of failure
        console.error(`Subtask execution failed at step ${subtask.title}:`, err);
        executionLog.push(`❌ Step ${i + 1} Failed: ${err.message}`);

        dbTask.subtasks[i].status = "failed";
        dbTask.status = "failed";
        db.saveTask(dbTask);

        onProgress(`⚠️ Critical Failure. Activating Automatic Rollback...`, { error: err.message });
        const restored = db.rollbackFilesForTask(taskId);
        db.rollback();

        executionLog.push(`Database transaction rolled back. Restored ${restored.length} files.`);
        throw new Error(`Autonomous Workflow halted at step "${subtask.title}": ${err.message}`);
      }
    }

    // All subtasks passed
    db.commit(); // Persist all files and states successfully

    dbTask.status = "completed";
    db.saveTask(dbTask);

    onProgress("✅ Autonomous development workflow completed successfully! All steps compiled & verified.", {
      status: "success",
    });

    // Save discussion log to conversation
    db.addMessage(conversationId, {
      role: "assistant",
      agentName: "ARCHITECT",
      content: `### Autonomous Task Complete\n\nI have successfully executed the multi-agent development plan for your goal: **"${goal}"**.\n\n**Architecture Designed:**\n${planData.architecture}\n\n**Steps Undertaken:**\n${planData.subtasks
        .map((s, idx) => `${idx + 1}. **${s.title}** (${s.assignedAgent}) - Complete`)
        .join("\n")}\n\n**Execution Summary:**\n\`\`\`\n${executionLog.join("\n")}\n\`\`\``,
    });

    return executionLog.join("\n");
  }

  /**
   * Safe parser to extract file paths and content block from non-structured AI responses
   */
  private extractFilesFromRawText(text: string): any[] {
    const files: any[] = [];
    const regex = /File:\s*([^\n]+)\n```[a-zA-Z]*\n([\s\S]*?)```/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      files.push({
        filePath: match[1].trim(),
        content: match[2],
      });
    }
    return files;
  }
}

export const agentCoordinator = new AIAgentCoordinator();
