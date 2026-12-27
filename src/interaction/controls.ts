/**
 * Interaction state machine and locomotion profiles (ADR-0005, ADR-0006).
 *
 * look -> select -> grab -> manipulate -> release.
 * Looking never selects. Selection needs an explicit action. A grab needs a
 * selected target. Manipulation happens only while grabbed. Release returns to
 * the selected state; deselect returns to idle.
 */

export type InteractionState = 'idle' | 'selected' | 'grabbed';

export interface InteractionEvent {
  type: 'look' | 'selected' | 'grabbed' | 'released' | 'deselected' | 'operated' | 'rejected';
  targetId: string | null;
  controlId?: string;
  delta?: number;
  reason?: string;
}

export class InteractionController {
  private _state: InteractionState = 'idle';
  private _selectedId: string | null = null;
  private history: InteractionEvent[] = [];

  constructor(readonly maxSelectDistance = 3.0) {}

  get state(): InteractionState {
    return this._state;
  }

  get selectedId(): string | null {
    return this._selectedId;
  }

  get grabbedId(): string | null {
    return this._state === 'grabbed' ? this._selectedId : null;
  }

  getEvents(): readonly InteractionEvent[] {
    return this.history;
  }

  /** Looking never changes state or selection. */
  look(): void {
    this.history.push({ type: 'look', targetId: null });
  }

  /** Select an object under the look ray. Returns true when the selection changed. */
  select(targetId: string, distance: number): boolean {
    if (this._state === 'grabbed') {
      this.history.push({ type: 'rejected', targetId, reason: 'Release the held object before selecting another.' });
      return false;
    }
    if (distance > this.maxSelectDistance) {
      this.history.push({ type: 'rejected', targetId, reason: 'Object is out of reach.' });
      return false;
    }
    if (this._state === 'selected' && targetId === this._selectedId) return false;
    this._state = 'selected';
    this._selectedId = targetId;
    this.history.push({ type: 'selected', targetId });
    return true;
  }

  deselect(): void {
    if (this._state === 'selected') {
      this.history.push({ type: 'deselected', targetId: this._selectedId });
      this._state = 'idle';
      this._selectedId = null;
    }
  }

  /** Grab the selected object. Returns true when the grip is established. */
  grab(strength = 1, minStrength = 0.5): boolean {
    if (this._state !== 'selected' || !this._selectedId) return false;
    if (strength < minStrength) {
      this.history.push({ type: 'rejected', targetId: this._selectedId, reason: 'Grip strength below threshold.' });
      return false;
    }
    this._state = 'grabbed';
    this.history.push({ type: 'grabbed', targetId: this._selectedId });
    return true;
  }

  /** Release the held object. Returns the released target id, or null. */
  release(): string | null {
    if (this._state !== 'grabbed') return null;
    const id = this._selectedId;
    this._state = 'selected';
    this.history.push({ type: 'released', targetId: id });
    return id;
  }

  /** Operate a control on the selected object (for example a stopcock or knob). */
  operate(controlId: string, delta: number): boolean {
    if (this._state === 'idle' || !this._selectedId) {
      this.history.push({ type: 'rejected', targetId: null, controlId, reason: 'Select the apparatus first.' });
      return false;
    }
    this.history.push({ type: 'operated', targetId: this._selectedId, controlId, delta });
    return true;
  }
}

export type LocomotionProfile = 'standing' | 'seated';

export interface LocomotionInput {
  /** Analogue trigger value 0..1 (index-finger flexion, or a keyboard/button stand-in). */
  trigger: number;
  /** Head yaw in radians. */
  headYaw: number;
  /** Body yaw in radians (standing profile only). Null when not estimated. */
  bodyYaw: number | null;
  /** False when the locomotion hand holds an object (FR-15). */
  handFree: boolean;
}

export interface LocomotionOutput {
  speed: number;
  /** Travel yaw in radians, or null when not moving. */
  yaw: number | null;
}

export interface LocomotionConfig {
  profile: LocomotionProfile;
  maxSpeed: number; // m/s
  deadZone: number; // trigger values at or below this do nothing
  acceleration: number; // m/s^2
  deceleration: number; // m/s^2
}

export const DEFAULT_LOCOMOTION: LocomotionConfig = {
  profile: 'seated',
  maxSpeed: 1.5,
  deadZone: 0.08,
  acceleration: 1.5,
  deceleration: 2.5,
};

/**
 * Analogue locomotion:
 * - trigger 0 -> target speed 0; slight flexion -> slow; full flexion -> max speed.
 * - standing: direction = body orientation; seated: direction latched at trigger
 *   onset = head yaw, stable while the trigger is held, re-latched on a new
 *   activation.
 * - release decelerates smoothly to rest.
 */
export class LocomotionController {
  private config: LocomotionConfig;
  private _speed = 0;
  private latchedYaw: number | null = null;
  private lastYaw: number | null = null;

  constructor(config: Partial<LocomotionConfig> = {}) {
    this.config = { ...DEFAULT_LOCOMOTION, ...config };
  }

  get speed(): number {
    return this._speed;
  }

  getConfig(): LocomotionConfig {
    return { ...this.config };
  }

  setConfig(patch: Partial<LocomotionConfig>): void {
    const prevProfile = this.config.profile;
    this.config = { ...this.config, ...patch };
    if (this.config.deadZone < 0) this.config.deadZone = 0;
    if (this.config.deadZone > 0.9) this.config.deadZone = 0.9;
    if (this.config.maxSpeed < 0) this.config.maxSpeed = 0;
    if (this.config.profile !== prevProfile) {
      // Changing profile (for example standing up) clears the latched direction.
      this.latchedYaw = null;
    }
  }

  /** Effective trigger above the dead zone, scaled to 0..1. */
  private effectiveTrigger(trigger: number): number {
    const t = Math.min(1, Math.max(0, trigger));
    const dz = this.config.deadZone;
    if (t <= dz) return 0;
    return (t - dz) / (1 - dz);
  }

  update(dt: number, input: LocomotionInput): LocomotionOutput {
    if (!(dt > 0) || !Number.isFinite(dt)) return { speed: this._speed, yaw: this.lastYaw };
    const eff = input.handFree ? this.effectiveTrigger(input.trigger) : 0;
    const active = eff > 0;

    let direction: number | null = null;
    if (active) {
      if (this.config.profile === 'standing') {
        if (input.bodyYaw === null) {
          direction = null; // standing profile needs a body orientation estimate
        } else {
          direction = input.bodyYaw;
        }
      } else {
        // Seated: latch direction on trigger onset; keep it while held.
        if (this.latchedYaw === null) this.latchedYaw = input.headYaw;
        direction = this.latchedYaw;
      }
    } else {
      this.latchedYaw = null;
    }

    const targetSpeed = direction === null ? 0 : this.config.maxSpeed * eff;
    if (targetSpeed > this._speed) {
      this._speed = Math.min(targetSpeed, this._speed + this.config.acceleration * dt);
    } else if (targetSpeed < this._speed) {
      this._speed = Math.max(targetSpeed, this._speed - this.config.deceleration * dt);
    }
    if (this._speed <= 1e-9) this._speed = 0;

    if (this._speed > 0 && direction !== null) this.lastYaw = direction;
    else if (this._speed === 0) {
      this.lastYaw = null;
      this.latchedYaw = null;
    }
    return { speed: this._speed, yaw: this._speed > 0 ? this.lastYaw : null };
  }
}
