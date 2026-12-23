import { describe, expect, it } from 'vitest';
import { InteractionController, LocomotionController } from '../src/interaction/controls';
import { SpringGrasp, vec3, vdist, vlen } from '../src/interaction/grasp';
import { NullTrackingRuntime, createTrackingRuntime } from '../src/interaction/tracking';

describe('interaction state machine', () => {
  it('look never selects and keeps state idle', () => {
    const c = new InteractionController();
    c.look();
    expect(c.state).toBe('idle');
    expect(c.selectedId).toBeNull();
  });

  it('requires explicit select -> grab -> release -> deselect order', () => {
    const c = new InteractionController();
    expect(c.grab()).toBe(false);
    expect(c.select('stopcock', 1.2)).toBe(true);
    expect(c.state).toBe('selected');
    expect(c.grab(0.9)).toBe(true);
    expect(c.grabbedId).toBe('stopcock');
    expect(c.release()).toBe('stopcock');
    expect(c.state).toBe('selected');
    c.deselect();
    expect(c.state).toBe('idle');
    expect(c.release()).toBeNull();
  });

  it('rejects selecting an object out of reach and selecting while holding', () => {
    const c = new InteractionController(2.0);
    expect(c.select('far', 3.0)).toBe(false);
    expect(c.state).toBe('idle');
    c.select('a', 1.0);
    c.grab();
    expect(c.select('b', 0.5)).toBe(false);
    expect(c.selectedId).toBe('a');
    expect(c.getEvents().at(-1)?.type).toBe('rejected');
  });

  it('rejects a weak grab below the confidence threshold', () => {
    const c = new InteractionController();
    c.select('burette', 1.0);
    expect(c.grab(0.2, 0.5)).toBe(false);
    expect(c.state).toBe('selected');
    expect(c.grab(0.6, 0.5)).toBe(true);
  });

  it('operate needs a selected apparatus and records the intent', () => {
    const c = new InteractionController();
    expect(c.operate('stopcock', 0.1)).toBe(false);
    c.select('burette', 1.0);
    expect(c.operate('stopcock', 0.1)).toBe(true);
    expect(c.getEvents().at(-1)).toMatchObject({ type: 'operated', controlId: 'stopcock', delta: 0.1 });
  });
});

describe('locomotion profiles (seated and standing)', () => {
  it('seated: direction latches at trigger onset and stays stable while looking around', () => {
    const loco = new LocomotionController({ profile: 'seated', maxSpeed: 2, acceleration: 4, deceleration: 4, deadZone: 0.1 });
    // Hold trigger, head yaw 0.3 rad; then turn head to 1.5 rad while held.
    for (let i = 0; i < 30; i++) loco.update(1 / 60, { trigger: 0.55, headYaw: 0.3, bodyYaw: null, handFree: true });
    let out = loco.update(1 / 60, { trigger: 0.55, headYaw: 1.5, bodyYaw: null, handFree: true });
    expect(out.yaw).toBeCloseTo(0.3, 12);
    // Speed is accelerating toward maxSpeed * effective trigger = 2 * (0.55-0.1)/0.9 = 1.0 m/s.
    expect(out.speed).toBeGreaterThan(0.5);
    expect(out.speed).toBeLessThanOrEqual(1.0 + 1e-12);
    // Release: speed decelerates smoothly to zero; direction cleared when stopped.
    let stopped = false;
    for (let i = 0; i < 60; i++) {
      out = loco.update(1 / 60, { trigger: 0, headYaw: 1.5, bodyYaw: null, handFree: true });
      if (out.speed === 0) {
        stopped = true;
        expect(out.yaw).toBeNull();
        break;
      }
    }
    expect(stopped).toBe(true);
    // New activation with the new head direction latches a new direction.
    for (let i = 0; i < 10; i++) out = loco.update(1 / 60, { trigger: 0.55, headYaw: 1.5, bodyYaw: null, handFree: true });
    expect(out.yaw).toBeCloseTo(1.5, 12);
  });

  it('seated: direction remains fixed during deceleration after release', () => {
    const loco = new LocomotionController({ profile: 'seated', maxSpeed: 1.5, acceleration: 10, deceleration: 1, deadZone: 0 });
    for (let i = 0; i < 10; i++) loco.update(1 / 60, { trigger: 1, headYaw: 0.2, bodyYaw: null, handFree: true });
    const out = loco.update(1 / 60, { trigger: 0, headYaw: 0.9, bodyYaw: null, handFree: true });
    expect(out.speed).toBeGreaterThan(0);
    expect(out.yaw).toBeCloseTo(0.2, 12);
  });

  it('standing: travel direction follows body yaw, independent of head yaw', () => {
    const loco = new LocomotionController({ profile: 'standing', maxSpeed: 1.5, acceleration: 10, deadZone: 0 });
    let out = loco.update(1 / 60, { trigger: 0.5, headYaw: -1.0, bodyYaw: 0.4, handFree: true });
    expect(out.yaw).toBeCloseTo(0.4, 12);
    for (let i = 0; i < 10; i++) out = loco.update(1 / 60, { trigger: 0.5, headYaw: -1.0, bodyYaw: 0.9, handFree: true });
    expect(out.yaw).toBeCloseTo(0.9, 12);
    expect(out.speed).toBeCloseTo(0.75, 9);
  });

  it('standing: no body orientation means no travel', () => {
    const loco = new LocomotionController({ profile: 'standing', deadZone: 0 });
    const out = loco.update(0.1, { trigger: 1, headYaw: 0, bodyYaw: null, handFree: true });
    expect(out.speed).toBe(0);
    expect(out.yaw).toBeNull();
  });

  it('trigger below the dead zone gives no movement', () => {
    const loco = new LocomotionController({ profile: 'seated', deadZone: 0.2 });
    for (let i = 0; i < 30; i++) {
      const out = loco.update(1 / 60, { trigger: 0.15, headYaw: 0, bodyYaw: null, handFree: true });
      expect(out.speed).toBe(0);
    }
  });

  it('a hand holding an object cannot trigger locomotion', () => {
    const loco = new LocomotionController({ profile: 'seated', deadZone: 0 });
    for (let i = 0; i < 30; i++) {
      const out = loco.update(1 / 60, { trigger: 1, headYaw: 0, bodyYaw: null, handFree: false });
      expect(out.speed).toBe(0);
    }
  });

  it('switching profile clears the latched seated direction', () => {
    const loco = new LocomotionController({ profile: 'seated', deadZone: 0, acceleration: 10 });
    for (let i = 0; i < 10; i++) loco.update(1 / 60, { trigger: 1, headYaw: 0.5, bodyYaw: null, handFree: true });
    loco.setConfig({ profile: 'standing' });
    const out = loco.update(1 / 60, { trigger: 1, headYaw: 0.5, bodyYaw: 0.1, handFree: true });
    expect(out.yaw).toBeCloseTo(0.1, 12);
  });
});

