/**
 * Tracking runtime interface (ADR-0004, docs/architecture/interaction-and-tracking.md).
 *
 * The application consumes typed, confidence-tagged observations only; no
 * component reads raw landmarks. Tracking is strictly local: no network calls
 * are made and no video is stored.
 *
 * Status in this build: NO tracking provider is bundled. The NullTrackingRuntime
 * reports this honestly and the keyboard/mouse controls provide every function.
 * A MediaPipe provider needs the pinned WASM + model files, a network-blocking
 * check, and the benchmark harness (M1) before it can be claimed to work.
 */

export type TrackingState = 'unavailable' | 'standby' | 'running' | 'error';

export interface HeadObservation {
  /** Radians. Yaw = turn left/right, pitch = look up/down, roll = tilt. */
  yaw: number;
  pitch: number;
  roll: number;
  confidence: number;
}

export interface HandObservation {
  side: 'left' | 'right';
  /** Continuous index-finger flexion trigger 0..1 (FR-14), null when not tracked. */
  trigger: number | null;
  /** Grasp strength 0..1 used for confidence gating, null when not tracked. */
  grasp: number | null;
  confidence: number;
}

export interface TrackingFrame {
  /** Monotonic timestamp in milliseconds. */
  timeMs: number;
  head: HeadObservation | null;
  hands: HandObservation[];
  /** Body yaw in radians (standing profile), null when not estimated. */
  bodyYaw: number | null;
}

export interface TrackingCapabilities {
  head: boolean;
  hands: boolean;
  body: boolean;
}

export interface TrackingStatus {
  state: TrackingState;
  message: string;
  /** Whether the camera is currently requested by the runtime. */
  cameraActive: boolean;
}

export interface TrackingRuntime {
  readonly id: string;
  readonly name: string;
  readonly capabilities: TrackingCapabilities;
  status(): TrackingStatus;
  start(): Promise<void>;
  stop(): void;
  onFrame(listener: (frame: TrackingFrame) => void): () => void;
}

/** Honest default: no tracker in this build. Keyboard and mouse controls are complete. */
export class NullTrackingRuntime implements TrackingRuntime {
  readonly id = 'none';
  readonly name = 'No tracking provider';
  readonly capabilities: TrackingCapabilities = { head: false, hands: false, body: false };
  private cameraActive = false;

  status(): TrackingStatus {
    return {
      state: 'unavailable',
      message:
        'No camera tracking provider is included in this build. All functions are available with keyboard and mouse. Camera capture is off.',
      cameraActive: this.cameraActive,
    };
  }

  async start(): Promise<void> {
    throw new Error('No tracking provider is available in this build.');
  }

  stop(): void {
    this.cameraActive = false;
  }

  onFrame(): () => void {
    return () => undefined;
  }
}

export function createTrackingRuntime(): TrackingRuntime {
  return new NullTrackingRuntime();
}
