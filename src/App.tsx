import { useCallback, useEffect, useRef, useState } from 'react';
import { ExperimentRun } from './core/orchestrator';
import { formatWithUncertainty } from './core/measurement';
import { defaultParams } from './solvers/types';
import {
  APP_VERSION,
  BUILT_IN_EXPERIMENTS,
  analyzeExperiment,
  getExperiment,
  packageToJson,
  parseExperimentPackage,
  solverFor,
} from './experiments';
import type { ExperimentPackage } from './experiments/types';
import {
  createDefaultStore,
  newRunId,
  type AnalysisResult,
  type InstalledPackage,
  type Project,
  type RunRecord,
  type WorkspaceStore,
} from './storage/store';
import { buildReportHtml, measurementsToCSV, resultsToCSV } from './analysis/export';
import { createTrackingRuntime, type TrackingRuntime } from './interaction/tracking';
import type { InteractionState, LocomotionProfile } from './interaction/controls';
import { LabScene, type SceneCallbacks } from './scene/LabScene';
import { renderMarkdown } from './ui/markdown';
import { experimentGraphSvg, shmTraceSvg } from './ui/graphs';
import { ammeter, burette, metreRuler, phMeter, photogate, voltmeter } from './instruments/catalog';
import { PeriodTimer } from './experiments/periodTimer';

type Tab = 'apparatus' | 'data' | 'procedure' | 'theory' | 'report' | 'library' | 'tracking';

interface Toast {
  text: string;
  kind: 'info' | 'error';
}

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'apparatus', label: 'Apparatus' },
  { id: 'data', label: 'Data' },
  { id: 'procedure', label: 'Procedure' },
  { id: 'theory', label: 'Theory' },
  { id: 'report', label: 'Report' },
  { id: 'library', label: 'Library' },
  { id: 'tracking', label: 'Controls' },
];

function fmtStep(value: number, step: number): string {
  const decimals = step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step) + 1e-9));
  return value.toFixed(decimals);
}

function fmtResult(r: AnalysisResult): string {
  if (r.standardUncertainty !== null && Number.isFinite(r.standardUncertainty)) {
    return formatWithUncertainty(r.value, r.standardUncertainty);
  }
  return Number.isFinite(r.value) ? Number(r.value.toPrecision(5)).toString() : 'not defined';
}

