# CLAUDE.md — YAIRIX - Background Remover

## Repo
- **GitHub:** https://github.com/yairixStudio/YAIRIX-Background-Remover (public, branch `main`, MIT)
- **Extension name:** `YAIRIX - Background Remover` — keep this prefix in BOTH manifests (root and `dist/`).
- **Current version:** 1.1.0 (`manifest.json`, `dist/manifest.json`, `package.json` — keep all three in sync)

## What it is
Chrome extension (MV3) that removes image backgrounds via the **ClipDrop API** (user supplies their own API key, stored in `chrome.storage.local`). NOT offline and NOT free-of-API-cost — never reintroduce "100% free / fully local" claims in any copy.

## Build system (important)
- **Edit `src/popup.js`, never `dist/popup.js` directly.** Build with `node build.js` (esbuild) from the project root — it bundles src and copies popup.html/css, manifest, README, privacy.txt into `dist/`.
- **`dist/` is the loadable extension** and IS committed to git. After editing src or any root asset, rebuild and commit both trees.
- `background.js` and `sandbox.html` are dead code (leftover local-AI approach, not in the manifest), as is the `@huggingface/transformers` dependency — safe to delete if cleaning up.

## Rules for agents
1. `window.prompt()` and `alert()` do NOT work in MV3 popups — use the existing inline key-form and error banner.
2. No hardcoded API keys ever; the key only comes from user input. Structured API error handling (401/402/429 by `.status`) must stay.
3. After any change: bump version in all three files, `node build.js`, update `README.md` if behavior changed, then `git add -A && git commit -m "..." && git push` (remote `origin` configured).
4. Verify: both manifests parse, `dist/popup.js` contains no `prompt(`/`alert(`, `node --check src/popup.js`.
5. Never commit `node_modules/`, `*.zip`, `*.pem`, `*.crx`, `.DS_Store` (see `.gitignore`).
