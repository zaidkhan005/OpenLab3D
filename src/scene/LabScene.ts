// Deep imports keep the 3D bundle small (backlog B-18): the '@babylonjs/core'
// barrel pulls in almost every Babylon module. Each builder file also
// registers itself, and the side-effect imports enable picking and outlines.
import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Plane } from '@babylonjs/core/Maths/math.plane.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import { CreatePlane } from '@babylonjs/core/Meshes/Builders/planeBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import '@babylonjs/core/Culling/ray.js';
import '@babylonjs/core/Rendering/outlineRenderer.js';
import type { ExperimentPackage, SceneKind } from '../experiments/types';
import { InteractionController, LocomotionController, type InteractionState, type LocomotionProfile } from '../interaction/controls';

/**
 * First-person 3D laboratory (Babylon.js, WebGL2).
 *
 * The scene renders the scientific state produced by the orchestrator. It does
 * not compute scientific values. Selection uses explicit click/ray picking;
 * looking alone never selects. Keyboard and mouse controls implement every
 * function (WASD move, arrow keys / mouse drag look, click select, G grab or
 * release, mouse wheel operate, hold Space analogue locomotion trigger).
 */

export interface SceneCallbacks {
  onInteraction(state: InteractionState, selectedId: string | null): void;
  onOperate(controlId: string, delta: number): void;
  onDrag(kind: 'amplitude' | 'lens', value: number): void;
  onGrabChange(grabbed: boolean): void;
}

/** Continuous input from a gamepad (see src/interaction/gamepad.ts). */
export interface ExternalInput {
  moveForward: number;
  moveRight: number;
  lookYaw: number;
  lookPitch: number;
  /** Analogue locomotion trigger 0..1, or null when the gamepad is not driving it. */
  trigger: number | null;
}

interface Target {
  meshes: Mesh[];
  kind: 'grab' | 'operate';
  control?: string;
}

interface Label {
  mesh: Mesh;
  mat: StandardMaterial;
  setText: (text: string) => void;
}

const BENCH_Y = 0.9;
const EYE_Y = 1.55;

export class LabScene {
  readonly canvas: HTMLCanvasElement;
  readonly engine: Engine;
  readonly scene: Scene;
  readonly camera: FreeCamera;
  readonly interaction = new InteractionController(3.2);
  readonly locomotion = new LocomotionController({ profile: 'seated' });

  private callbacks: SceneCallbacks;
  private kind: SceneKind;
  private targets = new Map<string, Target>();
  private labels = new Map<string, Label>();
  private selectedId: string | null = null;

  private yaw = 0;
  private pitch = 0.08;
  private keys = new Set<string>();
  private draggingLook = false;
  private pointerMoved = false;
  private downX = 0;
  private downY = 0;
  private grabbed: { id: string; kind: 'amplitude' | 'lens' } | null = null;
  private external: ExternalInput | null = null;

  // apparatus handles
  private mass: Mesh | null = null;
  private spring: Mesh | null = null;
  private stopcockHandle: Mesh | null = null;
  private buretteLiquid: Mesh | null = null;
  private flaskLiquid: Mesh | null = null;
  private flaskLiquidMat: StandardMaterial | null = null;
  private emfKnob: Mesh | null = null;
  private lensRoot: TransformNode | null = null;
  private screenRoot: TransformNode | null = null;
  private imageArrow: Mesh | null = null;
  private rayBoardMat: StandardMaterial | null = null;
  private rayBoardKey = '';
  private lastDisplayText = new Map<string, string>();

  private disposers: Array<() => void> = [];

  // optics bench constants (metres along the bench)
  private readonly opticsObjectBenchX = 0.10;

