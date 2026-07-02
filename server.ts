import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { db } from "./server/db.js";
import { FSTools, executeTerminalCommand, agentCoordinator, WORKSPACE_ROOT } from "./server/agent.js";

/**
 * Aether AI IDE - Custom Fullstack Express Server
 * Handles file system APIs, terminal execution, git automation, persistence,
 * and the autonomous multi-agent AI system. Bridges Vite in development mode.
 */

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON and URL-encoded bodies
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  console.log(`Initializing workspace directories at: ${WORKSPACE_ROOT}`);

  // ==========================================
  // 1. DATABASE & CONFIGURATION ENDPOINTS
  // ==========================================

  app.get("/api/db/store", (req, res) => {
    res.json(db.getStore());
  });

  app.post("/api/db/settings", (req, res) => {
    try {
      db.updateSettings(req.body);
      res.json({ success: true, settings: db.getStore().settings });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/db/conversations", (req, res) => {
    res.json(db.getStore().conversations);
  });

  app.post("/api/db/conversations", (req, res) => {
    try {
      const { title } = req.body;
      const id = db.createConversation(title || "New Coding Session");
      res.json({ success: true, id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/db/conversations/:id", (req, res) => {
    try {
      db.deleteConversation(req.params.id);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/db/conversations/:id/messages", (req, res) => {
    try {
      const { role, content, agentName, reasoning, toolsUsed } = req.body;
      const msg = db.addMessage(req.params.id, {
        role,
        content,
        agentName,
        reasoning,
        toolsUsed,
      });
      res.json({ success: true, message: msg });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/db/tasks", (req, res) => {
    res.json(db.getTasks());
  });

  app.post("/api/db/tasks/clear", (req, res) => {
    db.clearTaskLogs();
    res.json({ success: true });
  });

  // ==========================================
  // 2. FILE SYSTEM OPERATIONS ENDPOINTS
  // ==========================================

  app.get("/api/fs/list", (req, res) => {
    try {
      const relPath = (req.query.path as string) || "";
      const list = FSTools.listDirectory(relPath);
      res.json({ success: true, list });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/fs/read", (req, res) => {
    try {
      const filePath = req.query.path as string;
      if (!filePath) {
        return res.status(400).json({ error: "Missing path parameter" });
      }
      const content = FSTools.readFile(filePath);
      res.json({ success: true, content });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/fs/write", (req, res) => {
    try {
      const { path: filePath, content } = req.body;
      if (!filePath) {
        return res.status(400).json({ error: "Missing path parameter" });
      }
      FSTools.writeFile(filePath, content || "");
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/fs/folder", (req, res) => {
    try {
      const { path: folderPath } = req.body;
      if (!folderPath) {
        return res.status(400).json({ error: "Missing path parameter" });
      }
      FSTools.createFolder(folderPath);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/fs/delete", (req, res) => {
    try {
      const { path: filePath } = req.body;
      if (!filePath) {
        return res.status(400).json({ error: "Missing path" });
      }
      FSTools.deleteFile(filePath);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/fs/move", (req, res) => {
    try {
      const { oldPath, newPath } = req.body;
      if (!oldPath || !newPath) {
        return res.status(400).json({ error: "Missing parameters" });
      }
      FSTools.moveFile(oldPath, newPath);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // 3. TERMINAL RUNNER ENDPOINTS
  // ==========================================

  app.post("/api/terminal/run", async (req, res) => {
    try {
      const { command } = req.body;
      if (!command) {
        return res.status(400).json({ error: "Missing command" });
      }
      const result = await executeTerminalCommand(command);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // 4. GIT INTEGRATION ENDPOINTS
  // ==========================================

  app.get("/api/git/status", async (req, res) => {
    try {
      // Check if git is initialized
      const isGit = fs.existsSync(path.join(WORKSPACE_ROOT, ".git"));
      if (!isGit) {
        return res.json({
          initialized: false,
          branch: "main (uninitialized)",
          changes: [],
        });
      }

      const branchRes = await executeTerminalCommand("git branch --show-current");
      const statusRes = await executeTerminalCommand("git status --porcelain");

      const changes = statusRes.stdout
        .split("\n")
        .filter((l) => l.trim())
        .map((line) => {
          const code = line.substring(0, 2);
          const file = line.substring(3);
          let type: "modified" | "untracked" | "deleted" | "added" = "modified";
          if (code.includes("?")) type = "untracked";
          if (code.includes("D")) type = "deleted";
          if (code.includes("A")) type = "added";
          return { file, type };
        });

      res.json({
        initialized: true,
        branch: branchRes.stdout.trim() || "main",
        changes,
      });
    } catch (err: any) {
      res.json({ initialized: false, branch: "error", error: err.message, changes: [] });
    }
  });

  app.post("/api/git/init", async (req, res) => {
    try {
      await executeTerminalCommand("git init");
      await executeTerminalCommand("git config user.name 'Aether Agent'");
      await executeTerminalCommand("git config user.email 'agent@aether.local'");
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/git/commit", async (req, res) => {
    try {
      const { message } = req.body;
      await executeTerminalCommand("git add .");
      const result = await executeTerminalCommand(`git commit -m "${message || "Update from Aether IDE"}"`);
      res.json({ success: true, output: result.stdout });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/git/branch", async (req, res) => {
    try {
      const { name } = req.body;
      const result = await executeTerminalCommand(`git checkout -b ${name}`);
      res.json({ success: true, output: result.stdout || result.stderr });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // 5. AUTONOMOUS AGENT RUNNER ENDPOINT
  // ==========================================

  app.post("/api/ai/agent/run", async (req, res) => {
    try {
      const { conversationId, goal } = req.body;
      if (!conversationId || !goal) {
        return res.status(400).json({ error: "Missing conversationId or goal parameter" });
      }

      // We will perform a clean synchronous orchestration or return stream updates.
      // For Express response, we will respond with SSE (Server Sent Events) so the IDE can stream subtask stages real-time!
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const sendUpdate = (status: string, details: any = {}) => {
        res.write(`data: ${JSON.stringify({ status, details })}\n\n`);
      };

      try {
        const log = await agentCoordinator.runAutonomousWorkflow(conversationId, goal, (status, details) => {
          sendUpdate(status, details);
        });
        res.write(`data: ${JSON.stringify({ complete: true, log })}\n\n`);
        res.end();
      } catch (workflowErr: any) {
        res.write(`data: ${JSON.stringify({ error: workflowErr.message })}\n\n`);
        res.end();
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // 6. VITE MIDDLEWARE / STATIC SERVING
  // ==========================================

  if (process.env.NODE_ENV !== "production") {
    console.log("Loading Vite Dev Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving Production Static Build files...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Aether Server listening on port ${PORT}`);
    console.log(`Platform URL available for proxying.`);
  });
}

startServer();
