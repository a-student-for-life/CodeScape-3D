# CodeScape 3D 🌌

**AI-Powered Architectural Mapping**

CodeScape is an AI-powered system designed to bridge the gap between sequential language processing and spatial reasoning in software development. It extracts structural code skeletons (imports, exports, API calls) and leverages a Large Language Model (Llama 3.3 via Groq) to map out your codebase's architecture. It then translates this semantic understanding into an interactive, 3D visualization.

## The Problem
When diving into large, complex codebases, understanding the overarching architecture is a massive challenge. Traditional tools and LLMs parse code as flat text, making it incredibly difficult to visually and spatially grasp how hundreds of files interact. CodeScape solves this by transforming linear text into an explorable spatial map.

## Features
- 🔗 **Exact dependency graph:** Import statements are read straight from the code (JS/TS `import`/`require`, Python `import`/`from ... import`, HTML `<script>`/`<link>`/`<a>`, CSS `@import`), so every import edge on the map is real.
- 🧠 **AI classification:** The LLM groups files by role (UI, Storage, Processing, ...), ranks them into pipeline tiers and labels each edge. It may also add links that imports can't show, such as a frontend `fetch` to a backend route. These are drawn in red and marked "Inferred by AI".
- 🛡️ **Validated output:** Every file becomes a node even if the LLM skips it, and AI links that point to files that don't exist are dropped. If the AI call fails, you still get the import graph.
- 🌌 **3D Spatial Reasoning:** The graph is laid out in 3D with `3d-force-graph` and `Three.js`, flowing left to right by tier.

## How it Works
1. **The Analyzer (`codescape.js`):** A Node.js CLI that scans a target directory (up to 150 files, skipping `node_modules`, build output and hidden folders), resolves imports between project files, and sends a code skeleton plus the known edges to Groq (Llama 3.3 70B, JSON mode).
2. **The 3D Viewer (`viewer/index.html`):** Opens the generated `viewer/architecture.js` as an interactive, physics-based 3D map. Grey links come from imports; red links were inferred by the AI.

## Tech Stack
- **CLI/Analyzer:** Node.js
- **AI Engine:** Groq SDK (Llama-3.3-70b-versatile)
- **3D Visualization:** `3d-force-graph`, `Three.js`, HTML/CSS/JS

## Getting Started
Please see [startup.md](startup.md) for detailed instructions on how to install, configure, and run CodeScape 3D.
