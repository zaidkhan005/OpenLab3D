import { rectangularStandard, type InstrumentSpec } from '../core/measurement';

/**
 * Instrument catalogue (simulation models, not manufacturer data sheets).
 *
 * The resolution, noise and uncertainty values below are SIMULATION ASSUMPTIONS
 * chosen to be representative of typical teaching-laboratory instruments. They
 * are not taken from a specific manufacturer's specification and are not
 * validated against a physical instrument. Each spec states its source and
 * limitations, and the values are shown to the user in the instrument panel.
 */

const VERSION = '1.0.0';

export const photogate: InstrumentSpec = {
  id: 'org.openlab3d.instruments.photogate',
  version: VERSION,
  name: 'Photogate timer',
  quantity: 'time',
  unit: 's',
  resolution: 0.001,
  range: { min: 0, max: 1000 },
  gain: 1,
  bias: 0,
  noiseSigma: 0.0002,
  uncertaintyBudget: [
    { name: 'Quantisation to display increment', type: 'B', standard: rectangularStandard(0.0005), unit: 's', source: '0.001 s increment, rectangular distribution' },
    { name: 'Trigger jitter', type: 'B', standard: 0.0002, unit: 's', source: 'Simulation assumption: typical photogate jitter (normal)' },
    { name: 'Timebase calibration', type: 'B', standard: 0.0001, unit: 's', source: 'Simulation assumption' },
  ],
  limitations: ['Models a gate crossing with a single timing channel; no double-gate speed mode.', 'No temperature or ageing drift.'],
  source: 'Simulation assumptions for a typical digital photogate (not manufacturer data).',
};

export const metreRuler: InstrumentSpec = {
  id: 'org.openlab3d.instruments.metre-ruler',
  version: VERSION,
  name: 'Metre ruler (1 mm divisions)',
  quantity: 'length',
  unit: 'm',
  resolution: 0.001,
  range: { min: 0, max: 1 },
  gain: 1,
  bias: 0,
  noiseSigma: 0,
  uncertaintyBudget: [
    { name: 'Reading (half the smallest division)', type: 'B', standard: rectangularStandard(0.0005), unit: 'm', source: '0.5 mm half-division, rectangular distribution' },
    { name: 'Zero-end calibration', type: 'B', standard: 0.0002, unit: 'm', source: 'Simulation assumption' },
  ],
  limitations: ['Manual reading; parallax is not simulated.', 'Scale spans 0 to 1 m.'],
  source: 'Simulation assumptions for a printed metre rule with 1 mm graduations.',
};

export const voltmeter: InstrumentSpec = {
  id: 'org.openlab3d.instruments.voltmeter',
  version: VERSION,
  name: 'Digital voltmeter',
  quantity: 'voltage',
  unit: 'V',
  resolution: 0.01,
  range: { min: 0, max: 20 },
  gain: 1,
  bias: 0,
  noiseSigma: 0.01,
  uncertaintyBudget: [
    { name: 'Quantisation to display increment', type: 'B', standard: rectangularStandard(0.005), unit: 'V', source: '0.01 V increment, rectangular distribution' },
    { name: 'Calibration (gain + offset)', type: 'B', standard: 0.05, unit: 'V', source: 'Simulation assumption: about 0.5 % of 10 V, normal' },
  ],
  limitations: ['Ideal 10 MOhm input impedance (no loading effect modelled).', 'Display noise is modelled as a normal draw of sigma 0.01 V per reading (about one display count).'],
  source: 'Simulation assumptions for a low-cost 3.5-digit digital multimeter.',
};

export const ammeter: InstrumentSpec = {
  id: 'org.openlab3d.instruments.ammeter',
  version: VERSION,
  name: 'Digital ammeter',
  quantity: 'current',
  unit: 'A',
  resolution: 0.001,
  range: { min: 0, max: 2 },
  gain: 1,
  bias: 0,
  noiseSigma: 0.0002,
  uncertaintyBudget: [
    { name: 'Quantisation to display increment', type: 'B', standard: rectangularStandard(0.0005), unit: 'A', source: '0.001 A increment, rectangular distribution' },
    { name: 'Calibration (gain + offset)', type: 'B', standard: 0.002, unit: 'A', source: 'Simulation assumption: about 0.5 % of 0.4 A, normal' },
  ],
  limitations: ['Ideal zero series resistance (no burden voltage modelled).', 'Range 0 to 2 A.'],
  source: 'Simulation assumptions for a low-cost digital multimeter in current mode.',
};

export const phMeter: InstrumentSpec = {
  id: 'org.openlab3d.instruments.ph-meter',
  version: VERSION,
  name: 'pH meter',
  quantity: 'pH',
  unit: '1',
  resolution: 0.01,
  range: { min: 0, max: 14 },
  gain: 1,
  bias: 0,
  noiseSigma: 0.01,
  uncertaintyBudget: [
    { name: 'Quantisation to display increment', type: 'B', standard: rectangularStandard(0.005), unit: '1', source: '0.01 pH increment, rectangular distribution' },
    { name: 'Calibration with buffers', type: 'B', standard: 0.02, unit: '1', source: 'Simulation assumption: two-point buffer calibration, normal' },
  ],
  limitations: ['Temperature compensation is not modelled (calibrated at 25 C).', 'Electrode drift and response time are not modelled.'],
  source: 'Simulation assumptions for a teaching glass-electrode pH meter.',
};

export const burette: InstrumentSpec = {
  id: 'org.openlab3d.instruments.burette-50ml',
  version: VERSION,
  name: '50 mL burette (read to 0.01 mL)',
  quantity: 'volume',
  unit: 'mL',
  resolution: 0.01,
  range: { min: 0, max: 50 },
  gain: 1,
  bias: 0,
  noiseSigma: 0,
  uncertaintyBudget: [
    { name: 'Reading (estimate to 0.01 mL)', type: 'B', standard: rectangularStandard(0.01), unit: 'mL', source: 'Reading increment 0.01 mL, rectangular distribution' },
    { name: 'Burette tolerance (Class A, 50 mL, assumed +/- 0.05 mL)', type: 'B', standard: rectangularStandard(0.05), unit: 'mL', source: 'Simulation assumption: typical Class A 50 mL tolerance, rectangular distribution' },
  ],
  limitations: ['Parallax and meniscus reading procedure are not simulated; the value is recorded directly.', 'Drain time / film flow after closing the stopcock is not modelled.'],
  source: 'Simulation assumptions for a Class A 50 mL burette (tolerance not taken from a specific certificate).',
};

export const instrumentCatalog: InstrumentSpec[] = [photogate, metreRuler, voltmeter, ammeter, phMeter, burette];

export function findInstrument(id: string): InstrumentSpec {
  const found = instrumentCatalog.find((i) => i.id === id);
  if (!found) throw new Error(`Unknown instrument: ${id}`);
  return found;
}
