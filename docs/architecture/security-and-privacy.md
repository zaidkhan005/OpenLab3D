# Security and Privacy Architecture

Status: proposed. Requirements: PRIV-01..PRIV-06, OFF-06, NFR-04, NFR-06.
Risks: R-05, R-15, R-17.

## 1. Camera and tracking privacy

| Control | Implementation |
| --- | --- |
| Local-only processing | Camera frames go to tracking workers in the WebView only. No network API is used by the tracking pipeline |
| No storage | Frames exist only in memory; nothing is written to disk or logs. Logs contain no images or landmarks by default |
| No transmission | Enforced by network policy (below) and verified by network capture during tests |
| Visible status | Persistent indicator in the UI whenever the camera is capturing or models are loaded |
| Hard disable | Camera switch stops all media tracks and releases the device; models optionally unloaded |
| Permission | Camera requested only after the user enables tracking, with an explanation before the system prompt |
| Fallback | Keyboard/mouse/gamepad always available |

**Telemetry hazard (verified):** `@mediapipe/tasks-vision` 1.x sends aggregated
usage logs to `odml.pa.googleapis.com` every 60 s and on close, with no official
opt-out (issues #6407, #6291, #6306). No input data was observed in the payload.
Controls:

1. WebView Content-Security-Policy restricts `connect-src` to the app origin
   (`'self'`), with no remote script/style/font sources.
2. Prefer a pinned package version verified free of the usage logger by network
   capture, or build the WASM from source; each version upgrade requires re-testing.
3. CI network-capture test: run face, hand, and pose tasks for at least 90 s with
   an idle close, assert zero external requests (PRIV-04).
4. Document any remaining limitation; do not claim "no network" without the test.

Note: blocking telemetry must be checked against the library's terms of service.
This is a product/legal question (R-05), not only a technical one.

## 2. Network policy

- Default: offline operation. No requests except:
  - user-initiated Library index fetch, package download, update check;
  - configured mirrors.
- The WebView has no direct network access for privileged operations (downloads
  go through the Rust core with an allow-list of hosts).
- All outgoing requests are logged locally and visible in settings.
- No analytics, no crash reporting upload, no accounts in the first release.

## 3. Package integrity and supply chain

- Every package manifest lists SHA-256 per file; install verifies every file.
- Official packages are signed with Ed25519; sign keys are pinned in the app and
  published with rotation metadata.
- HTTPS only for downloads; fail closed on TLS errors.
- Installed package scripts are never executed. Sidecar binaries are declared in
  the manifest with platform and hash; execution happens only for declared
  solver packages on demand, in a child process.
- Package store is content-addressed and read-only after install.

## 4. Sidecar isolation

- Sidecars run as child processes of the core with a minimal environment.
- Working directory: a per-run temporary directory; no access to the user's
  workspace database unless passed explicit paths.
- Protocol: JSON-RPC with schema validation, message size limits, timeouts, and
  cancellation.
- A crash is contained; the orchestrator reports an error.
- Resource limits (CPU time, memory where the OS supports it) are configured per
  solver package; exact mechanisms per platform to be defined in M2.

## 5. Local data protection

- Workspace data is stored in the OS user application-data directory.
- File paths coming from packages or imports are validated against allowed roots
  (no path traversal, no absolute paths, no symlink escape).
- Exported reports contain only data the user chooses to export.
- Logs avoid personal data; camera and tracking data are never logged.

## 6. Threat summary

| Threat | Mitigation |
| --- | --- |
| Malicious package | Signature + hash, no script execution, sidecar declaration and review |
| Corrupted download | Hash verification, atomic install |
| Tracking library phones home | CSP `connect-src 'self'`, version pin/clean build, CI network test |
| Camera misuse | Hard disable, visible indicator, no storage, local processing |
| Sidecar escape | Child process, no extra privileges, limited paths, packaged by official review |
| Data loss on package removal | Records reference packages; removal never deletes records; backup before migration |
