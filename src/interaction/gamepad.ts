/**
 * Gamepad input mapping (standard gamepad layout, FR-08 / ACC-03).
 *
 * Pure mapping and edge detection only; the caller applies the values to the
 * scene and the interaction controller. Mapping (W3C standard gamepad):
 *   left stick  (axes 0, 1)  move right / forward (forward = stick up)
 *   right stick (axes 2, 3)  look yaw / pitch
 *   RT button 7 (value)      analogue locomotion trigger 0..1
 *   A button 0               select at screen centre / grab / release the held object
 *   B button 1               release and deselect
 *   RB button 5 / LB button 4  operate the selected control (+ / -)
 *
 * Status: mapping and edge logic are unit-tested with synthetic states. No
 * physical gamepad was available for a hardware test.
 */

export interface GamepadLike {
  id?: string;
  connected?: boolean;
  axes: readonly number[];
  buttons: readonly { value: number; pressed?: boolean }[];
}

export interface GamepadInput {
  /** -1..1, positive = forward (stick up). */
  moveForward: number;
  /** -1..1, positive = right. */
  moveRight: number;
  /** -1..1, positive = turn right. */
  lookYaw: number;
  /** -1..1, positive = look down (stick down). */
  lookPitch: number;
  /** Analogue trigger 0..1 (right trigger). */
  trigger: number;
  select: boolean;
  deselect: boolean;
  /** -1, 0 or +1 while the shoulder buttons are held. */
  operate: number;
}

export interface GamepadFrame {
  input: GamepadInput;
  /** True only on the frame A is pressed. */
  selectPressed: boolean;
  /** True only on the frame B is pressed. */
  deselectPressed: boolean;
  /** +1 when RB is pressed this frame, -1 when LB is pressed this frame, else 0. */
  operatePressed: number;
  /** True when any stick, trigger or button is active. */
  active: boolean;
}

export const GAMEPAD_AXIS_DEADZONE = 0.15;
export const GAMEPAD_TRIGGER_MIN = 0.08;

const ZERO_INPUT: GamepadInput = {
  moveForward: 0,
  moveRight: 0,
  lookYaw: 0,
  lookPitch: 0,
  trigger: 0,
  select: false,
  deselect: false,
  operate: 0,
};

function axisValue(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const c = Math.max(-1, Math.min(1, value));
  const a = Math.abs(c);
  if (a <= GAMEPAD_AXIS_DEADZONE) return 0;
  const scaled = (a - GAMEPAD_AXIS_DEADZONE) / (1 - GAMEPAD_AXIS_DEADZONE);
  return Math.sign(c) * scaled;
}

function buttonState(buttons: readonly { value: number; pressed?: boolean }[] | undefined, index: number): { value: number; pressed: boolean } {
  const b = buttons?.[index];
  if (!b) return { value: 0, pressed: false };
  const value = Number.isFinite(b.value) ? Math.max(0, Math.min(1, b.value)) : 0;
  return { value, pressed: b.pressed ?? value > 0.5 };
}

/** Maps a snapshot of a standard gamepad to application input. Null/disconnected gives zeros. */
export function readGamepadState(state: GamepadLike | null | undefined): GamepadInput {
  if (!state || state.connected === false) return { ...ZERO_INPUT };
  const axes = state.axes ?? [];
  const rt = buttonState(state.buttons, 7);
  const lb = buttonState(state.buttons, 4);
  const rb = buttonState(state.buttons, 5);
  return {
    moveRight: axisValue(axes[0]),
    moveForward: -axisValue(axes[1]),
    lookYaw: axisValue(axes[2]),
    lookPitch: axisValue(axes[3]),
    trigger: rt.value > GAMEPAD_TRIGGER_MIN ? rt.value : 0,
    select: buttonState(state.buttons, 0).pressed,
    deselect: buttonState(state.buttons, 1).pressed,
    operate: (rb.pressed ? 1 : 0) - (lb.pressed ? 1 : 0),
  };
}

/** Edge detection for discrete gamepad actions. */
export class GamepadController {
  private prev = { select: false, deselect: false, lb: false, rb: false };

  reset(): void {
    this.prev = { select: false, deselect: false, lb: false, rb: false };
  }

  poll(state: GamepadLike | null | undefined): GamepadFrame {
    const input = readGamepadState(state);
    const lb = state && state.connected !== false ? buttonState(state.buttons, 4).pressed : false;
    const rb = state && state.connected !== false ? buttonState(state.buttons, 5).pressed : false;
    const frame: GamepadFrame = {
      input,
      selectPressed: input.select && !this.prev.select,
      deselectPressed: input.deselect && !this.prev.deselect,
      operatePressed: (rb && !this.prev.rb ? 1 : 0) - (lb && !this.prev.lb ? 1 : 0),
      active:
        input.moveForward !== 0 ||
        input.moveRight !== 0 ||
        input.lookYaw !== 0 ||
        input.lookPitch !== 0 ||
        input.trigger > 0 ||
        input.select ||
        input.deselect ||
        lb ||
        rb,
    };
    this.prev = { select: input.select, deselect: input.deselect, lb, rb };
    return frame;
  }

  /**
   * Returns the first connected gamepad with enough buttons, or null.
   * Never throws: a missing, blocked or broken Gamepad API counts as "no gamepad".
   */
  static pollNavigator(): GamepadLike | null {
    try {
      const nav = globalThis.navigator as Navigator | undefined;
      if (!nav || typeof nav.getGamepads !== 'function') return null;
      const pads = nav.getGamepads();
      for (const p of Array.from(pads ?? [])) {
        if (p && p.connected && p.axes && p.axes.length >= 4 && p.buttons && p.buttons.length >= 8) return p;
      }
      return null;
    } catch {
      return null;
    }
  }
}