describe('SpringGrasp constraint', () => {
  it('keeps release velocity when a grasp starts', () => {
    const g = SpringGrasp.start(vec3(0, 0, 0), vec3(0.2, 0, 0));
    expect(g.releaseVelocity().x).toBeCloseTo(0.2, 12);
  });

  it('converges smoothly to a moving target without large overshoot', () => {
    const g = SpringGrasp.start(vec3(0, 1, 0), vec3());
    const target = vec3(0.5, 1, -0.2);
    let maxDistanceAfterHalfSecond = 0;
    for (let i = 0; i < 180; i++) {
      g.update(target, 1 / 120);
      if (i > 60) maxDistanceAfterHalfSecond = Math.max(maxDistanceAfterHalfSecond, vdist(g.pos, target));
    }
    expect(vdist(g.pos, target)).toBeLessThan(0.002);
    expect(maxDistanceAfterHalfSecond).toBeLessThan(0.05);
    expect(vlen(g.releaseVelocity())).toBeLessThan(0.05);
  });

  it('is deterministic and independent of the call rate for the same total time', () => {
    const a = SpringGrasp.start(vec3(), vec3());
    const b = SpringGrasp.start(vec3(), vec3());
    const target = vec3(0.3, 0.2, 0);
    for (let i = 0; i < 60; i++) a.update(target, 1 / 60);
    for (let i = 0; i < 120; i++) b.update(target, 1 / 120);
    expect(vdist(a.pos, b.pos)).toBeLessThan(1e-6);
  });

  it('ignores non-positive or non-finite dt', () => {
    const g = SpringGrasp.start(vec3(0.1, 0, 0), vec3());
    g.update(vec3(1, 0, 0), 0);
    g.update(vec3(1, 0, 0), Number.NaN);
    expect(g.pos.x).toBe(0.1);
  });
});

describe('tracking runtime interface', () => {
  it('null runtime reports unavailable and camera off', () => {
    const rt = createTrackingRuntime();
    expect(rt).toBeInstanceOf(NullTrackingRuntime);
    const st = rt.status();
    expect(st.state).toBe('unavailable');
    expect(st.cameraActive).toBe(false);
    expect(rt.capabilities).toEqual({ head: false, hands: false, body: false });
  });

  it('start() rejects explicitly instead of pretending to track', async () => {
    const rt = new NullTrackingRuntime();
    await expect(rt.start()).rejects.toThrow(/No tracking provider/);
  });
});
