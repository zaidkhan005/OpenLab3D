# Technology Comparison: Desktop Stack and Graphics API

Research date: 2026-12-23. Desk research only; no local measurements.

## Question

Which desktop shell and UI stack best meets: Windows 10/11, macOS arm64 (and x64
if practical), offline-first, small footprint, 3D rendering in a webview or native
surface, camera access, scientific sidecars, and MPL-2.0 compatibility?

## Candidates

| Option | Licence (verified) | Size / deployment | 3D | Target OS | Strengths | Weaknesses |
| --- | --- | --- | --- | --- | --- | --- |
| **Tauri 2** (proposed) | MIT / Apache-2.0 | OS webview; WebView2 preinstalled on Win 11 and Win 10 ≥1803. Extra installer sizes if bootstrapper required: ~0 MB (download), ~1.8 MB (embedded), ~127 MB (offline), ~180 MB (fixed runtime) | WebGL2 in WKWebView (Safari 15+) and WebView2; WebGPU only Safari 26/macOS 26, WKWebView exposure uncertain | macOS 10.15+ (Tauri prerequisites); Windows 7+ dev prerequisites (Win 10/11 supported) | Small, Rust core with sidecars, typed IPC, mature | WebKit engine varies with OS; no WebGPU baseline on macOS; notarization needs Apple Developer account |
| **Qt 6 / PySide6** | LGPLv3 / GPLv3 / commercial; some modules GPL-only; Qt WebEngine has extra obligations | Native Qt Quick; WebEngine embeds Chromium (size not verified) | Qt Quick 3D/OpenGL or RHI; QWebEngine | Qt 6.12: Windows 10 1809+, Win 11, macOS 14.4+ x64/arm64 | Native UI, native graphics, strong tooling | Licence care (LGPL relinking, WebEngine); Qt 6.12 is the last release supporting Windows 10 (Qt docs) – conflicts with PLAT-01 long-term; C++/Python split |
| **Electron** | MIT | Bundles Chromium + Node; Electron docs: most apps > 100 MB | WebGL/WebGPU via bundled Chromium | Win/macOS current | Consistent Chromium across OS; offline model libraries work | Large size, three-major update cadence, memory cost on 8 GB |
| **Wails** | MIT | Go + OS webview; project reports ~10 MB typical | Same webview limits as Tauri | macOS 10.15+ (Intel), 11+ (Apple Silicon) | Small, Go backend | Smaller ecosystem than Tauri; same WebKit limits |
| Flutter desktop | BSD-3 | Dart + native | Impeller/OpenGL | Win 10/11; Intel Mac being phased out | Single UI toolkit | Intel Mac support being phased out (Flutter docs); 3D needs plugins |
| Avalonia / .NET | MIT | .NET runtime | OpenGL/others via controls | Varies by release | Native, XAML | Smaller 3D/graphics ecosystem for this use case |
| Slint | GPLv3 or commercial | Native, small | basic | desktop | Small | Licence (GPLv3/commercial) and 3D limitations |

## Frontend UI

| Option | Licence | Note |
| --- | --- | --- |
| React + TypeScript + Vite (proposed) | MIT / Apache-2.0 | Tauri docs recommend Vite for JS SPAs; large ecosystem; typed schemas can be shared |
| Svelte / Vue / vanilla TS | MIT | Viable alternatives; no evidence yet that they change outcomes |
| Native Qt Quick / egui / Slint | mixed | No web stack; requires native 3D integration |

## Graphics API findings (verified)

- **WebGL2** shipped in Safari 15 (2021), available on macOS Catalina, Big Sur,
  Monterey and later (WebKit release notes). This covers Tauri's macOS 10.15 floor.
- **WebGPU** shipped in Safari 26.0 (WebKit blog, 2025-09-15) for macOS Tahoe 26,
  Sequoia, Sonoma. WKWebView exposure is **not guaranteed**: maintenance reports
  and third-party probes found `navigator.gpu` undefined in WKWebView on macOS 15
  and a qualification report on macOS 27 found it present. Conclusion: WebGPU in
  Tauri/WKWebView is **unverified** and depends on the OS WebKit version.
- Tauri issue #6381: there is no setting to enable WebGPU in macOS WKWebView.
- **Windows WebView2** (Edge/Chromium) supports WebGL2; WebGPU depends on runtime
  version, GPU, and driver. Not verified for every machine.
- WKWebView has no fixed published memory limit; Apple staff say it depends on
  device RAM and load. Treat memory as something to measure, not assume.

## Evaluation against requirements

| Requirement | Tauri 2 | Qt 6 | Electron |
| --- | --- | --- | --- |
| Windows 10/11 support now | Yes | Yes (Qt 6.12 last for Win10) | Yes |
| macOS arm64 + x64 | Yes (OS version floor) | Yes (macOS 14.4+) | Yes |
| 8 GB M2 memory | Best (OS webview) | Good (native) | Weakest (bundled Chromium) |
| Offline | Yes; WebView2 offline installer option | Yes | Yes |
| 3D quality | Depends on WebGL2/WebGPU in WebView | Native/Chromium | Bundled Chromium |
| Camera in webview | getUserMedia (needs platform permission handling + testing) | Native camera or WebEngine | getUserMedia |
| Sidecars / solver processes | First-class sidecar support | QProcess | child_process |
| Licence fit with MPL-2.0 | MIT/Apache – simple | LGPL obligations; some GPL modules | MIT – simple |
| Stack size / simplicity | Small Rust core + TS UI | Larger C++/Python | Larger |

## Recommendation (proposed, ADR-0002 / ADR-0003)

**Tauri 2 + React + TypeScript + Vite**, with WebGL2 as the rendering baseline.
Keep Electron as the fallback if the M1 graphics probe finds blocking WebView
problems on a target. Qt is not chosen now because of licence complexity, Windows 10
lifecycle, and the existing TypeScript UI direction, but it remains the main
native alternative if webview graphics fail.

**What would change the recommendation:** M1-01 failing on macOS or Windows
(context loss, low fps with the reference scene, camera permission problems in
WKWebView/WebView2); or a decision that WebGPU is required for the target visuals.

## Sources

- Tauri prerequisites: https://v2.tauri.app/start/prerequisites/
- Tauri webview versions: https://v2.tauri.app/reference/webview-versions
- Tauri Windows installer / WebView2 sizes: https://v2.tauri.app/distribute/windows-installer/
- Tauri signing (macOS/Windows): https://v2.tauri.app/distribute/sign/macos/ , https://v2.tauri.app/distribute/sign/windows/
- Tauri sidecar: https://v2.tauri.app/develop/sidecar/
- Tauri releases: https://github.com/tauri-apps/tauri/releases
- Qt licensing: https://doc.qt.io/qt-6/licensing.html ; supported platforms: https://doc.qt.io/qt-6/supported-platforms.html
- Qt WebEngine licensing: https://doc.qt.io/qt-6/qtwebengine-licensing.html
- Electron "why Electron": https://electronjs.org/docs/latest/why-electron ; release timelines: https://www.electronjs.org/docs/latest/tutorial/electron-timelines
- Wails FAQ: https://wails.io/faq ; Flutter supported platforms: https://docs.flutter.dev/reference/supported-platforms
- WebKit Safari 15 (WebGL2): https://webkit.org/blog/11989/new-webkit-features-in-safari-15/
- WebKit Safari 26.0 (WebGPU): https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- Tauri issue 6381 (WebGPU flags): https://github.com/tauri-apps/tauri/issues/6381
- gpuweb implementation status: https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
- Apple Developer Forums (WKWebView memory): https://developer.apple.com/forums/thread/133449
