#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const Groq = require('groq-sdk');

// Configuration
const IGNORE_DIRS = ['node_modules', '.git', 'build', 'dist', 'out', 'coverage', 'public', 'assets', '.next', 'venv', '__pycache__'];
const VALID_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.html', '.css', '.scss', '.json', '.py', '.rb', '.go'];
const JS_RESOLVE_EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.css', '.scss'];
const MAX_FILE_SIZE = 250 * 1024; // 250 KB
const MAX_TOTAL_FILES = 150;
const MODEL = 'llama-3.3-70b-versatile';

// Read args
const targetDir = path.resolve(process.argv[2] || '.');

// Recursive file walker
function getFiles(dir, files = []) {
  if (files.length >= MAX_TOTAL_FILES) return files;

  let dirContents;
  try {
    dirContents = fs.readdirSync(dir).sort();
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

// Always use forward slashes in IDs so they match across Windows/macOS/Linux.
const toId = (absPath) => path.relative(targetDir, absPath).split(path.sep).join('/');

// ---------- Deterministic import graph ----------
// Imports are facts in the code, so we read them directly instead of asking the LLM to guess them.

function resolveJs(fromFile, spec, idSet) {
  if (!spec.startsWith('.') && !spec.startsWith('/')) return null; // package import, not a project file
  const base = spec.startsWith('/')
    ? path.join(targetDir, spec)
    : path.resolve(path.dirname(fromFile), spec);
  const candidates = [];
  for (const ext of JS_RESOLVE_EXTENSIONS) candidates.push(base + ext);
  for (const ext of JS_RESOLVE_EXTENSIONS.slice(1)) candidates.push(path.join(base, 'index' + ext));
  for (const c of candidates) {
    const id = toId(c);
    if (idSet.has(id)) return id;
  }
  return null;
}

function resolvePy(fromFile, module, idSet) {
  // Relative: ".", "..mod", ".pkg.mod"
  let baseDir;
  let rest = module;
  if (module.startsWith('.')) {
    const dots = module.match(/^\.+/)[0].length;
    baseDir = path.dirname(fromFile);
    for (let i = 1; i < dots; i++) baseDir = path.dirname(baseDir);
    rest = module.slice(dots);
  }
  const parts = rest ? rest.split('.') : [];
  const roots = baseDir ? [baseDir] : [path.dirname(fromFile), targetDir];
  for (const root of roots) {
    const p = path.join(root, ...parts);
    for (const c of [p + '.py', path.join(p, '__init__.py')]) {
      const id = toId(c);
      if (idSet.has(id)) return id;
    }
  }
  return null;
}

function extractImports(file, content, idSet) {
  const ext = path.extname(file);
  const found = new Set();
  const add = (id) => { if (id && id !== toId(file)) found.add(id); };

  if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'].includes(ext)) {
    const patterns = [
      /\bimport\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g,
      /\bexport\s+[^'"]*?\sfrom\s+['"]([^'"]+)['"]/g,
      /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
      /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    ];
    for (const re of patterns) {
      for (const m of content.matchAll(re)) add(resolveJs(file, m[1], idSet));
    }
  } else if (ext === '.py') {
    for (const m of content.matchAll(/^[ \t]*from[ \t]+([.\w]+)[ \t]+import[ \t]+(\([^)]*\)|[\w*, \t]+)/gm)) {
      const mod = m[1];
      const target = resolvePy(file, mod, idSet);
      if (target) add(target);
      // "from . import a, b" or "from pkg import submodule"
      for (const name of m[2].replace(/[()]/g, '').split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(n => n && n !== '*')) {
        const sub = mod.endsWith('.') ? mod + name : `${mod}.${name}`;
        add(resolvePy(file, sub, idSet));
      }
    }
    for (const m of content.matchAll(/^[ \t]*import[ \t]+([\w., \t]+)$/gm)) {
      for (const mod of m[1].split(',').map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) {
        add(resolvePy(file, mod, idSet));
      }
    }
  } else if (ext === '.html') {
    for (const m of content.matchAll(/<(?:script|img)\b[^>]*\bsrc=["']([^"'#?]+)["']/gi)) add(resolveJs(file, './' + m[1].replace(/^\.\//, ''), idSet));
    for (const m of content.matchAll(/<(?:link|a)\b[^>]*\bhref=["']([^"'#?]+)["']/gi)) {
      if (/^[a-z]+:/i.test(m[1])) continue; // external URL
      add(resolveJs(file, m[1].startsWith('/') ? m[1] : './' + m[1].replace(/^\.\//, ''), idSet));
    }
  } else if (ext === '.css' || ext === '.scss') {
    for (const m of content.matchAll(/@(?:import|use)\s+(?:url\()?['"]([^'"]+)['"]/g)) add(resolveJs(file, m[1], idSet));
  }
  return [...found];
}

// ---------- Skeleton for the LLM ----------
function skeletonOf(content) {
  return content.split('\n').filter(line => {
    const l = line.trim();
    return l.startsWith('import') ||
      l.startsWith('export') ||
      l.startsWith('from ') ||
      l.startsWith('def ') ||
      l.startsWith('class ') ||
      l.startsWith('@app.') ||
      l.startsWith('@router.') ||
      l.includes('require(') ||
      l.includes('fetch(') ||
      l.includes('axios') ||
      l.includes('function ') ||
      (l.includes('const ') && (l.includes('=>') || l.includes('use'))) ||
      l.includes('<a ') ||
      l.includes('href=');
  }).join('\n');
}

// ---------- Merge and validate ----------
function buildGraph(fileIds, importEdges, ai) {
  const idSet = new Set(fileIds);
  const aiNodes = new Map();
  for (const n of Array.isArray(ai.nodes) ? ai.nodes : []) {
    if (n && typeof n.id === 'string' && idSet.has(n.id)) aiNodes.set(n.id, n);
  }

  const clamp = (v, lo, hi, dflt) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : dflt);

  // Every scanned file becomes a node, even if the LLM skipped it.
  const nodes = fileIds.map(id => {
    const n = aiNodes.get(id) || {};
    return {
      id,
      name: typeof n.name === 'string' && n.name.trim() ? n.name.trim() : path.basename(id),
      group: typeof n.group === 'string' && n.group.trim() ? n.group.trim() : 'Unclassified',
      tier: Math.round(clamp(n.tier, 0, 5, 2)),
      value: clamp(n.value, 1, 20, 5),
    };
  });

  const key = (s, t) => `${s}\u0000${t}`;
  const aiLabels = new Map();
  const aiOnly = [];
  let dropped = 0;
  for (const l of Array.isArray(ai.links) ? ai.links : []) {
    if (!l || !idSet.has(l.source) || !idSet.has(l.target) || l.source === l.target) {
      dropped++;
      continue;
    }
    const label = typeof l.label === 'string' && l.label.trim() ? l.label.trim() : 'flows to';
    aiLabels.set(key(l.source, l.target), label);
    aiOnly.push({ source: l.source, target: l.target, label });
  }

  const links = [];
  const seen = new Set();
  // 1. Import edges are ground truth. Direction: the imported file feeds the importing file.
  for (const { from, to } of importEdges) {
    const k = key(to, from);
    if (seen.has(k)) continue;
    seen.add(k);
    links.push({ source: to, target: from, label: aiLabels.get(k) || aiLabels.get(key(from, to)) || 'imported by', inferred: false });
  }
  // 2. Extra edges the LLM inferred (fetch calls, page links, etc.), marked as inferred.
  for (const l of aiOnly) {
    const k = key(l.source, l.target);
    if (seen.has(k) || seen.has(key(l.target, l.source))) continue;
    seen.add(k);
    links.push({ ...l, inferred: true });
  }

  return { nodes, links, dropped };
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first !== -1 && last > first) return JSON.parse(text.substring(first, last + 1));
    throw e;
  }
}

function openInBrowser(filePath) {
  let cmd;
  let args;
  if (process.platform === 'win32') {
    cmd = 'cmd';
    args = ['/c', 'start', '""', filePath]; // "" is the window title that `start` expects
  } else if (process.platform === 'darwin') {
    cmd = 'open';
    args = [filePath];
  } else {
    cmd = 'xdg-open';
    args = [filePath];
  }
  try {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsVerbatimArguments: process.platform === 'win32' });
    child.on('error', () => console.log(`Open ${filePath} in your browser to view the map.`));
    child.unref();
  } catch (e) {
    console.log(`Open ${filePath} in your browser to view the map.`);
  }
}

async function analyzeCode() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error('Error: GROQ_API_KEY environment variable is not set.');
    console.log('Usage: Set GROQ_API_KEY and run `node codescape.js <path-to-project>`');
    process.exit(1);
  }
  const groq = new Groq({ apiKey });

  console.log(`\n🔍 Scanning directory: ${targetDir}`);
  const files = getFiles(targetDir);
  console.log(`Found ${files.length} relevant files (capped at ${MAX_TOTAL_FILES}).`);

  if (files.length === 0) {
    console.log('No valid files found to analyze.');
    process.exit(0);
  }

  const fileIds = files.map(toId);
  const idSet = new Set(fileIds);

  console.log('Reading files and resolving imports...');
  let codeContext = '';
  const importEdges = [];
  for (const file of files) {
    let content;
    try {
      content = fs.readFileSync(file, 'utf-8');
    } catch (e) {
      continue;
    }
    const id = toId(file);
    for (const target of extractImports(file, content, idSet)) importEdges.push({ from: id, to: target });
    codeContext += `\n\n--- FILE: ${id} ---\n${skeletonOf(content) || '(no imports/exports detected)'}\n`;
  }
  console.log(`Found ${importEdges.length} import edges in the code.`);

  const importList = importEdges.map(e => `- ${e.to} -> ${e.from}`).join('\n') || '(none found)';

  const prompt = `
You are an expert System Architect. Classify the files of this codebase and describe how data flows between them.

These dependency edges were read directly from import statements and are CERTAIN.
Each line is "provider -> consumer":
${importList}

Return a JSON object with:
- "nodes": one entry per file, using EXACTLY these ids: ${JSON.stringify(fileIds)}
  - "id": the file path (exactly as listed)
  - "name": short readable name
  - "group": functional category (e.g. "Ingestion", "Processing", "Storage", "UI", "Utility", "Config")
  - "tier": integer 0-5, where 0 is the data source/entry and 5 is the final output/UI
  - "value": importance/complexity, 1-20
- "links": a short verb label for each certain edge above (e.g. "provides models to", "renders"), using the same
  provider as "source" and consumer as "target". You MAY add a few extra links that are clearly implied by the code
  but not by imports (an HTTP fetch to a backend route, a page link). Only use ids from the list.

Codebase skeleton:
${codeContext}
`;

  console.log('🧠 Sending architecture to Groq for classification...');

  let ai = { nodes: [], links: [] };
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: 'You reply with a single JSON object and nothing else.' },
        { role: 'user', content: prompt },
      ],
      model: MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });
    ai = parseJson(chatCompletion.choices[0]?.message?.content || '{}');
  } catch (error) {
    console.error('⚠️  AI analysis failed, drawing the import graph only:', error.message || error);
  }

  const graph = buildGraph(fileIds, importEdges, ai);
  const inferred = graph.links.filter(l => l.inferred).length;
  console.log(`✅ Map ready: ${graph.nodes.length} nodes, ${graph.links.length - inferred} import links, ${inferred} AI-inferred links.`);
  if (graph.dropped) console.log(`   Dropped ${graph.dropped} AI links that pointed to files that don't exist.`);

  const outputPath = path.join(__dirname, 'viewer', 'architecture.js');
  const { dropped, ...data } = graph;
  fs.writeFileSync(outputPath, `window.architectureData = ${JSON.stringify(data, null, 2)};`);
  console.log(`\n🗺️ Architecture map saved to: ${outputPath}`);

  console.log('🚀 Launching CodeScape 3D viewer...');
  openInBrowser(path.join(__dirname, 'viewer', 'index.html'));
}

if (require.main === module) {
  analyzeCode();
}

module.exports = { extractImports, buildGraph, resolveJs, resolvePy };
