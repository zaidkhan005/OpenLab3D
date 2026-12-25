# ADR-0002: Desktop Shell and Frontend Stack

- Status: Proposed
- Date: 2026-12-23

## Context

OpenLab Core must run on Windows 10/11, macOS arm64, and macOS x64 (if
practical), be offline-first, small on an 8 GB M2, render a 3D lab, access the
camera, manage packages, and launch solver processes.

## Options

| Option | Licence | Notes |
| --- | --- | --- |
| Tauri 2 + React + TS + Vite | MIT/Apache-2.0 | OS WebView (WKWebView, WebView2); Rust core with sidecars; small |
| Electron | MIT | Bundled Chromium; >100 MB typical; consistent rendering; more memory |
| Qt 6 / PySide6 | LGPL-3/GPL-3/commercial | Native; Qt 6.12 last for Windows 10; licence obligations for WebEngine |
| Wails / Flutter / Avalonia / Slint | MIT/BSD/mixed | Smaller ecosystems or licence/platform limits |

Evidence: `research/technology-comparisons/desktop-stack.md` (Tauri 2.13.1 seen;
WebView2 preinstalled on Win 11 and Win 10 ≥ 1803; WKWebView on macOS 10.15+;
WebGL2 in Safari 15+ but WebGPU only Safari 26, WKWebView exposure unverified).

## Decision (proposed)

Tauri 2 with a React + TypeScript + Vite frontend. WebGL2 is the rendering
baseline; WebGPU is optional. WebView2 uses the offline installer option when
fully offline installation is required.

## Consequences

- Small installer and runtime memory; Rust core for storage, packages, sidecars.
- Must test WebView graphics, camera permission, and input on all targets (M1-01).
- macOS notarization requires an Apple Developer account (signing in M6).
- Electron stays as fallback.

## What would change it

M1-01 shows blocking webview graphics/camera problems on a target, or WebGPU is
required and unavailable: switch to Electron (consistency) or a native renderer
(then revisit Qt/egui with native 3D surface).
