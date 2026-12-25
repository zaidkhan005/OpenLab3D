/**
 * Experiment package types (docs/specifications/experiment-package.md, v0.1 subset).
 * Built-in packages are bundled with the app; imported packages use the same
 * shape as JSON. Unknown fields are ignored (forward-compatible reading).
 */

export type SceneKind = 'shm' | 'circuit' | 'titration' | 'optics';

export interface ProcedureStep {
  id: string;
  title: string;
  text: string;
  requiredActions: string[];
  expectedObservations: string[];
}

export interface AssessmentQuestion {
  id: string;
  type: 'conceptual' | 'calculation' | 'viva' | 'practical';
  question: string;
  answer: string;
  marks?: number;
}

export interface ValidationCase {
  id: string;
  description: string;
  reference: string;
  tolerance: string;
  status: 'passed' | 'failed' | 'not-run';
  evidence: string;
}

export interface ValidationRecord {
  experimentId: string;
  experimentVersion: string;
  /**
   * experimental = numerical reference cases pass but full validation
   * (usability, cross-platform, hardware) is not complete.
   */
  status: 'experimental' | 'validated';
  verifiedOn: string;
  verifiedBy: string;
  solverId: string;
  solverVersion: string;
  cases: ValidationCase[];
  limitations: string[];
  remainingVerification: string[];
}

export interface GoverningEquation {
  id: string;
  name: string;
  expression: string;
  variables: Record<string, string>;
  assumptions: string[];
}

export interface Reference {
  title: string;
  source: string;
  note?: string;
}

export interface ExperimentDefinition {
  schemaVersion: '0.1';
  id: string;
  name: Record<string, string>;
  version: string;
  discipline: string[];
  category: 'prescribed' | 'common' | 'recommended' | 'advanced' | 'research';
  academicLevels: string[];
  licence: string;
  authors: string[];
  language: string[];
  estimatedDurationMinutes: number;
  learningObjectives: string[];
  prerequisites: string[];
  theoryPath: string;
  procedure: ProcedureStep[];
  apparatus: string[];
  instruments: string[];
  solverDependencies: Array<{ id: string; versionRange: string; tier: 'core' | 'python' | 'sidecar' }>;
  governingEquations: GoverningEquation[];
  assumptions: string[];
  limitations: string[];
  initialConditions: Record<string, string>;
  parameters: Record<string, string>;
  measurementModel: string;
  analysisMethods: string[];
  simulation: { dtDefault: number; maxSimSeconds: number; seedPolicy: string };
  compatibility: { appVersionRange: string; platforms: string[] };
  validationRef: string;
  validationStatus: 'experimental' | 'validated';
  references: Reference[];
}

export interface ExperimentPackage {
  manifest: {
    id: string;
    version: string;
    type: 'experiment';
    name: string;
    licence: string;
    dependencies: string[];
    builtIn: boolean;
    solverId: string;
    instruments: string[];
    scene: SceneKind;
  };
  definition: ExperimentDefinition;
  theoryMd: string;
  procedureMd: string;
  assessment: AssessmentQuestion[];
  validation: ValidationRecord;
}

/** Validate the fields the application relies on. Returns a list of problems (empty = valid). */
export function validateExperimentPackage(pkg: ExperimentPackage): string[] {
  const errors: string[] = [];
  const m = pkg?.manifest;
  const d = pkg?.definition;
  if (!m || typeof m !== 'object') return ['Missing manifest'];
  if (!d || typeof d !== 'object') return ['Missing definition'];
  if (m.type !== 'experiment') errors.push('manifest.type must be "experiment"');
  if (!m.id) errors.push('manifest.id is required');
  if (!m.version || !/^\d+\.\d+\.\d+$/.test(m.version)) errors.push('manifest.version must be semver');
  if (m.id !== d.id) errors.push('manifest.id and definition.id differ');
  if (m.version !== d.version) errors.push('manifest.version and definition.version differ');
  if (d.schemaVersion !== '0.1') errors.push('Unsupported schemaVersion (expected "0.1")');
  if (!d.name || typeof d.name.en !== 'string') errors.push('definition.name.en is required');
  if (!Array.isArray(d.discipline) || d.discipline.length === 0) errors.push('definition.discipline is required');
  if (!Array.isArray(d.learningObjectives) || d.learningObjectives.length === 0) errors.push('definition.learningObjectives is required');
  if (!Array.isArray(d.governingEquations) || d.governingEquations.length === 0) errors.push('definition.governingEquations is required');
  if (!Array.isArray(d.assumptions) || d.assumptions.length === 0) errors.push('definition.assumptions is required');
  if (!Array.isArray(d.limitations) || d.limitations.length === 0) errors.push('definition.limitations is required');
  if (!Array.isArray(d.references) || d.references.length === 0) errors.push('definition.references is required');
  if (!d.licence) errors.push('definition.licence is required');
  if (!Array.isArray(d.procedure) || d.procedure.length === 0) errors.push('definition.procedure is required');
  if (d.validationStatus === 'validated' && (!pkg.validation || pkg.validation.status !== 'validated')) {
    errors.push('validationStatus "validated" requires a validated validation record');
  }
  if (d.validationStatus !== 'experimental' && d.validationStatus !== 'validated') errors.push('invalid validationStatus');
  if (!m.scene) errors.push('manifest.scene is required');
  if (!m.solverId) errors.push('manifest.solverId is required');
  return errors;
}
