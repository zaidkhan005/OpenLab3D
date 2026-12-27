import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMEPAD_AXIS_DEADZONE, GamepadController, readGamepadState, type GamepadLike } from '../src/interaction/gamepad';

function pad(partial: Partial<{ axes: number[]; buttons: Array<{ value: number; pressed?: boolean }>; connected: boolean }> = {}): GamepadLike {
  const buttons = partial.buttons ?? Array.from({ length: 16 }, () => ({ value: 0, pressed: false }));
  return { id: 'Test Pad', connected: partial.connected ?? true, axes: partial.axes ?? [0, 0, 0, 0], buttons };
}

function withButton(index: number, pressed: boolean, value = pressed ? 1 : 0): GamepadLike {
  const buttons = Array.from({ length: 16 }, () => ({ value: 0, pressed: false }));
  buttons[index] = { value, pressed };
  return pad({ buttons });
}

describe('readGamepadState', () => {
  it('returns zeros for null or disconnected pads', () => {
    const zero = { moveForward: 0, moveRight: 0, lookYaw: 0, lookPitch: 0, trigger: 0, select: false, deselect: false, operate: 0 };
    expect(readGamepadState(null)).toEqual(zero);
    expect(readGamepadState(undefined)).toEqual(zero);
    expect(readGamepadState(pad({ connected: false, axes: [1, 1, 1, 1] }))).toEqual(zero);
  });

  it('applies a radial dead zone and rescales the stick', () => {
    expect(readGamepadState(pad({ axes: [GAMEPAD_AXIS_DEADZONE - 0.01, 0, 0, 0] })).moveRight).toBe(0);
    const half = GAMEPAD_AXIS_DEADZONE + 0.5 * (1 - GAMEPAD_AXIS_DEADZONE);
    expect(readGamepadState(pad({ axes: [half, 0, 0, 0] })).moveRight).toBeCloseTo(0.5, 10);
    expect(readGamepadState(pad({ axes: [-half, 0, 0, 0] })).moveRight).toBeCloseTo(-0.5, 10);
  });

  it('maps left stick to movement (stick up = forward) and right stick to look', () => {
    const s = readGamepadState(pad({ axes: [0, -1, 0.5, 0.25] }));
    expect(s.moveForward).toBeCloseTo(1, 10);
    expect(s.moveRight).toBe(0);
    expect(s.lookYaw).toBeGreaterThan(0);
    expect(s.lookPitch).toBeGreaterThan(0);

    const back = readGamepadState(pad({ axes: [0, 1, 0, 0] }));
    expect(back.moveForward).toBeCloseTo(-1, 10);
  });

  it('clamps out-of-range axis values and ignores non-finite values', () => {
    const s = readGamepadState(pad({ axes: [5, -7, Number.NaN, Number.POSITIVE_INFINITY] }));
    expect(s.moveRight).toBe(1);
    expect(s.moveForward).toBe(1);
    expect(s.lookYaw).toBe(0);
    expect(s.lookPitch).toBe(0);
  });

  it('reads the right trigger as an analogue value with a small minimum', () => {
    expect(readGamepadState(withButton(7, false, 0.04)).trigger).toBe(0);
    expect(readGamepadState(withButton(7, false, 0.4)).trigger).toBeCloseTo(0.4, 10);
    expect(readGamepadState(withButton(7, true, 1)).trigger).toBe(1);
  });

  it('maps A, B and the shoulder buttons', () => {
    expect(readGamepadState(withButton(0, true)).select).toBe(true);
    expect(readGamepadState(withButton(1, true)).deselect).toBe(true);
    expect(readGamepadState(withButton(4, true)).operate).toBe(-1);
    expect(readGamepadState(withButton(5, true)).operate).toBe(1);
    expect(readGamepadState(withButton(2, true)).select).toBe(false);
  });

  it('handles a pad with too few buttons gracefully', () => {
    const s = readGamepadState({ connected: true, axes: [0, 0], buttons: [{ value: 1, pressed: true }] });
    expect(s.select).toBe(true);
    expect(s.trigger).toBe(0);
    expect(s.operate).toBe(0);
  });
});

describe('GamepadController edge detection', () => {
  it('fires A once per press, not while held', () => {
    const c = new GamepadController();
    const down = withButton(0, true);
    const up = pad();
    expect(c.poll(null).selectPressed).toBe(false);
    expect(c.poll(down).selectPressed).toBe(true);
    expect(c.poll(down).selectPressed).toBe(false);
    expect(c.poll(up).selectPressed).toBe(false);
    expect(c.poll(down).selectPressed).toBe(true);
  });

  it('fires B once per press', () => {
    const c = new GamepadController();
    const down = withButton(1, true);
    expect(c.poll(down).deselectPressed).toBe(true);
    expect(c.poll(down).deselectPressed).toBe(false);
    c.poll(pad());
    expect(c.poll(down).deselectPressed).toBe(true);
  });

  it('fires LB and RB as -1/+1 edges', () => {
    const c = new GamepadController();
    const lb = withButton(4, true);
    const rb = withButton(5, true);
    expect(c.poll(lb).operatePressed).toBe(-1);
    expect(c.poll(lb).operatePressed).toBe(0);
    expect(c.poll(rb).operatePressed).toBe(1);
    expect(c.poll(rb).operatePressed).toBe(0);
    expect(c.poll(pad()).operatePressed).toBe(0);
  });

  it('marks the frame active when any input is used and clears on release', () => {
    const c = new GamepadController();
    expect(c.poll(pad()).active).toBe(false);
    const frame = c.poll(pad({ axes: [0, 0, 0, -1] }));
    expect(frame.active).toBe(true);
    expect(frame.input.lookPitch).toBeLessThan(0);
    expect(c.poll(pad()).active).toBe(false);
  });

  it('reset() forgets held buttons so the next press is detected again', () => {
    const c = new GamepadController();
    const down = withButton(0, true);
    expect(c.poll(down).selectPressed).toBe(true);
    c.reset();
    expect(c.poll(down).selectPressed).toBe(true);
  });
});

describe('GamepadController.pollNavigator', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns null when getGamepads is not available', () => {
    vi.stubGlobal('navigator', {});
    expect(GamepadController.pollNavigator()).toBeNull();
  });

  it('returns null when no pad is connected or the pad has too few buttons', () => {
    vi.stubGlobal('navigator', { getGamepads: () => [null, { connected: false, axes: [0, 0, 0, 0], buttons: [] }] });
    expect(GamepadController.pollNavigator()).toBeNull();
    const short = pad();
    vi.stubGlobal('navigator', { getGamepads: () => [{ ...short, buttons: [{ value: 0 }, { value: 0 }] }] });
    expect(GamepadController.pollNavigator()).toBeNull();
  });

  it('returns the first connected standard pad', () => {
    const good = pad();
    vi.stubGlobal('navigator', { getGamepads: () => [null, { ...good, connected: false }, good] });
    expect(GamepadController.pollNavigator()).toBe(good);
  });

  it('returns null when getGamepads throws', () => {
    vi.stubGlobal('navigator', {
      getGamepads: () => {
        throw new Error('blocked');
      },
    });
    expect(GamepadController.pollNavigator()).toBeNull();
  });
});
