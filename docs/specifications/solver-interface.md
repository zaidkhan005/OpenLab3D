# Specification: Solver Interface (v0.1 draft)

Status: draft. Parent: [simulation-orchestrator.md](../architecture/simulation-orchestrator.md).
Decision: ADR-0007.

## 1. Transports

| Tier | Transport |
| --- | --- |
| Tier 0 (core module) | In-process function call with the same message/result types |
| Tier 1 (Python sidecar) | Child process; newline-delimited JSON-RPC 2.0 on stdin/stdout |
| Tier 2 (native solver sidecar) | Child process launched by the Rust supervisor; JSON-RPC 2.0 (stdio); the solver package may contain a thin adapter that calls the native binary |

Logs go to stderr and are captured by the supervisor (never mixed with protocol).

## 2. Message formats

All numbers are JSON numbers in SI units unless a `unit` field says otherwise.
Every request/response that carries quantities declares units or uses declared
units from `solver.describe`.

### 2.1 Handshake

```
-> {"jsonrpc":"2.0","id":1,"method":"solver.describe"}
<- {"jsonrpc":"2.0","id":1,"result":{
     "name":"ngspice-adapter","version":"0.1.0","protocolVersion":"0.1",
     "capabilities":["circuit.dc","circuit.transient"],
     "models":["mna","spice"],
     "limits":{"maxNodes":1000},
     "platforms":["windows-x64","macos-arm64"]}}
```

### 2.2 Session create / set / step / query / close

```
-> {"method":"session.create","params":{"model":"spice","parameters":{...},"initialState":{...},"seed":"..."}}
<- {"result":{"sessionId":"s1","state":{...},"warnings":[]}}

-> {"method":"session.set","params":{"sessionId":"s1","inputs":{"sourceVoltage":5.0}}}
-> {"method":"session.step","params":{"sessionId":"s1","dt":0.001,"simTime":0.001}}
<- {"result":{"outputs":{"voltageR1":3.33},"events":[],"diagnostics":{"conservation":{...}}}}

-> {"method":"session.query","params":{"sessionId":"s1","quantities":["current"]}}
-> {"method":"session.close","params":{"sessionId":"s1"}}
```

### 2.3 Errors

```
<- {"jsonrpc":"2.0","id":5,"error":{"code":-32001,"message":"iteration limit reached",
     "data":{"kind":"numerical","recoverable":true,"simTime":0.123}}}
```

Standard codes: parse error (-32700), invalid request (-32600), method not found
(-32601), invalid params (-32602), internal (-32603), plus:
-32001 numerical failure, -32002 out of range, -32003 cancelled, -32004 timeout.

## 3. Required behaviour

1. `solver.describe` answers within 5 s (startup timeout configurable).
2. Sidecar never writes protocol messages to stderr; never reads stdin except for
   protocol messages.
3. `session.step` is synchronous for that session: the result reflects exactly
   `simTime` (no internal buffering that depends on wall clock).
4. Cancellation: supervisor sends `solver.cancel`; if no acknowledgement within
   the timeout, the process is terminated.
5. Sidecar is deterministic given the same inputs, versions, and seed.
6. Unknown methods return -32601; unknown parameters return -32602.
7. Messages larger than the configured limit (default 8 MB) are rejected.

## 4. Units and validation

- Each solver's `describe` lists quantity names with units.
- The orchestrator converts display units to SI and validates dimensions before
  sending; a mismatch stops the run with an error, never a silent conversion.
- Results include the solver version and hash in the run record (supervisor adds it
  from the package manifest).

## 5. Availability

If a required solver is not installed:
- `solver.describe` is not reachable; the orchestrator stops at load time with
  `solver_missing` and names the package to install (if it is in the Library).
- Optional solvers missing -> experiment runs without them and reports which
  optional features are unavailable.

## 6. Tier 1 Python sidecar: services

The bundled Python sidecar exposes capability-based services instead of
experiment-specific methods:

| Service | Example methods |
| --- | --- |
| `compute` | `eval_numeric`, `ode_integrate`, `root_find`, `minimize`, `fit_curve`, `monte_carlo` |
| `symbolic` | `parse`, `simplify`, `solve`, `differentiate` |
| `cheminfo` | optional modules when installed (e.g. `rdkit`) |
| `units` | optional unit checks |

Each method is a declared capability; the orchestrator checks `solver.describe`
before calling.
