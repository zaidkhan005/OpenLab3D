import type { SolverModule } from './types';

/**
 * Acid-base titration: monoprotic acid (strong or weak) titrated with a strong
 * base (e.g. HCl or CH3COOH with NaOH) at 25 degrees C.
 *
 * Model (ideal dilute solution, activities = concentrations):
 *   Total acid concentration    CA = Ca * Va / V
 *   Sodium concentration        [Na+] = Cb * Vb / V
 *   Dissociation fraction       alpha = Ka / (Ka + [H+])
 *   Charge balance              [Na+] + [H+] = [OH-] + alpha * CA,  [OH-] = Kw / [H+]
 * Solved for [H+] by bisection on pH in [0, 14] (monotonic).
 *   pH = -log10([H+])
 * Strong acid: pKa <= -2 (Ka >= 100, fully dissociated over the pH range).
 * Assumptions: ideal solution, constant Kw = 1.0e-14 (25 C), no activity
 * coefficients, no dilution volume from indicator, monoprotic acid only.
 * Indicator colour (phenolphthalein) uses pKa(ind) = 9.1: basic fraction =
 *   1 / (1 + 10^(pKaInd - pH)), a two-state approximation, not a full
 *   colour chemistry model.
 */

const KW = 1e-14;
export const PHENOLPHTHALEIN_PKA = 9.1;

function hydrogenConcentration(pH: number): number {
  return 10 ** -pH;
}

/** Residual of the charge balance at a given pH (monotonic decreasing in pH). */
function chargeResidual(pH: number, cNa: number, cA: number, ka: number): number {
  const h = hydrogenConcentration(pH);
  const alpha = ka / (ka + h);
  return cNa + h - KW / h - alpha * cA;
}

export function solvePH(cNa: number, cA: number, ka: number): number {
  let lo = 0;
  let hi = 14;
  for (let i = 0; i < 100; i++) {
    const mid = 0.5 * (lo + hi);
    const f = chargeResidual(mid, cNa, cA, ka);
    // f decreases with pH: if f > 0 (too much positive charge), pH is too low.
    if (f > 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

export function titrationPH(params: {
  acidConcentration: number; // mol/L
  acidVolume: number; // mL
  titrantConcentration: number; // mol/L
  pKa: number;
  addedVolume: number; // mL
}): { pH: number; alpha: number } {
  const { acidConcentration, acidVolume, titrantConcentration, pKa, addedVolume } = params;
  const vTotal = acidVolume + addedVolume;
  const cA = (acidConcentration * acidVolume) / vTotal;
  const cNa = (titrantConcentration * addedVolume) / vTotal;
  const ka = 10 ** -pKa;
  const pH = solvePH(cNa, cA, ka);
  const h = hydrogenConcentration(pH);
  return { pH, alpha: ka / (ka + h) };
}

export const titrationSolver: SolverModule = {
  id: 'org.openlab3d.solvers.acid-base-titration',
  version: '1.0.0',
  name: 'Acid-base titration (charge balance)',
  description: 'Monoprotic acid titrated by a strong base; pH from charge balance at 25 C. Tier 0 core model.',
  parameters: [
    { name: 'acidConcentration', label: 'Acid concentration Ca', unit: 'mol/L', min: 0.01, max: 1, step: 0.01, default: 0.1, description: 'Analysed acid concentration' },
    { name: 'acidVolume', label: 'Acid volume Va', unit: 'mL', min: 5, max: 100, step: 1, default: 25, description: 'Volume of acid in the flask' },
    { name: 'titrantConcentration', label: 'Titrant concentration Cb', unit: 'mol/L', min: 0.01, max: 1, step: 0.01, default: 0.1, description: 'Concentration of the NaOH titrant' },
    { name: 'pKa', label: 'Acid pKa (-2 or lower = strong acid)', unit: '1', min: -2, max: 12, step: 0.01, default: -2, description: 'Dissociation constant exponent; -2 models a strong acid' },
    { name: 'maxFlow', label: 'Max titrant flow (stopcock fully open)', unit: 'mL/s', min: 0.1, max: 5, step: 0.1, default: 1, description: 'Flow rate at stopcock = 1' },
  ],
  inputs: [
    { name: 'stopcock', label: 'Stopcock opening', unit: '1', min: 0, max: 1, default: 0, description: '0 = closed, 1 = fully open' },
  ],
  outputs: [
    { name: 'pH', label: 'pH', unit: '1' },
    { name: 'addedVolume', label: 'Titrant added', unit: 'mL' },
    { name: 'totalVolume', label: 'Total volume', unit: 'mL' },
    { name: 'equivalents', label: 'Equivalents added (Vb Cb / Va Ca)', unit: '1' },
    { name: 'alpha', label: 'Dissociation fraction', unit: '1' },
    { name: 'indicatorBasicFraction', label: 'Phenolphthalein basic fraction', unit: '1' },
    { name: 'stopcock', label: 'Stopcock opening', unit: '1' },
  ],
  create(params) {
    let p = { ...params };
    let addedVolume = 0;
    let lastStopcock = 0;

    const outputs = (): Record<string, number> => {
      const { pH, alpha } = titrationPH({
        acidConcentration: p.acidConcentration,
        acidVolume: p.acidVolume,
        titrantConcentration: p.titrantConcentration,
        pKa: p.pKa,
        addedVolume,
      });
      const indicatorBasicFraction = 1 / (1 + 10 ** (PHENOLPHTHALEIN_PKA - pH));
      return {
        pH,
        addedVolume,
        totalVolume: p.acidVolume + addedVolume,
        equivalents: (p.titrantConcentration * addedVolume) / (p.acidConcentration * p.acidVolume),
        alpha,
        indicatorBasicFraction,
      };
    };

    return {
      step(dt, _simTime, inputs) {
        const stopcock = Math.min(1, Math.max(0, inputs.stopcock ?? 0));
        lastStopcock = stopcock;
        if (stopcock > 0) {
          addedVolume += p.maxFlow * stopcock * dt;
        }
      },
      setParams(next) {
        p = { ...p, ...next };
      },
      getOutputs() {
        const out = outputs();
        return { ...out, stopcock: lastStopcock };
      },
      snapshot() {
        return { addedVolume, lastStopcock };
      },
      restore(s) {
        const st = s as { addedVolume: number; lastStopcock: number };
        addedVolume = st.addedVolume;
        lastStopcock = st.lastStopcock;
      },
      reset() {
        addedVolume = 0;
        lastStopcock = 0;
      },
    };
  },
};
