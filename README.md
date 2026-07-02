# Aether AI IDE: High-Performance Autonomous Development Environment

Aether AI IDE is a production-ready, commercial-grade, full-stack desktop and web IDE inspired by the ergonomics of Visual Studio and Visual Studio Code, integrated with a local multi-agent autonomous AI system capable of full software project engineering, self-healing, compilation testing, and workspace memory retention.

---

## Technical Architecture Overview

Aether AI IDE implements **Clean Architecture** patterns separated into three distinct layers to ensure plugin capability, scalability, and 100% loose coupling.

```
       +-------------------------------------------------------------+
       |                         USER INTERFACE                      |
       |                (React + Monaco Editor + Tailwind v4)        |
       +------------------------------+------------------------------+
                                      |
                                      v [HTTP REST / Server Sent Events]
       +-------------------------------------------------------------+
       |                       APPLICATION SERVICES                  |
       |   (Express Endpoint Routers + Multi-Agent Orchestrator)     |
       +------------------------------+------------------------------+
                                      |
                                      v [Filesystem I/O, child_process, db_store]
       +-------------------------------------------------------------+
       |                      INFRASTRUCTURE LAYER                   |
       |  (Node.js child_process Shell, Git Binaries, JSON/SQLite DB)|
       +-------------------------------------------------------------+
```

### The Specialist Multi-Agent System

Rather than relying on a single monolith model invocation, Aether utilizes a **Multi-Agent Collaborative Network**. Each specialist agent handles distinct stages of the goal:

1. **ARCHITECT**: Scans workspace dependencies, establishes layout standards (SOLID, MVC), structures database Schemas, and breaks the user's macro project goal into sequential, granular development steps (subtasks).
2. **PROGRAMMER**: Consumes the Architect's instructions. Generates full-source files, packages, and code routines. Never writes placeholders or stubs.
3. **REFACTORER**: Audits written files to ensure clean architectures, DRY alignment, and modular separations.
4. **TESTER**: Inspects generated functions and sets up unit or integration tests (using Vitest, Jest, PyTest, JUnit, etc.).
5. **DEBUGGER (Self-Healing Loop)**: If a build or compiler command fails during execution, the Debugger agent is spawned with the compiler stderr output. It diagnoses syntax errors, corrects file misalignments, and triggers a retry loop (up to 3 times) until build success is attained.
6. **DOCUMENTER**: Automatically generates comprehensive manuals, Markdown explanations, and API listings.
7. **OPTIMIZER**: Runs algorithmic runtime reviews, caching processes, and database transaction streamlining.

---

## Detailed Architectural Diagrams

### 1. Collaborative Autonomous Task Workflow (UML Sequence Diagram)

```
Developer         Aether Orchestrator        ARCHITECT            PROGRAMMER            DEBUGGER
   |                     |                       |                    |                     |
   |--- [Goal Prompt]--->|                       |                    |                     |
   |                     |--- [Draft Plan]------>|                    |                     |
   |                     |<-- [Subtasks JSON]----|                    |                     |
   |                     |                                            |                     |
   |                     |------------- [Execute step i]------------->|                     |
   |                     |<------------ [File written]----------------|                     |
   |                     |                                                                  |
   |                     |--- [Verify build / execute compiler] --------------------------->|
   |                     |                                                                  |
   |                     |      [Build fails: stderr details]                               |
   |                     |----------------------------------------------------------------->|
   |                     |<----------- [File corrections]-----------------------------------|
   |                     |                                                                  |
   |                     |--- [Re-verify compilation: PASS] ------------------------------->|
   |                     |                                                                  |
   |<-- [Complete!] -----|                                                                  |
```

### 2. Relational Persistence Layout (UML Database Diagram)