  constructor(canvas: HTMLCanvasElement, pkg: ExperimentPackage, callbacks: SceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.kind = pkg.manifest.scene;
    this.engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false }, true);
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.09, 0.12, 0.16, 1);
    this.camera = new FreeCamera('camera', new Vector3(0, EYE_Y, -0.45), this.scene);
    this.camera.fov = 1.0;
    this.camera.minZ = 0.04;
    this.camera.maxZ = 40;
    this.camera.rotation = new Vector3(this.pitch, this.yaw, 0);
    this.scene.activeCamera = this.camera;

    const hemi = new HemisphericLight('hemi', new Vector3(0.25, 1, 0.15), this.scene);
    hemi.intensity = 1.0;
    hemi.groundColor = new Color3(0.35, 0.38, 0.42);
    const dir = new DirectionalLight('dir', new Vector3(-0.35, -1, 0.45), this.scene);
    dir.intensity = 0.65;

    this.buildRoom();
    switch (this.kind) {
      case 'shm':
        this.buildShm();
        break;
      case 'circuit':
        this.buildCircuit();
        break;
      case 'titration':
        this.buildTitration();
        break;
      case 'optics':
        this.buildOptics();
        break;
    }
    this.attachInput();
  }

  // ---------------------------------------------------------------- helpers

  private material(name: string, hex: string, alpha = 1): StandardMaterial {
    const m = new StandardMaterial(name, this.scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.specularColor = new Color3(0.12, 0.12, 0.12);
    if (alpha < 1) {
      m.alpha = alpha;
      m.backFaceCulling = false;
    }
    return m;
  }

  private box(name: string, w: number, h: number, d: number, x: number, y: number, z: number, mat: StandardMaterial, parent?: TransformNode): Mesh {
    const m = CreateBox(name, { width: w, height: h, depth: d }, this.scene);
    m.position.set(x, y, z);
    m.material = mat;
    if (parent) m.parent = parent;
    return m;
  }

  private cylinder(
    name: string,
    height: number,
    diameter: number,
    x: number,
    y: number,
    z: number,
    mat: StandardMaterial,
    diameterTop?: number,
    parent?: TransformNode,
  ): Mesh {
    const m = CreateCylinder(name, { height, diameter, diameterTop, diameterBottom: diameter, tessellation: 20 }, this.scene);
    m.position.set(x, y, z);
    m.material = mat;
    if (parent) m.parent = parent;
    return m;
  }

  private addTarget(id: string, kind: 'grab' | 'operate', meshes: Mesh[], control?: string): void {
    for (const m of meshes) m.metadata = { ...(m.metadata ?? {}), targetId: id };
    this.targets.set(id, { meshes, kind, control });
  }

  private addLabel(key: string, text: string, width: number, height: number, x: number, y: number, z: number, opts: { color?: string; font?: number; billboard?: boolean; rotationY?: number } = {}): void {
    const texW = 512;
    const texH = Math.max(64, Math.round((texW * height) / width / 2) * 2);
    const dt = new DynamicTexture(`lab_${key}`, { width: texW, height: texH }, this.scene, true);
    const mat = new StandardMaterial(`labmat_${key}`, this.scene);
    mat.disableLighting = true;
    mat.emissiveTexture = dt;
    mat.diffuseTexture = dt;
    mat.emissiveColor = new Color3(1, 1, 1);
    mat.backFaceCulling = false;
    const color = opts.color ?? '#bfe3ff';
    const font = opts.font ?? 64;
    const setText = (t: string) => {
      const ctx = dt.getContext() as unknown as CanvasRenderingContext2D;
      ctx.fillStyle = '#0a1620';
      ctx.fillRect(0, 0, texW, texH);
      ctx.fillStyle = color;
      // Shrink the font when a longer text would overflow the texture width.
      const fitted = Math.max(16, Math.min(font, Math.floor((texW - 24) / (Math.max(1, t.length) * 0.62))));
      ctx.font = `bold ${fitted}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t, texW / 2, texH / 2 + 3);
      dt.update();
    };
    setText(text);
    const mesh = CreatePlane(`label_${key}`, { width, height }, this.scene);
    mesh.position.set(x, y, z);
    if (opts.rotationY) mesh.rotation.y = opts.rotationY;
    mesh.material = mat;
    mesh.isPickable = false;
    this.labels.set(key, { mesh, mat, setText });
  }

  private setLabel(key: string, text: string): void {
    if (this.lastDisplayText.get(key) === text) return;
    this.lastDisplayText.set(key, text);
    this.labels.get(key)?.setText(text);
  }

  // ---------------------------------------------------------------- room

  private buildRoom(): void {
    const floor = this.material('floorMat', '#39434f');
    const wall = this.material('wallMat', '#c9d2dc');
    const back = this.material('backMat', '#b7c4d2');
    const bench = this.material('benchMat', '#8a6a4a');
    const leg = this.material('legMat', '#4a5059');
    this.box('floor', 12, 0.1, 12, 0, -0.05, 0, floor);
    this.box('wallBack', 9, 3.4, 0.08, 0, 1.7, 3.45, back);
    this.box('wallLeft', 0.08, 3.4, 9, -4.2, 1.7, 0, wall);
    this.box('wallRight', 0.08, 3.4, 9, 4.2, 1.7, 0, wall);
    this.box('ceiling', 9, 0.08, 9, 0, 3.4, 0, this.material('ceilMat', '#e4e9ee'));
    // laboratory bench in front of the user
    this.box('benchTop', 3.4, 0.08, 1.5, 0, BENCH_Y - 0.04, 1.4, bench);
    for (const [lx, lz] of [
      [-1.55, 0.75],
      [1.55, 0.75],
      [-1.55, 2.05],
      [1.55, 2.05],
    ]) {
      this.box('benchLeg', 0.08, BENCH_Y - 0.08, 0.08, lx, (BENCH_Y - 0.08) / 2, lz, leg);
    }
    // wall posters make the room recognisable and give depth
    this.addLabel('roomTitle', 'OpenLab 3D', 1.4, 0.35, 0, 2.75, 3.4, { color: '#1d4ed8', font: 84 });
    // keep the title readable on a light strip
    this.labels.get('roomTitle')!.mat.diffuseColor = new Color3(1, 1, 1);
  }

  // ---------------------------------------------------------------- SHM

  private buildShm(): void {
    const steel = this.material('steel', '#9aa4ae');
    const dark = this.material('darkMetal', '#3b434c');
    const board = this.material('rulerBoard', '#f4f1e8');
    const tick = this.material('rulerTick', '#1b1b1b');
    const red = this.material('equilMark', '#d43c3c');
    const massMat = this.material('massMat', '#c88a2e');

    // retort stand
    this.box('shmBase', 0.36, 0.04, 0.26, -0.8, BENCH_Y + 0.02, 1.4, dark);
    this.cylinder('shmRod', 1.18, 0.03, -0.8, BENCH_Y + 0.04 + 0.59, 1.4, steel);
    this.box('shmArm', 0.72, 0.035, 0.045, -0.48, 2.08, 1.4, steel);
    this.cylinder('shmArmClamp', 0.07, 0.06, -0.14, 2.06, 1.4, dark);

    // spring (unit height cylinder, scaled in applyOutputs)
    const springMat = this.material('springMat', '#5d6670');
    this.spring = this.cylinder('spring', 1, 0.018, -0.14, 1.75, 1.4, springMat);

    // mass hanger
    this.mass = this.box('shmMass', 0.14, 0.16, 0.14, -0.14, 1.35, 1.4, massMat);
    this.addTarget('mass', 'grab', [this.mass]);

    // ruler board behind the mass with 1 cm ticks
    this.box('rulerBoard', 0.09, 0.96, 0.012, -0.42, 1.38, 1.46, board);
    for (let i = 0; i <= 30; i++) {
      const y = 0.92 + i * 0.03;
      const long = i % 5 === 0;
      this.box('tick', long ? 0.055 : 0.03, 0.004, 0.014, -0.42 - (long ? 0 : 0.012), y, 1.45, tick);
    }
    this.addLabel('shmRuler', '0 - 30 cm', 0.22, 0.055, -0.42, 1.9, 1.452, { color: '#1b1b1b', font: 54 });

    // equilibrium mark and photogate posts at equilibrium level
    this.box('equilMark', 0.1, 0.006, 0.016, -0.42, 1.35, 1.443, red);
    this.box('pgPostL', 0.025, 0.22, 0.025, -0.25, 1.35, 1.38, dark);
    this.box('pgPostR', 0.025, 0.22, 0.025, -0.03, 1.35, 1.38, dark);
    this.box('pgBeam', 0.2, 0.012, 0.012, -0.14, 1.44, 1.38, this.material('pgBeam', '#b23a3a', 0.85));
    this.addLabel('shmGate', 'photogate', 0.26, 0.06, -0.14, 1.24, 1.37, { color: '#ffd28a', font: 54 });

    // readout panel on the bench
    this.addLabel('shmReadout', 'x = 0.080 m', 0.62, 0.15, 0.42, 1.32, 1.75, { font: 68 });
    this.addLabel('shmPeriod', 'T0 = 0.993 s', 0.62, 0.11, 0.42, 1.13, 1.75, { color: '#9fe6b8', font: 56 });
    this.box('shmPanel', 0.66, 0.34, 0.02, 0.42, 1.23, 1.765, dark);
  }

  // ---------------------------------------------------------------- circuit

  private buildCircuit(): void {
    const boardMat = this.material('circuitBoard', '#2f5d50');
    const dark = this.material('psuMat', '#2b3138');
    const metal = this.material('knobMat', '#cfd6dd');
    const beige = this.material('resistorMat', '#d9c8a3');
    const band = this.material('bandMat', '#7a3b1f');

    this.box('circuitBoard', 2.3, 0.035, 0.85, 0, BENCH_Y + 0.018, 1.45, boardMat);

    // power supply
    this.box('psuBody', 0.48, 0.3, 0.36, -0.82, BENCH_Y + 0.035 + 0.15, 1.42, dark);
    this.addLabel('psuDisplay', 'EMF 6.0 V', 0.38, 0.1, -0.82, BENCH_Y + 0.035 + 0.2, 1.232, { color: '#ffd28a', font: 62 });
    this.emfKnob = this.cylinder('emfKnob', 0.045, 0.1, -0.82, BENCH_Y + 0.035 + 0.3 + 0.02, 1.5, metal);
    this.box('knobMark', 0.012, 0.012, 0.05, 0, 0.026, 0.02, band, this.emfKnob);
    this.addTarget('emf-knob', 'operate', [this.emfKnob], 'emf');
    this.addLabel('psuLabel', 'EMF knob: select + wheel', 0.46, 0.07, -0.82, 0.95, 1.16, { color: '#d7e3ee', font: 46 });

    // resistor R1 (foreground) and R2 (background)
    const r1 = this.box('resistorR1', 0.3, 0.1, 0.1, 0.05, BENCH_Y + 0.035 + 0.05, 1.3, beige);
    this.box('r1band1', 0.02, 0.1, 0.102, -0.05, 0, 0, band, r1);
    this.box('r1band2', 0.02, 0.1, 0.102, 0.05, 0, 0, this.material('bandGreen', '#2f7d3a'), r1);
    const r2 = this.box('resistorR2', 0.3, 0.1, 0.1, 0.05, BENCH_Y + 0.035 + 0.05, 1.72, beige);
    this.box('r2band1', 0.02, 0.1, 0.102, -0.05, 0, 0, band, r2);
    this.box('r2band2', 0.02, 0.1, 0.102, 0.05, 0, 0, this.material('bandBlue', '#2f4f9d'), r2);
    this.addLabel('r1Label', 'R1', 0.18, 0.06, 0.05, BENCH_Y + 0.035 + 0.135, 1.3, { font: 56 });
    this.addLabel('r2Label', 'R2 (parallel mode)', 0.42, 0.06, 0.05, BENCH_Y + 0.035 + 0.135, 1.72, { color: '#d7e3ee', font: 46 });

    // meters
    const meter = this.material('meterMat', '#333a42');
    this.box('voltmeter', 0.38, 0.28, 0.2, 0.44, BENCH_Y + 0.035 + 0.14, 1.3, meter);
    this.addLabel('voltDisplay', 'V = 5.71 V', 0.32, 0.11, 0.44, BENCH_Y + 0.035 + 0.15, 1.195, { color: '#8fe3ff', font: 62 });
    this.addLabel('voltLabel', 'voltmeter across R1', 0.38, 0.055, 0.44, BENCH_Y + 0.035 + 0.02, 1.3, { font: 42 });
    this.box('ammeter', 0.38, 0.28, 0.2, 0.92, BENCH_Y + 0.035 + 0.14, 1.3, meter);
    this.addLabel('ampDisplay', 'I = 0.571 A', 0.32, 0.11, 0.92, BENCH_Y + 0.035 + 0.15, 1.195, { color: '#8fe3ff', font: 62 });
    this.addLabel('ampLabel', 'ammeter with R1', 0.38, 0.055, 0.92, BENCH_Y + 0.035 + 0.02, 1.3, { font: 42 });

    // simple connecting wires drawn along the board
    const wireMat = this.material('wireMat', '#b23a3a');
    this.box('wire1', 0.6, 0.012, 0.012, 0.25, BENCH_Y + 0.06, 1.36, wireMat);
    this.box('wire2', 0.6, 0.012, 0.012, 0.25, BENCH_Y + 0.06, 1.62, wireMat);
    this.box('wire3', 0.012, 0.012, 0.36, 0.68, BENCH_Y + 0.06, 1.46, wireMat);
  }

  // ---------------------------------------------------------------- titration

  private buildTitration(): void {
    const steel = this.material('tSteel', '#9aa4ae');
    const dark = this.material('tDark', '#3b434c');
    const glass = this.material('tGlass', '#bfe3ff', 0.28);
    const liquid = this.material('tLiquid', '#7fb6ff', 0.65);
    const flaskLiquid = this.material('tFlaskLiquid', '#dfeefa', 0.55);
    this.flaskLiquidMat = flaskLiquid;

    // stand
    this.box('titBase', 0.4, 0.04, 0.3, -0.62, BENCH_Y + 0.02, 1.45, dark);
    this.cylinder('titRod', 1.35, 0.03, -0.62, BENCH_Y + 0.04 + 0.675, 1.45, steel);
    this.box('titArmTop', 0.5, 0.03, 0.04, -0.4, 2.22, 1.45, steel);
    this.box('titArmLow', 0.5, 0.03, 0.04, -0.4, 1.42, 1.45, steel);

    // burette (glass tube, inner liquid, tip and stopcock)
    this.cylinder('buretteGlass', 1.1, 0.055, -0.18, 1.64, 1.45, glass);
    this.buretteLiquid = this.cylinder('buretteLiquid', 1, 0.04, -0.18, 1.64, 1.45, liquid);
    this.cylinder('buretteTip', 0.1, 0.02, -0.18, 1.045, 1.45, glass);
    this.box('stopcockBody', 0.07, 0.045, 0.05, -0.18, 1.1, 1.45, this.material('stopMat', '#d9c8a3'));
    this.stopcockHandle = this.box('stopcockHandle', 0.09, 0.02, 0.025, -0.18, 1.1, 1.41, this.material('stopHandle', '#c24b3a'));
    this.addTarget('stopcock', 'operate', [this.stopcockHandle], 'stopcock');
    this.addLabel('titStopLabel', 'stopcock: select + wheel', 0.44, 0.065, -0.18, 1.02, 1.37, { color: '#ffd28a', font: 42 });

    // conical flask
    const flaskGlass = this.cylinder('flaskGlass', 0.36, 0.3, 0.22, BENCH_Y + 0.18, 1.45, glass, 0.075);
    this.flaskLiquid = this.cylinder('flaskLiquid', 1, 0.2, 0.22, BENCH_Y + 0.06, 1.45, flaskLiquid);
    this.cylinder('flaskNeck', 0.1, 0.06, 0.22, BENCH_Y + 0.41, 1.45, glass);
    void flaskGlass;

    // pH meter and electrode
    this.box('phMeter', 0.36, 0.24, 0.22, 0.78, BENCH_Y + 0.02 + 0.12, 1.42, dark);
    this.addLabel('phDisplay', 'pH 1.00', 0.3, 0.11, 0.78, BENCH_Y + 0.02 + 0.135, 1.305, { color: '#ffd28a', font: 66 });
    this.addLabel('phLabel', 'pH meter', 0.24, 0.055, 0.78, BENCH_Y + 0.02 + 0.005, 1.42, { font: 48 });
    const electrode = this.cylinder('electrode', 0.5, 0.018, 0.5, BENCH_Y + 0.28, 1.45, dark);
    electrode.rotation.z = -0.5;

    this.addLabel('titVolume', 'V = 0.00 mL', 0.42, 0.1, 0.22, BENCH_Y + 0.62, 1.72, { color: '#bfe3ff', font: 60 });
    this.addLabel('titIndicator', 'phenolphthalein', 0.42, 0.055, 0.22, BENCH_Y + 0.5, 1.72, { color: '#f2b8d0', font: 44 });
  }

  // ---------------------------------------------------------------- optics

  private buildOptics(): void {
    const rail = this.material('railMat', '#39424c');
    const tick = this.material('railTick', '#e8edf2');
    const glass = this.material('lensGlass', '#a9d6ff', 0.35);
    const dark = this.material('optDark', '#3b434c');
    const arrowMat = this.material('objArrow', '#ffd166');
    arrowMat.emissiveColor = new Color3(0.5, 0.4, 0.1);

    // optical bench rail from bench x = 0 to 1.10 m; world x = benchX - 0.55
    this.box('rail', 3.1, 0.05, 0.1, 0, BENCH_Y + 0.025, 1.45, rail);
    for (let i = 0; i <= 22; i++) {
      const benchX = i * 0.05;
      this.box('railTick', 0.006, 0.012, i % 2 === 0 ? 0.08 : 0.05, benchX - 0.55, BENCH_Y + 0.055, 1.45, tick);
    }

    // object arrow at benchX = 0.10
    const objX = this.opticsObjectBenchX - 0.55;
    this.box('objPost', 0.02, 0.3, 0.02, objX, BENCH_Y + 0.2, 1.45, dark);
    this.box('objArrow', 0.025, 0.12, 0.03, objX, BENCH_Y + 0.42, 1.45, arrowMat);

    // lens on a post (root node moves along the bench)
    this.lensRoot = new TransformNode('lensRoot', this.scene);
    this.lensRoot.position.set(this.opticsObjectBenchX + 0.3 - 0.55, 0, 0);
    const lens = CreateCylinder('lens', { height: 0.022, diameter: 0.3, tessellation: 28 }, this.scene);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, BENCH_Y + 0.38, 1.45);
    lens.material = glass;
    lens.parent = this.lensRoot;
    const post = this.box('lensPost', 0.024, 0.34, 0.024, 0, BENCH_Y + 0.2, 1.45, dark, this.lensRoot);
    const holder = this.box('lensHolder', 0.08, 0.03, 0.08, 0, BENCH_Y + 0.07, 1.45, dark, this.lensRoot);
    this.addTarget('lens', 'grab', [lens, post, holder]);

    // screen (root node moves to image position); image arrow hangs from the optical axis
    this.screenRoot = new TransformNode('screenRoot', this.scene);
    this.screenRoot.position.set(this.opticsObjectBenchX + 0.3 + 0.15 - 0.55, 0, 0);
    const screen = this.box('screen', 0.02, 0.4, 0.3, 0, BENCH_Y + 0.33, 1.45, this.material('screenMat', '#eef2f6'), this.screenRoot);
    this.box('screenPost', 0.024, 0.3, 0.024, 0, BENCH_Y + 0.17, 1.45, dark, this.screenRoot);
    void screen;
    this.imageArrow = this.box('imageArrow', 0.012, 0.04, 0.03, 0.014, BENCH_Y + 0.33 - 0.02, 1.45, this.material('imgArrow', '#f28b3c'), this.screenRoot);
    this.imageArrow.parent = this.screenRoot;

    this.addLabel('optReadout', 'image: real, inverted', 0.66, 0.12, 0.52, 1.5, 1.66, { font: 46, color: '#ffd28a' });

    // ray diagram board on the back wall (visual aid only)
    const dt = new DynamicTexture('rayTex', { width: 640, height: 420 }, this.scene, true);
    const mat = new StandardMaterial('rayMat', this.scene);
    mat.disableLighting = true;
    mat.emissiveTexture = dt;
    mat.diffuseTexture = dt;
    mat.emissiveColor = new Color3(1, 1, 1);
    const boardMesh = CreatePlane('rayBoard', { width: 1.05, height: 0.7 }, this.scene);
    boardMesh.position.set(0.42, 1.95, 3.4);
    boardMesh.material = mat;
    this.rayBoardMat = mat;
    this.rayBoardKey = '';
    void dt;
  }

  private drawRayDiagram(key: string, n1: number, n2: number, theta1Deg: number): void {
    if (key === this.rayBoardKey || !this.rayBoardMat) return;
    this.rayBoardKey = key;
    const dt = this.rayBoardMat.emissiveTexture as DynamicTexture;
    const ctx = dt.getContext() as unknown as CanvasRenderingContext2D;
    const W = 640;
    const H = 420;
    ctx.fillStyle = '#f7fafc';
    ctx.fillRect(0, 0, W, H);
    const ox = W / 2;
    const oy = H / 2;
    // media regions
    ctx.fillStyle = '#e8f1fb';
    ctx.fillRect(0, 0, W, oy);
    ctx.fillStyle = '#d6e6d8';
    ctx.fillRect(0, oy, W, H - oy);
    ctx.strokeStyle = '#33414f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, oy);
    ctx.lineTo(W - 40, oy);
    ctx.stroke();
    // normal
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ox, 30);
    ctx.lineTo(ox, H - 30);
    ctx.stroke();
    ctx.setLineDash([]);
    const t1 = (theta1Deg * Math.PI) / 180;
    const sin2 = (n1 / n2) * Math.sin(t1);
    const L = 150;
    // incident ray (from upper-left to origin)
    ctx.strokeStyle = '#d43c3c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox - L * Math.sin(t1), oy - L * Math.cos(t1));
    ctx.lineTo(ox, oy);
    ctx.stroke();
    // arrow head on incident ray
    ctx.beginPath();
    ctx.arc(ox, oy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#d43c3c';
    ctx.fill();
    if (Math.abs(sin2) <= 1) {
      const t2 = Math.asin(sin2);
      ctx.strokeStyle = '#1d6fd8';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + L * Math.sin(t2), oy + L * Math.cos(t2));
      ctx.stroke();
      ctx.fillStyle = '#1d6fd8';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`theta2 = ${((t2 * 180) / Math.PI).toFixed(1)} deg`, ox + 60, oy + 120);
    } else {
      // total internal reflection: reflected ray back into medium 1
      ctx.strokeStyle = '#1d6fd8';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + L * Math.sin(t1), oy - L * Math.cos(t1));
      ctx.stroke();
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('total internal reflection (no refracted ray)', 70, H - 26);
    }
    ctx.fillStyle = '#17212b';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`n1 = ${n1.toFixed(2)}`, 50, 40);
    ctx.fillText(`n2 = ${n2.toFixed(2)}`, 50, H - 22);
    ctx.fillText(`theta1 = ${theta1Deg.toFixed(0)} deg`, 220, 40);
    ctx.fillText('ray diagram (visual aid)', 160, 20);
    dt.update();
  }

  // ---------------------------------------------------------------- input

  private attachInput(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys.add(k);
      if (k === 'g' && !e.repeat) this.toggleGrab();
      if (k === 'escape') this.clearSelection();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => this.keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    this.disposers.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    });

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.downX = e.clientX;
      this.downY = e.clientY;
      this.pointerMoved = false;
      this.draggingLook = !this.grabbed;
    };
    const onPointerMove = (e: PointerEvent) => {
      const dx = e.movementX ?? 0;
      const dy = e.movementY ?? 0;
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) this.pointerMoved = true;
      if (this.grabbed) {
        this.updateGrabDrag(e.clientX, e.clientY);
        return;
      }
      if (this.draggingLook) {
        this.yaw += dx * 0.0032;
        this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch + dy * 0.0032));
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.draggingLook = false;
      if (!this.pointerMoved && !this.grabbed) {
        const rect = this.canvas.getBoundingClientRect();
        this.handleClick(e.clientX - rect.left, e.clientY - rect.top);
      }
    };
    const onWheel = (e: WheelEvent) => {
      if (!this.selectedId || this.grabbed) return;
      const target = this.targets.get(this.selectedId);
      if (!target || target.kind !== 'operate' || !target.control) return;
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1;
      const step = target.control === 'stopcock' ? 0.1 : target.control === 'emf' ? 0.5 : 0.1;
      this.callbacks.onOperate(target.control, dir * step);
    };
    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerup', onPointerUp);
    this.canvas.addEventListener('wheel', onWheel, { passive: false });
    this.disposers.push(() => {
      this.canvas.removeEventListener('pointerdown', onPointerDown);
      this.canvas.removeEventListener('pointermove', onPointerMove);
      this.canvas.removeEventListener('pointerup', onPointerUp);
      this.canvas.removeEventListener('wheel', onWheel);
    });
  }

  private handleClick(localX: number, localY: number): void {
    const pick = this.scene.pick(localX, localY, (m) => !!(m.metadata && m.metadata.targetId));
    const id = (pick?.pickedMesh?.metadata?.targetId as string | undefined) ?? null;
    if (id) {
      const target = this.targets.get(id);
      if (target) {
        const centre = target.meshes[0].getAbsolutePosition();
        const distance = Vector3.Distance(this.camera.position, centre);
        this.interaction.select(id, distance);
      }
    } else {
      this.interaction.deselect();
    }
    this.syncSelection();
  }

  private clearSelection(): void {
    if (this.grabbed) this.endGrab();
    this.interaction.deselect();
    this.syncSelection();
  }

  private toggleGrab(): void {
    if (this.grabbed) {
      this.endGrab();
      return;
    }
    const id = this.interaction.selectedId;
    if (!id) return;
    const target = this.targets.get(id);
    if (!target || target.kind !== 'grab') return;
    if (!this.interaction.grab(1, 0.5)) return;
    const dragKind: 'amplitude' | 'lens' = id === 'mass' ? 'amplitude' : 'lens';
    this.grabbed = { id, kind: dragKind };
    this.callbacks.onGrabChange(true);
    this.callbacks.onInteraction(this.interaction.state, this.selectedId);
    this.syncSelection();
  }

  private endGrab(): void {
    if (!this.grabbed) return;
    const id = this.interaction.release();
    this.grabbed = null;
    if (id) this.selectedId = id;
    this.callbacks.onGrabChange(false);
    this.callbacks.onInteraction(this.interaction.state, this.selectedId);
    this.syncSelection();
  }

  private updateGrabDrag(clientX: number, clientY: number): void {
    if (!this.grabbed) return;
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const ray = this.scene.createPickingRay(px, py, Matrix.Identity(), this.camera);
    if (this.grabbed.kind === 'amplitude') {
      // Intersect the vertical plane of the mass; vertical position sets the displacement.
      const plane = new Plane(0, 0, 1, -1.4);
      const d = ray.intersectsPlane(plane);
      if (d === null) return;
      const p = ray.origin.add(ray.direction.scale(d));
      const value = Math.max(-0.3, Math.min(0.3, 1.35 - p.y));
      this.callbacks.onDrag('amplitude', value);
    } else if (this.grabbed.kind === 'lens') {
      const plane = new Plane(0, 1, 0, -(BENCH_Y + 0.38));
      const d = ray.intersectsPlane(plane);
      if (d === null) return;
      const p = ray.origin.add(ray.direction.scale(d));
      const benchX = p.x + 0.55;
      const value = Math.max(0.13, Math.min(0.9, benchX - this.opticsObjectBenchX));
      this.callbacks.onDrag('lens', value);
    }
  }

  private syncSelection(): void {
    const id = this.interaction.selectedId;
    this.selectedId = id;
    for (const [tid, target] of this.targets) {
      const on = tid === id;
      for (const m of target.meshes) {
        m.renderOutline = on;
        m.outlineColor = new Color3(1, 0.82, 0.25);
        m.outlineWidth = 0.006;
      }
    }
    this.callbacks.onInteraction(this.interaction.state, id);
  }

  getInteractionState(): InteractionState {
    return this.interaction.state;
  }

  // ---------------------------------------------------------------- per-frame

  setProfile(profile: LocomotionProfile): void {
    this.locomotion.setConfig({ profile });
  }

  setLocomotionMaxSpeed(maxSpeed: number): void {
    this.locomotion.setConfig({ maxSpeed });
  }

  setLocomotionDeadZone(deadZone: number): void {
    this.locomotion.setConfig({ deadZone });
  }

  /**
   * Continuous gamepad input, applied on the next renderFrame. Pass null to
   * release it (keyboard and mouse stay active at the same time).
   */
  setExternalInput(input: ExternalInput | null): void {
    this.external = input;
  }

  /**
   * Gamepad A button: release the held object; else grab the selected object;
   * else select the apparatus under the crosshair (and grab it if it is a
   * grab target). Selection is always explicit, never from looking alone.
   */
  gamepadAction(): void {
    if (this.grabbed) {
      this.endGrab();
      return;
    }
    const id = this.interaction.selectedId;
    const target = id ? this.targets.get(id) : undefined;
    if (target && target.kind === 'grab') {
      this.toggleGrab();
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    this.handleClick(rect.width / 2, rect.height / 2);
    const sel = this.interaction.selectedId;
    const selTarget = sel ? this.targets.get(sel) : undefined;
    if (selTarget && selTarget.kind === 'grab') this.toggleGrab();
  }

  /** Gamepad B button: release and deselect. */
  gamepadDeselect(): void {
    this.clearSelection();
  }

  /** Gamepad shoulder buttons: operate the selected knob or stopcock (-1 / +1). */
  gamepadOperate(dir: number): void {
    if (!this.selectedId || this.grabbed) return;
    const target = this.targets.get(this.selectedId);
    if (!target || target.kind !== 'operate' || !target.control) return;
    const step = target.control === 'stopcock' ? 0.1 : target.control === 'emf' ? 0.5 : 0.1;
    this.callbacks.onOperate(target.control, dir * step);
  }

  /** Advance camera and locomotion for a real-time delta (seconds). */
  renderFrame(dtSec: number): void {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);
    const k = this.keys;
    // keyboard look
    const turnSpeed = 1.8;
    if (k.has('arrowleft')) this.yaw -= turnSpeed * dt;
    if (k.has('arrowright')) this.yaw += turnSpeed * dt;
    if (k.has('arrowup')) this.pitch = Math.min(1.1, this.pitch - turnSpeed * 0.7 * dt);
    if (k.has('arrowdown')) this.pitch = Math.max(-1.1, this.pitch + turnSpeed * 0.7 * dt);
    const ext = this.external;
    if (ext) {
      if (ext.lookYaw !== 0) this.yaw += ext.lookYaw * 2.2 * dt;
      if (ext.lookPitch !== 0) this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch + ext.lookPitch * 1.6 * dt));
    }

    const forward = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let move = new Vector3(0, 0, 0);
    const wasdSpeed = k.has('shift') ? 2.4 : 1.2;
    if (k.has('w')) move = move.add(forward.scale(wasdSpeed));
    if (k.has('s')) move = move.add(forward.scale(-wasdSpeed));
    if (k.has('d')) move = move.add(right.scale(wasdSpeed));
    if (k.has('a')) move = move.add(right.scale(-wasdSpeed));
    if (ext) {
      const mf = Math.max(-1, Math.min(1, ext.moveForward)) * 1.6;
      const mr = Math.max(-1, Math.min(1, ext.moveRight)) * 1.6;
      if (mf !== 0) move = move.add(forward.scale(mf));
      if (mr !== 0) move = move.add(right.scale(mr));
    }

    // analogue trigger locomotion (Space is the keyboard stand-in; RT on a gamepad)
    const trigger = ext && ext.trigger !== null ? Math.max(0, Math.min(1, ext.trigger)) : k.has(' ') && !this.grabbed ? 1 : 0;
    const loco = this.locomotion.update(dt, {
      trigger,
      headYaw: this.yaw,
      bodyYaw: this.yaw,
      handFree: !this.grabbed,
    });
    if (loco.speed > 0 && loco.yaw !== null) {
      move = move.add(new Vector3(Math.sin(loco.yaw), 0, Math.cos(loco.yaw)).scale(loco.speed));
    }

    const pos = this.camera.position;
    pos.x = Math.max(-3.6, Math.min(3.6, pos.x + move.x * dt));
    // stay on the user side of the bench so the apparatus is not walked through
    pos.z = Math.max(-2.6, Math.min(0.6, pos.z + move.z * dt));
    pos.y = EYE_Y;
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.scene.render();
  }

  getCameraInfo(): { yaw: number; z: number; x: number; locoSpeed: number } {
    return { yaw: this.yaw, x: this.camera.position.x, z: this.camera.position.z, locoSpeed: this.locomotion.speed };
  }

  /** Update apparatus visuals from solver outputs and declared parameters. */
  applyOutputs(out: Record<string, number>, params: Record<string, number>): void {
    switch (this.kind) {
      case 'shm': {
        const x = out.x ?? 0;
        const massY = 1.35 - x;
        if (this.mass) this.mass.position.y = massY;
        if (this.spring) {
          const top = 2.06;
          const bottom = massY + 0.09;
          const len = Math.max(0.05, top - bottom);
          this.spring.scaling.y = len;
          this.spring.position.y = top - len / 2;
        }
        this.setLabel('shmReadout', `x = ${x >= 0 ? '+' : ''}${x.toFixed(3)} m`);
        this.setLabel('shmPeriod', `T0 = ${(out.period ?? 0).toFixed(3)} s`);
        break;
      }
      case 'circuit': {
        const emf = params.emf ?? 0;
        if (this.emfKnob) this.emfKnob.rotation.y = -(emf / 12) * Math.PI * 1.5;
        this.setLabel('psuDisplay', `EMF ${emf.toFixed(1)} V`);
        this.setLabel('voltDisplay', `V = ${(out.voltageR1 ?? 0).toFixed(2)} V`);
        this.setLabel('ampDisplay', `I = ${(out.current1 ?? 0).toFixed(3)} A`);
        break;
      }
      case 'titration': {
        const added = out.addedVolume ?? 0;
        const remaining = Math.max(0, 50 - added);
        if (this.buretteLiquid) {
          const fullH = 0.86;
          const h = Math.max(0.01, (fullH * remaining) / 50);
          this.buretteLiquid.scaling.y = h;
          this.buretteLiquid.position.y = 2.18 - h / 2;
        }
        if (this.stopcockHandle) this.stopcockHandle.rotation.y = (out.stopcock ?? 0) * 1.3;
        const vol = (params.acidVolume ?? 25) + added;
        if (this.flaskLiquid) {
          const h = Math.max(0.02, Math.min(0.24, vol * 0.0024));
          this.flaskLiquid.scaling.y = h;
          this.flaskLiquid.position.y = BENCH_Y + 0.02 + h / 2;
        }
        if (this.flaskLiquidMat) {
          const f = Math.max(0, Math.min(1, out.indicatorBasicFraction ?? 0));
          // colourless (pale blue) -> phenolphthalein pink
          this.flaskLiquidMat.diffuseColor = new Color3(0.87 - 0.09 * f, 0.93 - 0.62 * f, 0.98 - 0.4 * f);
        }
        this.setLabel('phDisplay', `pH ${(out.pH ?? 0).toFixed(2)}`);
        this.setLabel('titVolume', `V = ${added.toFixed(2)} mL`);
        break;
      }
      case 'optics': {
        const doValue = params.objectDistance ?? 0.3;
        const f = params.focalLength ?? 0.1;
        const dI = out.imageDistance ?? Infinity;
        const m = out.magnification ?? 0;
        const hO = params.objectHeight ?? 0.04;
        const lensBenchX = this.opticsObjectBenchX + doValue;
        if (this.lensRoot) this.lensRoot.position.x = lensBenchX - 0.55;
        const real = Number.isFinite(dI) && dI > 0;
        if (this.screenRoot) {
          this.screenRoot.setEnabled(real);
          if (real) this.screenRoot.position.x = lensBenchX + dI - 0.55;
        }
        if (this.imageArrow) {
          const h = Math.abs(m * hO);
          const shown = Math.max(0.012, Math.min(0.34, h));
          this.imageArrow.scaling.y = shown / 0.04;
          this.imageArrow.position.y = BENCH_Y + 0.33 + (m < 0 ? -shown / 2 + 0.0 : shown / 2);
          this.imageArrow.setEnabled(real);
        }
        this.drawRayDiagram(
          `${params.n1}|${params.n2}|${params.incidenceAngle}|${f}`,
          params.n1 ?? 1,
          params.n2 ?? 1.5,
          params.incidenceAngle ?? 30,
        );
        this.setLabel(
          'optReadout',
          `${real ? `di = ${dI.toFixed(3)} m, m = ${m.toFixed(2)}` : 'virtual image (not on screen)'}`,
        );
        break;
      }
    }
  }

  dispose(): void {
    for (const d of this.disposers) d();
    this.disposers = [];
    this.engine.dispose();
  }
}
