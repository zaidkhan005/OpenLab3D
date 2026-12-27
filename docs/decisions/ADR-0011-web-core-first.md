# ADR-0011: Web core runs directly; Tauri shell deferred

Status: **Accepted (implementation decision, 2026-12-23)**. Reversible. Owner review welcome.

## Context

ADR-0002 proposes a Tauri 2 desktop shell (Rust core + WebView) as the target
product shell, with React + TypeScript + Vite for the UI and Babylon.js for 3D.
The implementation environment for this phase has Node.js 24 and npm but **no
Rust toolchain** (`cargo` and `rustc` are not installed) and no Windows or
macOS machine. A Tauri build therefore cannot be compiled or tested here, and
unverified Tauri scaffold files would be untested configuration.

At the same time, the user interface, 3D scene, simulation, analysis and
storage are all web-platform code that runs unchanged inside WebView2 (Windows)
and WKWebView (macOS).

## Decision

1. Build the application as a web application (Vite + React + TypeScript +
   Babylon.js) in `src/`, with relative asset paths (`base: './'`) so the built
   `dist/` can be loaded by a Tauri WebView without changes.
2. Do **not** add a `src-tauri/` scaffold until a Rust toolchain and a target
   machine are available to build and test it.
3. Keep browser APIs behind small modules where the desktop shell will replace
   them: workspace storage (`src/storage/store.ts`, ADR-0013) and, later, file
   system access and solver sidecars. The Tauri command layer will wrap the
   same interfaces.
4. The application runs in a normal browser. The web build is the development
   target until the desktop shell exists. It is **not** claimed to be a packaged
   desktop app.

## Consequences

- The full application logic and UI can be developed and tested now, with real
  tests (Vitest, headless Chromium).
- No installer, no Rust core, no SQLite, no sidecar supervisor yet. These remain
  in the backlog (`docs/development-plan.md`).
- Target-machine behaviour (WKWebView/WebView2, frame rate, memory) stays
  unverified (R-01, R-21).
- A browser tab provides weaker file-system isolation than a Tauri app; the web
  build stores data only in the browser's IndexedDB for the current origin.

## Review trigger

When a Rust toolchain and target machines are available, build the Tauri shell
around `dist/` and re-evaluate ADR-0002 and ADR-0009. Owner may instead choose
a PWA or Electron distribution.