function download(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ACTION_LABEL: Record<string, string> = {
  shm: 'Record 5 periods',
  circuit: 'Take V, I reading',
  titration: 'Take volume + pH reading',
  optics: 'Take do, di reading',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const storeRef = useRef<WorkspaceStore | null>(null);
  if (!storeRef.current) storeRef.current = createDefaultStore();
  const trackingRef = useRef<TrackingRuntime | null>(null);
  if (!trackingRef.current) trackingRef.current = createTrackingRuntime();
  const tracking = trackingRef.current;
  const trackingStatus = tracking.status();

  const [pkgId, setPkgId] = useState<string>(BUILT_IN_EXPERIMENTS[0].manifest.id);
  const [imported, setImported] = useState<ExperimentPackage[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [installed, setInstalled] = useState<InstalledPackage[]>([]);
  const [savedRuns, setSavedRuns] = useState<RunRecord[]>([]);
  const [, setTick] = useState(0);
  const [tab, setTab] = useState<Tab>('apparatus');
  const [interactionState, setInteractionState] = useState<InteractionState>('idle');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [profile, setProfile] = useState<LocomotionProfile>('seated');
  const [maxSpeed, setMaxSpeed] = useState(1.5);
  const [deadZone, setDeadZone] = useState(0.08);
  const [seedInput, setSeedInput] = useState<string>('20261223');
  const [runNonce, setRunNonce] = useState(0);
  const [pendingPeriods, setPendingPeriods] = useState(0);
  const [libraryMessage, setLibraryMessage] = useState<string | null>(null);
  const [, setImportBusy] = useState(false);

  const pkg: ExperimentPackage =
    getExperiment(pkgId) ?? imported.find((p) => p.manifest.id === pkgId) ?? BUILT_IN_EXPERIMENTS[0];

  // ------------------------------------------------------------- mutable refs
  const runRef = useRef<ExperimentRun | null>(null);
  const sceneRef = useRef<LabScene | null>(null);
  const pkgRef = useRef<ExperimentPackage>(pkg);
  pkgRef.current = pkg;
  const importedRef = useRef<ExperimentPackage[]>(imported);
  importedRef.current = imported;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const traceRef = useRef<Array<[number, number]>>([]);
  const periodTimerRef = useRef<PeriodTimer>(new PeriodTimer());
  const armedRef = useRef(0);
  const wasRunningRef = useRef(false);
  const pendingRestoreRef = useRef<RunRecord | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const projectRef = useRef<Project | null>(project);
  projectRef.current = project;
  const handlersRef = useRef<SceneCallbacks | null>(null);
  const showToastRef = useRef<(text: string, kind?: 'info' | 'error') => void>(() => undefined);
  const forceTick = useCallback(() => setTick((t) => t + 1), []);

  const showToast = useCallback((text: string, kind: 'info' | 'error' = 'info') => {
    setToast({ text, kind });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
  }, []);
  showToastRef.current = showToast;

  // ------------------------------------------------------------- workspace load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const store = storeRef.current!;
        const proj = await store.ensureDefaultProject();
        if (cancelled) return;
        setProject(proj);
        const existing = await store.listInstalled();
        const known = new Set(existing.map((i) => i.id));
        for (const p of BUILT_IN_EXPERIMENTS) {
          if (!known.has(p.manifest.id)) {
            await store.installPackage({
              id: p.manifest.id,
              version: p.manifest.version,
              type: 'experiment',
              name: p.definition.name.en,
              installedAt: new Date().toISOString(),
              source: 'built-in',
            });
          }
        }
        if (cancelled) return;
        setInstalled(await store.listInstalled());
        setSavedRuns(await store.listRuns());
      } catch (e) {
        showToast(`Workspace storage unavailable: ${(e as Error).message}. Runs can be used but may not persist.`, 'error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // ------------------------------------------------------------- create run
  useEffect(() => {
    const currentPkg = pkgRef.current;
    const solver = solverFor(currentPkg);
    const pending = pendingRestoreRef.current;
    const seed = Number.isFinite(Number(seedInput)) ? Number(seedInput) >>> 0 : 1;
    const run = new ExperimentRun({
      experimentId: currentPkg.manifest.id,
      solver,
      seed,
      dt: pending && pending.snapshot.experimentId === currentPkg.manifest.id ? pending.dt : 1 / 120,
      params: {},
    });
    if (pending && pending.snapshot.experimentId === currentPkg.manifest.id) {
      try {
        run.restore(pending.snapshot);
        showToastRef.current('Saved run loaded. Analysis is recomputed from the stored raw measurements.');
      } catch (e) {
        showToastRef.current(`Could not restore the saved run: ${(e as Error).message}`, 'error');
      }
      pendingRestoreRef.current = null;
    }
    runRef.current = run;
    traceRef.current = [];
    periodTimerRef.current.reset();
    armedRef.current = 0;
    setPendingPeriods(0);
    forceTick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkgId, runNonce]);

  // ------------------------------------------------------------- scene lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const callbacks: SceneCallbacks = {
      onInteraction: (state, id) => handlersRef.current?.onInteraction(state, id),
      onOperate: (control, delta) => handlersRef.current?.onOperate(control, delta),
      onDrag: (kind, value) => handlersRef.current?.onDrag(kind, value),
      onGrabChange: (grabbed) => handlersRef.current?.onGrabChange(grabbed),
    };
    let scene: LabScene;
    try {
      scene = new LabScene(canvas, pkgRef.current, callbacks);
    } catch (e) {
      showToastRef.current(`3D view failed to start: ${(e as Error).message}`, 'error');
      return;
    }
    sceneRef.current = scene;
    scene.setProfile(profileRef.current);
    scene.setLocomotionMaxSpeed(maxSpeedRef.current);
    scene.setLocomotionDeadZone(deadZoneRef.current);
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkgId]);

  const maxSpeedRef = useRef(maxSpeed);
  maxSpeedRef.current = maxSpeed;
  const deadZoneRef = useRef(deadZone);
  deadZoneRef.current = deadZone;

  useEffect(() => {
    sceneRef.current?.setProfile(profile);
  }, [profile]);
  useEffect(() => {
    sceneRef.current?.setLocomotionMaxSpeed(maxSpeed);
  }, [maxSpeed]);
  useEffect(() => {
    sceneRef.current?.setLocomotionDeadZone(deadZone);
  }, [deadZone]);

  // ------------------------------------------------------------- actions (refs)
  const setParam = (name: string, value: number) => {
    runRef.current?.setParam(name, value);
    forceTick();
  };
  const setInput = (name: string, value: number) => {
    runRef.current?.setInput(name, value);
    forceTick();
  };
  const startPause = () => {
    const run = runRef.current;
    if (!run) return;
    if (run.status === 'running') run.pause();
    else if (run.status === 'ready' || run.status === 'paused') run.start();
    forceTick();
  };
  const resetRun = () => {
    const run = runRef.current;
    if (!run) return;
    run.reset();
    traceRef.current = [];
    periodTimerRef.current.reset();
    armedRef.current = 0;
    setPendingPeriods(0);
    forceTick();
  };
  const resetParams = () => {
    const run = runRef.current;
    if (!run) return;
    const d = defaultParams(run.solver);
    for (const [k, v] of Object.entries(d)) run.setParam(k, v);
    if (run.solver.inputs.some((i) => i.name === 'stopcock')) run.setInput('stopcock', 0);
    run.reset();
    forceTick();
  };

  const armPeriods = () => {
    const run = runRef.current;
    if (!run) return;
    periodTimerRef.current.reset();
    armedRef.current = 5;
    setPendingPeriods(5);
    if (run.status !== 'running') run.start();
    showToast('Recording 5 periods with the photogate...');
    forceTick();
  };

  const takeReading = () => {
    const run = runRef.current;
    if (!run) return;
    const currentPkg = pkgRef.current;
    const out = run.getOutputs();
    const params = run.getParams();
    if (currentPkg.manifest.scene === 'circuit') {
      const rv = run.measure(voltmeter, out.voltageR1, 'auto', `across R1 at EMF ${params.emf.toFixed(1)} V`, 'V');
      const ri = run.measure(ammeter, out.current1, 'auto', `through R1 at EMF ${params.emf.toFixed(1)} V`, 'I');
      if (rv.ok && ri.ok) showToast(`Recorded V = ${rv.displayed} V, I = ${ri.displayed} A`);
      else showToast('A meter reading was over-range: no record was made.', 'error');
    } else if (currentPkg.manifest.scene === 'titration') {
      const rv = run.measure(burette, out.addedVolume, 'user-read', 'titrant delivered since V = 0', 'volume');
      const rp = run.measure(phMeter, out.pH, 'auto', `pH at added volume ${out.addedVolume.toFixed(2)} mL`, 'pH');
      if (rv.ok && rp.ok) showToast(`Recorded V = ${rv.displayed} mL, pH = ${rp.displayed}`);
      else showToast('A reading was over-range: no record was made.', 'error');
    } else if (currentPkg.manifest.scene === 'optics') {
      const dO = params.objectDistance;
      const dI = out.imageDistance;
      if (!Number.isFinite(dI) || dI <= 0) {
        showToast('Virtual image (or no image at the focal point). It cannot be located on the screen, so no reading is taken.', 'error');
        return;
      }
      if (dO > 1 || dI > 1) {
        showToast('A distance is outside the metre ruler range (0 to 1 m): no reading was taken.', 'error');
        return;
      }
      const r1 = run.measure(metreRuler, dO, 'user-read', 'object distance on the bench', 'do');
      const r2 = run.measure(metreRuler, dI, 'user-read', `image distance on screen for do = ${dO.toFixed(3)} m`, 'di');
      if (r1.ok && r2.ok) showToast(`Recorded do = ${r1.displayed} m, di = ${r2.displayed} m`);
      else showToast('A reading was over-range: no record was made.', 'error');
    }
    forceTick();
  };

  handlersRef.current = {
    onInteraction: (state, id) => {
      setInteractionState(state);
      setSelectedId(id);
    },
    onOperate: (control, delta) => {
      const run = runRef.current;
      if (!run) return;
      if (control === 'stopcock') {
        setInput('stopcock', (run.getInputs().stopcock ?? 0) + delta);
      } else if (control === 'emf') {
        setParam('emf', (run.getParams().emf ?? 6) + delta);
      }
    },
    onDrag: (kind, value) => {
      const run = runRef.current;
      if (!run) return;
      if (kind === 'amplitude') {
        run.setParam('x0', value);
        run.reset();
        traceRef.current = [];
      } else if (kind === 'lens') {
        run.setParam('objectDistance', Math.max(0.13, Math.min(0.9, value)));
      }
      forceTick();
    },
    onGrabChange: (grabbed) => {
      const run = runRef.current;
      if (!run) return;
      if (grabbed) {
        wasRunningRef.current = run.status === 'running';
        if (run.status === 'running') run.pause();
        if (pkgRef.current.manifest.scene === 'shm') {
          const x = Math.max(-0.3, Math.min(0.3, run.getOutputs().x));
          run.setParam('x0', x);
          run.reset();
          showToastRef.current('Holding the mass. Move the mouse up or down to set the amplitude, then press G to release and run.');
        }
        forceTick();
      } else if (pkgRef.current.manifest.scene === 'shm' && wasRunningRef.current) {
        wasRunningRef.current = false;
        run.start();
        forceTick();
      }
    },
  };

  // ------------------------------------------------------------- render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastUi = 0;
    let lastTrace = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const run = runRef.current;
      const scene = sceneRef.current;
      if (!run || !scene) return;
      if (run.status === 'running') run.advance(dt);
      const currentPkg = pkgRef.current;
      if (currentPkg.manifest.scene === 'shm') {
        const out = run.getOutputs();
        if (run.status === 'running' && armedRef.current > 0) {
          const period = periodTimerRef.current.update(run.simTime, out.x);
          if (period !== null) {
            const r = run.measure(photogate, period, 'auto', 'Period between successive downward equilibrium crossings', 'period');
            if (r.ok) {
              armedRef.current -= 1;
              setPendingPeriods(armedRef.current);
              if (armedRef.current === 0) {
                showToastRef.current('5 periods recorded. Open the Data tab to see the mean period and the derived spring constant.');
              }
            }
          }
        }
        if (run.status === 'running' && now - lastTrace > 40) {
          lastTrace = now;
          traceRef.current.push([run.simTime, out.x]);
          if (traceRef.current.length > 360) traceRef.current.shift();
        }
      }
      scene.applyOutputs(run.getOutputs(), run.getParams());
      scene.renderFrame(dt);
      if (now - lastUi > 100) {
        lastUi = now;
        forceTick();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [forceTick]);

  // ------------------------------------------------------------- derived data for render
  const run = runRef.current;
  const solver = run?.solver ?? solverFor(pkg);
  const outputs = run ? run.getOutputs() : {};
  const params = run ? run.getParams() : defaultParams(solver);
  const inputs = run ? run.getInputs() : {};
  const measurements = run ? [...run.getMeasurements()] : [];

  let results: AnalysisResult[] = [];
  let analysisError: string | null = null;
  if (run) {
    try {
      results = analyzeExperiment(pkg.manifest.id, run.getMeasurements(), run.getParams());
    } catch (e) {
      analysisError = e instanceof Error ? e.message : String(e);
    }
  }

  const makeRecord = (id: string, label: string): RunRecord | null => {
    if (!run) return null;
    return {
      id,
      projectId: projectRef.current?.id ?? 'local',
      experimentId: pkg.manifest.id,
      experimentVersion: pkg.manifest.version,
      createdAt: new Date().toISOString(),
      label,
      seed: run.seed,
      dt: run.dt,
      snapshot: run.snapshot(),
      measurements: [...run.getMeasurements()],
      results,
      notes: '',
    };
  };

  const reportHtml = (() => {
    if (!run) return '';
    const rec = makeRecord('live', 'Live run');
    if (!rec) return '';
    return buildReportHtml({
      appVersion: APP_VERSION,
      experimentTitle: pkg.definition.name.en,
      experimentId: pkg.manifest.id,
      experimentVersion: pkg.manifest.version,
      validationStatus: pkg.definition.validationStatus,
      solverId: solver.id,
      solverVersion: solver.version,
      generatedAt: new Date().toLocaleString(),
      run: rec,
      assumptions: pkg.definition.assumptions,
      limitations: pkg.definition.limitations,
      theoryExcerptHtml: '',
      graphSvg: experimentGraphSvg(pkg, measurements),
    });
  })();

  const saveRun = async () => {
    const rec = makeRecord(newRunId(), `${pkg.definition.name.en}`);
    if (!rec) return;
    try {
      await storeRef.current!.saveRun(rec);
      setSavedRuns(await storeRef.current!.listRuns());
      showToast('Run saved to this device (local workspace).');
    } catch (e) {
      showToast(`Could not save the run: ${(e as Error).message}`, 'error');
    }
  };

  const loadRun = (rec: RunRecord) => {
    if (pkgRef.current.manifest.id === rec.experimentId) {
      try {
        runRef.current?.restore(rec.snapshot);
        traceRef.current = [];
        showToast('Saved run loaded. Analysis is recomputed from the stored raw measurements.');
        forceTick();
      } catch (e) {
        showToast(`Could not restore the saved run: ${(e as Error).message}`, 'error');
      }
      return;
    }
    const target = getExperiment(rec.experimentId) ?? importedRef.current.find((p) => p.manifest.id === rec.experimentId);
    if (!target) {
      showToast(`Experiment package "${rec.experimentId}" is not installed. The record is kept; install the package to reopen it.`, 'error');
      return;
    }
    pendingRestoreRef.current = rec;
    setSeedInput(String(rec.seed));
    setPkgId(rec.experimentId);
  };

  const deleteRun = async (id: string) => {
    try {
      await storeRef.current!.deleteRun(id);
      setSavedRuns(await storeRef.current!.listRuns());
    } catch (e) {
      showToast(`Could not delete the run: ${(e as Error).message}`, 'error');
    }
  };

  const handleImport = async (file: File) => {
    setImportBusy(true);
    setLibraryMessage(null);
    try {
      const text = await file.text();
      const pkg2 = parseExperimentPackage(text);
      setImported((prev) => [...prev.filter((p) => p.manifest.id !== pkg2.manifest.id), pkg2]);
      await storeRef.current!.installPackage({
        id: pkg2.manifest.id,
        version: pkg2.manifest.version,
        type: 'experiment',
        name: pkg2.definition.name.en,
        installedAt: new Date().toISOString(),
        source: 'imported',
      });
      setInstalled(await storeRef.current!.listInstalled());
      setLibraryMessage(`Imported and installed ${pkg2.definition.name.en} ${pkg2.manifest.version}. Imported packages are kept for this session only in this build.`);
      setPkgId(pkg2.manifest.id);
    } catch (e) {
      setLibraryMessage(`Import failed: ${(e as Error).message}`);
    } finally {
      setImportBusy(false);
    }
  };

  const startNewSeed = () => {
    const s = Math.floor(Number(seedInput));
    if (!Number.isFinite(s) || s < 0) {
      showToast('Seed must be a non-negative integer.', 'error');
      return;
    }
    setSeedInput(String(s >>> 0));
    setRunNonce((n) => n + 1);
    showToast(`New run with seed ${s >>> 0} and the current parameters.`);
  };

  const sliderField = (key: string, label: string, unit: string, value: number, min: number, max: number, step: number, onChange: (v: number) => void, hint?: string) => (
    <div className="field" key={key}>
      <div className="row">
        <label htmlFor={`f_${key}`}>{label}</label>
        <span className="val">
          {fmtStep(value, step)}
          {unit !== '1' ? ` ${unit}` : ''}
        </span>
      </div>
      <input id={`f_${key}`} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <div className="hint">{hint}</div>}
    </div>
  );

  const scene = pkg.manifest.scene;
  const selectedTarget = selectedId;
  const grabHint = scene === 'shm' ? 'mass' : scene === 'optics' ? 'lens' : null;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          OpenLab 3D <small>offline-first virtual laboratory · v{APP_VERSION}</small>
        </div>
        <select
          aria-label="Experiment"
          value={pkg.manifest.id}
          onChange={(e) => {
            setPkgId(e.target.value);
            traceRef.current = [];
          }}
        >
          {BUILT_IN_EXPERIMENTS.map((p) => (
            <option key={p.manifest.id} value={p.manifest.id}>
              {p.definition.name.en}
            </option>
          ))}
          {imported.map((p) => (
            <option key={p.manifest.id} value={p.manifest.id}>
              {p.definition.name.en} (imported)
            </option>
          ))}
        </select>
        <span className={`chip ${run?.status === 'running' ? 'ok' : ''}`}>{run?.status ?? 'ready'}</span>
        <span className="chip warn" title="Scientific validation is not complete: numerical reference cases pass; usability, cross-platform and hardware checks remain open.">
          {pkg.definition.validationStatus} · reference cases pass
        </span>
        <div className="spacer" />
        <span className="chip warn" title={trackingStatus.message}>
          Camera tracking: unavailable · keyboard + mouse
        </span>
      </header>

      <div className="main">
        <div className="viewport">
          <canvas ref={canvasRef} aria-label="3D laboratory view" tabIndex={0} />
          <div className="hud">
            <div className="hud-top">
              <div className="hud-box">
                <b>First-person controls</b>
                <br />
                <span className="key">W A S D</span> move · <span className="key">arrows</span> or drag mouse to look · click to select ·{' '}
                <span className="key">G</span> grab/release · wheel operates a selected knob · hold <span className="key">Space</span> to walk ({profile} profile)
              </div>
              <div className="hud-box" style={{ textAlign: 'right' }}>
                <b>{pkg.definition.name.en}</b>
                <br />
                {selectedTarget ? (
                  <>
                    Selected: <b>{selectedTarget}</b> ({interactionState})
                    {grabHint === selectedTarget && scene === 'shm' && ' · G grabs the mass'}
                    {grabHint === selectedTarget && scene === 'optics' && ' · G grabs the lens, move mouse to slide it'}
                    {selectedTarget === 'stopcock' && ' · wheel opens/closes'}
                    {selectedTarget === 'emf-knob' && ' · wheel changes EMF'}
                  </>
                ) : (
                  'Nothing selected. Looking never selects: click an apparatus part.'
                )}
              </div>
            </div>
            <div className="crosshair" />
            <div className="hud-bottom">
              <div className="simbar">
                <button className="primary" onClick={startPause} disabled={run?.status === 'finished'}>
                  {run?.status === 'running' ? 'Pause' : run?.status === 'paused' ? 'Resume' : 'Start'}
                </button>
                <button onClick={resetRun}>Reset</button>
                {scene === 'shm' ? (
                  <button className="primary" onClick={armPeriods} disabled={pendingPeriods > 0}>
                    {pendingPeriods > 0 ? `Recording… ${pendingPeriods} left` : ACTION_LABEL.shm}
                  </button>
                ) : (
                  <button className="primary" onClick={takeReading}>
                    {ACTION_LABEL[scene]}
                  </button>
                )}
                {scene === 'titration' && (
                  <button onClick={() => setInput('stopcock', (inputs.stopcock ?? 0) > 0 ? 0 : 1)}>
                    {(inputs.stopcock ?? 0) > 0 ? 'Close stopcock' : 'Open stopcock'}
                  </button>
                )}
                <span className="time">t = {(run?.simTime ?? 0).toFixed(2)} s</span>
                <button onClick={saveRun} title="Save a copy of this run to the local workspace">
                  Save run
                </button>
              </div>
              <div className="hud-box">
                <b>Simulation state</b>
                <br />
                <span className="mono">
                  {scene === 'shm' && `x = ${(outputs.x ?? 0).toFixed(4)} m · T0 = ${(outputs.period ?? 0).toFixed(4)} s`}
                  {scene === 'circuit' && `R_eff = ${(outputs.rEff ?? 0).toFixed(2)} Ω · I = ${(outputs.currentTotal ?? 0).toFixed(3)} A · V_term = ${(outputs.voltage ?? 0).toFixed(2)} V`}
                  {scene === 'titration' && `pH = ${(outputs.pH ?? 0).toFixed(2)} · V = ${(outputs.addedVolume ?? 0).toFixed(2)} mL · stopcock ${(outputs.stopcock ?? 0).toFixed(2)}`}
                  {scene === 'optics' && `di = ${Number.isFinite(outputs.imageDistance) ? `${(outputs.imageDistance ?? 0).toFixed(3)} m` : '∞'} · m = ${(outputs.magnification ?? 0).toFixed(2)} · θ2 = ${Number.isFinite(outputs.refractedAngle) ? `${(outputs.refractedAngle ?? 0).toFixed(1)}°` : 'TIR'}`}
                </span>
                <br />
                <span style={{ color: '#8fa3b5' }}>
                  Physics interaction is not simulated: apparatus motion is visual. Scientific values come only from the solver above.
                </span>
              </div>
            </div>
          </div>
          {toast && <div className={`toast ${toast.kind === 'error' ? 'err' : ''}`}>{toast.text}</div>}
        </div>

        <aside className="side">
          <div className="tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="tab-body">
            {tab === 'apparatus' && (
              <>
                <h2 className="section">Apparatus parameters</h2>
                {solver.parameters.map((p) => {
                  if (p.name === 'parallel') {
                    return (
                      <div className="field" key={p.name}>
                        <label>
                          <input type="checkbox" checked={(params[p.name] ?? 0) >= 0.5} onChange={(e) => setParam(p.name, e.target.checked ? 1 : 0)} /> Parallel mode (R1 || R2)
                        </label>
                        <div className="hint">Off: only R1 is connected in series with the internal resistance.</div>
                      </div>
                    );
                  }
                  return sliderField(
                    p.name,
                    p.label,
                    p.unit,
                    params[p.name] ?? p.default,
                    p.min,
                    p.max,
                    p.step,
                    (v) => setParam(p.name, v),
                    p.description,
                  );
                })}
                {solver.inputs.map((inp) =>
                  sliderField(
                    `input_${inp.name}`,
                    inp.label,
                    inp.unit,
                    inputs[inp.name] ?? inp.default,
                    inp.min,
                    inp.max,
                    0.05,
                    (v) => setInput(inp.name, v),
                    inp.description,
                  ),
                )}
                <div className="actions">
                  <button onClick={resetParams}>Reset parameters and run</button>
                </div>

                <h2 className="section">3D apparatus actions</h2>
                <div className="note">
                  {scene === 'shm' && 'Click the mass to select it, press G to grab it, move the mouse up/down to set the amplitude, and press G again to release. Grabbing resets the run to the new initial displacement.'}
                  {scene === 'circuit' && 'Click the knob on the power supply to select it, then use the mouse wheel to change the EMF. Use the sliders above for fine settings.'}
                  {scene === 'titration' && 'Click the red stopcock handle to select it, then use the mouse wheel (or the Open/Close button under the view) to turn the stopcock. Flow = opening × max flow.'}
                  {scene === 'optics' && 'Click the lens to select it, press G to grab it, and move the mouse left/right to slide the lens along the bench. The object distance updates and the screen moves to the calculated image position.'}
                </div>

                <h2 className="section">Run and reproducibility</h2>
                <div className="field">
                  <div className="row">
                    <label htmlFor="seed">Random seed</label>
                    <span className="val">{run?.seed}</span>
                  </div>
                  <div className="actions" style={{ marginTop: 0 }}>
                    <input id="seed" type="text" value={seedInput} onChange={(e) => setSeedInput(e.target.value)} style={{ width: 130 }} />
                    <button onClick={startNewSeed}>New run with this seed</button>
                  </div>
                  <div className="hint">The same seed and parameters give identical measurement readings. Step dt = {(run?.dt ?? 1 / 120).toFixed(5)} s (fixed, independent of frame rate).</div>
                </div>
                <div className="callout">
                  <b>Solver:</b> {solver.id} v{solver.version} (Tier 0 core module, in-process).
                  <br />
                  <b>Validation status:</b> {pkg.definition.validationStatus}. Numerical reference cases pass (see Theory → validation record summary); usability, cross-platform and hardware verification are still open.
                </div>
                <div className="note">
                  Project: {project?.name ?? 'loading…'} · storage: local only (IndexedDB in this build).
                </div>
              </>
            )}

            {tab === 'data' && (
              <>
                <h2 className="section">Calculated results</h2>
                {analysisError && (
                  <div className="callout warn">
                    {analysisError}
                  </div>
                )}
                {results.length > 0 && (
                  <table className="data">
                    <thead>
                      <tr>
                        <th>Quantity</th>
                        <th>Result</th>
                        <th>Unit</th>
                        <th>Formula and method</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r) => (
                        <tr key={r.id}>
                          <td>
                            {r.label}
                            {r.notes && <div className="note" style={{ marginTop: 3 }}>{r.notes}</div>}
                          </td>
                          <td className="mono">{fmtResult(r)}</td>
                          <td>{r.unit === '1' ? '–' : r.unit}</td>
                          <td>
                            <span className="mono">{r.formula}</span>
                            <div className="note" style={{ marginTop: 3 }}>
                              {r.method}; inputs: {r.inputs.join(', ')}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {results.length === 0 && !analysisError && (
                  <div className="note">
                    No calculated results yet. Record measurements with “{ACTION_LABEL[scene]}” ({measurements.length} recorded).
                  </div>
                )}

                <h2 className="section">Graph</h2>
                {scene === 'shm' && <div className="graph" dangerouslySetInnerHTML={{ __html: shmTraceSvg(traceRef.current) }} />}
                <div className="graph" dangerouslySetInnerHTML={{ __html: experimentGraphSvg(pkg, measurements) }} />

                <h2 className="section">Raw measurements ({measurements.length})</h2>
                {measurements.length === 0 ? (
                  <div className="note">No measurements recorded in this run.</div>
                ) : (
                  <table className="data">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Reading</th>
                        <th>Std. unc.</th>
                        <th>Instrument / method</th>
                        <th>Tag and notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {measurements.map((m) => (
                        <tr key={m.id}>
                          <td className="mono">{m.id}</td>
                          <td className="mono">
                            {m.rawValue === null ? 'over-range' : `${m.rawValue} ${m.unit}`}
                            <div className="note">res. {m.resolution} {m.unit === '1' ? '' : m.unit}</div>
                          </td>
                          <td className="mono">± {m.standardUncertainty.toPrecision(3)}</td>
                          <td>
                            {m.instrumentId.split('.').pop()} · {m.method}
                          </td>
                          <td>
                            <span className="mono">{m.tag}</span>
                            <div className="note">{m.notes}</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <div className="note">
                  Readings are produced by instrument models from the simulated state (gain, bias, seeded noise, quantisation). They are simulated observations, not readings from a physical instrument. Raw values are append-only.
                </div>

                <h2 className="section">Save and export</h2>
                <div className="actions">
                  <button onClick={saveRun}>Save run</button>
                  <button onClick={() => download('openlab-measurements.csv', measurementsToCSV(measurements), 'text/csv')} disabled={measurements.length === 0}>
                    Measurements CSV
                  </button>
                  <button onClick={() => download('openlab-results.csv', resultsToCSV(results), 'text/csv')} disabled={results.length === 0}>
                    Results CSV
                  </button>
                  <button
                    onClick={() => {
                      const rec = makeRecord(newRunId(), pkg.definition.name.en);
                      if (rec) download('openlab-run.json', JSON.stringify(rec, null, 2), 'application/json');
                    }}
                  >
                    Run JSON
                  </button>
                </div>

                <h2 className="section">Saved runs on this device ({savedRuns.length})</h2>
                {savedRuns.length === 0 && <div className="note">No saved runs yet. Use “Save run” to keep a run in the local workspace.</div>}
                {savedRuns.map((r) => {
                  const exp = getExperiment(r.experimentId) ?? imported.find((p) => p.manifest.id === r.experimentId);
                  const expName = exp ? exp.definition.name.en : r.experimentId;
                  const installedNow = installed.some((i) => i.id === r.experimentId) || !!exp;
                  return (
                    <div className="list-row" key={r.id}>
                      <div className="grow">
                        <div>
                          <b>{expName}</b> · {r.measurements.length} readings
                        </div>
                        <div className="sub">
                          {new Date(r.createdAt).toLocaleString()} · seed {r.seed} · {r.id}
                          {!installedNow && ' · package missing (records kept)'}
                        </div>
                      </div>
                      <button onClick={() => loadRun(r)}>Load</button>
                      <button className="danger" onClick={() => deleteRun(r.id)}>
                        Delete
                      </button>
                    </div>
                  );
                })}
              </>
            )}

            {tab === 'procedure' && (
              <>
                <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(pkg.procedureMd) }} />
                <h2 className="section">Procedure steps</h2>
                {pkg.definition.procedure.map((s) => (
                  <details key={s.id}>
                    <summary>
                      {s.title} — {s.text}
                    </summary>
                    <div className="note">
                      <b>Actions:</b> {s.requiredActions.join('; ')}
                      <br />
                      <b>Expected observations:</b> {s.expectedObservations.join(' ')}
                    </div>
                  </details>
                ))}
                <h2 className="section">Assessment and viva practice</h2>
                {pkg.assessment.map((q) => (
                  <details key={q.id}>
                    <summary>
                      <b>{q.type}</b> · {q.question} {q.marks ? `(${q.marks} marks)` : ''}
                    </summary>
                    <div className="answer">{q.answer}</div>
                  </details>
                ))}
              </>
            )}

            {tab === 'theory' && (
              <>
                <div className="md" dangerouslySetInnerHTML={{ __html: renderMarkdown(pkg.theoryMd) }} />
                <h2 className="section">Governing equations</h2>
                {pkg.definition.governingEquations.map((eq) => (
                  <div className="callout" key={eq.id}>
                    <b>{eq.name}</b>
                    <div className="mono">{eq.expression}</div>
                    <div className="note">
                      {Object.entries(eq.variables)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join('; ')}
                    </div>
                  </div>
                ))}
                <h2 className="section">Assumptions (assumed)</h2>
                <ul className="note">
                  {pkg.definition.assumptions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
                <h2 className="section">Known limitations</h2>
                <ul className="note">
                  {pkg.definition.limitations.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
                <h2 className="section">Validation record ({pkg.validation.status})</h2>
                <div className="note">
                  Verified on {pkg.validation.verifiedOn} by {pkg.validation.verifiedBy}. Solver {pkg.validation.solverId} v{pkg.validation.solverVersion}.
                </div>
                {pkg.validation.cases.map((c) => (
                  <details key={c.id}>
                    <summary>
                      <b>{c.id}</b> · {c.status} · {c.description}
                    </summary>
                    <div className="note">
                      <b>Reference:</b> {c.reference}
                      <br />
                      <b>Tolerance:</b> {c.tolerance}
                      <br />
                      <b>Evidence:</b> {c.evidence}
                    </div>
                  </details>
                ))}
                <div className="callout warn">
                  <b>Still required before “validated”:</b>
                  <ul>
                    {pkg.validation.remainingVerification.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
                <h2 className="section">References</h2>
                <ul className="note">
                  {pkg.definition.references.map((r, i) => (
                    <li key={i}>
                      {r.title} — {r.source}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'report' && (
              <>
                <h2 className="section">Report preview</h2>
                <div className="note">
                  The report labels simulated conditions, modelled measurements, calculated results, and assumptions/limitations separately. It states the validation status and software versions.
                </div>
                <div className="actions">
                  <button className="primary" onClick={() => download('openlab-report.html', reportHtml, 'text/html')}>
                    Download report (HTML)
                  </button>
                  <button onClick={() => download('openlab-measurements.csv', measurementsToCSV(measurements), 'text/csv')} disabled={measurements.length === 0}>
                    Measurements CSV
                  </button>
                  <button onClick={() => download('openlab-results.csv', resultsToCSV(results), 'text/csv')} disabled={results.length === 0}>
                    Results CSV
                  </button>
                </div>
                <iframe className="iframe-report" title="Report preview" srcDoc={reportHtml} sandbox="" />
                <div className="note">PDF export is not implemented in this build; use the browser print dialog on the downloaded HTML report.</div>
              </>
            )}

            {tab === 'library' && (
              <>
                <h2 className="section">Built-in experiment packages</h2>
                <div className="note">
                  Built-in packages are bundled with the app and work offline. Version {APP_VERSION} of the app. Validation status is shown per package.
                </div>
                {BUILT_IN_EXPERIMENTS.map((p) => (
                  <div className="list-row" key={p.manifest.id}>
                    <div className="grow">
                      <div>
                        <b>{p.definition.name.en}</b> v{p.manifest.version}
                      </div>
                      <div className="sub">
                        {p.manifest.id} · {p.definition.validationStatus} · {p.manifest.instruments.length} instruments ·{' '}
                        {p.manifest.dependencies.length} dependencies
                      </div>
                    </div>
                    <button onClick={() => setPkgId(p.manifest.id)}>Use</button>
                    <button onClick={() => download(`${p.manifest.id.split('.').pop()}.openlab.json`, packageToJson(p), 'application/json')}>Export</button>
                  </div>
                ))}
                <h2 className="section">Import a package (JSON)</h2>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleImport(f);
                    e.target.value = '';
                  }}
                />
                {libraryMessage && <div className="callout">{libraryMessage}</div>}
                <div className="note">
                  Import validates the manifest and checks that the required Tier 0 solver exists in this build. A package whose solver is not built in (for example a Python or native sidecar) is rejected with a clear message. Imported packages are kept for this session only; the full .olpkg/ZIP format and persistent import are not implemented yet.
                </div>
                <h2 className="section">Installed package records ({installed.length})</h2>
                {installed.map((i) => (
                  <div className="list-row" key={i.id}>
                    <div className="grow">
                      <div>{i.name}</div>
                      <div className="sub">
                        {i.id} v{i.version} · {i.source} · installed {new Date(i.installedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
                <div className="note">Removing a package record never deletes saved runs. (Not yet exposed as a button for built-in packages, which the app always carries.)</div>
              </>
            )}

            {tab === 'tracking' && (
              <>
                <h2 className="section">Tracking status</h2>
                <div className="callout warn">
                  <b>{tracking.name}</b>: {trackingStatus.state}
                  <br />
                  {trackingStatus.message}
                </div>
                <div className="note">
                  Capabilities reported by the runtime: head {String(tracking.capabilities.head)}, hands {String(tracking.capabilities.hands)}, body{' '}
                  {String(tracking.capabilities.body)}. Camera active: {String(trackingStatus.cameraActive)}.
                </div>
                <div className="note">
                  No webcam is opened by this build. Head, hand and body tracking are not implemented yet; the tracking runtime interface, confidence-tagged observation types, grasp confidence gating, and both locomotion profiles are implemented and tested on synthetic inputs. Implementing and verifying a camera provider (candidate: MediaPipe Tasks Vision, telemetry blocking, network check, M1 benchmark) is the next tracking milestone and is not claimed here.
                </div>

                <h2 className="section">Locomotion profile</h2>
                <div className="field">
                  <label>
                    <input type="radio" name="profile" checked={profile === 'seated'} onChange={() => setProfile('seated')} /> Seated — direction fixed when the trigger is pressed
                  </label>
                  <div className="hint">Hold Space: the direction at the moment of pressing is kept while you look around. Release: smooth deceleration. Press again: new direction from the current view.</div>
                </div>
                <div className="field">
                  <label>
                    <input type="radio" name="profile" checked={profile === 'standing'} onChange={() => setProfile('standing')} /> Standing — direction follows body orientation
                  </label>
                  <div className="hint">In this keyboard/gamepad-less build the body orientation is the view heading, so the direction updates while you turn. Walking-in-place is not implemented.</div>
                </div>
                {sliderField('loco_speed', 'Maximum walk speed', 'm/s', maxSpeed, 0.4, 3, 0.1, setMaxSpeed, 'Speed at full trigger (Space).')}
                {sliderField('loco_dead', 'Trigger dead zone', '1', deadZone, 0, 0.4, 0.01, setDeadZone, 'Trigger values at or below this do nothing (anticipates noisy finger-flexion estimates).')}
                <div className="note">
                  Current locomotion state: speed {(sceneRef.current?.locomotion.speed ?? 0).toFixed(2)} m/s, mode {profile}. Locomotion is disabled while an object is grabbed, and while holding Space directly from the keyboard the direction uses the current view heading.
                </div>

                <h2 className="section">Keyboard and mouse controls (complete alternative)</h2>
                <table className="data">
                  <tbody>
                    <tr><th>W / S</th><td>Move forward / backward</td></tr>
                    <tr><th>A / D</th><td>Strafe left / right</td></tr>
                    <tr><th>Shift</th><td>Faster direct movement</td></tr>
                    <tr><th>Arrow keys or drag mouse</th><td>Look around (view only; looking never selects)</td></tr>
                    <tr><th>Left click</th><td>Select apparatus under the pointer; click empty space to deselect</td></tr>
                    <tr><th>G</th><td>Grab / release the selected object (mass, lens)</td></tr>
                    <tr><th>Mouse wheel</th><td>Operate the selected knob or stopcock</td></tr>
                    <tr><th>Space (hold)</th><td>Analogue locomotion trigger at full value</td></tr>
                    <tr><th>Esc</th><td>Release grab and deselect</td></tr>
                  </tbody>
                </table>
                <div className="note">Gamepad support is not implemented. Tracking requirements FR-10 to FR-18 are implemented at the interface/controller level only; see the development log and risk register for the open verification items.</div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
