# Measurement and Instruments

Status: proposed. Requirements: FR-22, FR-23, SR-04, SR-09.

## 1. Principle

An instrument is a physical model of a measuring process, not a label on a value.
A reading is generated from the simulated true state through the instrument's
model. Displayed digits follow the instrument's resolution. The raw reading is
stored with the instrument settings and uncertainty information.

## 2. Instrument definition

Instruments are declarative definitions (in the app core or in an instrument
package) with a typed model:

```
Instrument {
  id, version, name, category          // e.g. "burette-50ml-classA"
  fidelity: { visual, physical, scientific }  // declared categories
  observable: { quantity: "volume", unit: "mL" }
  range: { min, max }
  resolution: { increment, unit }      // smallest displayed change, e.g. 0.05 mL estimates
  calibration: {
    bias: { value, unit, uncertainty } // systematic offset
    gain: { value, uncertainty }       // scale error
    calibrationDate, method
  }
  response: {
    type: "linear" | "table" | "sensor-model",
    noise: { distribution, sigma, unit },  // random read noise
    drift?: { rate, unit },
    lag?: { timeConstant, unit }        // response lag for sensors
    quantization                          // to resolution
  }
  uncertaintyBudget: [                  // standard uncertainty components
    { name, type: "A"|"B", value, unit, distribution, source }
  ]
  display: { digits, readMethod }       // how the user reads it (interface)
  limitations: [ ... ]                  // range, parallax, temperature effects, etc.
  validation: reference to validation record
}
```

Every instrument definition must cite where its resolution/calibration values come
from (manufacturer specification, standard, or textbook), or mark them as
simulation assumptions.

## 3. Measurement process

```
true value (from model state)
   -> response model (gain, bias, lag, drift)
   -> random noise (seeded per instrument + reading index)
   -> quantisation to resolution / readable increment
   -> reading (raw observation) + instrument metadata + uncertainty budget
```

Reading modes:

- **Digital instruments:** value quantised to resolution, noise added, response
  lag if declared, display digits.
- **Analogue scales (burette, thermometer, ruler, analogue meter):** the model
  produces the true value; the user reads a graduation. The reading recorded is
  the value the user enters or confirms, with the reading uncertainty from the
  smallest division and calibration. The app may offer a magnified view of the
  scale; parallax is not simulated unless declared.
- **Manual timing (stopwatch):** reaction time model (user-dependent, declared) is
  part of the measurement uncertainty, not a hidden fudge.

Each reading produces a `MeasurementRecord`:

```
MeasurementRecord {
  id, runId, simTime, instrumentId, instrumentVersion
  quantity, unit, rawValue, resolution
  calibration: {...as applied...}
  uncertainty: { standard, unit, budget: [...] }
  method: "user-read" | "auto"
  notes
  processed: false
}
```

Raw values are append-only. Processed values (mean, slope, fitted parameter,
converted unit) are separate records that reference the raw ids and the method.

## 4. Uncertainty model (minimum)

- Systematic components: calibration bias/gain uncertainty, resolution-related
  reading uncertainty (for analogue reading, typically half the smallest division
  or a declared fraction), instrument limits.
- Random components: reading noise from the response model; repeated readings
  give type A statistics.
- Combined standard uncertainty: root-sum-square for independent components;
  documented when components are correlated.
- Propagation through analysis: first-order propagation for simple formulas and
  Monte Carlo (seeded) for general cases; libraries considered: `uncertainties`
  (BSD-3) and SciPy/LMFit.
- Significant figures follow the stated resolution; the report shows the
  uncertainty and the rounded value consistently.

Validated worked examples (to be created in M2/M4) must reproduce textbook
results within tolerance before instruments are marked validated.

## 5. Examples

| Instrument | Observable | Model notes | Validation example |
| --- | --- | --- | --- |
| 50 mL Class A burette | delivered volume | resolution/read increment 0.05 mL (estimate to 0.01 mL), tolerance from class specification, flow from stopcock model | delivered volume vs time under constant flow; sum of increments equals total |
| Digital stopwatch | time | resolution 0.01 s, reaction time component for manual use | timing of known interval |
| Digital multimeter | voltage/current | range-dependent resolution, input impedance (loading), calibration bias | Ohm's law circuit vs analytical solution |
| Spring scale / ruler | length/force | smallest division, zero error | SHM period vs analytical |
| Photogate (digital) | time interval | resolution, trigger jitter | SHM period vs analytical |
| Optical microscope | image | objective/eyepiece magnification, field of view, focus depth; image formation model (see below) | field-of-view size and magnification ratios |

Microscope note: image formation must be scientifically appropriate (thin-lens/
optical model for magnification and field of view, slide coordinates mapped into the
field). It is a Tier 0 model with declared simplifications, not a decorative
picture.

## 6. Instrument display

- The 3D object shows its scale/display (texture or 3D mesh graduations) from real
  model parameters.
- The UI shows a close-up read view with the reading procedure (for example reading
  the bottom of the meniscus).
- The user confirms or enters the reading; the record is created with the method
  flag.
- Automatic data logging (where the instrument supports it) creates records with
  `method: "auto"` and the same uncertainty fields.

## 7. Limits and honesty

- Never display a value without a model behind it.
- Out-of-range conditions display "over-range" or produce an explicit error.
- Simplified physics is declared in the instrument's `limitations`.
- Calibration can be changed by the user only through a documented calibration
  procedure (or a clearly labelled educational mode).
