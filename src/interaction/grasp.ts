/**
 * Stable grasp constraint (FR-12, ADR-0005): a spring-damper that pulls the
 * held object towards the grip target. The object is never glued to a hand
 * landmark: it keeps inertia, overshoot is damped, and confidence gating /
 * hand loss are handled by releasing the constraint (see controls.ts) so that
 * the object keeps its current velocity.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function vec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z };
}

export function vadd(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function vsub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function vscale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function vlen(a: Vec3): number {
  return Math.hypot(a.x, a.y, a.z);
}

export function vdist(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export interface SpringGraspConfig {
  /** Spring constant in N/m (per kilogram of held object: acceleration form). */
  stiffness: number;
  /** Damping in 1/s. Critical damping is 2 * sqrt(stiffness). */
  damping: number;
  /** Maximum acceleration magnitude (m/s^2) to keep the grip stable. */
  maxAcceleration: number;
  /** Fixed integration step (s). */
  dt: number;
}

export const DEFAULT_GRASP: SpringGraspConfig = {
  stiffness: 160,
  damping: 25,
  maxAcceleration: 60,
  dt: 1 / 120,
};

/**
 * Critically-ish damped spring-damper in acceleration form:
 *     a = k (target - pos) - c v
 * integrated with semi-implicit Euler at a fixed internal step.
 */
export class SpringGrasp {
  pos: Vec3;
  vel: Vec3 = vec3();
  private cfg: SpringGraspConfig;
  private pending = 0;

  constructor(initial: Vec3 = vec3(), config: Partial<SpringGraspConfig> = {}) {
    this.pos = { ...initial };
    this.cfg = { ...DEFAULT_GRASP, ...config };
  }

  /** Begin a grasp: object keeps its current velocity; the grip starts at the object. */
  static start(objectPos: Vec3, objectVel: Vec3, config: Partial<SpringGraspConfig> = {}): SpringGrasp {
    const g = new SpringGrasp(objectPos, config);
    g.vel = { ...objectVel };
    return g;
  }

  getConfig(): SpringGraspConfig {
    return { ...this.cfg };
  }

  /** Step towards `target` by dt real seconds. Returns the new position. */
  update(target: Vec3, dt: number): Vec3 {
    if (!(dt > 0) || !Number.isFinite(dt)) return this.pos;
    this.pending += Math.min(dt, 0.1);
    const h = this.cfg.dt;
    while (this.pending >= h - 1e-12) {
      const ax = this.cfg.stiffness * (target.x - this.pos.x) - this.cfg.damping * this.vel.x;
      const ay = this.cfg.stiffness * (target.y - this.pos.y) - this.cfg.damping * this.vel.y;
      const az = this.cfg.stiffness * (target.z - this.pos.z) - this.cfg.damping * this.vel.z;
      const amag = Math.hypot(ax, ay, az);
      const scale = amag > this.cfg.maxAcceleration ? this.cfg.maxAcceleration / amag : 1;
      this.vel.x += ax * scale * h;
      this.vel.y += ay * scale * h;
      this.vel.z += az * scale * h;
      this.pos.x += this.vel.x * h;
      this.pos.y += this.vel.y * h;
      this.pos.z += this.vel.z * h;
      this.pending -= h;
    }
    return this.pos;
  }

  /** Velocity at release; the caller keeps it as the object's free velocity. */
  releaseVelocity(): Vec3 {
    return { ...this.vel };
  }

  distanceTo(target: Vec3): number {
    return vdist(this.pos, target);
  }
}