```
  +----------------------+      +----------------------+      +----------------------+
  |       SETTINGS       |      |    CONVERSATIONS     |      |     AGENT TASKS      |
  +----------------------+      +----------------------+      +----------------------+
  | theme: string        |      | id: string (PK)      |      | id: string (PK)      |
  | modelProvider: string|      | title: string        |      | title: string        |
  | modelName: string    |      | createdAt: string    |      | status: string       |
  | ollamaUrl: string    |      +-----------+----------+      | agent: string        |
  | lmStudioUrl: string  |                  |                 | createdAt: string    |
  | temperature: number  |                  | 1               +-----------+----------+
  | maxTokens: number    |                  |                             |
  +----------------------+                  |                             | 1
                                            |                             |
                                            | N                           | N
                                +-----------v----------+      +-----------v----------+
                                |  SESSION MESSAGES    |      |    TASK SUBTASKS     |
                                +----------------------+      +----------------------+
                                | id: string (PK)      |      | id: string (PK)      |
                                | role: string         |      | title: string        |
                                | content: string      |      | status: string       |
                                | timestamp: string    |      +----------------------+
                                | reasoning: string    |
                                | toolsUsed: JSON      |
                                +----------------------+
```

---

## User Manual & Guide

### 1. Exploring the Workspace
- **Filesystem Tree**: Click on items in the left **Explorer** sidebar to open them as tabs in the center workspace. Hover over files to reveal **Rename** and **Delete** buttons. Use the **New File** and **New Folder** header buttons to construct scaffolding.
- **Global Search**: Type a substring into the **Search Panel** to scan all files in the workspace. Enter a replace term and click **Replace All** to automate modifications.

### 2. Writing Code in the Monaco Editor
- Enjoy professional VS Code autocomplete, syntax highlighting, code folding, error underlines, multiple cursors (hold `Alt` while clicking), and an interactive minimap.
- Use **Ctrl + S** inside the editor to immediately persist code blocks to disk.

### 3. Activating Autonomous Multi-Agent AI
- Open the **AI Agent** left sidebar panel.
- Select your primary specialist (e.g., ARCHITECT or PROGRAMMER) and define your goal.
- Click **Launch Agent System**. The orchestrator will model steps in real-time, displaying a subtask checklist at the bottom of the screen. Watch as files are written, compiler checks run, and self-healing fixes are executed!

### 4. Direct Shell Terminal Control
- Open the bottom drawer and select **Interactive Terminal**.
- Execute normal system instructions in the workspace sandbox.

---

## Developer Manual

### 1. Adding a Custom Specialist Agent
To define a new specialist role, open `/server/agent.ts` and append to the `AGENT_REGISTRY` mapping:

```typescript
MY_AGENT: {
  role: "MY_AGENT",
  systemInstruction: "You are the specialist agent for ...",
  avatar: "🛡️",
  description: "Handles specialized actions..."
}
```

### 2. Integration of Local LLMs
- **Ollama**: Run Ollama locally on your system using `ollama serve`. In the IDE Settings Panel, set your provider to `ollama` and Model Name to your pulled model (e.g., `llama3` or `codegemma`). Ensure cross-origins requests are enabled on your server.
- **LM Studio**: Launch LM Studio, toggle the local server active on port 1234, configure provider to `lm-studio`, and click save.

---

## Installation Guide

### Running in Fullstack Web Dev Environment
1. Clone the workspace files.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Boot the development servers (bridges client HMR and Express backend):
   ```bash
   npm run dev
   ```
4. Access the IDE at `http://localhost:3000`.

### Building For Desktop Deployment (Electron Packaging)
To wrap Aether AI IDE as a standalone executable:
1. Install Electron packaging tools:
   ```bash
   npm install -D electron electron-packager
   ```
2. Configure your Electron entry point routing to connect to our Express server port or bundle client statics directly.
3. Build client statics:
   ```bash
   npm run build
   ```
4. Package native builds:
   ```bash
   npx electron-packager . AetherIDE --platform=darwin --arch=x64 --out=release
   ```
