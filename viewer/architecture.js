window.architectureData = {
  "nodes": [
    {
      "id": "archive/metadata/Creative Commons Attribution-Share Alike.html",
      "name": "License",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "database.py",
      "name": "Database",
      "group": "Storage",
      "tier": 2,
      "value": 10
    },
    {
      "id": "frontend/eslint.config.js",
      "name": "ESLint Config",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "frontend/index.html",
      "name": "Index HTML",
      "group": "UI",
      "tier": 4,
      "value": 5
    },
    {
      "id": "frontend/package-lock.json",
      "name": "Package Lock",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "frontend/package.json",
      "name": "Package JSON",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "frontend/src/App.css",
      "name": "App CSS",
      "group": "UI",
      "tier": 3,
      "value": 2
    },
    {
      "id": "frontend/src/App.jsx",
      "name": "App",
      "group": "UI",
      "tier": 4,
      "value": 15
    },
    {
      "id": "frontend/src/index.css",
      "name": "Index CSS",
      "group": "UI",
      "tier": 3,
      "value": 2
    },
    {
      "id": "frontend/src/main.jsx",
      "name": "Main",
      "group": "UI",
      "tier": 4,
      "value": 10
    },
    {
      "id": "frontend/src/Map.jsx",
      "name": "Map",
      "group": "UI",
      "tier": 4,
      "value": 12
    },
    {
      "id": "frontend/vite.config.js",
      "name": "Vite Config",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "main.py",
      "name": "Main",
      "group": "Ingestion",
      "tier": 1,
      "value": 8
    },
    {
      "id": "ml_logic.py",
      "name": "ML Logic",
      "group": "Processing",
      "tier": 2,
      "value": 12
    },
    {
      "id": "models.py",
      "name": "Models",
      "group": "Processing",
      "tier": 2,
      "value": 10
    },
    {
      "id": "node_ingestor/listener.js",
      "name": "Listener",
      "group": "Ingestion",
      "tier": 1,
      "value": 8
    },
    {
      "id": "node_ingestor/package-lock.json",
      "name": "Package Lock",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "node_ingestor/package.json",
      "name": "Package JSON",
      "group": "Utility",
      "tier": 0,
      "value": 1
    },
    {
      "id": "notifications.py",
      "name": "Notifications",
      "group": "Utility",
      "tier": 3,
      "value": 5
    },
    {
      "id": "run.py",
      "name": "Run",
      "group": "Ingestion",
      "tier": 1,
      "value": 8
    },
    {
      "id": "satellite.py",
      "name": "Satellite",
      "group": "Ingestion",
      "tier": 1,
      "value": 8
    },
    {
      "id": "schemas.py",
      "name": "Schemas",
      "group": "Storage",
      "tier": 2,
      "value": 5
    },
    {
      "id": "scripts/browser_distribution_analysis.py",
      "name": "Browser Distribution Analysis",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/check_image.py",
      "name": "Check Image",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/compare_histograms.py",
      "name": "Compare Histograms",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/domain_adapt.py",
      "name": "Domain Adapt",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/evaluate_model.py",
      "name": "Evaluate Model",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/noise_sensitivity.py",
      "name": "Noise Sensitivity",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/run_ablation.py",
      "name": "Run Ablation",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/simulate_browser_eval.py",
      "name": "Simulate Browser Eval",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "scripts/simulate_browser_eval_v2.py",
      "name": "Simulate Browser Eval V2",
      "group": "Utility",
      "tier": 0,
      "value": 2
    },
    {
      "id": "watchdog.py",
      "name": "Watchdog",
      "group": "Utility",
      "tier": 3,
      "value": 5
    }
  ],
  "links": [
    {
      "source": "main.py",
      "target": "ml_logic.py",
      "label": "imports"
    },
    {
      "source": "main.py",
      "target": "models.py",
      "label": "imports"
    },
    {
      "source": "main.py",
      "target": "schemas.py",
      "label": "imports"
    },
    {
      "source": "ml_logic.py",
      "target": "models.py",
      "label": "imports"
    },
    {
      "source": "node_ingestor/listener.js",
      "target": "main.py",
      "label": "sends data to"
    },
    {
      "source": "node_ingestor/listener.js",
      "target": "run.py",
      "label": "sends data to"
    },
    {
      "source": "run.py",
      "target": "main.py",
      "label": "runs"
    },
    {
      "source": "satellite.py",
      "target": "main.py",
      "label": "sends data to"
    },
    {
      "source": "satellite.py",
      "target": "run.py",
      "label": "sends data to"
    },
    {
      "source": "frontend/src/App.jsx",
      "target": "frontend/src/Map.jsx",
      "label": "imports"
    },
    {
      "source": "frontend/src/App.jsx",
      "target": "main.py",
      "label": "fetches data from"
    },
    {
      "source": "frontend/src/Map.jsx",
      "target": "main.py",
      "label": "fetches data from"
    },
    {
      "source": "watchdog.py",
      "target": "main.py",
      "label": "monitors"
    },
    {
      "source": "watchdog.py",
      "target": "ml_logic.py",
      "label": "monitors"
    },
    {
      "source": "watchdog.py",
      "target": "satellite.py",
      "label": "monitors"
    }
  ]
};