# CodeScape 3D 🌌

**AI-Powered Architectural Mapping**

CodeScape is an AI-powered system designed to bridge the gap between sequential language processing and spatial reasoning in software development. It extracts structural code skeletons (imports, exports, API calls) and leverages a Large Language Model (Llama 3.3 via Groq) to map out your codebase's architecture. It then translates this semantic understanding into an interactive, 3D visualization.

## The Problem
When diving into large, complex codebases, understanding the overarching architecture is a massive challenge. Traditional tools and LLMs parse code as flat text, making it incredibly difficult to visually and spatially grasp how hundreds of files interact. CodeScape solves this by transforming linear text into an explorable spatial map.

## Features
- 🧠 **AI-Powered Semantic Parsing:** Uses LLMs to infer relationships that traditional deterministic parsers might miss.
- 🏗️ **Automated Classification & Tiering:** Groups files functionally (e.g., UI, Storage, Processing) and ranks them within a pipeline flow.
- 🕸️ **Structural Graph Generation:** Forces the LLM to output a strictly structured topological representation of your codebase.
- 🌌 **3D Spatial Reasoning:** Translates the AI's textual analysis into a 3D spatial layout using `3d-force-graph` and `Three.js` that you can naturally explore.

## How it Works
1. **The Analyzer (`codescape.js`):** A Node.js CLI tool that recursively scans a target directory, filtering out irrelevant folders. It extracts the structural skeleton of your code to save tokens and prompts the Groq AI engine.
2. **The 3D Viewer:** A web-based interface that takes the AI-generated JSON graph and renders an interactive, physics-based 3D visualization of your pipeline.

## Tech Stack
- **CLI/Analyzer:** Node.js
- **AI Engine:** Groq SDK (Llama-3.3-70b-versatile)
- **3D Visualization:** `3d-force-graph`, `Three.js`, HTML/CSS/JS

## Getting Started
Please see [startup.md](startup.md) for detailed instructions on how to install, configure, and run CodeScape 3D.
