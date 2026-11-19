# Startup Guide 🚀

Follow these instructions to get CodeScape 3D up and running on your local machine.

## Prerequisites
Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher recommended)
- A [Groq API Key](https://console.groq.com/keys)

## 1. Installation

First, navigate to the project directory and install the necessary dependencies:

```bash
npm install
```

*(This will install the `groq-sdk` as defined in the `package.json`)*

## 2. Configuration

You need to set your Groq API key as an environment variable so the CLI tool can authenticate with the AI engine.

**On Windows (Command Prompt):**
```cmd
set GROQ_API_KEY=your_actual_api_key_here
```

**On Windows (PowerShell):**
```powershell
$env:GROQ_API_KEY="your_actual_api_key_here"
```

**On macOS/Linux:**
```bash
export GROQ_API_KEY="your_actual_api_key_here"
```

## 3. Usage

To analyze a codebase and launch the 3D viewer, run the `codescape.js` script and pass the path to the directory you want to analyze. 

If you want to analyze the CodeScape project itself (or the current directory):
```bash
node codescape.js .
```

If you want to analyze a different project:
```bash
node codescape.js path/to/your/other/project
```

### What happens next?
1. **Scanning:** The tool will scan the directory (skipping `node_modules`, `.git`, etc.) and collect up to 150 relevant files.
2. **Analysis:** It resolves the import graph from the code, then sends a structural skeleton plus those edges to Groq, which groups the files and labels the links.
3. **Visualization:** Once the AI finishes mapping the architecture, it saves the data to `viewer/architecture.js` and automatically opens the 3D Viewer in your default web browser!

## 4. Controls in the 3D Viewer
- **Scroll:** Zoom in and out.
- **Left-Click & Drag:** Rotate the 3D graph.
- **Right-Click & Drag:** Pan across the view.
- **Click Node:** Focus the camera on a specific module and view its details in the sidebar.
- **Click Background:** Close the sidebar.
