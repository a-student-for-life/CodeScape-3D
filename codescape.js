#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const Groq = require('groq-sdk');
const { exec } = require('child_process');

// Configuration
const IGNORE_DIRS = ['node_modules', '.git', 'build', 'dist', 'out', 'coverage', 'public', 'assets', '.next', 'venv', '__pycache__'];
const VALID_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.scss', '.json', '.py', '.rb', '.go'];
const MAX_FILE_SIZE = 250 * 1024; // 250 KB
const MAX_TOTAL_FILES = 150;

// Read args
const targetDir = process.argv[2] || '.';
const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  console.error("Error: GROQ_API_KEY environment variable is not set.");
  console.log("Usage: Set GROQ_API_KEY and run `node codescape.js <path-to-project>`");
  process.exit(1);
}

const groq = new Groq({ apiKey: apiKey });

// Recursive file walker
function getFiles(dir, files = []) {
  if (files.length >= MAX_TOTAL_FILES) return files;
  
  let dirContents;
  try {
    dirContents = fs.readdirSync(dir);
  } catch (e) {
    return files;
  }

  for (const item of dirContents) {
    if (files.length >= MAX_TOTAL_FILES) break;
    
    const fullPath = path.join(dir, item);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch (e) {
      continue;
    }

    if (stat.isDirectory()) {
      if (!IGNORE_DIRS.includes(item) && !item.startsWith('.')) {
        getFiles(fullPath, files);
      }
    } else {
      const ext = path.extname(item);
      if (VALID_EXTENSIONS.includes(ext) && stat.size <= MAX_FILE_SIZE) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

async function analyzeCode() {
  console.log(`\n🔍 Scanning directory: ${path.resolve(targetDir)}`);
  const files = getFiles(targetDir);
  console.log(`Found ${files.length} relevant files (capped at ${MAX_TOTAL_FILES}).`);

  if (files.length === 0) {
    console.log("No valid files found to analyze.");
    process.exit(0);
  }

  console.log(`Reading file contents...`);
  let codeContext = "";
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8');
    const relPath = path.relative(targetDir, file);
    
    // STRATEGY: Only extract architectural "skeleton" to save tokens
    const lines = content.split('\n');
    const skeleton = lines.filter(line => {
      const l = line.trim();
      return l.startsWith('import') || 
             l.startsWith('export') || 
             l.includes('require(') || 
             l.includes('fetch(') || 
             l.includes('axios') ||
             l.includes('function ') ||
             l.includes('const ') && (l.includes('=>') || l.includes('use')) ||
             l.includes('<a ') ||
             l.includes('href=');
    }).join('\n');

    codeContext += `\n\n--- FILE: ${relPath} ---\n${skeleton || "(no imports/exports detected)"}\n`;
  }

  console.log(`🧠 Sending architecture to Groq for deep spatial analysis...`);
  
  const prompt = `
You are an expert System Architect. Analyze this codebase and map its internal data flow.
Your goal is to extract a high-fidelity Graph of how files interact.

Rules for nodes:
- "id": The relative file path.
- "name": The filename or component name.
- "group": The functional category (e.g., "Ingestion", "Processing", "Storage", "UI", "Utility").
- "tier": (0-5) Where 0 is the data source/entry and 5 is the final output/UI. This is CRITICAL for the layout.
- "value": Importance/complexity (1-20).

Rules for links:
- "source" & "target": The IDs of the nodes.
- "label": Short verb describing the data flow (e.g., "fetches", "transforms", "renders").

Codebase context:
${codeContext}

Analyze the data pipeline flow and output RAW JSON:
{
  "nodes": [
    { "id": "...", "name": "...", "group": "...", "tier": 0, "value": 10 }
  ],
  "links": [
    { "source": "...", "target": "...", "label": "..." }
  ]
}
`;

  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile', 
      temperature: 0.1 
    });
    
    const responseText = chatCompletion.choices[0]?.message?.content || "";
    
    // STRATEGY: Aggressively extract only the JSON object
    let jsonStr = responseText.trim();
    const firstBrace = jsonStr.indexOf('{');
    const lastBrace = jsonStr.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      jsonStr = jsonStr.substring(firstBrace, lastBrace + 1);
    }
    
    const parsedJSON = JSON.parse(jsonStr);
    
    console.log(`✅ AI Analysis complete. Found ${parsedJSON.nodes.length} nodes and ${parsedJSON.links.length} links.`);
    
    const outputPath = path.join(__dirname, 'viewer', 'architecture.js');
    fs.writeFileSync(outputPath, `window.architectureData = ${JSON.stringify(parsedJSON, null, 2)};`);
    
    console.log(`\n🗺️ Architecture map saved to: ${outputPath}`);
    
    const viewerPath = path.join(__dirname, 'viewer', 'index.html');
    const startCmd = process.platform === 'win32' ? 'start' : (process.platform === 'darwin' ? 'open' : 'xdg-open');
    console.log(`🚀 Launching CodeScape 3D viewer...`);
    exec(`${startCmd} "" "${viewerPath}"`);
    
  } catch (error) {
    console.error("Error during AI analysis:", error);
  }
}

analyzeCode();