# AGENTS.md

## Project

OpenCode Key Manager — Electron desktop app (Windows) for managing OpenCode API providers, keys, and config.

## Stack

- Electron 31 + TypeScript + React 18 + Tailwind CSS 3 + Vite 5
- Main process: CommonJS (tsconfig.main.json, rootDir=src, outDir=dist/main)
- Renderer: ESM via Vite (root=src/renderer, output=dist/renderer)
- No test framework configured yet

## Commands

```bash
npm run build          # tsc main + vite renderer
npm run build:main     # tsc -p tsconfig.main.json
npm run build:renderer # vite build
npm run start          # build + electron .
npx electron .        # launch after build (loads dist/renderer/index.html)
```

Dev with HMR: `npm run dev` (needs `cross-env` package, currently not installed)

## Build verification

```bash
npx tsc -p tsconfig.main.json --noEmit   # main process types
npx tsc --noEmit                          # renderer types
npm run build                             # full build, must exit 0
```

Always run both tsc checks — they use different configs.

## Architecture

```
src/main/           — Electron main process (CJS output)
  index.ts          — BrowserWindow, IPC handlers, menu
  preload.ts        — contextBridge (electronAPI)
  configManager.ts  — read/write/backup opencode.json
  envManager.ts     — setx for API keys
  providerTester.ts — fetch /v1/models
  opencodeLauncher.ts — spawn opencode CLI

src/renderer/       — React SPA (Vite, ESM)
  App.tsx           — layout, sidebar nav, view routing
  components/       — one file per view (ProvidersView, ModelsView, etc.)
  styles/globals.css — Tailwind + custom utility classes (.btn, .card, .input, etc.)
  electron.d.ts     — Window.electronAPI type declarations

src/shared/         — shared between main and renderer
  types.ts          — interfaces
  providers.ts      — preset provider definitions
  modelName.ts      — humanizeModelId()
```

## Key conventions

- **package.json "main"** points to `dist/main/main/index.js` (because rootDir is `src`)
- **preload.js** lives next to index.js in dist/main/main/
- **Renderer path** from main: `path.join(__dirname, '..', '..', 'renderer', 'index.html')`
- **Window**: frameless with `titleBarStyle: 'hidden'` + `titleBarOverlay`, custom drag region in App.tsx
- **UI language**: Russian (all user-facing text)
- **Design**: strict monochrome dark theme, no emojis, no icons, no gradients, 6px radius, 120ms transitions
- **API keys**: never stored in opencode.json — only `{env:VARIABLE_NAME}` references
- **Config path**: `%USERPROFILE%\.config\opencode\opencode.json`

## CSS / styling

All in `src/renderer/styles/globals.css`. Use utility classes: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-destructive`, `.input`, `.input-mono`, `.textarea-mono`, `.card`, `.dot`, `.field-label`, `.th`, `.td`, `.toast`, `.mono`.

Tailwind colors: `bg`, `surface`, `elevated`, `border`, `border-strong`, `text`, `secondary`, `muted`, `accent`, `success`, `warning`, `error`.

## Gotchas

- Vite root is `src/renderer` — postcss and tailwind configs live at project root with `.mjs` extension
- tsconfig.json (renderer) has `noEmit: true` — Vite handles bundling
- tsconfig.main.json compiles both `src/main` and `src/shared`
- `setx` only affects new processes — current process uses `process.env[name] = value` as bridge
- Electron `app.isPackaged` is always false during dev — use file existence check instead
